const API_KEY = "AIzaSyBg96reMdqssYZlANX0gmEBKSm7TyWuqOo";

let lastRequestTime = 0;

export async function gradeWritingSentence(word: string, sentence: string): Promise<{ score: number, feedback: string, error?: string }> {
  try {
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    if (timeSinceLastRequest < 2000) {
      await new Promise(resolve => setTimeout(resolve, 2000 - timeSinceLastRequest));
    }
    lastRequestTime = Date.now();
    
    const prompt = `You are an English teacher. The user was asked to write a sentence containing the word "${word}". 
    The user wrote: "${sentence}".
    Grade the sentence on a scale of 1 to 10 based on grammar, context, and correct usage of the word.
    Provide your response in JSON format with two fields:
    {
      "score": <number 1-10>,
      "feedback": "<short constructive feedback in English>"
    }
    Only output the JSON object, nothing else.`;

    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.2,
        }
      }),
    });

    if (!res.ok) {
      throw new Error("API call failed");
    }

    const data = await res.json();
    let text = data.candidates[0].content.parts[0].text;
    
    // Clean up markdown code block if present
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const result = JSON.parse(text);

    return {
      score: result.score || 0,
      feedback: result.feedback || "No feedback."
    };
  } catch (error) {
    console.error("Error grading sentence:", error);
    return {
      score: 0,
      feedback: "An error occurred while calling the AI. Please try again later.",
      error: error instanceof Error ? error.message : "Unknown error while calling AI"
    };
  }
}
