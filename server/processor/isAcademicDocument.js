import { config } from "dotenv";
config();
import { GoogleGenerativeAI } from "@google/generative-ai";
import { text } from "express";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
export const isAcademicDocument = async (textSample) => {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = `
        Classify the following text.

        Return ONLY valid JSON in this exact format:
            {
            "isAcademic": true or false,
            "category": "RESEARCH | NOTES | RESUME | EXAM | TEXTBOOK | NONE",
            "examType": "MIDTERM | FINAL"
            "confidence": number between 0 and 1 floating point
            "branch": "ECE | CSE | AI" 
            "courseCode": string (e.g. CSTxxx| ECTxxx)(if applicable)
            "year": number (e.g. 2023)(if applicable)
            "semester": "even | odd"(if applicable)
            "title":"name of the related document"
            "description":"small 200 character description"
            }

        Where:    
        - If isAcademic is false, category must be "NONE" and confidence should be close to 0.
        - If isAcademic is true, categorize into one of RESEARCH, NOTES, EXAM, TEXTBOOK based on the content. Confidence should reflect certainty (0 = unsure, 1 = very sure).
             if academic also provide branch ECE, CSE, AI.

            if category is Exam then also include examType": MIDTERM | FINAL and Year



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
    console.log("Parsed Response:", parsedResponse);
    return parsedResponse;
    // return { isAcademic: true, category: "RESEARCH", confidence: 0.95, branch: "CSE", courseCode: "CST101", year: 2023, semester: "odd" }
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

