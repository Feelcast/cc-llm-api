import express from "express";

const app = express();
app.use(express.json());

// Quick check to confirm the server is awake
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "CC: Tweaked LLM API is running" });
});

app.post("/ask", async (req, res) => {
  console.log("Hit /ask", req.body);
  const auth = req.headers["x-api-key"];
  if (!process.env.MC_SECRET || auth !== process.env.MC_SECRET) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { prompt, context } = req.body || {};
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Missing 'prompt' string" });
  }

  const systemMsg = `
You are a Minecraft base controller running on a CC: Tweaked computer.
You control these actions:
- "sand_farm": params { "state": "on" | "off" } (toggles the Create sand farm via redstone)
- "check_vault": params { "item": "minecraft:sand" | "minecraft:iron_ingot" } (reads vault count)
- "none": params {} (just chatting, no action needed)

Always respond with ONLY a valid JSON object matching this exact schema:
{
  "reply": "Short plain-text confirmation under 200 chars",
  "action": "sand_farm" | "check_vault" | "none",
  "params": {}
}
`;

  try {
    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

const llmRes = await fetch(url, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-goog-api-key": process.env.LLM_API_KEY, // or process.env.LLM_API_KEY
  },
  body: JSON.stringify({
    systemInstruction: {
      parts: [{ text: systemMsg }],
    },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: context
              ? `Context:\n${JSON.stringify(context)}\n\nCommand: ${prompt}`
              : prompt,
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      maxOutputTokens: 150,
    },
  }),
});

if (!llmRes.ok) {
  const errText = await llmRes.text();
  console.log("Gemini error:", errText);
  return res.status(502).json({ error: "LLM upstream error", detail: errText });
}

const data = await llmRes.json();
const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
const parsed = JSON.parse(rawText);
return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: "Server error", detail: err.message });
  }
});

// Render injects process.env.PORT automatically
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server listening on port ${PORT}`);
});
