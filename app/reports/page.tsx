"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Camera, CheckCircle2, LoaderCircle, MapPin, Mic, Send, X } from "@/components/icons";
import PageShell from "@/components/PageShell";
import type { CaseRecord } from "@/lib/models";

const LocationPicker = dynamic(() => import("@/components/LocationPicker"), { ssr: false });

type SpeechResult = { transcript: string };
type SpeechLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<SpeechResult>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechLike;
  webkitSpeechRecognition?: new () => SpeechLike;
};

function localDateTimeValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) =>
        result
          ? resolve(result)
          : reject(new Error("Photo compression failed. Please choose another photo.")),
      "image/jpeg",
      0.8,
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Could not read the compressed photo."));
    reader.onerror = () => reject(new Error("Could not read the compressed photo."));
    reader.readAsDataURL(blob);
  });
}

async function compressPhoto(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the photo.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return blobToDataUrl(await canvasToJpeg(canvas));
}

export default function ReportsPage() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStream = useRef<MediaStream | null>(null);
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [text, setText] = useState("");
  const [website, setWebsite] = useState("");
  const [language, setLanguage] = useState<"English" | "Nepali" | "Both">("Both");
  const [latitude, setLatitude] = useState(26.4525);
  const [longitude, setLongitude] = useState(87.2718);
  const [time, setTime] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [photoLabel, setPhotoLabel] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraDevices, setCameraDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCamera, setSelectedCamera] = useState("");
  const [locationMessage, setLocationMessage] = useState("Biratnagar coordinates");
  const [showPicker, setShowPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [questions, setQuestions] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch("/api/cases")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load reports.");
        const data = (await response.json()) as { cases: CaseRecord[] };
        setCases(data.cases);
      })
      .catch(() => setError("Past reports could not load. Refresh to try again."));
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("camera") === "1") {
      window.setTimeout(() => fileInput.current?.click(), 350);
    }
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && cameraStream.current) {
      videoRef.current.srcObject = cameraStream.current;
    }
  }, [cameraOpen]);

  useEffect(
    () => () => {
      cameraStream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setTime(localDateTimeValue()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function pickPhoto(file?: File) {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file from your camera or photo library.");
      return;
    }
    try {
      setPhoto(await compressPhoto(file));
      setPhotoLabel(file.name);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The photo could not be prepared.");
    }
  }

  function closeCamera() {
    cameraStream.current?.getTracks().forEach((track) => track.stop());
    cameraStream.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOpen(false);
    setCameraDevices([]);
    setSelectedCamera("");
  }

  async function openCamera(deviceId?: string) {
    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.getUserMedia) {
      setError("Live camera requires HTTPS or localhost. Choose a photo instead.");
      return;
    }

    closeCamera();
    setCameraLoading(true);
    setError("");
    try {
      const stream = await mediaDevices.getUserMedia({
        audio: false,
        video: deviceId
          ? { deviceId: { exact: deviceId } }
          : { facingMode: { ideal: "environment" } },
      });
      cameraStream.current = stream;
      setCameraOpen(true);
      try {
        const devices = (await mediaDevices.enumerateDevices()).filter(
          (device) => device.kind === "videoinput",
        );
        const activeDeviceId = stream.getVideoTracks()[0]?.getSettings().deviceId;
        setCameraDevices(devices);
        setSelectedCamera(
          devices.some((device) => device.deviceId === activeDeviceId)
            ? activeDeviceId ?? ""
            : deviceId ?? "",
        );
      } catch {
        setError("Camera opened, but device list could not be loaded.");
      }
    } catch (reason) {
      const errorName = reason instanceof DOMException ? reason.name : "";
      if (errorName === "NotAllowedError" || errorName === "SecurityError") {
        setError("Camera access was blocked. Allow permission or choose a photo.");
      } else if (errorName === "NotFoundError" || errorName === "OverconstrainedError") {
        setError("Camera unavailable. Choose a photo instead.");
      } else {
        setError("Could not open camera. Choose a photo instead.");
      }
    } finally {
      setCameraLoading(false);
    }
  }

  async function captureCameraPhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setError("The camera is starting. Try again in a moment.");
      return;
    }
    try {
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not prepare the photo.");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const compressed = await canvasToJpeg(canvas);
      setPhoto(await blobToDataUrl(compressed));
      setPhotoLabel("Camera capture");
      closeCamera();
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not prepare the photo.");
    }
  }

  function locateMe() {
    if (!navigator.geolocation) {
      setLocationMessage("Geolocation unsupported. Pick a point on the map.");
      setShowPicker(true);
      return;
    }
    setLocationMessage("Locating…");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setLocationMessage("Location updated from device.");
      },
      () => {
        setLocationMessage("Location unavailable. Pick a point on the map.");
        setShowPicker(true);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  function dictate() {
    const SpeechRecognition =
      (window as SpeechWindow).SpeechRecognition ??
      (window as SpeechWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice dictation is unavailable in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language === "Nepali" ? "ne-NP" : "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ");
      setText((current) => `${current}${current ? " " : ""}${transcript}`);
    };
    recognition.onerror = () => setError("Voice input failed. Type your report.");
    recognition.start();
  }

  async function sendReport(reportText: string) {
    setBusy(true);
    setProgress(photo ? 25 : 55);
    setError("");
    try {
      const payload = JSON.stringify({
        text: reportText,
        latitude,
        longitude,
        time: new Date(time).toISOString(),
        language,
        imageDataUrl: photo,
        website,
      });
      const result = await new Promise<{
        statusCode: number;
        data: {
          status?: string;
          case?: Pick<CaseRecord, "id">;
          questions?: string[];
          error?: string;
        };
      }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", "/api/analyze");
        request.setRequestHeader("Content-Type", "application/json");
        request.timeout = 45_000;
        request.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            setProgress(10 + Math.round((event.loaded / event.total) * 70));
          }
        };
        request.onload = () => {
          try {
            resolve({
              statusCode: request.status,
              data: JSON.parse(request.responseText) as {
                status?: string;
                case?: Pick<CaseRecord, "id">;
                questions?: string[];
                error?: string;
              },
            });
          } catch {
            reject(new Error("Unreadable server response. Please retry."));
          }
        };
        request.onerror = () => reject(new Error("Network error while uploading."));
        request.ontimeout = () => reject(new Error("Request timed out. Please retry."));
        request.send(payload);
      });
      setProgress(90);
      const { data } = result;
      if (result.statusCode < 200 || result.statusCode >= 300) {
        throw new Error(data.error ?? "Could not submit report.");
      }
      if (data.status === "follow_up") {
        setQuestions(data.questions ?? ["Please add more detail."]);
        setProgress(100);
      } else if (data.case) {
        router.push(`/cases/${data.case.id}`);
      } else {
        throw new Error("Unexpected server response.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Network error.");
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuestions([]);
    void sendReport(text);
  }

  const visibleCases = cases.filter((item) => filter === "all" || item.status === filter);

  return (
    <PageShell
      title="Submit report"
      subtitle="Share what you observed, when, and where"
    >
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="utility-card">
          <h2 className="type-tagline text-[#1d1d1f]">Observation</h2>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-[11px] border border-red-200 bg-red-50 p-3 type-body text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid mt-5">
            <div aria-hidden="true" className="absolute -left-[10000px] h-0 w-0 overflow-hidden">
              <label>
                Leave this field empty
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  name="website"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </label>
            </div>

            <label className="field xl:col-span-2">
              <span>Details (English or Nepali)</span>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                minLength={4}
                maxLength={4000}
                required
                rows={4}
                placeholder="Describe what you noticed around you."
              />
            </label>

            <div className="xl:col-span-2 flex flex-wrap items-center gap-3">
              <label className="field min-w-36 flex-1">
                <span>Language</span>
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value as typeof language)}
                >
                  <option>Both</option>
                  <option>English</option>
                  <option>Nepali</option>
                </select>
              </label>
              <button type="button" onClick={dictate} className="pearl-button self-end">
                <Mic size={16} />
                Dictate
              </button>
            </div>

            <div className="xl:col-span-2 rounded-[11px] border border-[#e0e0e0] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="type-body-strong text-[#1d1d1f]">Photo</h3>
                  <p className="mt-0.5 type-caption text-[#7a7a7a]">Optional</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={cameraLoading}
                    onClick={() => void openCamera()}
                    className="pearl-button"
                  >
                    <Camera size={16} />
                    {cameraLoading
                      ? "Opening…"
                      : cameraOpen
                        ? "Restart"
                        : photo
                          ? "Retake"
                          : "Camera"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeCamera();
                      fileInput.current?.click();
                    }}
                    className="pearl-button"
                  >
                    {photo ? "Change photo" : "Choose file"}
                  </button>
                </div>
              </div>

              <input
                ref={fileInput}
                className="sr-only"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(event) => void pickPhoto(event.target.files?.[0])}
              />

              {cameraOpen && (
                <div className="mt-4 rounded-[11px] bg-[#f5f5f7] p-3">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    aria-label="Live camera preview"
                    className="max-h-80 w-full rounded-[8px] bg-black object-contain"
                  />
                  <div className="mt-3 flex flex-wrap items-end gap-2">
                    {cameraDevices.length > 1 && (
                      <label className="field min-w-48 flex-1">
                        <span>Camera</span>
                        <select
                          value={selectedCamera}
                          onChange={(event) => void openCamera(event.target.value)}
                        >
                          <option value="" disabled>
                            Select camera
                          </option>
                          {cameraDevices.map((device, index) => (
                            <option key={device.deviceId} value={device.deviceId}>
                              {device.label || `Camera ${index + 1}`}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() => void captureCameraPhoto()}
                      className="primary-button"
                    >
                      <Camera size={16} />
                      Capture
                    </button>
                    <button type="button" onClick={closeCamera} className="pearl-button">
                      <X size={16} />
                      Close
                    </button>
                  </div>
                </div>
              )}

              {photo && (
                <div className="mt-4 flex items-center gap-4">
                  <div className="product-image-frame relative h-20 w-20 shrink-0 overflow-hidden">
                    <Image
                      unoptimized
                      fill
                      sizes="80px"
                      src={photo}
                      alt="Report photo preview"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate type-body-strong text-[#1d1d1f]">{photoLabel}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setPhoto(undefined);
                        setPhotoLabel("");
                      }}
                      className="mt-1 type-caption text-[#0066cc]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>

            <label className="field xl:col-span-2">
              <span>Time</span>
              <input
                type="datetime-local"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                required
              />
            </label>

            <div className="xl:col-span-2 rounded-[11px] border border-[#e0e0e0] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="flex items-center gap-1.5 type-body-strong text-[#1d1d1f]">
                    <MapPin size={16} className="text-[#0066cc]" />
                    Location
                  </h3>
                  <p className="mt-0.5 type-caption text-[#7a7a7a]">{locationMessage}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={locateMe} className="pearl-button">
                    Use location
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPicker((current) => !current)}
                    className="pearl-button"
                  >
                    {showPicker ? "Hide map" : "Pick on map"}
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="field">
                  <span>Latitude</span>
                  <input
                    type="number"
                    step="0.000001"
                    min="26"
                    max="27"
                    value={latitude}
                    onChange={(event) => setLatitude(Number(event.target.value))}
                    required
                  />
                </label>
                <label className="field">
                  <span>Longitude</span>
                  <input
                    type="number"
                    step="0.000001"
                    min="86"
                    max="88"
                    value={longitude}
                    onChange={(event) => setLongitude(Number(event.target.value))}
                    required
                  />
                </label>
              </div>

              {showPicker && (
                <div className="mt-4">
                  <LocationPicker
                    latitude={latitude}
                    longitude={longitude}
                    onPick={(lat, lon) => {
                      setLatitude(Number(lat.toFixed(6)));
                      setLongitude(Number(lon.toFixed(6)));
                      setLocationMessage("Map point selected.");
                    }}
                  />
                </div>
              )}
            </div>

            <p className="xl:col-span-2 type-caption text-[#7a7a7a]">
              Submitted details and photos are restricted to authorized reviewers.
            </p>

            <div className="xl:col-span-2">
              <button disabled={busy} className="primary-button w-full sm:w-auto">
                <Send size={16} />
                {busy ? "Submitting…" : "Analyze and submit"}
              </button>

              {busy && (
                <div className="mt-4" aria-live="polite">
                  <div className="flex items-center gap-2 type-caption text-[#7a7a7a]">
                    <LoaderCircle size={14} className="animate-spin text-[#0066cc]" />
                    {photo ? `Uploading · ${progress}%` : "Analyzing report"}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#f5f5f7]">
                    <div
                      className="h-full rounded-full bg-[#0066cc] transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </form>

          {questions.length > 0 && (
            <div className="mt-6 rounded-[11px] border border-[#e0e0e0] bg-[#f5f5f7] p-4">
              <h3 className="type-tagline text-[#1d1d1f]">More detail needed</h3>
              <ul className="mt-2 list-inside list-disc space-y-1 type-body text-[#333333]">
                {questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
              <label className="field mt-4">
                <span>Clarification</span>
                <textarea
                  rows={3}
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder="Add details"
                />
              </label>
              <button
                type="button"
                disabled={busy || answer.trim().length < 3}
                onClick={() => {
                  const updated = `${text}\nAdditional details: ${answer.trim()}`;
                  setText(updated);
                  setQuestions([]);
                  setAnswer("");
                  void sendReport(updated);
                }}
                className="primary-button mt-3"
              >
                <CheckCircle2 size={16} />
                Continue
              </button>
            </div>
          )}
        </section>

        <section className="utility-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="type-tagline text-[#1d1d1f]">Recent cases</h2>
            <select
              aria-label="Filter reports"
              className="min-h-11 rounded-full border border-[#e0e0e0] bg-white px-4 type-caption text-[#1d1d1f]"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">All</option>
              <option value="new">New</option>
              <option value="verified">Verified</option>
              <option value="notice drafted">Notice drafted</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="divide-y divide-[#e0e0e0]">
            {visibleCases.map((item) => (
              <a href={`/cases/${item.id}`} key={item.id} className="block py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="type-caption-strong numeric-link text-[#0066cc]">
                    {item.id}
                  </span>
                  <span className="category-pill">{item.status}</span>
                </div>
                <h3 className="mt-1.5 type-body-strong text-[#1d1d1f]">{item.title}</h3>
                <p className="mt-0.5 type-caption text-[#7a7a7a]">{item.place}</p>
              </a>
            ))}
            {visibleCases.length === 0 && (
              <p className="py-8 type-body text-[#7a7a7a]">No matching reports.</p>
            )}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
