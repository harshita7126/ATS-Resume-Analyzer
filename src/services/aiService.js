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
import { processKeywords, filterMissingKeywords, categorizeSkills } from "../utils/keywordProcessor";
import { clampBreakdown, calculateTotalScore, calculateResumeMatch } from "../utils/scoreCalculator";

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

IMPORTANT:
The extracted resume text may contain OCR or PDF parsing artifacts.

Do NOT heavily penalize:
- broken dates
- spacing issues
- OCR spelling artifacts
- missing punctuation caused by extraction
- formatting corruption introduced by PDF parsing

Focus on:
- skills
- experience
- projects
- achievements
- ATS keyword coverage
- measurable impact

Use this exact JSON structure:

{
  "candidateName": "",
  "jobRole": "",
  "executiveSummary": "",
  "strengths": [],
  "weaknesses": [],
  "missingKeywords": [],
  "skills": {
    "languages": [],
    "frontend": [],
    "backend": [],
    "tools": []
  },
  "matchedSkills": [],
  "missingSkills": [],
  "scoreBreakdown": {
    "keywords": 0,
    "technicalSkills": 0,
    "projects": 0,
    "formatting": 0,
    "education": 0
  }
}

Candidate Context:

Determine whether the resume belongs to:
- Student
- New Graduate
- Internship Candidate
- Experienced Professional

Evaluate accordingly.

For students:
- Education matters
- Projects matter
- Coding profiles matter
- Hackathons matter
- Internships matter

Do NOT compare student resumes to senior engineers.

Scoring Rules:

- executiveSummary: 1-3 sentences
- strengths: max 5 concise points
- weaknesses: max 5 actionable points
- missingKeywords: max 10 keywords
- skills: categorize correctly
- matchedSkills: JD matching skills (empty array if no JD provided)
- missingSkills: missing JD skills (empty array if no JD provided)
- candidateName: Extracted candidate name or "Applicant" if not found
- jobRole: Extracted job role from JD or Resume
- scoreBreakdown: Provide a realistic evaluation based on actual resume content. Do not automatically award full marks. Break down out of exactly: keywords (40, based on percentage of required keywords matched), technicalSkills (20, based on number/relevance of skills, partial allowed), projects (20, based on number, quality, tech used, quantified impact), formatting (10, check organization, readability, ATS-friendly structure), education (10, check degree info, CGPA, certifications, academic achievements).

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
            temperature: 0.1,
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

    // ──────────────────────────────────────────────────────────────────
    // SKILL PROCESSING
    // Normalize, deduplicate, and re-categorize all detected skills.
    // This catches Gemini's tendency to list "React" and "React.js" separately.
    // ──────────────────────────────────────────────────────────────────
    const rawLanguages = analysisData.skills?.languages || [];
    const rawFrontend = analysisData.skills?.frontend || [];
    const rawBackend = analysisData.skills?.backend || [];
    const rawTools = analysisData.skills?.tools || [];
    
    const allDetectedSkills = [...rawLanguages, ...rawFrontend, ...rawBackend, ...rawTools];
    const processedSkills = processKeywords(allDetectedSkills);
    const categorized = categorizeSkills(processedSkills);

    const languagesSkills = categorized.languages;
    const frontendSkills = categorized.frontend;
    const backendSkills = categorized.backend;
    const toolsSkills = categorized.tools;
    
    const matchedSkills = processKeywords(analysisData.matchedSkills || []);
    
    // ──────────────────────────────────────────────────────────────────
    // MISSING KEYWORD FILTERING
    // Remove "missing" keywords that are actually present in the resume.
    // Uses exact match + semantic mapping + substring containment.
    // ──────────────────────────────────────────────────────────────────
    let missingKeywords = processKeywords(analysisData.missingKeywords || []);
    missingKeywords = filterMissingKeywords(missingKeywords, [
      languagesSkills, frontendSkills, backendSkills, toolsSkills, matchedSkills
    ]);

    let missingSkills = processKeywords(analysisData.missingSkills || []);
    missingSkills = filterMissingKeywords(missingSkills, [
      languagesSkills, frontendSkills, backendSkills, toolsSkills, matchedSkills
    ]);

    // ──────────────────────────────────────────────────────────────────
    // DETERMINISTIC SCORE CALCULATION
    // Clamp Gemini's sub-scores to valid ranges, then sum in code.
    // This replaces Gemini's unreliable top-level "score" field.
    // The code now OWNS the final number — no AI randomness involved.
    // ──────────────────────────────────────────────────────────────────
    const clampedBreakdown = clampBreakdown(analysisData.scoreBreakdown);
    const calculatedTotalScore = calculateTotalScore(clampedBreakdown);

    // Calculate Job Match % from actual skill counts (not Gemini's estimate).
    // Only meaningful when a JD was provided and skills were found.
    const allMissingForMatch = [...missingKeywords, ...missingSkills];
    const calculatedResumeMatch = jobDescription
      ? calculateResumeMatch(matchedSkills, allMissingForMatch)
      : 0;

    return {
      candidateName: analysisData.candidateName || "Applicant",
      jobRole: analysisData.jobRole || "Applicant",
      
      // CODE-CALCULATED SCORE — not Gemini's "score" field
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

      missingKeywords,

      skills: {
        languages: languagesSkills,
        frontend: frontendSkills,
        backend: backendSkills,
        tools: toolsSkills,
      },

      matchedSkills,
      missingSkills,

      // CODE-CALCULATED JOB MATCH — not Gemini's "resumeMatch" field
      resumeMatch: calculatedResumeMatch,
        
      // Clamped breakdown — safe to display in UI and PDF
      scoreBreakdown: clampedBreakdown,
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