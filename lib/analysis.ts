import { aiAnalysisSchema, type AiAnalysis } from "./models";

export function parseAiAnalysis(content: string): AiAnalysis {
  const parsed = aiAnalysisSchema.safeParse(JSON.parse(content));
  if (!parsed.success) throw new Error("The analysis provider returned an invalid response.");
  return parsed.data;
}
