import express from "express";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Route for generating captions (used in local development)
  app.post("/api/generate-captions", async (req, res) => {
    try {
      const { images } = req.body;

      if (!images || !Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ error: 'Images are required' });
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

      const imageParts = images.map((img: any) => ({
        inlineData: {
          data: img.base64,
          mimeType: img.mimeType,
        },
      }));

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: {
          parts: [
            ...imageParts,
            {
              text: "Analyze these images (they might be combined into a single meme) and generate 5 hilarious, witty, and highly relevant meme captions for them. Return them as a JSON array of strings.",
            },
          ],
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.STRING,
            },
            description: "A list of 5 funny meme captions.",
          },
        },
      });

      const jsonStr = response.text?.trim();
      if (!jsonStr) {
        return res.status(200).json({ captions: [] });
      }
      
      const captions = JSON.parse(jsonStr);
      return res.status(200).json({ captions: Array.isArray(captions) ? captions : [] });
    } catch (error) {
      console.error("Error generating captions:", error);
      return res.status(500).json({ error: 'Failed to generate captions' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
