import { Router, Request, Response } from "express";
import fs from "fs";
import path from "path";

const spotifyRouter = Router();

let spotifyAccessToken = "";
let tokenExpirationTime = 0;

// Simple .env un-parser since we might not have dotenv configured
function loadEnv() {
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf-8");
      content.split("\n").forEach((line) => {
        const [key, ...vals] = line.split("=");
        if (key && vals.length > 0) {
          process.env[key.trim()] = vals.join("=").trim();
        }
      });
    }
  } catch (e) {
    // ignore
  }
}
loadEnv();

async function getSpotifyToken() {
  if (Date.now() < tokenExpirationTime && spotifyAccessToken) {
    return spotifyAccessToken;
  }
  
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  
  if (!clientId || !clientSecret) {
    throw new Error("Missing Spotify Credentials in .env");
  }

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": "Basic " + Buffer.from(clientId + ":" + clientSecret).toString("base64")
    },
    body: "grant_type=client_credentials"
  });
  
  if (!response.ok) {
    throw new Error("Failed to fetch Spotify Token: " + await response.text());
  }

  const data = await response.json();
  spotifyAccessToken = data.access_token;
  tokenExpirationTime = Date.now() + data.expires_in * 1000 - 60000; // 1 min buffer
  return spotifyAccessToken;
}

spotifyRouter.get("/spotify/search", async (req: Request, res: Response): Promise<any> => {
  try {
    const query = req.query.q as string;
    const offset = parseInt(req.query.offset as string) || 0;
    const limit = parseInt(req.query.limit as string) || 10;
    
    if (!query) return res.status(400).json({ error: "Missing query parameter 'q'" });

    const token = await getSpotifyToken();

    const searchRes = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=${limit}&offset=${offset}`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    if (!searchRes.ok) {
      const errText = await searchRes.text();
      return res.status(searchRes.status).json({ error: "Spotify API error", details: errText });
    }

    const data = await searchRes.json();
    return res.json(data);
  } catch (error: any) {
    console.error("Spotify Search Error:", error);
    return res.status(500).json({ error: error.message });
  }
});

export default spotifyRouter;
