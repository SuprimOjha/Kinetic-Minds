import { describe, expect, it } from "vitest";
import { stripImageMetadata } from "../lib/image-metadata";

function bytes(values: number[]): Uint8Array {
  return new Uint8Array(values);
}

function segment(marker: number, payload: number[]): number[] {
  const length = payload.length + 2;
  return [0xff, marker, (length >> 8) & 0xff, length & 0xff, ...payload];
}

function ascii(text: string): number[] {
  return [...text].map((character) => character.charCodeAt(0));
}

function jpeg(segments: number[][]): Uint8Array {
  const entropy = [0xab, 0xcd, 0xff, 0x00, 0x12];
  return bytes([
    0xff, 0xd8,
    ...segments.flat(),
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
    ...entropy,
    0xff, 0xd9,
  ]);
}

function pngChunk(type: string, data: number[]): number[] {
  const length = data.length;
  return [
    (length >> 24) & 0xff, (length >> 16) & 0xff, (length >> 8) & 0xff, length & 0xff,
    ...ascii(type),
    ...data,
    0, 0, 0, 0, // CRC placeholder; the stripper never verifies or rewrites CRCs
  ];
}

function le32(value: number): number[] {
  return [value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff, (value >> 24) & 0xff];
}

function webp(chunks: number[][]): Uint8Array {
  const body = chunks.flat();
  return bytes([...ascii("RIFF"), ...le32(4 + body.length), ...ascii("WEBP"), ...body]);
}

const jfifPayload = [0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00];
const exifPayload = [...ascii("Exif\0\0"), 0x01, 0x02, 0x03, 0x04];
const iccPayload = ascii("ICC colour profile payload");
const comPayload = ascii("embedded comment");

describe("JPEG metadata stripping", () => {
  it("removes APP1 and COM segments while keeping JFIF, ICC and the scan", () => {
    const input = jpeg([
      segment(0xe0, jfifPayload),
      segment(0xe1, exifPayload),
      segment(0xe2, iccPayload),
      segment(0xdb, [0x00, 0x01, 0x02, 0x03]), // DQT quantization table
      segment(0xc0, [0x08, 0x00, 0x28, 0x00, 0x40, 0x01]), // SOF0 frame header
      segment(0xc4, [0x00, 0x01, 0x02]), // DHT Huffman table
      segment(0xfe, comPayload),
    ]);
    const result = stripImageMetadata(input, "jpg");
    expect(result.parseable).toBe(true);
    expect(result.removed).toEqual(["APP1", "COM"]);
    const output = result.bytes;
    expect([output[0], output[1]]).toEqual([0xff, 0xd8]);
    expect(output.at(-1)).toBe(0xd9);
    const outputText = Buffer.from(output).toString("latin1");
    expect(outputText).not.toContain("Exif");
    expect(outputText).not.toContain("embedded comment");
    expect(outputText).toContain("ICC colour profile payload");
    expect([...output]).toEqual([...bytes([
      0xff, 0xd8,
      ...segment(0xe0, jfifPayload),
      ...segment(0xe2, iccPayload),
      ...segment(0xdb, [0x00, 0x01, 0x02, 0x03]),
      ...segment(0xc0, [0x08, 0x00, 0x28, 0x00, 0x40, 0x01]),
      ...segment(0xc4, [0x00, 0x01, 0x02]),
      0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
      0xab, 0xcd, 0xff, 0x00, 0x12,
      0xff, 0xd9,
    ])]);
  });

  it("copies the entropy-coded scan verbatim", () => {
    const input = jpeg([segment(0xe1, exifPayload)]);
    const result = stripImageMetadata(input, "jpg");
    const inputBytes = [...input];
    const scanStart = inputBytes.indexOf(0xda);
    const tailLength = inputBytes.length - (scanStart - 1);
    expect([...result.bytes.slice(-tailLength)]).toEqual(inputBytes.slice(scanStart - 1));
  });

  it("leaves an image without metadata untouched", () => {
    const input = jpeg([segment(0xe0, jfifPayload)]);
    const result = stripImageMetadata(input, "jpg");
    expect(result.removed).toEqual([]);
    expect(result.parseable).toBe(true);
    expect([...result.bytes]).toEqual([...input]);
  });

  it("skips fill bytes before a removed marker segment", () => {
    const input = bytes([
      0xff, 0xd8,
      0xff, 0xff, 0xff, 0xe1, 0x00, 0x04, 0x01, 0x02,
      0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
      0xff, 0xd9,
    ]);
    const result = stripImageMetadata(input, "jpg");
    expect(result.parseable).toBe(true);
    expect(result.removed).toEqual(["APP1"]);
    expect([...result.bytes]).toEqual([
      0xff, 0xd8,
      0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
      0xff, 0xd9,
    ]);
  });

  it("returns a truncated image unchanged as unparseable", () => {
    const input = bytes([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x04, 0x01, 0x02]);
    const result = stripImageMetadata(input, "jpg");
    expect(result.parseable).toBe(false);
    expect(result.removed).toEqual([]);
    expect([...result.bytes]).toEqual([...input]);
  });

  it("rejects a byte-stuffed marker outside the scan as unparseable", () => {
    const input = bytes([
      0xff, 0xd8,
      0xff, 0x00, 0x12,
      0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
      0xff, 0xd9,
    ]);
    const result = stripImageMetadata(input, "jpg");
    expect(result.parseable).toBe(false);
    expect([...result.bytes]).toEqual([...input]);
  });
});

