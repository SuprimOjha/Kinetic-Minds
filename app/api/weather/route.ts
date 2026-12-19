import { z } from "zod";
import { getWeatherContext } from "@/lib/weather";

const querySchema = z.object({
  lat: z.coerce.number().min(26).max(27),
  lon: z.coerce.number().min(86).max(88),
  time: z.string().optional(),
});

export async function GET(request: Request) {
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return Response.json({ error: "Provide coordinates within the Sunsari-Morang demo area." }, { status: 400 });
  try {
    const data = await getWeatherContext(
      parsed.data.lat,
      parsed.data.lon,
      parsed.data.time ?? new Date().toISOString(),
    );
    return Response.json(data);
  } catch (error) {
    console.error("Weather context failed", error);
    return Response.json({ error: "Weather context is unavailable." }, { status: 502 });
  }
}
