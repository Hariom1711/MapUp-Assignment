import express from "express";
import cors from "cors";
import { config as dotenvConfig } from "dotenv";
import fetch from "node-fetch";

dotenvConfig();

const app = express();
app.use(cors());
app.use(express.json());

app.post("/ai/insights", async (req, res) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      console.error("❌ GROQ_API_KEY missing");
      return res.status(500).json({ error: "API key missing" });
    }

    const body = req.body;

    console.log("📊 AI INPUT RECEIVED");

    const prompt = `
You are a senior EV data analyst.

Analyze the EV dataset summary and provide:
- Key insights
- Data quality issues
- Recommendations

Use ONLY the provided data.

DATA:
${JSON.stringify(body, null, 2)}
`;

    const groqRes = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.3,
        }),
      },
    );

    const groqData = (await groqRes.json()) as {
      choices: Array<{ message: { content: string } }>;
    };

    if (!groqData.choices) {
      console.error("❌ GROQ ERROR RESPONSE:", groqData);
      return res.status(500).json({ error: "Groq API failed" });
    }

    res.json({
      insight: groqData.choices[0].message.content,
    });
  } catch (err) {
    console.error("🔥 SERVER ERROR:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`🚀 AI Server running on http://localhost:${process.env.PORT}`);
});
