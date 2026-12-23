// Netlify Serverless Function: /.netlify/functions/generate-quiz
// Keeps your GEMINI_API_KEY safely hidden in Netlify Environment Variables!

const subtopicsBySubject = {
  "Maths": [
    "counting & number sense", "addition & subtraction stories", "shapes & patterns",
    "time, calendar & clocks", "money & simple shopping", "measurement (length/weight/volume)",
    "multiplication & division", "fractions & halves/quarters", "data & simple charts"
  ],
  "English": [
    "everyday vocabulary", "opposites & synonyms", "singular & plural",
    "action words (verbs)", "describing words (adjectives)", "prepositions (in/on/under)",
    "pronouns & simple grammar", "rhyming & spelling", "short reading comprehension"
  ],
  "Hindi": [
    "विलोम शब्द", "पर्यायवाची शब्द", "वचन और लिंग", "मात्राएँ और शुद्ध वर्तनी",
    "संज्ञा और सर्वनाम", "विशेषण और क्रिया", "मुहावरे और कहावतें", "वाक्यांश के लिए एक शब्द"
  ],
  "Science & EVS": [
    "plants, trees & crops", "animals, birds & habitats", "human body & senses",
    "food, nutrition & cooking", "water, air & weather", "sun, moon, stars & space",
    "houses, clothes & materials", "cleanliness & environment", "simple machines & forces"
  ],
  "India & GK": [
    "national symbols & flag", "states, capitals & geography", "rivers & mountains",
    "festivals & culture", "freedom fighters & leaders", "ISRO & Indian scientists",
    "monuments & heritage", "sports & famous Indians"
  ],
  "Computer": [
    "hardware & input/output parts", "keyboard keys & shortcuts", "mouse & screen basics",
    "MS Paint, Word & PowerPoint", "internet & safe browsing", "passwords & digital safety",
    "memory, files & folders", "how computers help in daily life"
  ],
  "Brain Teasers": [
    "number series & missing numbers", "odd one out", "direction & position puzzles",
    "age & family riddles", "clock & calendar tricks", "everyday logic riddles",
    "analogies (A is to B as C is to ?)", "word & letter patterns"
  ],
  "Good Habits": [
    "personal hygiene", "road & traffic safety", "saving water & electricity",
    "kindness, sharing & teamwork", "classroom & library manners", "healthy eating & sleep",
    "waste sorting & cleanliness", "digital manners & honesty"
  ],
  "AI & Smart Tech": [
    "smart vs normal machines", "voice assistants in Hindi", "how AI learns from examples/data",
    "image & face recognition", "how farmers use mobile AI apps", "writing clear prompts",
    "checking AI answers with textbooks", "online privacy & safety rules"
  ]
};

const angles = [
  "daily village life & farming",
  "school, classroom & playground moments",
  "local market, shopkeeper & money",
  "nature, seasons, monsoon & animals",
  "festivals, family & kitchen moments",
  "travel, bus/train & road safety"
];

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
    const pool = subtopicsBySubject[subject] || ["general fundamentals", "real-life examples", "puzzles & reasoning"];
    const shuffledPool = [...pool].sort(() => Math.random() - 0.5);
    const chosenSubtopics = shuffledPool.slice(0, 2).join(" AND ");
    const randomAngle = angles[Math.floor(Math.random() * angles.length)];

    const recentList = Array.isArray(body.excludeQuestions)
      ? body.excludeQuestions.slice(-20).map(q => String(q).trim()).filter(Boolean)
      : [];

    const excludeBlock = recentList.length
      ? `\nDO NOT repeat, reword, or closely mimic any of these recently asked questions:\n- ${recentList.join("\n- ")}\n`
      : "";

    const prompt = `You are a creative, joyful primary school teacher in an Indian village government school.
Request ID: ${seed}
Focus subtopics for this round: ${chosenSubtopics}
Story/example setting: ${randomAngle}

Generate exactly 10 BRAND-NEW, unique, age-appropriate multiple-choice quiz questions for Class ${classLevel} students on the subject "${subject}".

Strict freshness & quality rules:
1. Build at least 6 of the 10 questions around the focus subtopics (${chosenSubtopics}) using the "${randomAngle}" setting.
2. Mix formats: do not write 10 identical definitions. Include:
   - 3 short story/scenario questions ("Riya went to...", "If a farmer has...")
   - 3 direct concept or fill-in-the-blank questions
   - 2 odd-one-out or "which is true/best?" questions
   - 2 slightly clever thinking questions suited for Class ${classLevel}
3. Avoid overused starter clichés (e.g., for GK avoid repeating capital/national bird every time; for Maths avoid 2+2 or 3+2; for Computer avoid "mouse is an animal" every time).
4. Make distractors (wrong options) realistic and kid-friendly—not obviously silly.
5. Balance the correct answer index ("ans": 0, 1, or 2) across all 10 questions (roughly 3–4 each).
6. Match Class ${classLevel} difficulty accurately—simple Hindi/English for Classes 1–2, deeper reasoning for Classes 4–5.
${excludeBlock}
Output format (strict):
- Every question MUST have both English ("en") and natural, child-friendly Hindi ("hi") versions.
- Each version MUST have exactly 3 short answer options.
- Return ONLY a valid JSON array of 10 objects (no markdown fences, no commentary):
[{"en":["Question in English",["Option A","Option B","Option C"]],"hi":["हिंदी में प्रश्न",["विकल्प क","विकल्प ख","विकल्प ग"]],"ans":0}]`;

    // Valid, active Gemini API model IDs on Google AI Studio Free Tier
    const modelsToTry = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash"];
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
              temperature: 1.0,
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
      const startIdx = rawText.indexOf("[");
      const endIdx = rawText.lastIndexOf("]");
      if (startIdx === -1 || endIdx === -1) {
        lastDetail = `No JSON array returned by ${modelName}`;
        continue;
      }

      let parsed;
      try {
        parsed = JSON.parse(rawText.slice(startIdx, endIdx + 1));
      } catch (parseErr) {
        lastDetail = `JSON parse failed for ${modelName}: ${parseErr.message}`;
        continue;
      }

      if (Array.isArray(parsed) && parsed.length >= 10) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            questions: parsed.slice(0, 10),
            model: modelName,
            subtopics: chosenSubtopics,
            angle: randomAngle
          })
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
