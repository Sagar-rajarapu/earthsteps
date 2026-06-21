import { z } from "zod";

const ActivitySchema = z.object({
  category: z.string(),
  subtype: z.string().nullable().optional(),
  value: z.number(),
  unit: z.string(),
  co2_emission: z.number(),
  occurred_at: z.string(),
});

const InputSchema = z.object({
  activities: z.array(ActivitySchema).max(500),
});

export async function generateCoachInsights(input: any) {
  const payload = input && "data" in input ? input.data : input;
  const parsed = InputSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid input data");
  }
  const { activities } = parsed.data;

  const geminiKey = import.meta.env.VITE_GEMINI_API_KEY || "";
  const openaiKey = import.meta.env.VITE_OPENAI_API_KEY || "";
  const apiKey = geminiKey || openaiKey;

  console.log("[AI Coach] Loaded Gemini Key:", geminiKey ? "Present (length: " + geminiKey.length + ")" : "NOT PRESENT");
  console.log("[AI Coach] Loaded OpenAI Key:", openaiKey ? "Present" : "NOT PRESENT");

  if (!apiKey) {
    throw new Error("AI service is not configured. Please set VITE_GEMINI_API_KEY or VITE_OPENAI_API_KEY in your environment variables.");
  }

  const isGemini = !!geminiKey;

  const totals = activities.reduce<Record<string, number>>((acc, a) => {
    acc[a.category] = (acc[a.category] ?? 0) + Number(a.co2_emission);
    return acc;
  }, {});
  const totalKg = Object.values(totals).reduce((s, v) => s + v, 0);

  const summary = `User logged ${activities.length} activities totalling ${totalKg.toFixed(1)} kg CO2e over the period.
Breakdown by category (kg CO2e): ${JSON.stringify(totals)}.
Recent entries: ${JSON.stringify(activities.slice(0, 20))}`;

  const systemPrompt = `You are EarthSteps, a warm, expert AI sustainability coach.
Given a user's carbon activity data, produce:
1. A 2-3 sentence empathetic summary of their footprint.
2. Exactly 4 personalized, specific, actionable recommendations. Each must include an estimated weekly CO2 saving in kg.
3. One weekly eco-challenge.

Respond in strict JSON with this shape:
{
  "summary": string,
  "recommendations": [{ "title": string, "action": string, "estimated_kg_saving_per_week": number }],
  "weekly_challenge": { "title": string, "description": string }
}
No markdown, no extra text — JSON only.`;

  if (isGemini) {
    const models = ["gemini-2.5-flash", "gemini-1.5-flash"];
    let lastError: Error | null = null;

    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `${systemPrompt}\n\nUser Data:\n${summary}`
                  }
                ]
              }
            ],
            generationConfig: {
              responseMimeType: "application/json"
            }
          }),
        });

        if (res.status === 429) {
          throw new Error("AI rate limit reached — please try again in a moment.");
        }
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`AI request failed with status: ${res.status}. Details: ${errText}`);
        }

        const json = await res.json();
        const content = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
        try {
          return JSON.parse(content) as {
            summary: string;
            recommendations: { title: string; action: string; estimated_kg_saving_per_week: number }[];
            weekly_challenge: { title: string; description: string };
          };
        } catch {
          throw new Error("AI returned malformed JSON");
        }
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        console.warn(`Failed with model ${model}, trying fallback...`, err);
      }
    }
    throw lastError || new Error("Failed to generate insights from Gemini");
  } else {
    const url = "https://api.openai.com/v1/chat/completions";
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: summary },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (res.status === 429)
      throw new Error("AI rate limit reached — please try again in a moment.");
    if (!res.ok) throw new Error(`AI request failed with status: ${res.status}`);

    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content ?? "{}";
    try {
      return JSON.parse(content) as {
        summary: string;
        recommendations: { title: string; action: string; estimated_kg_saving_per_week: number }[];
        weekly_challenge: { title: string; description: string };
      };
    } catch {
      throw new Error("AI returned malformed JSON");
    }
  }
}

