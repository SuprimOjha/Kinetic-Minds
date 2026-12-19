import { NextRequest } from "next/server";
import OpenAI from "openai";
import { aiAnalysisSchema, reportSchema } from "@/lib/models";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const report = reportSchema.safeParse(body);
  if (!report.success) {
    return Response.json(
      { error: "Invalid report data.", details: report.error.flatten() },
      { status: 400 },
    );
  }

  const apiKey = process.env.ZAI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Z.ai analysis is not configured. Set ZAI_API_KEY on the server." },
      { status: 503 },
    );
  }

  try {
    const client = new OpenAI({
      apiKey,
      baseURL: process.env.ZAI_BASE_URL ?? "https://api.z.ai/api/paas/v4",
    });
    const completion = await client.chat.completions.create({
      model: process.env.ZAI_MODEL ?? "glm-4.5-flash",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You analyze community environmental reports. Return only JSON matching the requested schema. Separate facts, observations, and speculation. Never invent measurements, coordinates, citations, or responsibility. Identify uncertainty and missing information. If unsure, say low confidence.",
        },
        {
          role: "user",
          content: JSON.stringify({
            report: report.data,
            requiredSchema: {
              pollutionCategory: "air|water|noise|waste|other",
              reportedObservations: "array",
              potentialEnvironmentalConcerns: "array",
              relevantLocationDetails: "array",
              missingInformation: "array",
              suggestedFollowUpQuestions: "array",
              confidence: "low|medium|high",
              uncertainty: "string",
              bilingualSummary: { english: "string", nepali: "string" },
            },
          }),
        },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("The analysis provider returned no content.");
    const parsed = aiAnalysisSchema.safeParse(JSON.parse(content));
    if (!parsed.success) throw new Error("The analysis provider returned an invalid response.");
    return Response.json({ analysis: parsed.data });
  } catch (error) {
    console.error("Z.ai analysis failed", error);
    return Response.json(
      { error: "Analysis could not be completed. The report was not altered or submitted as verified." },
      { status: 502 },
    );
  }
}
