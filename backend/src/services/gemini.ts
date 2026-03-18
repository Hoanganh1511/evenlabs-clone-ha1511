import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

export interface RiskItem {
  clause: string;
  risk: string;
  severity: "high" | "medium" | "low";
}

export interface KeyTerm {
  term: string;
  explanation: string;
}
export interface ReviewResult {
  summary: string;
  risks: RiskItem[];
  keyTerms: KeyTerm[];
}

export async function reviewDocument(text: string): Promise<ReviewResult> {
  const prompt = `Phân tích tài liệu sau, trả về JSON:
  
  {
    "summary":"Tóm tắt 2-3 câu",
    "risks": [{clause:"...", "risk":"...", "severity":"high|medium|low"}],
    "keyTerms": [{"term": "...", "explanation":"..."}]
  }
    Chỉ trả về JSON thuẩn , không markdown.

    Tài liệu:
    ${text}
  `;

  const result = await model.generateContent(prompt);
  const text_result = result.response.text();

  // Gemini đôi khi wrap trong ```json...```
  const cleaned = text_result.replace(/```json\n?|\n?```/g, "").trim();
  return JSON.parse(cleaned) as ReviewResult;
}
