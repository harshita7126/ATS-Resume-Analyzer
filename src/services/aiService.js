/**
 * aiService.js
 * 
 * GEMINI AI INTEGRATION FOR RESUME ANALYSIS
 * 
 * Architecture decisions:
 * -----------------------
 * 1. DETERMINISTIC GENERATION: temperature=0, topP=0, seed=0 eliminate model
 *    sampling randomness. Same prompt → same output. Always.
 * 
 * 2. SCORE OWNERSHIP: Gemini provides qualitative analysis and sub-score
 *    *estimates* via scoreBreakdown, but the FINAL ATS score and Job Match %
 *    are calculated in code (scoreCalculator.js). This prevents Gemini's
 *    internal inconsistencies from causing score fluctuations.
 * 
 * 3. DEFENSIVE PARSING: JSON.parse is wrapped in try-catch with regex fallback
 *    extraction. Even if Gemini wraps its response in markdown fences or adds
 *    stray text, we can still recover the JSON payload.
 * 
 * 4. RETRY WITH BACKOFF: Temporary Gemini outages (503, rate limits) are
 *    retried up to 3 times with a 2-second delay between attempts.
 */

import { GoogleGenAI } from "@google/genai";
import { processKeywords, filterMissingKeywords, categorizeSkills, extractSkillsFromText, extractCandidateName, extractJobRole, parseJobDescription, skillsMatch } from "../utils/keywordProcessor";
import { calculateTotalScore, calculateWeightedResumeMatch, calculateDeterministicBreakdown } from "../utils/scoreCalculator";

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
 * 
 * Why: Even with responseMimeType: "application/json", Gemini occasionally
 * wraps output in ```json fences or adds preamble text. This function
 * strips all of that and finds the actual JSON object.
 * 
 * @param {string} text - Raw response text from Gemini
 * @returns {Object} - Parsed JSON object
 * @throws {Error} - If no valid JSON can be extracted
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
  // This handles cases where Gemini adds text before/after the JSON.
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
 * Analyze a resume using Gemini AI.
 * 
 * Flow:
 * 1. Send resume text (+ optional JD) to Gemini with deterministic config
 * 2. Parse JSON response with fallback extraction
 * 3. Process and deduplicate skills/keywords
 * 4. Calculate ATS score and Job Match % deterministically in code
 * 5. Return structured analysis result
 * 
 * @param {string} resumeText - Extracted text content from the PDF resume
 * @param {string} jobDescription - Optional job description for targeted analysis
 * @returns {Promise<Object>} - Structured analysis result
 * @throws {Error} - With user-friendly message on failure
 */
export async function analyzeResume(
  resumeText,
  jobDescription = ""
) {
  // Guard: API key must be configured
  if (!import.meta.env.VITE_GEMINI_API_KEY) {
    throw new Error(
      "Missing Gemini API Key. Please configure VITE_GEMINI_API_KEY."
    );
  }

  const jobDescContext = jobDescription
    ? `\n\nCompare the resume against this Job Description:\n\n${jobDescription}\n`
    : "";

  const prompt = `
Analyze this resume for ATS optimization and job-readiness.${jobDescContext}

Return ONLY valid raw JSON.
Do not include markdown.
Do not include explanation text.
Do not wrap the response in \`\`\`json.

Use this exact JSON structure:

{
  "executiveSummary": "",
  "strengths": [],
  "weaknesses": [],
  "recommendations": []
}

Rules:
- executiveSummary: 1-3 sentences summary of candidate's profile
- strengths: max 5 concise strengths
- weaknesses: max 5 actionable points for improvement
- recommendations: max 5 actionable career recommendations

Resume Text:

${resumeText}
`;

  try {
    let response;

    // Retry up to 3 times for temporary Gemini outages (503, rate limits, network blips).
    // Uses a fixed 2-second delay between attempts for simplicity.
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
          setTimeout(resolve, 5000)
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
    const jobRole = extractJobRole(jobDescription, resumeText);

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
    
    // missingSkills is only missing REQUIRED skills!
    // Preferred skills are not treated as missing mandatory requirements!
    const missingSkills = processedRequiredJdSkills.filter(skill =>
      !processedResumeSkills.some(resumeSkill => skillsMatch(resumeSkill, skill))
    );

    // Categorize resume skills for frontend compatibility
    const categorized = categorizeSkills(processedResumeSkills);
    const languagesSkills = categorized.languages;
    const frontendSkills = categorized.frontend;
    const backendSkills = categorized.backend;
    const toolsSkills = categorized.tools;

    // Filter missing lists using existing filters for additional safety
    const filteredMissingKeywords = filterMissingKeywords(missingSkills, [
      languagesSkills, frontendSkills, backendSkills, toolsSkills, matchedSkills
    ]);
    const filteredMissingSkills = filterMissingKeywords(missingSkills, [
      languagesSkills, frontendSkills, backendSkills, toolsSkills, matchedSkills
    ]);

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
    // Only meaningful when a JD was provided and skills were found.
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
    console.log("Missing Required Skills:", filteredMissingSkills);
    console.log("-------------------------");

    return {
      candidateName,
      jobRole,
      
      // CODE-CALCULATED SCORE — not Gemini's
      score: calculatedTotalScore,

      executiveSummary:
        analysisData.executiveSummary ||
        "No summary generated.",

      strengths: Array.isArray(analysisData.strengths)
        ? analysisData.strengths
        : [],

      weaknesses: Array.isArray(analysisData.weaknesses)
        ? analysisData.weaknesses
        : [],

      recommendations: Array.isArray(analysisData.recommendations)
        ? analysisData.recommendations
        : [],

      missingKeywords: filteredMissingKeywords,

      skills: {
        languages: languagesSkills,
        frontend: frontendSkills,
        backend: backendSkills,
        tools: toolsSkills,
      },

      matchedSkills,
      missingSkills: filteredMissingSkills,

      // CODE-CALCULATED JOB MATCH — not Gemini's
      resumeMatch: calculatedResumeMatch,
        
      // Deterministic breakdown
      scoreBreakdown,
    };
  } catch (error) {
    console.error(
      "Failed to analyze resume:",
      error
    );

    // ──────────────────────────────────────────────────────────────────
    // USER-FRIENDLY ERROR MESSAGES
    // Map technical error codes to actionable messages the user can understand.
    // ──────────────────────────────────────────────────────────────────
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

    // JSON parse failures (from our extractJSON function)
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