import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";
import axios from "axios";
import path from "path";
import { fileURLToPath } from "url";


dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 5000;


app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));


// Initialize Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;

app.post("/getSongs", async (req, res) => {
  const { mood } = req.body;
  if (!mood) return res.status(400).json({ error: "Mood is required" });

  // Build Gemini prompt
  const prompt =
    mood === "Surprise Me"
      ? `You are a helpful music recommender. Suggest 10 diverse songs across moods (different genres and eras).
Return ONLY a JSON array of strings with "Song Title – Artist". Do not add explanations.`
      : `You are a helpful music recommender. Suggest 10 songs based on this mood: "${mood}".
Return ONLY a JSON array of strings with "Song Title – Artist". Do not add explanations.`;

  try {
    // Call Gemini model
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
    const result = await model.generateContent(prompt);

    let text = "";
    if (result?.response?.text) text = result.response.text().trim();
    else if (typeof result === "string") text = result.trim();
    else text = JSON.stringify(result);

    // Remove code fences
    text = text.replace(/```json|```/g, "").trim();

    // Parse JSON
    let songs = [];
    try {
      songs = JSON.parse(text);
    } catch (e) {
      songs = [text];
    }

    // Fetch YouTube links for each song
    const songsWithLinks = await Promise.all(
      songs.map(async (title) => {
        try {
          const ytResp = await axios.get(
            `https://www.googleapis.com/youtube/v3/search`,
            {
              params: {
                key: YOUTUBE_API_KEY,
                part: "snippet",
                maxResults: 1,
                q: title,
                type: "video",
              },
            }
          );
          const videoId = ytResp.data.items[0]?.id?.videoId;
          return {
            title,
            url: videoId ? `https://www.youtube.com/watch?v=${videoId}` : "",
          };
        } catch {
          return { title, url: "" };
        }
      })
    );

    res.json({ songs: songsWithLinks });
  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ error: err.message || String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`✅ MoodTunes backend listening at http://localhost:${PORT}`);
});
