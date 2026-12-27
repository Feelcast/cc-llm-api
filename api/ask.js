export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Simple auth so random callers can't drain your LLM quota
  const auth = req.headers["x-api-key"];
  if (!process.env.MC_SECRET || auth !== process.env.MC_SECRET) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { prompt, context } = req.body || {};
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Missing 'prompt' string" });
  }

  const systemMsg =
    "You are an assistant inside a Minecraft CC: Tweaked computer. " +
    "Reply in plain text (no markdown), concise enough to fit a 51x19 terminal (under 300 chars).";

  try {
    const llmRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        max_tokens: 120,
        messages: [
          { role: "system", role: "system", content: systemMsg },
          {
            role: "user",
            content: context
              ? `Context:\n${JSON.stringify(context)}\n\nQuestion: ${prompt}`
              : prompt,
          },
        ],
      }),
    });

    if (!llmRes.ok) {
      const errText = await llmRes.text();
      return res.status(502).json({ error: "LLM upstream error", detail: errText });
    }

    const data = await llmRes.json();
    const reply = data.choices?.[0]?.message?.content?.trim() || "No response";

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: "Server error", detail: err.message });
  }
}
