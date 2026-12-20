"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Camera, CheckCircle2, LoaderCircle, MapPin, Mic, Send, X } from "@/components/icons";
import PageShell from "@/components/PageShell";
import { useUiLanguage } from "@/lib/i18n";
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

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) =>
        result
          ? resolve(result)
          : reject(new Error("Photo compression failed. Please choose another photo.")),
      "image/jpeg",
      quality,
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

// Evidence photos are reviewed by officers and fed to the plume analysis, so
// they are captured at up to 2560px with high-quality downsampling. The
// encoder only steps down when the encoded data URL would exceed the
// serverless request budget (Netlify rejects request bodies above ~6MB), so
// every submission keeps the sharpest image the network can carry. The
// previous 1280px cap was what made uploaded photos look unclear.
const photoMaxEdge = 2560;
const photoMinEdge = 720;
const photoTargetChars = 5_000_000;
const photoQualityLadder = [0.85, 0.78, 0.7, 0.6];

function drawScaled(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the photo.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function encodePhoto(source: CanvasImageSource, sourceWidth: number, sourceHeight: number): Promise<string> {
  const longestEdge = Math.max(sourceWidth, sourceHeight);
  if (!longestEdge) throw new Error("The photo could not be read.");
  let edge = Math.min(photoMaxEdge, longestEdge);
  for (;;) {
    const scale = edge / longestEdge;
    const canvas = drawScaled(source, sourceWidth * scale, sourceHeight * scale);
    for (const quality of photoQualityLadder) {
      const dataUrl = await blobToDataUrl(await canvasToJpeg(canvas, quality));
      if (dataUrl.length <= photoTargetChars) return dataUrl;
    }
    if (edge <= photoMinEdge) {
      // Guaranteed exit for pathological inputs: encode the smallest canvas.
      return blobToDataUrl(await canvasToJpeg(canvas, photoQualityLadder[photoQualityLadder.length - 1]));
    }
    edge = Math.max(photoMinEdge, Math.round(edge * 0.75));
  }
}

async function compressPhoto(file: Blob): Promise<string> {
  // "from-image" honours the EXIF rotation embedded by phone cameras so
  // portrait evidence photos are never stored sideways or upside down.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    return await encodePhoto(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

const maxDetailLength = 4000;

export default function ReportsPage() {
  const router = useRouter();
  const { t } = useUiLanguage();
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
      setPhoto(await encodePhoto(video, video.videoWidth, video.videoHeight));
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
  const statusFilters = [
    { value: "all", label: t("report_filter_all") },
    { value: "new", label: t("status_new") },
    { value: "verified", label: t("status_verified") },
    { value: "notice drafted", label: t("status_notice_drafted") },
    { value: "approved", label: t("status_approved") },
    { value: "rejected", label: t("status_rejected") },
  ];

  return (
    <PageShell
      title={t("report_title")}
      subtitle={t("report_subtitle")}
    >
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="utility-card">
          <h2 className="type-tagline">{t("report_observation")}</h2>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-danger/30 bg-danger-soft p-3 type-body text-danger"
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
              <span>{t("report_details_label")}</span>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value.slice(0, maxDetailLength))}
                minLength={4}
                maxLength={maxDetailLength}
                required
                rows={4}
                placeholder={t("report_details_placeholder")}
              />
              <span className="text-right type-fine-print">
                {text.length}/{maxDetailLength} {t("report_char_count")}
              </span>
            </label>

            <div className="xl:col-span-2 flex flex-wrap items-center gap-3">
              <label className="field min-w-36 flex-1">
                <span>{t("report_language_label")}</span>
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
                {t("report_dictate")}
              </button>
            </div>

            <div className="xl:col-span-2 rounded-xl border border-hairline p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="type-body-strong">{t("report_photo_title")}</h3>
                  <p className="mt-0.5 type-caption">{t("report_photo_optional")}</p>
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
                      ? t("report_camera_opening")
                      : cameraOpen
                        ? t("report_camera_restart")
                        : photo
                          ? t("report_camera_retake")
                          : t("report_camera")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeCamera();
                      fileInput.current?.click();
                    }}
                    className="pearl-button"
                  >
                    {photo ? t("report_change_photo") : t("report_choose_file")}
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
                <div className="mt-4 rounded-xl bg-canvas p-3">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    aria-label="Live camera preview"
                    className="max-h-80 w-full rounded-lg bg-black object-contain"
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
                      {t("report_capture")}
                    </button>
                    <button type="button" onClick={closeCamera} className="pearl-button">
                      <X size={16} />
                      {t("report_close")}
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
                    <p className="truncate type-body-strong">{photoLabel}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setPhoto(undefined);
                        setPhotoLabel("");
                      }}
                      className="mt-1 type-caption text-primary"
                    >
                      {t("report_remove")}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <label className="field xl:col-span-2">
              <span>{t("report_time_label")}</span>
              <input
                type="datetime-local"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                required
              />
            </label>

            <div className="xl:col-span-2 rounded-xl border border-hairline p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="flex items-center gap-1.5 type-body-strong">
                    <MapPin size={16} className="text-primary" />
                    {t("report_location_title")}
                  </h3>
                  <p className="mt-0.5 type-caption">{locationMessage}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={locateMe} className="pearl-button">
                    {t("report_use_location")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPicker((current) => !current)}
                    className="pearl-button"
                  >
                    {showPicker ? t("report_hide_map") : t("report_pick_map")}
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="field">
                  <span>{t("report_latitude")}</span>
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
                  <span>{t("report_longitude")}</span>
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

            <p className="xl:col-span-2 type-caption">
              {t("report_privacy_note")}
            </p>

            <div className="xl:col-span-2">
              <button disabled={busy} className="primary-button w-full sm:w-auto">
                <Send size={16} />
                {busy ? t("report_submitting") : t("report_analyze")}
              </button>

              {busy && (
                <div className="mt-4" aria-live="polite">
                  <div className="flex items-center gap-2 type-caption">
                    <LoaderCircle size={14} className="animate-spin text-primary" />
                    {photo ? `${t("report_uploading")} · ${progress}%` : t("report_submitting")}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-canvas">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </form>

          {questions.length > 0 && (
            <div className="mt-6 rounded-xl border border-hairline bg-canvas p-4">
              <h3 className="type-tagline">{t("report_followup_title")}</h3>
              <ul className="mt-2 list-inside list-disc space-y-1 type-body">
                {questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
              <label className="field mt-4">
                <span>{t("report_clarification")}</span>
                <textarea
                  rows={3}
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder={t("report_clarification_placeholder")}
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
                {t("report_continue")}
              </button>
            </div>
          )}
        </section>

        <section className="utility-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="type-tagline">{t("report_recent")}</h2>
            <select
              aria-label="Filter reports"
              className="min-h-11 rounded-full border border-hairline bg-surface px-4 type-caption"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              {statusFilters.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-hairline">
            {visibleCases.map((item) => (
              <a href={`/cases/${item.id}`} key={item.id} className="block py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="type-caption-strong numeric-link text-primary">
                    {item.id}
                  </span>
                  <span className="category-pill">{item.status}</span>
                </div>
                <h3 className="mt-1.5 type-body-strong">{item.title}</h3>
                <p className="mt-0.5 type-caption">{item.place}</p>
              </a>
            ))}
            {visibleCases.length === 0 && (
              <p className="py-8 type-body text-muted">{t("report_recent_empty")}</p>
            )}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
