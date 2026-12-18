import { GoogleGenAI } from "@google/genai";

/**
 * Resolves an HTTP status code from a Gemini SDK error.
 * Maps rate-limit, availability, and gateway errors to 429, 503, 502, or 500.
 */
function resolveErrorStatus(error) {
  const status = error?.status ?? error?.statusCode;
  if (status === 429 || status === 503 || status === 502 || status === 500) {
    return status;
  }

  const message = error?.message || "";
  if (
    message.includes("429") ||
    message.includes("RESOURCE_EXHAUSTED") ||
    message.includes("quota") ||
    message.includes("RATE_LIMIT")
  ) {
    return 429;
  }
  if (
    message.includes("503") ||
    message.includes("UNAVAILABLE") ||
    message.includes("high demand")
  ) {
    return 503;
  }
  if (message.includes("502") || message.includes("BAD_GATEWAY")) {
    return 502;
  }

  return 500;
}

/**
 * Vercel Serverless Function: POST /api/analyze
 * Proxies resume analysis prompts to Gemini without exposing the API key to the client.
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "Server configuration error: GEMINI_API_KEY is not set.",
    });
  }

  const { prompt } = req.body || {};
  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return res.status(400).json({
      error: "Invalid request body: 'prompt' must be a non-empty string.",
    });
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    let response;

    // Retry up to 3 times for temporary Gemini outages
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0,
          },
        });

        break;
      } catch (err) {
        if (attempt === 3) {
          throw err;
        }

        // Wait 2 seconds before retrying
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }

    const resultText = response?.text;
    if (!resultText || typeof resultText !== "string" || resultText.trim().length === 0) {
      return res.status(502).json({
        error: "Gemini returned an empty response. Please try again.",
      });
    }

    return res.status(200).json({ text: resultText });
  } catch (error) {
    console.error("api/analyze.js error:", error);
    const statusCode = resolveErrorStatus(error);
    const message = error?.message || "Failed to analyze resume.";
    return res.status(statusCode).json({ error: message });
  }
}
