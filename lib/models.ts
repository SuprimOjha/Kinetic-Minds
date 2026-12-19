import { z } from "zod";

export const pollutionCategories = ["air", "water", "noise", "waste", "other"] as const;
export const investigationStatuses = [
  "Submitted",
  "Under review",
  "More information needed",
  "Investigating",
  "Ready for verification",
  "Closed",
] as const;

export const reportSchema = z.object({
  title: z.string().trim().min(5).max(120),
  category: z.enum(pollutionCategories),
  description: z.string().trim().min(20).max(3000),
  latitude: z.number().min(26).max(27),
  longitude: z.number().min(86).max(88),
  observedAt: z.string().min(1),
  locationText: z.string().trim().min(2).max(160),
  language: z.enum(["English", "Nepali", "Both"]),
  contact: z.string().trim().max(160).optional(),
});

export type ReportInput = z.infer<typeof reportSchema>;

export type CommunityReport = ReportInput & {
  id: string;
  status: (typeof investigationStatuses)[number];
  createdAt: string;
  isDemo: boolean;
  notes: string[];
};

export const aiAnalysisSchema = z.object({
  pollutionCategory: z.enum(pollutionCategories),
  reportedObservations: z.array(z.string()),
  potentialEnvironmentalConcerns: z.array(z.string()),
  relevantLocationDetails: z.array(z.string()),
  missingInformation: z.array(z.string()),
  suggestedFollowUpQuestions: z.array(z.string()),
  confidence: z.enum(["low", "medium", "high"]),
  uncertainty: z.string(),
  bilingualSummary: z.object({
    english: z.string(),
    nepali: z.string(),
  }),
});

export type AiAnalysis = z.infer<typeof aiAnalysisSchema>;
