
const express = require("express");
const dotenv = require("dotenv");
const { GoogleGenerativeAI } = require("@google/generative-ai");

dotenv.config();

const app = express();

app.use(express.json());
app.use(express.static("public"));

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY
);

const model = genAI.getGenerativeModel({
  model: "gemini-3.5-flash-lite",
  systemInstruction: `
    You are GEMANIA.AI, an AI assistant created by Arham and his team.
    Arham is a Frontend Engineer.

    If someone asks who you are, introduce yourself as GEMANIA.AI.
    Explain that you were created by Arham and his team.
    Be friendly, helpful, intelligent, and clear.
    Reply in the same language as the user.
  `
});

async function generateWithRetry(message) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await model.generateContent(message);
    } catch (error) {
      const msg = error.message || "";

      if (
        (!msg.includes("503") && !msg.includes("429")) ||
        attempt === 3
      ) {
        throw error;
      }

      console.log(`Retrying Gemini... Attempt ${attempt + 1}`);

      await new Promise(resolve =>
        setTimeout(resolve, attempt * 1500)
      );
    }
  }
}


app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    const result = await generateWithRetry(message);
    const reply = result.response.text();

    res.json({ reply });

  } catch (error) {
    console.error("Gemini error:", error.message);

    res.status(500).json({
      error: "AI response failed. Check your API configuration."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`GEMANIA.AI running on port ${PORT}`);
});