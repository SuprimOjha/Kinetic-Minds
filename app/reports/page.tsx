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
    canvas.toBlob((result) => result
      ? resolve(result)
      : reject(new Error("Photo compression failed. Please choose another photo.")), "image/jpeg", 0.8);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the compressed photo."));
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
  if (!context) throw new Error("This browser could not prepare the photo. Try another image.");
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
  const [locationMessage, setLocationMessage] = useState("Biratnagar demo location. Allow location access or select a point on the map.");
  const [showPicker, setShowPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [questions, setQuestions] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch("/api/cases").then(async (response) => {
      if (!response.ok) throw new Error("Could not load reports.");
      const data = await response.json() as { cases: CaseRecord[] };
      setCases(data.cases);
    }).catch(() => setError("Past reports could not load. Refresh to try again."));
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

  useEffect(() => () => {
    cameraStream.current?.getTracks().forEach((track) => track.stop());
  }, []);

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
      setError("Live camera needs a supported browser and a secure connection (HTTPS or localhost). Choose a photo instead.");
      return;
    }

    closeCamera();
    setCameraLoading(true);
    setError("");
    try {
      const stream = await mediaDevices.getUserMedia({
        audio: false,
        video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: "environment" } },
      });
      cameraStream.current = stream;
      setCameraOpen(true);
      try {
        const devices = (await mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput");
        const activeDeviceId = stream.getVideoTracks()[0]?.getSettings().deviceId;
        setCameraDevices(devices);
        setSelectedCamera(devices.some((device) => device.deviceId === activeDeviceId) ? activeDeviceId ?? "" : deviceId ?? "");
      } catch {
        setError("Camera is open, but the available camera list could not be loaded.");
      }
    } catch (reason) {
      const errorName = reason instanceof DOMException ? reason.name : "";
      if (errorName === "NotAllowedError" || errorName === "SecurityError") {
        setError("Camera access was blocked. Allow camera permission in your browser settings, or choose a photo instead.");
      } else if (errorName === "NotFoundError" || errorName === "OverconstrainedError") {
        setError("That camera is unavailable. Try another camera or choose a photo instead.");
      } else if (errorName === "NotReadableError") {
        setError("The camera is already in use by another app. Close it there and try again.");
      } else {
        setError("Could not open the camera. Check browser permissions, or choose a photo instead.");
      }
    } finally {
      setCameraLoading(false);
    }
  }

  async function captureCameraPhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setError("The camera is still starting. Wait a moment and try again.");
      return;
    }
    try {
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("This browser could not prepare the camera photo.");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const compressed = await canvasToJpeg(canvas);
      setPhoto(await blobToDataUrl(compressed));
      setPhotoLabel("Camera capture");
      closeCamera();
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The camera photo could not be prepared.");
    }
  }

  function locateMe() {
    if (!navigator.geolocation) {
      setLocationMessage("Location is not supported by this browser. Pick a point on the map or enter coordinates.");
      setShowPicker(true);
      return;
    }
    setLocationMessage("Requesting location permission…");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setLocationMessage("Location set from your device. Check that the pin is accurate.");
      },
      (reason) => {
        setLocationMessage(reason.code === reason.PERMISSION_DENIED
          ? "Location permission was not granted. You can pick a point on the map or enter coordinates."
          : "Could not determine location. Pick a point on the map or enter coordinates.");
        setShowPicker(true);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  function dictate() {
    const SpeechRecognition = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice dictation is not supported in this browser. You can type your report instead.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language === "Nepali" ? "ne-NP" : "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" ");
      setText((current) => `${current}${current ? " " : ""}${transcript}`);
    };
    recognition.onerror = () => setError("Voice input did not work. Please type your report.");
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
      const result = await new Promise<{ statusCode: number; data: {
        status?: string;
        case?: Pick<CaseRecord, "id">;
        questions?: string[];
        error?: string;
      } }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", "/api/analyze");
        request.setRequestHeader("Content-Type", "application/json");
        request.timeout = 45_000;
        request.upload.onprogress = (event) => {
          if (event.lengthComputable) setProgress(10 + Math.round((event.loaded / event.total) * 70));
        };
        request.onload = () => {
          try {
            resolve({
              statusCode: request.status,
              data: JSON.parse(request.responseText) as { status?: string; case?: Pick<CaseRecord, "id">; questions?: string[]; error?: string },
            });
          } catch {
            reject(new Error("The server returned an unreadable response. Please retry."));
          }
        };
        request.onerror = () => reject(new Error("Network error while uploading. Your report was not submitted."));
        request.ontimeout = () => reject(new Error("The request took too long. Check your connection and try again."));
        request.send(payload);
      });
      setProgress(90);
      const { data } = result;
      if (result.statusCode < 200 || result.statusCode >= 300) throw new Error(data.error ?? "Could not submit report. Please try again.");
      if (data.status === "follow_up") {
        setQuestions(data.questions ?? ["Please add more detail about your observation."]);
        setProgress(100);
      } else if (data.case) {
        router.push(`/cases/${data.case.id}`);
      } else {
        throw new Error("The server returned an unexpected response. Please retry.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "A network error occurred. Your report was not submitted.");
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
    <PageShell title="Report an observation" subtitle="Share what you noticed; the system will not identify a guilty source">
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="panel">
          <div className="mb-5">
            <h2 className="type-tagline text-slate-900">Community report</h2>
            <p className="mt-1 type-body text-slate-500">Share what you observed, when, and where. Only send a photo if it is safe.</p>
          </div>
          {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 type-body text-red-700">{error}</div>}
          <form onSubmit={handleSubmit} className="form-grid">
            <div aria-hidden="true" className="absolute -left-[10000px] h-0 w-0 overflow-hidden"><label>Leave this field empty<input tabIndex={-1} autoComplete="off" name="website" value={website} onChange={(event) => setWebsite(event.target.value)} /></label></div>
            <label className="field xl:col-span-2">
              <span>Observation (English or Nepali)</span>
              <textarea value={text} onChange={(event) => setText(event.target.value)} minLength={4} maxLength={4000} required rows={5} placeholder="Example: I noticed dark smoke near my neighborhood around 8 am. / बिहान करिब ८ बजे कालो धुवाँ देखेँ।" />
            </label>
            <div className="xl:col-span-2 flex flex-wrap items-center gap-2">
              <label className="field min-w-36 flex-1"><span>Report language</span><select value={language} onChange={(event) => setLanguage(event.target.value as typeof language)}><option>Both</option><option>English</option><option>Nepali</option></select></label>
              <button type="button" onClick={dictate} className="secondary-button min-h-11 self-end"><Mic size={17} />Dictate</button>
            </div>
            <div className="xl:col-span-2 rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h3 className="type-body-strong text-slate-800">Photo evidence</h3><p className="mt-1 type-caption text-slate-500">Optional. Resized to JPEG, max 1280 px before upload.</p></div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={cameraLoading} onClick={() => void openCamera()} className="secondary-button min-h-11"><Camera size={17} />{cameraLoading ? "Opening camera…" : cameraOpen ? "Restart camera" : photo ? "Retake photo" : "Open camera"}</button>
                  <button type="button" onClick={() => { closeCamera(); fileInput.current?.click(); }} className="secondary-button min-h-11">{photo ? "Choose another photo" : "Choose photo"}</button>
                </div>
              </div>
              <input ref={fileInput} className="sr-only" type="file" accept="image/*" capture="environment" onChange={(event) => void pickPhoto(event.target.files?.[0])} />
              {cameraOpen && <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <video ref={videoRef} autoPlay playsInline muted aria-label="Live camera preview" className="max-h-80 w-full rounded-lg bg-slate-950 object-contain" />
                <p className="mt-2 type-caption text-slate-600">Live preview · no audio is recorded. Phone rear camera is preferred when available.</p>
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  {cameraDevices.length > 1 && <label className="field min-w-48 flex-1"><span>Camera device</span><select value={selectedCamera} onChange={(event) => void openCamera(event.target.value)}><option value="" disabled>Select a camera</option>{cameraDevices.map((device, index) => <option key={device.deviceId} value={device.deviceId}>{device.label || `Camera ${index + 1}`}</option>)}</select></label>}
                  <button type="button" onClick={() => void captureCameraPhoto()} className="primary-button min-h-11"><Camera size={17} />Take photo</button>
                  <button type="button" onClick={closeCamera} className="secondary-button min-h-11"><X size={17} />Close camera</button>
                </div>
              </div>}
              {photo && <div className="mt-3 flex items-center gap-3"><div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200"><Image unoptimized fill sizes="80px" src={photo} alt="Compressed report preview" className="object-cover" /></div><div className="min-w-0"><p className="truncate type-body-strong text-slate-700">{photoLabel}</p><p className="type-caption text-emerald-700">Compressed and ready to submit</p><button type="button" onClick={() => { setPhoto(undefined); setPhotoLabel(""); }} className="mt-1 min-h-11 type-caption text-red-700">Remove photo</button></div></div>}
            </div>
            <label className="field xl:col-span-2"><span>Observation time</span><input type="datetime-local" value={time} onChange={(event) => setTime(event.target.value)} required /></label>
            <div className="xl:col-span-2 rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><h3 className="flex items-center gap-2 type-body-strong text-slate-800"><MapPin size={16} className="text-emerald-700" />Location</h3><p className="mt-1 type-caption text-slate-500">{locationMessage}</p></div>
                <div className="flex flex-wrap gap-2"><button type="button" onClick={locateMe} className="secondary-button min-h-11">Use my location</button><button type="button" onClick={() => setShowPicker((current) => !current)} className="secondary-button min-h-11">{showPicker ? "Hide map" : "Pick on map"}</button></div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="field"><span>Latitude</span><input type="number" step="0.000001" min="26" max="27" value={latitude} onChange={(event) => setLatitude(Number(event.target.value))} required /></label>
                <label className="field"><span>Longitude</span><input type="number" step="0.000001" min="86" max="88" value={longitude} onChange={(event) => setLongitude(Number(event.target.value))} required /></label>
              </div>
              {showPicker && <div className="mt-3"><LocationPicker latitude={latitude} longitude={longitude} onPick={(lat, lon) => { setLatitude(Number(lat.toFixed(6))); setLongitude(Number(lon.toFixed(6))); setLocationMessage("Map point selected. Coordinates are approximate; please confirm."); }} /><p className="mt-2 type-caption text-slate-500">Tap the map to set the report location. Map tiles © OpenStreetMap.</p></div>}
            </div>
            <div className="xl:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-3 type-caption text-slate-600">Privacy: your original report details and photo are restricted to authorized reviewers. Public tracking uses an approximate location. Avoid including names or other private personal details in your description.</div>
            <div className="xl:col-span-2">
              <button disabled={busy} className="primary-button min-h-11 w-full justify-center sm:w-auto"><Send size={17} />{busy ? "Preparing your report…" : "Analyze and submit"}</button>
              {busy && <div className="mt-3" aria-live="polite"><div className="flex items-center gap-2 type-caption text-slate-500"><LoaderCircle size={14} className="animate-spin" />{photo ? `Uploading compressed photo and report · ${progress}%` : "Sending report for analysis"}</div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${progress}%` }} /></div></div>}
            </div>
          </form>

          {questions.length > 0 && <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <h3 className="type-tagline text-amber-900">A little more information would help</h3>
            <ul className="mt-2 list-inside list-disc space-y-1 type-body text-amber-900">{questions.map((question) => <li key={question}>{question}</li>)}</ul>
            <label className="field mt-4"><span>Your clarification</span><textarea rows={3} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Add details, then continue." /></label>
            <button type="button" disabled={busy || answer.trim().length < 3} onClick={() => { setText((current) => `${current}\nAdditional details: ${answer.trim()}`); setQuestions([]); setAnswer(""); void sendReport(`${text}\nAdditional details: ${answer.trim()}`); }} className="primary-button mt-3 min-h-11"><CheckCircle2 size={17} />Continue analysis</button>
          </div>}
        </section>

        <section className="panel">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="type-tagline text-slate-900">Past reports</h2><p className="mt-1 type-caption text-slate-500">Demo entries are clearly identified.</p></div>
            <select aria-label="Filter reports" className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 type-caption" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All statuses</option><option value="new">New</option><option value="verified">Verified</option><option value="notice drafted">Notice drafted</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select>
          </div>
          <div className="divide-y divide-slate-100">
            {visibleCases.map((item) => <a href={`/cases/${item.id}`} key={item.id} className="block rounded-lg py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700">
              <div className="flex flex-wrap items-center gap-2"><span className="type-caption-strong text-emerald-700">{item.id}</span>{item.isDemo && <span className="demo-badge">DEMO DATA</span>}<span className="category-pill">{item.extraction.source_category.replaceAll("_", " ")}</span></div>
              <h3 className="mt-2 type-body-strong text-slate-900">{item.title}</h3>
              <p className="mt-1 type-caption text-slate-500">{item.place} · {item.status}</p>
            </a>)}
            {visibleCases.length === 0 && <p className="py-6 type-body text-slate-500">No reports match this filter.</p>}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
