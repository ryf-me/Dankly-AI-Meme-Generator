export async function generateMemeCaptions(images: { base64: string, mimeType: string }[]): Promise<string[]> {
  try {
    // Call the secure backend API route (works in both local Express dev and Vercel production)
    const res = await fetch('/api/generate-captions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ images }),
    });
    
    if (!res.ok) {
      throw new Error('Failed to generate captions from API');
    }
    
    const data = await res.json();
    return data.captions || [];
  } catch (error) {
    console.error("Error generating captions:", error);
    throw error;
  }
}
