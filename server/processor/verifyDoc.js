import { config } from "dotenv";
config();
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
export const isAcademicDocument = async (textSample) => {
    const model = genAI.getGenerativeModel({ model: "gemini-3-flash-preview" });
    console.log("Classifying document...");
    const prompt = `
        Classify the following text.

        Return ONLY valid JSON in this exact format:
            {
            "isAcademic": true or false,
            "category": "RESEARCH | NOTES | RESUME | EXAM | TEXTBOOK | NONE",
            "confidence": number between 0 and 1 floating point
            }

        Rules:
        - Academic includes: research papers, notes, textbooks, exam papers
        - If not academic → category must be "NONE"
        - Confidence should reflect certainty (0 = unsure, 1 = very sure)

        Text:
        ${textSample}
    `;

    const result = await model.generateContent(prompt);
    const response = result.response.text()
    const parsedResponse = safeParse(response);

    console.log(result.response.text());

    return parsedResponse.isAcademic;
};

function safeParse(output) {
    try {
        const jsonStart = output.indexOf("{");
        const jsonEnd = output.lastIndexOf("}");

        const cleanJson = output.slice(jsonStart, jsonEnd + 1);
        const parsed = JSON.parse(cleanJson);

        // Validation
        if (typeof parsed.isAcademic !== "boolean") throw new Error();
        if (typeof parsed.confidence !== "number") throw new Error();

        return parsed;
    } catch (err) {
        return {
            isAcademic: false,
            category: "NONE",
            confidence: 0
        };
    }
}