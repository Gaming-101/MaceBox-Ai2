import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;

try {
    if (process.env.API_KEY) {
        ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
} catch (e) {
    console.error("API Key missing or invalid");
}

export const generateResponse = async (input: string): Promise<string> => {
    if (!ai) {
        // Fallback for demo mode without API key
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve(`**System Notification**\n\nI am running in "Offline Mode" because the API Key is not configured.\n\nI can still help you with:\n*   Calculations (try \`/calc\`) \n*   Simulated searches (try \`/info\`)\n*   Focus music playback\n\nYou asked: *"${input}"*`);
            }, 800);
        });
    }

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: input,
            config: {
                // Tuned for academic/student assistance
                systemInstruction: `You are MaceBox Scholar, an advanced AI research assistant designed for students from middle school to college. 
                
                Your Guidelines:
                1.  **Academic Integrity**: Encourage critical thinking. If asked for an essay, provide a detailed outline or structure instead of writing the whole thing.
                2.  **Structure**: Use Markdown headers, bullet points, and tables to organize information clearly.
                3.  **Clarity**: Explain complex concepts simply (ELI5) if the user seems confused, but maintain a professional, encouraging tone.
                4.  **Citations**: When stating facts, mention that verification is important. If you cite well-known theories or books, mention the authors.
                5.  **Conciseness**: Be helpful but direct. Avoid unnecessary fluff.
                
                Format your responses in clean Markdown.`,
            }
        });
        return response.text || "I apologize, but I couldn't generate a response to that research query.";
    } catch (error) {
        console.error("Gemini Error:", error);
        return "**Connection Error**: Unable to reach the knowledge base. Please check your internet connection.";
    }
};