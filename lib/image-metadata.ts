// Deterministic, dependency-free image metadata stripping for resident report
// photos. The browser normally re-encodes an upload before it is submitted,
// which already drops embedded metadata; this module is the server-side
// safeguard for clients that skip that step. Stripping is lossless for pixel
// data: whole metadata segments or chunks are removed and every other byte of
// the container is left untouched. Input that cannot be parsed confidently is
// returned unchanged and reported as unparseable, so a parser defect can never
// corrupt or block stored evidence.

export type ImageFormat = "jpg" | "png" | "webp";

export type ImageMetadataResult = {
  bytes: Uint8Array;
  removed: string[];
  parseable: boolean;
};

export function stripImageMetadata(input: Uint8Array, format: ImageFormat): ImageMetadataResult {
  if (format === "jpg") return stripJpegMetadata(input);
  if (format === "png") return stripPngMetadata(input);
  return stripWebpMetadata(input);
}

function unparseable(input: Uint8Array): ImageMetadataResult {
  return { bytes: input, removed: [], parseable: false };
}

function concatPieces(pieces: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const piece of pieces) total += piece.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const piece of pieces) {
    out.set(piece, offset);
    offset += piece.length;
  }
  return out;
}

// JPEG: metadata lives in application-marker segments before the first scan.
// APP0 (JFIF) and APP2 (ICC colour profile) are kept for display fidelity;
// APP1 (EXIF/XMP), the other APPn markers and COM comments are removed. The
// entropy-coded scan after SOS is copied verbatim, byte stuffing included.
function stripJpegMetadata(input: Uint8Array): ImageMetadataResult {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) return unparseable(input);

  const pieces: Uint8Array[] = [input.subarray(0, 2)];
  const removed: string[] = [];
  let pos = 2;
  while (pos < input.length) {
    if (input[pos] !== 0xff) return unparseable(input);
    let markerPos = pos;
    while (markerPos < input.length && input[markerPos] === 0xff) markerPos += 1;
    if (markerPos >= input.length) return unparseable(input);
    const marker = input[markerPos];
    if (marker === 0x00 || marker === 0xd8) return unparseable(input);
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      // Standalone markers without a length field (TEM, restart markers).
      pieces.push(input.subarray(pos, markerPos + 1));
      pos = markerPos + 1;
      continue;
    }
    if (marker === 0xd9) {
      // EOI: copy the remainder verbatim and stop.
      pieces.push(input.subarray(pos));
      return { bytes: concatPieces(pieces), removed, parseable: true };
    }
    const lengthPos = markerPos + 1;
    if (lengthPos + 1 >= input.length) return unparseable(input);
    const segmentLength = (input[lengthPos] << 8) | input[lengthPos + 1];
    const segmentEnd = lengthPos + segmentLength;
    if (segmentLength < 2 || segmentEnd > input.length) return unparseable(input);
    if (marker === 0xda) {
      // SOS: keep the scan header, then copy the compressed scan verbatim.
      pieces.push(input.subarray(pos, segmentEnd));
      pieces.push(input.subarray(segmentEnd));
      return { bytes: concatPieces(pieces), removed, parseable: true };
    }
    // Metadata lives only in application segments (APPn) and comments. Every
    // other segment - DQT, SOF, DHT, DRI and friends - is required to decode
    // the image and must be copied through untouched.
    const isMetadataSegment = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMetadataSegment) {
      pieces.push(input.subarray(pos, segmentEnd));
    } else if (marker === 0xe0 || marker === 0xe2) {
      // APP0 (JFIF) and APP2 (ICC colour profile) are kept for display fidelity.
      pieces.push(input.subarray(pos, segmentEnd));
    } else {
      const name = marker === 0xfe ? "COM" : `APP${marker - 0xe0}`;
      if (!removed.includes(name)) removed.push(name);
    }
    pos = segmentEnd;
  }
  // No SOS/EOI found: the buffer is a truncated image, keep the original bytes.
  return unparseable(input);
}

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const removedPngChunkTypes = new Set(["tEXt", "iTXt", "zTXt", "eXIf"]);

