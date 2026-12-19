import { z } from "zod";

export const pollutionCategories = ["smoke", "dust", "odour", "water_discolouration", "dumping_burning", "unclear"] as const;
export const investigationStatuses = ["new", "verified", "notice drafted", "approved", "rejected"] as const;

export const reportInputSchema = z.object({
  text: z.string().trim().min(4).max(4000),
  latitude: z.number().min(26).max(27),
  longitude: z.number().min(86).max(88),
  time: z.string().min(1).max(80),
  language: z.enum(["English", "Nepali", "Both"]).default("Both"),
  imageDataUrl: z.string().max(7_500_000).optional(),
  website: z.string().max(200).optional(),
});

export const extractionSchema = z.object({
  time: z.string(),
  place: z.string(),
  symptoms: z.array(z.string()),
  plume_color: z.string().nullable(),
  plume_height_estimate: z.string().nullable(),
  source_category: z.enum(pollutionCategories),
  missing_fields: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  language: z.enum(["English", "Nepali", "Both"]),
});

export const verificationInputSchema = z.object({
  note: z.string().trim().min(3).max(1200),
  checklist: z.array(z.object({
    item: z.string().trim().min(1).max(160),
    checked: z.boolean(),
  })).length(4),
});

export type Extraction = z.infer<typeof extractionSchema>;
export type ReportInput = z.infer<typeof reportInputSchema>;

export type Candidate = {
  industryId: string;
  name: string;
  latitude: number;
  longitude: number;
  bearingDeg: number;
  distanceKm: number;
  probability: number;
};

export type WeatherPoint = {
  windSpeedKmh?: number;
  windDirectionDeg?: number;
  temperatureC?: number;
  humidityPct?: number;
  precipitationMm?: number;
  observedAt: string;
  source: string;
  simulated: boolean;
};

export type FirmsDetection = {
  latitude: number;
  longitude: number;
  acquiredAt: string;
  confidence: string;
  satellite: string;
  distanceKm: number;
  fireRadiativePower?: number;
};

export type FirmsSummary = {
  status: "detections" | "no_detections" | "not_configured" | "unavailable";
  detections: FirmsDetection[];
  checkedAt: string;
};

export type WeatherContext = {
  forecast: WeatherPoint | null;
  nasaPower: WeatherPoint | null;
  firms?: FirmsSummary;
  simulated: boolean;
  lowConfidence: boolean;
  windUsed: "Open-Meteo" | "SIMULATED" | "unavailable";
};

export type Authority = {
  id: string;
  name: string;
  municipality: string;
  latitude: number;
  longitude: number;
  scope: string;
  isDemo?: boolean;
};

export type ClusterSummary = {
  count: number;
  windowHours: number;
  isHotspot: boolean;
  nearbyReportIds: string[];
  simulated: boolean;
};

export type Verification = { item: string; checked: boolean; note?: string };
export type Notice = {
  nepali: string;
  english: string;
  status: "draft" | "approved";
  approver?: string;
  approvedAt?: string;
};

export type CaseRecord = ReportInput & {
  id: string;
  imageCloudinaryPublicId?: string;
  imageCloudinaryFormat?: "jpg" | "png" | "webp";
  title: string;
  place: string;
  status: (typeof investigationStatuses)[number];
  createdAt: string;
  isDemo: boolean;
  extraction: Extraction;
  extractionSimulated: boolean;
  evidenceSummary: string;
  evidenceSummarySimulated: boolean;
  weather: WeatherContext;
  candidates: Candidate[];
  candidateConfidence: "low" | "medium" | "high";
  authority: Authority | null;
  cluster: ClusterSummary;
  verification: Verification[];
  verificationNote?: string;
  notice?: Notice;
  timeline: { status: string; at: string; note: string }[];
};
