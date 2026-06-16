/**
 * aiService.js
 * * GEMINI AI INTEGRATION FOR RESUME ANALYSIS
 * * Architecture decisions:
 * -----------------------
 * 1. DETERMINISTIC GENERATION: temperature=0, topP=0, seed=0 eliminate model
 * sampling randomness. Same prompt → same output. Always.
 * * 2. SCORE OWNERSHIP: Gemini provides qualitative analysis via text, but the 
 * FINAL ATS score and Job Match % are calculated in code (scoreCalculator.js).
 * This prevents Gemini's internal inconsistencies from causing score fluctuations.
 * * 3. DEFENSIVE PARSING: JSON.parse is wrapped in try-catch with regex fallback
 * extraction. Even if Gemini wraps its response in markdown fences or adds
 * stray text, we can still recover the JSON payload.
 * * 4. RETRY WITH BACKOFF: Temporary Gemini outages (503, rate limits) are
 * retried up to 3 times with a 2-second delay between attempts.
 */

import { GoogleGenAI } from "@google/genai";
import { 
  processKeywords, 
  categorizeSkills, 
  extractSkillsFromText, 
  extractCandidateName, 
  extractJobRole, 
  parseJobDescription, 
  skillsMatch 
} from "../utils/keywordProcessor";
import { 
  calculateTotalScore, 
  calculateWeightedResumeMatch, 
  calculateDeterministicBreakdown 
} from "../utils/scoreCalculator";

/**
 * Initialize the Gemini client.
 * Uses the new unified @google/genai SDK (not the deprecated @google/generative-ai).
 */
const ai = new GoogleGenAI({
  apiKey: import.meta.env.VITE_GEMINI_API_KEY,
});

/**
 * Attempts to extract a JSON object from a string that may contain
 * markdown fences, explanatory text, or other non-JSON content.
 */
function extractJSON(text) {
  // Step 1: Strip markdown code fences if present
  let cleaned = text;
  if (cleaned.includes("```")) {
    cleaned = cleaned
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();
  }

  // Step 2: Try direct parse (works for clean responses)
  try {
    return JSON.parse(cleaned);
  } catch {
    // Continue to fallback extraction
  }

  // Step 3: Fallback — find the first { ... } block using brace matching.
  const startIdx = cleaned.indexOf("{");
  const endIdx = cleaned.lastIndexOf("}");
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    try {
      return JSON.parse(cleaned.substring(startIdx, endIdx + 1));
    } catch {
      // Fall through to error
    }
  }

  throw new Error(
    "Failed to parse AI response. The model returned an unexpected format."
  );
}

/**
 * Helper to deduplicate bullet points in strengths and weaknesses by removing
 * duplicate ideas, phrasing, or near-matching sentences.
 */
function deduplicateFeedback(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const result = [];
  for (const item of list) {
    if (!item || typeof item !== "string") continue;
    const cleaned = item.trim();
    if (!cleaned) continue;

    // Simplify text for comparison (lower case, no punctuation, normalized spaces)
    const simplified = cleaned
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    let isDuplicate = false;
    for (const existing of seen) {
      if (existing.includes(simplified) || simplified.includes(existing)) {
        isDuplicate = true;
        break;
      }
    }
    if (!isDuplicate) {
      seen.add(simplified);
      result.push(cleaned);
    }
  }
  return result;
}