// PNG: metadata lives in ancillary text and EXIF chunks. Whole chunks are
// dropped, so the CRCs of the surviving chunks stay valid. Trailing bytes
// after IEND are treated as unparseable rather than copied across.
function stripPngMetadata(input: Uint8Array): ImageMetadataResult {
  if (
    input.length < 8
    || !pngSignature.every((byte, index) => input[index] === byte)
  ) return unparseable(input);

  const pieces: Uint8Array[] = [input.subarray(0, 8)];
  const removed: string[] = [];
  let pos = 8;
  while (pos + 12 <= input.length) {
    const length = ((input[pos] << 24) | (input[pos + 1] << 16) | (input[pos + 2] << 8) | input[pos + 3]) >>> 0;
    const type = String.fromCharCode(input[pos + 4], input[pos + 5], input[pos + 6], input[pos + 7]);
    if (!/^[A-Za-z0-9]{4}$/.test(type) || length > 0x7fffffff) return unparseable(input);
    const chunkEnd = pos + 12 + length;
    if (chunkEnd > input.length) return unparseable(input);
    if (type === "IEND") {
      if (chunkEnd !== input.length) return unparseable(input);
      pieces.push(input.subarray(pos, chunkEnd));
      return { bytes: concatPieces(pieces), removed, parseable: true };
    }
    if (removedPngChunkTypes.has(type)) {
      if (!removed.includes(type)) removed.push(type);
    } else {
      pieces.push(input.subarray(pos, chunkEnd));
    }
    pos = chunkEnd;
  }
  return unparseable(input);
}

// WebP: metadata lives in EXIF and XMP chunks of the RIFF container. The ICC
// profile chunk is kept. When a VP8X header declares EXIF/XMP presence the
// corresponding flag bits (0x08 and 0x04, per the RIFF container spec) are
// cleared so the stripped file stays consistent with its own header.
function stripWebpMetadata(input: Uint8Array): ImageMetadataResult {
  if (input.length < 20) return unparseable(input);
  const matchesAscii = (start: number, text: string) =>
    text.split("").every((character, index) => input[start + index] === character.charCodeAt(0));
  if (!matchesAscii(0, "RIFF") || !matchesAscii(8, "WEBP")) return unparseable(input);
  const riffSize = (input[4] | (input[5] << 8) | (input[6] << 16) | (input[7] << 24)) >>> 0;
  if (riffSize !== input.length - 8) return unparseable(input);

  const pieces: Uint8Array[] = [];
  const removed: string[] = [];
  let vp8xIndex: number | null = null;
  let pos = 12;
  while (pos + 8 <= input.length) {
    const fourcc = String.fromCharCode(input[pos], input[pos + 1], input[pos + 2], input[pos + 3]);
    if (!/^[A-Za-z0-9 ]{4}$/.test(fourcc)) return unparseable(input);
    const size = (input[pos + 4] | (input[pos + 5] << 8) | (input[pos + 6] << 16) | (input[pos + 7] << 24)) >>> 0;
    const chunkEnd = pos + 8 + size;
    const padEnd = chunkEnd + (size % 2 === 1 ? 1 : 0);
    if (padEnd > input.length) return unparseable(input);
    if (fourcc === "EXIF" || fourcc === "XMP ") {
      const name = fourcc.trim();
      if (!removed.includes(name)) removed.push(name);
    } else if (fourcc === "VP8X") {
      // Copy so the flags byte can be patched without mutating the input.
      const chunk = new Uint8Array(padEnd - pos);
      chunk.set(input.subarray(pos, padEnd));
      vp8xIndex = pieces.length;
      pieces.push(chunk);
    } else {
      pieces.push(input.subarray(pos, padEnd));
    }
    pos = padEnd;
  }
  if (pos !== input.length || pieces.length === 0) return unparseable(input);

  // Clear the VP8X presence flags only for metadata that was actually removed,
  // so a file without metadata bytes stays byte-for-byte identical.
  if (vp8xIndex !== null) {
    const flags = pieces[vp8xIndex];
    if (removed.includes("EXIF")) flags[8] = flags[8] & ~0x08;
    if (removed.includes("XMP")) flags[8] = flags[8] & ~0x04;
  }

  const body = concatPieces(pieces);
  const out = new Uint8Array(12 + body.length);
  out.set([0x52, 0x49, 0x46, 0x46], 0); // "RIFF"
  out[4] = (4 + body.length) & 0xff;
  out[5] = ((4 + body.length) >> 8) & 0xff;
  out[6] = ((4 + body.length) >> 16) & 0xff;
  out[7] = ((4 + body.length) >> 24) & 0xff;
  out.set([0x57, 0x45, 0x42, 0x50], 8); // "WEBP"
  out.set(body, 12);
  return { bytes: out, removed, parseable: true };
}
