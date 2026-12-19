import OpenAI from "openai";
import { z } from "zod";
import { extractionSchema, type Extraction } from "@/lib/models";
import { makeFallbackExtraction } from "@/lib/repository";
import type { ReportInput } from "@/lib/models";

const noticeSchema = z.object({ nepali: z.string().min(20), english: z.string().min(20) });
export type NoticeText = z.infer<typeof noticeSchema>;

const baseURL = process.env.ZAI_BASE_URL?.trim() || "https://api.z.ai/api/paas/v4";
const textModel = process.env.ZAI_TEXT_MODEL?.trim() || "glm-5.4";
const visionModel = process.env.ZAI_VISION_MODEL?.trim() || "glm-5.3-flash";
const fixturesOnly = process.env.USE_FIXTURES === "true";

function getClient(): OpenAI | null {
  const apiKey = process.env.ZAI_API_KEY?.trim();
  return apiKey && !fixturesOnly ? new OpenAI({ apiKey, baseURL, timeout: 18_000, maxRetries: 0 }) : null;
}

function responseText(content: string | null): string {
  if (!content) throw new Error("Z.ai returned an empty response.");
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced?.[1] ?? content).trim();
}

async function requestJson<T>(
  system: string,
  userContent: string | OpenAI.Chat.Completions.ChatCompletionContentPart[],
  schema: z.ZodType<T>,
  model: string,
): Promise<T> {
  const client = getClient();
  if (!client) throw new Error("Z.ai is not configured.");
  let correction = "";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `${system}\nReturn only a JSON object. ${correction}` },
        { role: "user", content: userContent },
      ],
    }, { signal: AbortSignal.timeout(18_000) });
    const text = responseText(completion.choices[0]?.message?.content ?? null);
    try {
      const json: unknown = JSON.parse(text);
      const parsed = schema.safeParse(json);
      if (parsed.success) return parsed.data;
      correction = `The previous JSON did not match the schema. Correct these issues and return valid JSON: ${parsed.error.issues.map((issue) => issue.message).join("; ")}`;
    } catch (error) {
      if (error instanceof SyntaxError) correction = "The previous response was invalid JSON. Return a valid JSON object.";
      else throw error;
    }
  }
  throw new Error("Z.ai returned invalid structured output after one retry.");
}

const extractionInstructions = `Analyze the resident's environmental observation and optional photo. Extract only visible or explicitly reported details. Never infer a named responsible facility, measurements, or certainty from appearance. Required JSON keys: time, place, symptoms (string array), plume_color (string or null), plume_height_estimate (string or null), source_category (smoke|dust|odour|water_discolouration|dumping_burning|unclear), missing_fields (string array), confidence (number 0..1), language (English|Nepali|Both).`;

export async function analyzeImage(
  imageDataUrl: string | undefined,
  text: string,
  context: Omit<ReportInput, "text" | "imageDataUrl">,
): Promise<{ extraction: Extraction; simulated: boolean }> {
  const input: ReportInput = { ...context, text, imageDataUrl };
  const client = getClient();
  if (!client) return { extraction: makeFallbackExtraction(input), simulated: true };
  const content: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [];
  if (imageDataUrl) content.push({ type: "image_url", image_url: { url: imageDataUrl } });
  content.push({
    type: "text",
    text: `${extractionInstructions}\nResident message: ${input.text}\nUser-provided time: ${input.time}\nUser-provided coordinates: ${input.latitude}, ${input.longitude}.`,
  });
  const extraction = await requestJson(extractionInstructions, content, extractionSchema, visionModel);
  return { extraction, simulated: false };
}

export async function draftText(prompt: string): Promise<{ value: NoticeText; simulated: boolean }> {
  const system = "Draft a neutral, respectful environmental review notice in Nepali and English. Use only facts supplied in the prompt. Never accuse or state guilt. Ask the authority to review and, where appropriate, inspect or test. Return JSON with string fields nepali and english.";
  const schema = noticeSchema;
  const client = getClient();
  if (!client) {
    return {
      value: {
        nepali: "श्रीमान् सम्बन्धित अधिकारीज्यू, यस निवेदनसँग संलग्न समुदायको वातावरणीय अवलोकनलाई समीक्षा गरिदिनुहुन अनुरोध गर्दछौँ। उपलब्ध विवरण अप्रमाणित छन् र कुनै व्यक्ति वा उद्योगमाथि निष्कर्ष जनाउँदैनन्। आवश्यक ठानेमा स्थलगत निरीक्षण वा परीक्षण गरी उपयुक्त कदमबारे जानकारी दिनुहुन अनुरोध छ।",
        english: "To the concerned authority, please review the attached community environmental observation. The information is unverified and does not make a finding about any person or industry. If appropriate, please consider an inspection or testing and advise on next steps.",
      },
      simulated: true,
    };
  }
  try {
    const value = await requestJson(system, prompt, schema, textModel);
    return { value, simulated: false };
  } catch (error) {
    console.error("Z.ai notice draft failed; using labelled notice fixture", error);
    return {
      value: {
        nepali: "श्रीमान् सम्बन्धित अधिकारीज्यू, यस निवेदनसँग संलग्न समुदायको वातावरणीय अवलोकनलाई समीक्षा गरिदिनुहुन अनुरोध गर्दछौँ। उपलब्ध विवरण अप्रमाणित छन् र कुनै व्यक्ति वा उद्योगमाथि निष्कर्ष जनाउँदैनन्। आवश्यक ठानेमा स्थलगत निरीक्षण वा परीक्षण गरी उपयुक्त कदमबारे जानकारी दिनुहुन अनुरोध छ।",
        english: "To the concerned authority, please review the attached community environmental observation. The information is unverified and does not make a finding about any person or industry. If appropriate, please consider an inspection or testing and advise on next steps.",
      },
      simulated: true,
    };
  }
}

export async function summarizeEvidence(prompt: string): Promise<{ summary: string; simulated: boolean }> {
  const schema = z.object({ summary: z.string().min(20).max(900) });
  const client = getClient();
  if (!client) {
    return {
      summary: "SIMULATED: The resident reported an environmental observation. Weather and geographic context are model-based and uncertain; candidate zones are not findings. Independent review and corroborating evidence are required.",
      simulated: true,
    };
  }
  const value = await requestJson(
    "Write a concise neutral evidence summary using only provided report, extracted observations, weather and geographic data. Clearly distinguish reported facts from modeled context. Never claim a source is responsible or add facts. Return JSON with one string field summary.",
    prompt,
    schema,
    textModel,
  );
  return { summary: value.summary, simulated: false };
}

export function isZaiConfigured(): boolean {
  return Boolean(getClient());
}
