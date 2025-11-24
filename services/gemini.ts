import { GoogleGenAI } from "@google/genai";

const getAIClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API_KEY is not defined in the environment.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateStudentRemark = async (
  studentName: string,
  results: { subject: string; score: number; max: number }[],
  totalPercent: number
): Promise<string> => {
  const ai = getAIClient();
  if (!ai) return "AI Configuration Missing (API Key)";

  // Define the role and behavior in system instructions
  const systemInstruction = "You are a supportive and professional school teacher. Write a concise, 2-sentence encouraging report card remark for a student based on their performance data. Highlight strengths and gently mention areas for improvement if any. Do not be overly formal.";

  // Clean data presentation for the prompt
  const prompt = `
    Student Name: ${studentName}
    Overall Percentage: ${totalPercent.toFixed(2)}%
    Subject Breakdown:
    ${results.map(r => `- ${r.subject}: ${r.score}/${r.max}`).join('\n')}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
      }
    });

    return response.text || "Keep up the good work!";
  } catch (error) {
    console.error("AI Generation Error:", error);
    // Return a safe fallback so the UI doesn't break
    return "Excellent effort this term. Continue to work hard!";
  }
};