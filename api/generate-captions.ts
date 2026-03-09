import { GoogleGenAI, Type } from "@google/genai";
import type { VercelRequest, VercelResponse } from '@vercel/node';

export const config = {
  maxDuration: 60, // Set max duration to 60 seconds for AI generation
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { images } = req.body;

    if (!images || !Array.isArray(images) || images.length === 0) {
      return res.status(400).json({ error: 'Images are required' });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const imageParts = images.map(img => ({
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
}
