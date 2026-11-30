CHHOTU'S STAR TRIP - SAFE PUBLIC HOSTING GUIDE (NETLIFY)
========================================================

This folder keeps your Gemini API key 100% hidden on the server so you can safely share the public game link with teachers and students across schools.

FOLDER CONTENTS:
- index.html                             -> The complete game (auto-connects to /.netlify/functions/generate-quiz)
- netlify.toml                           -> Netlify configuration
- netlify/functions/generate-quiz.js     -> Secure backend function that holds your secret API key

STEP-BY-STEP DEPLOYMENT (FREE):
1. Create a free account at https://app.netlify.com (or connect a free GitHub repo containing these 3 files).
   Note: Because Netlify Functions require a Git deploy or Netlify CLI (drag-and-drop only deploys static HTML), push this folder to a free GitHub repository and click "Import from Git" in Netlify.
2. In your Netlify site dashboard, go to:
   Site configuration -> Environment variables -> Add a variable
3. Add:
   Key:   GEMINI_API_KEY
   Value: (paste your free AIza... key from https://aistudio.google.com)
4. Trigger a redeploy (Deploys -> Trigger deploy).
5. Share your public Netlify URL (e.g., https://chhotu-star-trip.netlify.app) with any teacher or student!
   - Nobody can see your API key in the browser source code.
   - If a user goes offline, the game automatically falls back to the built-in 450-question bank and dynamic maths/logic generator.
