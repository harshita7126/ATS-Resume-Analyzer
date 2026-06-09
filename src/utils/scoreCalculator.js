/**
 * scoreCalculator.js
 * 
 * DETERMINISTIC SCORE CALCULATION MODULE
 * 
 * Why this exists:
 * ----------------
 * Previously, the overall ATS score came directly from Gemini, which meant
 * identical resume + JD inputs could produce different scores on each run
 * (due to model sampling, prompt sensitivity, etc.).
 * 
 * Now, Gemini only provides qualitative analysis and sub-score estimates
 * (keywords, technicalSkills, projects, formatting, education). This module
 * takes those sub-scores, clamps them to valid ranges, and computes the
 * final totals using pure arithmetic — no randomness, no AI involvement.
 * 
 * Same inputs → same outputs. Always.
 */

/**
 * Maximum allowed value for each score breakdown category.
 * These must match the prompt instructions sent to Gemini.
 */
const SCORE_LIMITS = {
  keywords: 40,
  technicalSkills: 20,
  projects: 20,
  formatting: 10,
  education: 10,
};

/**
 * Clamps a single numeric value to [0, max].
 * Returns 0 for NaN, undefined, null, or non-numeric inputs.
 * 
 * @param {*} value - The raw value to clamp
 * @param {number} max - The upper bound
 * @returns {number} - Clamped integer in [0, max]
 */
function clampScore(value, max) {
  const num = Number(value);
  if (Number.isNaN(num)) return 0;
  return Math.min(Math.max(Math.round(num), 0), max);
}

/**
 * Takes a raw scoreBreakdown object from Gemini and clamps every field
 * to its valid range. Missing or malformed fields default to 0.
 * 
 * Why clamp? Gemini occasionally returns values like 45/40 or -5/20.
 * Clamping prevents impossible scores from reaching the UI.
 * 
 * @param {Object} rawBreakdown - The scoreBreakdown from Gemini's response
 * @returns {Object} - Breakdown with every field clamped to [0, max]
 */
export function clampBreakdown(rawBreakdown) {
  const bd = rawBreakdown || {};
  return {
    keywords: clampScore(bd.keywords, SCORE_LIMITS.keywords),
    technicalSkills: clampScore(bd.technicalSkills, SCORE_LIMITS.technicalSkills),
    projects: clampScore(bd.projects, SCORE_LIMITS.projects),
    formatting: clampScore(bd.formatting, SCORE_LIMITS.formatting),
    education: clampScore(bd.education, SCORE_LIMITS.education),
  };
}

/**
 * Calculates the total ATS score by summing all clamped sub-scores.
 * Result is always in [0, 100].
 * 
 * This replaces Gemini's top-level "score" field — the code now owns
 * the final number, making it fully deterministic and reproducible.
 * 
 * @param {Object} clampedBreakdown - Output from clampBreakdown()
 * @returns {number} - Total score in [0, 100]
 */
export function calculateTotalScore(clampedBreakdown) {
  const bd = clampedBreakdown || {};
  const total =
    (bd.keywords || 0) +
    (bd.technicalSkills || 0) +
    (bd.projects || 0) +
    (bd.formatting || 0) +
    (bd.education || 0);

  // Final safety clamp — should never be needed if clampBreakdown was called,
  // but guards against misuse of the function.
  return Math.min(Math.max(total, 0), 100);
}

/**
 * Calculates the Job Match percentage from matched vs. missing skill counts.
 * 
 * Why calculate in code instead of trusting Gemini?
 * Gemini's "resumeMatch" percentage was inconsistent — sometimes it would
 * report 85% match even when half the JD skills were missing. By computing
 * it from the actual matched/missing arrays, the number is verifiable.
 * 
 * @param {Array} matchedSkills - Skills found in both resume and JD
 * @param {Array} missingSkills - Skills in JD but not in resume
 * @returns {number} - Match percentage in [0, 100], or 0 if no skills to compare
 */
export function calculateResumeMatch(matchedSkills, missingSkills) {
  const matched = Array.isArray(matchedSkills) ? matchedSkills.length : 0;
  const missing = Array.isArray(missingSkills) ? missingSkills.length : 0;
  const total = matched + missing;

  // If there are no skills to compare (no JD provided, or Gemini found nothing),
  // return 0 rather than a misleading percentage.
  if (total === 0) return 0;

  return Math.round((matched / total) * 100);
}