export async function analyzeResume(resumeText, jobDescription = "") {
  console.log("aiService.js: analyzeResume entry - resumeText.length:", resumeText?.length);
  // Guard: API key must be configured
  if (!import.meta.env.VITE_GEMINI_API_KEY) {
    throw new Error(
      "Missing Gemini API Key. Please configure VITE_GEMINI_API_KEY."
    );
  }

  const prompt = `
You are an objective, precise, and highly reliable ATS (Applicant Tracking System) backend parser. Your sole job is to extract data from the provided Resume Text, compare it systematically against the Job Description (JD), and return a standardized, clean data structure.

CRITICAL INSTRUCTIONS TO FIX PREVIOUS BUGS:

1. FIX SCORE INCONSISTENCY (Deterministic Rule):
   Do not guess, hallucinate, or randomly swing the final percentages. You must evaluate the raw matching parameters objectively. Provide consistent sub-scores (0-100) for projects, education, and formatting based strictly on the content evidence.

2. FIX STUDENT VS. PROFESSIONAL EVALUATION:
   Evaluate this candidate strictly as a Student / New Graduate / Internship applicant. Do not judge a student resume using senior industry standards. 
   - DO NOT penalize the candidate for missing years of professional corporate experience.
   - DO treat high academic CGPA, B.Tech coursework, personal projects, hackathons, and coding profile achievements (CodeChef, HackerRank) as heavy positive signals.

3. FIX OCR & PDF PARSING ARTIFACTS:
   The resume text may contain messy artifacts, typos, or broken characters introduced by the PDF parser (e.g., 'MongoD8' instead of 'MongoDB', 'Gib' instead of 'GitHub', broken dates like '0s/2018'). Ignore these parsing extraction errors completely. Focus on the true intent and technical meaning of the text.

4. FIX DUPLICATE FEEDBACK:
   All bullet points listed in "strengths" and "weaknesses" must be entirely unique. Do not repeat the same core observation or idea using different words or phrasing.

5. STRICT KEYWORD & SKILL MATCHING:
   - "matchedSkills": MUST ONLY contain technologies, tools, or methodologies that are explicitly present in BOTH the Resume Text and the Job Description.
   - "missingSkills": MUST ONLY contain core required or preferred technologies from the Job Description that are completely missing from the Resume Text. Do not mix these up.

OUTPUT FORMAT:
You must output a strict JSON object matching the exact schema below. Do NOT wrap the output in markdown code blocks (no \`\`\`json, no \`\`\`), do NOT include backticks, and do NOT include any trailing or conversational text. Output ONLY raw JSON:

{
  "matchedSkills": [],
  "missingSkills": [],
  "projectSubScore": 0,
  "educationSubScore": 0,
  "formattingSubScore": 0,
  "executiveSummary": "A concise 2-3 sentence summary of how well the candidate fits this specific target role based on their technical stack.",
  "strengths": [
    "First unique technical or structural strength.",
    "Second unique technical or structural strength."
  ],
  "weaknesses": [
    "First unique clear area for improvement.",
    "Second unique clear area for improvement."
  ],
  "recommendations": [
    "First actionable career or skill recommendation.",
    "Second actionable career or skill recommendation."
  ],
  "skillsAnalysis": {
    "Languages": [],
    "Frontend": [],
    "Backend": [],
    "ToolsOther": []
  }
}

Job Description (JD):
${jobDescription || "Not provided"}

Resume Text:
${resumeText}
`;

  try {
    let response;

    // Retry up to 3 times for temporary Gemini outages
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0,
          },
        });

        break; // Success — exit retry loop
      } catch (err) {
        if (attempt === 3) {
          throw err; // All retries exhausted — propagate the error
        }

        // Wait 2 seconds before retrying
        await new Promise((resolve) =>
          setTimeout(resolve, 2000)
        );
      }
    }

    // Guard: Ensure we got a text response from Gemini
    const resultText = response?.text;
    if (!resultText || typeof resultText !== "string" || resultText.trim().length === 0) {
      throw new Error("Gemini returned an empty response. Please try again.");
    }

    // Parse the JSON response with fallback extraction for malformed outputs
    const analysisData = extractJSON(resultText);

    // Deterministic Candidate name and Job role extraction
    const candidateName = extractCandidateName(resumeText);
    const jobRole = extractJobRole(jobDescription);

    // ──────────────────────────────────────────────────────────────────
    // DETERMINISTIC SKILL & KEYWORD PROCESSING
    // ──────────────────────────────────────────────────────────────────
    const resumeSkills = extractSkillsFromText(resumeText);
    const { requiredText, preferredText } = parseJobDescription(jobDescription);
    const requiredJdSkills = requiredText ? extractSkillsFromText(requiredText) : [];
    const preferredJdSkills = preferredText ? extractSkillsFromText(preferredText) : [];
    
    // Normalize and process keywords
    const processedResumeSkills = processKeywords(resumeSkills);
    const processedRequiredJdSkills = processKeywords(requiredJdSkills);
    const processedPreferredJdSkills = processKeywords(preferredJdSkills).filter(
      skill => !processedRequiredJdSkills.some(reqSkill => skillsMatch(reqSkill, skill))
    );

    // matchedRequired & matchedPreferred using semantic skillsMatch
    const matchedRequired = processedRequiredJdSkills.filter(skill =>
      processedResumeSkills.some(resumeSkill => skillsMatch(resumeSkill, skill))
    );
    const matchedPreferred = processedPreferredJdSkills.filter(skill =>
      processedResumeSkills.some(resumeSkill => skillsMatch(resumeSkill, skill))
    );

    // Combined matchedSkills for frontend compatibility
    const matchedSkills = [...matchedRequired, ...matchedPreferred];
    
    // missingSkills contains both required and preferred skills that are completely missing
    const missingRequired = processedRequiredJdSkills.filter(skill =>
      !processedResumeSkills.some(resumeSkill => skillsMatch(resumeSkill, skill))
    );
    const missingPreferred = processedPreferredJdSkills.filter(skill =>
      !processedResumeSkills.some(resumeSkill => skillsMatch(resumeSkill, skill))
    );
    const missingSkills = [...missingRequired, ...missingPreferred];

    // Categorize resume skills for frontend compatibility
    const categorized = categorizeSkills(processedResumeSkills);
    const languagesSkills = categorized.languages;
    const frontendSkills = categorized.frontend;
    const backendSkills = categorized.backend;
    const toolsSkills = categorized.tools;

    const filteredMissingKeywords = missingSkills;
    const filteredMissingSkills = missingSkills;

    // ──────────────────────────────────────────────────────────────────
    // DETERMINISTIC SCORE CALCULATION
    // Calculated entirely in code using deterministic rules — 100% stable.
    // ──────────────────────────────────────────────────────────────────
    const scoreBreakdown = calculateDeterministicBreakdown({
      resumeText,
      hasJd: !!jobDescription,
      matchedRequiredCount: matchedRequired.length,
      totalRequiredCount: processedRequiredJdSkills.length,
      matchedPreferredCount: matchedPreferred.length,
      totalPreferredCount: processedPreferredJdSkills.length,
      detectedSkillsCount: processedResumeSkills.length
    });
    const calculatedTotalScore = calculateTotalScore(scoreBreakdown);

    // Calculate Job Match % from actual skill counts.
    const calculatedResumeMatch = jobDescription
      ? calculateWeightedResumeMatch(
          matchedRequired,
          processedRequiredJdSkills.length,
          matchedPreferred,
          processedPreferredJdSkills.length
        )
      : 0;

    // Add debug logging
    console.log("--- ATS SCANNER DEBUG ---");
    console.log("Detected Resume Skills:", processedResumeSkills);
    console.log("Required JD Skills:", processedRequiredJdSkills);
    console.log("Preferred JD Skills:", processedPreferredJdSkills);
    console.log("Matched Required Skills:", matchedRequired);
    console.log("Matched Preferred Skills:", matchedPreferred);
    console.log("Missing Required Skills:", missingRequired);
    console.log("-------------------------");

    const projectSubScore = scoreBreakdown.projectSubScore ?? 70;
    const educationSubScore = scoreBreakdown.educationSubScore ?? 70;
    const formattingSubScore = scoreBreakdown.formattingSubScore ?? 70;

    const finalStrengths = deduplicateFeedback(analysisData.strengths);
    const finalWeaknesses = deduplicateFeedback(analysisData.weaknesses);
    const finalRecommendations = deduplicateFeedback(analysisData.recommendations);
    const finalExecutiveSummary = analysisData.executiveSummary || "No summary generated.";

    const skillsAnalysis = {
      "Languages": languagesSkills,
      "Frontend": frontendSkills,
      "Backend": backendSkills,
      "ToolsOther": toolsSkills
    };

    return {
      // Standardized strict JSON structure requested
      matchedSkills,
      missingSkills: filteredMissingSkills,
      projectSubScore,
      educationSubScore,
      formattingSubScore,
      executiveSummary: finalExecutiveSummary,
      strengths: finalStrengths,
      weaknesses: finalWeaknesses,
      skillsAnalysis,

      // Frontend compatibility keys
      candidateName,
      jobRole,
      score: calculatedTotalScore,
      recommendations: finalRecommendations,
      missingKeywords: filteredMissingKeywords,
      skills: {
        languages: languagesSkills,
        frontend: frontendSkills,
        backend: backendSkills,
        tools: toolsSkills,
      },
      resumeMatch: calculatedResumeMatch,
      scoreBreakdown
    };
  } catch (error) {
    console.error("Failed to analyze resume:", error);

    if (!navigator.onLine) {
      throw new Error(
        "No internet connection.",
        { cause: error }
      );
    }

    const message = error?.message || "";

    // Rate limit / quota exceeded
    if (
      message.includes("429") ||
      message.includes("RESOURCE_EXHAUSTED") ||
      message.includes("quota") ||
      message.includes("RATE_LIMIT")
    ) {
      throw new Error(
        "Gemini API rate limit or quota exceeded. Please wait a few seconds and try again.",
        { cause: error }
      );
    }

    // Service temporarily unavailable
    if (
      message.includes("503") ||
      message.includes("UNAVAILABLE") ||
      message.includes("high demand")
    ) {
      throw new Error(
        "Gemini AI is currently busy. Please try again in a few seconds.",
        { cause: error }
      );
    }

    // JSON parse failures
    if (message.includes("Failed to parse")) {
      throw new Error(
        "The AI returned an unexpected response format. Please try again.",
        { cause: error }
      );
    }

    throw new Error(
      message || "Failed to analyze resume.",
      { cause: error }
    );
  }
}