describe("PNG metadata stripping", () => {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const ihdr = pngChunk("IHDR", [0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]);
  const textChunk = pngChunk("tEXt", [...ascii("Comment\0embedded note")]);
  const exifChunk = pngChunk("eXIf", [0x01, 0x02, 0x03, 0x04]);
  const idat = pngChunk("IDAT", [1, 2, 3, 4]);
  const iend = pngChunk("IEND", []);

  it("removes text and EXIF chunks and keeps the image chunks", () => {
    const input = bytes([...signature, ...ihdr, ...textChunk, ...exifChunk, ...idat, ...iend]);
    const result = stripImageMetadata(input, "png");
    expect(result.parseable).toBe(true);
    expect(result.removed).toEqual(["tEXt", "eXIf"]);
    expect([...result.bytes]).toEqual([...bytes([...signature, ...ihdr, ...idat, ...iend])]);
  });

  it("leaves a clean PNG untouched", () => {
    const input = bytes([...signature, ...ihdr, ...idat, ...iend]);
    const result = stripImageMetadata(input, "png");
    expect(result.parseable).toBe(true);
    expect(result.removed).toEqual([]);
    expect([...result.bytes]).toEqual([...input]);
  });

  it("treats trailing data after IEND as unparseable", () => {
    const input = bytes([...signature, ...ihdr, ...idat, ...iend, 0x00, 0x01]);
    const result = stripImageMetadata(input, "png");
    expect(result.parseable).toBe(false);
    expect([...result.bytes]).toEqual([...input]);
  });

  it("treats a truncated chunk as unparseable", () => {
    const input = bytes([...signature, ...ihdr.slice(0, ihdr.length - 3)]);
    const result = stripImageMetadata(input, "png");
    expect(result.parseable).toBe(false);
    expect([...result.bytes]).toEqual([...input]);
  });
});

describe("WebP metadata stripping", () => {
  const vp8x = pngChunkLike("VP8X", [0x08 | 0x04 | 0x10, 0, 0, 1, 0, 0, 1]);
  const vp8 = pngChunkLike("VP8 ", [1, 2, 3, 4]);
  const exif = pngChunkLike("EXIF", [0x01, 0x02, 0x03]);
  const xmp = pngChunkLike("XMP ", [0x0a, 0x0b]);

  function pngChunkLike(fourcc: string, data: number[]): number[] {
    const padding = data.length % 2 === 1 ? [0] : [];
    return [...ascii(fourcc), ...le32(data.length), ...data, ...padding];
  }

  it("removes EXIF and XMP chunks and clears the VP8X presence flags", () => {
    const input = webp([vp8x, vp8, exif, xmp]);
    const result = stripImageMetadata(input, "webp");
    expect(result.parseable).toBe(true);
    expect(result.removed).toEqual(["EXIF", "XMP"]);
    const output = result.bytes;
    expect([...output.slice(0, 4)]).toEqual([...ascii("RIFF")]);
    expect([...output.slice(8, 12)]).toEqual([...ascii("WEBP")]);
    expect((output[4] | (output[5] << 8) | (output[6] << 16) | (output[7] << 24)) >>> 0).toBe(output.length - 8);
    const flags = output[20]; // VP8X payload starts after its 8-byte chunk header at offset 12
    expect(flags & 0x08).toBe(0);
    expect(flags & 0x04).toBe(0);
    expect(flags & 0x10).toBe(0x10); // the alpha flag survives
    const outputText = Buffer.from(output).toString("latin1");
    expect(outputText).toContain("VP8 ");
    expect([...output.slice(-4)]).toEqual([1, 2, 3, 4]);
  });

  it("leaves a clean WebP untouched", () => {
    const input = webp([vp8x, vp8]);
    const result = stripImageMetadata(input, "webp");
    expect(result.parseable).toBe(true);
    expect(result.removed).toEqual([]);
    expect([...result.bytes]).toEqual([...input]);
  });

  it("rejects a mismatched RIFF size as unparseable", () => {
    const input = webp([vp8x, vp8]);
    const corrupted = [...input];
    corrupted[4] = 0xff;
    const result = stripImageMetadata(bytes(corrupted), "webp");
    expect(result.parseable).toBe(false);
    expect([...result.bytes]).toEqual(corrupted);
  });

  it("rejects a truncated chunk as unparseable", () => {
    const input = bytes([...webp([vp8x, vp8]).slice(0, -2)]);
    const result = stripImageMetadata(input, "webp");
    expect(result.parseable).toBe(false);
    expect([...result.bytes]).toEqual([...input]);
  });
});
