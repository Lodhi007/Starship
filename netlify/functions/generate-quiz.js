// Netlify Serverless Function: /.netlify/functions/generate-quiz
// Keeps your GEMINI_API_KEY safely hidden in Netlify Environment Variables!

exports.handler = async function (event) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Server GEMINI_API_KEY not configured" })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const classLevel = Math.min(5, Math.max(1, Number(body.classLevel) || 3));
    const subject = String(body.subject || "General Knowledge").slice(0, 60);

    const seed = Math.random().toString(36).slice(2, 8);
    const angles = [
      "daily village life & farming",
      "school & playground moments",
      "markets, shops & money",
      "nature, weather & animals",
      "festivals, family & stories",
      "simple puzzles & real-world situations"
    ];
    const randomAngle = angles[Math.floor(Math.random() * angles.length)];

    const prompt = `You are a joyful primary school teacher in an Indian village government school.
Request ID: ${seed} | Theme focus: ${randomAngle}

Generate exactly 10 BRAND-NEW, unique, age-appropriate multiple-choice quiz questions for Class ${classLevel} students on the subject "${subject}".

Rules for freshness & variety:
- Avoid cliché, textbook-first, or overused starter questions. Vary the subtopics and phrasing across all 10 questions.
- Mix question styles: direct facts, tiny story-based scenarios, "what would you do?", odd-one-out, and fill-in-the-blank.
- Use simple, relatable Indian and rural-friendly examples.
- Match the exact cognitive level of Class ${classLevel}.
- Spread the correct answer index ("ans": 0, 1, or 2) evenly across 0, 1, and 2 (do NOT make 0 always correct).

Language & format rules:
- Every question MUST have both English ("en") and natural, child-friendly Hindi ("hi") versions.
- Each version MUST have 3 short, plausible answer options.
- "ans" is the 0-based index (0, 1, or 2) of the correct option.
- Return ONLY a valid JSON array of 10 objects with this exact structure (no markdown, no extra text):
[{"en":["Question in English",["Option A","Option B","Option C"]],"hi":["हिंदी में प्रश्न",["विकल्प क","विकल्प ख","विकल्प ग"]],"ans":0}]`;'''
    // Valid, active Gemini API model IDs on Google AI Studio Free Tier
    const modelsToTry = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
    let lastStatus = 502;
    let lastDetail = "Upstream AI model unavailable";

    for (const modelName of modelsToTry) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.9,
              responseMimeType: "application/json"
            }
          })
        }
      );

      if (!response.ok) {
        lastStatus = response.status;
        lastDetail = await response.text().catch(() => `HTTP ${response.status}`);
        continue;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
      const parsed = JSON.parse(cleaned);

      if (Array.isArray(parsed) && parsed.length >= 10) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ questions: parsed.slice(0, 10), model: modelName })
        };
      }
    }

    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({
        error: "Upstream AI model unavailable",
        upstreamStatus: lastStatus,
        detail: lastDetail.slice(0, 300)
      })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message || "Internal Server Error" })
    };
  }
};
