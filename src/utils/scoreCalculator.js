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

/**
 * Calculates all 5 sub-scores deterministically.
 * 
 * @param {string} resumeText - The raw text of the resume
 * @param {Array<string>} extractedKeywords - All extracted keywords from the JD (optional)
 * @param {Array<string>} matchedSkills - Pre-calculated matched skills (optional)
 * @param {Array<string>} missingSkills - Pre-calculated missing skills (optional)
 * @param {string} jobDescription - The raw job description text (optional)
 * @param {number} detectedSkillsCount - The count of detected resume skills (optional)
 * @returns {Object} - The score breakdown containing keywords, technicalSkills, projects, formatting, and education
 */
export function calculateDeterministicBreakdown({
  resumeText = "",
  hasJd = false,
  matchedRequiredCount = 0,
  totalRequiredCount = 0,
  matchedPreferredCount = 0,
  totalPreferredCount = 0,
  detectedSkillsCount = 0
}) {
  let keywords = 0;
  let technicalSkills = 0;

  if (hasJd) {
    // Calculate Keyword Score (40 points max)
    if (totalRequiredCount > 0 && totalPreferredCount > 0) {
      keywords = Math.round(((matchedRequiredCount / totalRequiredCount) * 0.8 + 
                             (matchedPreferredCount / totalPreferredCount) * 0.2) * 40);
    } else if (totalRequiredCount > 0) {
      keywords = Math.round((matchedRequiredCount / totalRequiredCount) * 40);
    } else if (totalPreferredCount > 0) {
      keywords = Math.round((matchedPreferredCount / totalPreferredCount) * 40);
    }

    // Calculate Technical Skills Score (20 points max)
    if (totalRequiredCount > 0 && totalPreferredCount > 0) {
      technicalSkills = Math.round(((matchedRequiredCount / totalRequiredCount) * 0.8 + 
                                    (matchedPreferredCount / totalPreferredCount) * 0.2) * 20);
    } else if (totalRequiredCount > 0) {
      technicalSkills = Math.round((matchedRequiredCount / totalRequiredCount) * 20);
    } else if (totalPreferredCount > 0) {
      technicalSkills = Math.round((matchedPreferredCount / totalPreferredCount) * 20);
    }
  } else {
    // Resume-only scan
    keywords = Math.min(40, Math.round(detectedSkillsCount * 2.5));
    technicalSkills = Math.min(20, Math.round(detectedSkillsCount * 1.5));
  }

  // 3. Projects & Experience Score (20 points)
  let projects = 0;
  // Experience Section Detection (max 10 points)
  const hasExperienceSection = /\b(experience|employment|work history|professional history|career history|job history|work experience)\b/i.test(resumeText);
  if (hasExperienceSection) {
    projects += 8;
  }
  const experienceTerms = (resumeText.match(/\b(engineer|developer|analyst|intern|manager|coordinator|specialist|consultant|designer)\b/gi) || []).length;
  projects += Math.min(2, experienceTerms * 0.5);

  // Projects Section Detection (max 10 points)
  const hasProjectsSection = /\b(projects?|portfolio|personal projects?|academic projects?|selected projects?)\b/i.test(resumeText);
  if (hasProjectsSection) {
    projects += 8;
  }
  const projectTerms = (resumeText.match(/\b(project|github\.com\/|gitlab\.com\/|bitbucket\.org\/)\b/gi) || []).length;
  projects += Math.min(2, projectTerms * 0.5);
  projects = Math.min(20, Math.round(projects));

  // 4. Resume Structure & Formatting Score (10 points)
  let formatting = 0;
  let sectionsFound = 0;
  if (/\b(education|academic|university|college|degree)\b/i.test(resumeText)) sectionsFound++;
  if (/\b(experience|employment|work history|professional history|work experience)\b/i.test(resumeText)) sectionsFound++;
  if (/\b(skills|technical skills|technologies|expertise|proficiencies)\b/i.test(resumeText)) sectionsFound++;
  if (/\b(projects?|portfolio|personal projects?|academic projects?)\b/i.test(resumeText)) sectionsFound++;
  if (/\b(summary|executive summary|objective|about me|profile)\b/i.test(resumeText)) sectionsFound++;
  formatting += Math.min(5, sectionsFound * 1.0);

  const hasEmail = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(resumeText);
  const hasPhone = /\b(\+?\d{1,4}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{2,4}[-.\s]?\d{3,4}\b/.test(resumeText);
  const hasLinks = /\b(linkedin\.com|github\.com|portfolio)\b/i.test(resumeText);
  if (hasEmail) formatting += 1;
  if (hasPhone) formatting += 1;
  if (hasLinks) formatting += 1;

  const wordCount = resumeText.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount >= 200 && wordCount <= 1200) {
    formatting += 2;
  } else if (wordCount > 50) {
    formatting += 1;
  }
  formatting = Math.min(10, Math.round(formatting));

  // 5. Education & Certifications Score (10 points)
  let education = 0;
  const hasEducation = /\b(education|academic|university|college|school|studies)\b/i.test(resumeText);
  if (hasEducation) {
    education += 3;
  }
  const hasDegree = /\b(bachelor|master|degree|b\.tech|m\.tech|b\.s\b|m\.s\b|b\.e\b|m\.e\b|phd|diploma|gpa|cgpa)\b/i.test(resumeText);
  if (hasDegree) {
    education += 2;
  }
  const hasCertifications = /\b(certifications?|certified|credentials?|courses?|licenses?|nanodegree)\b/i.test(resumeText);
  if (hasCertifications) {
    education += 3;
  }
  const certTerms = (resumeText.match(/\b(aws|azure|gcp|cisco|oracle|scrum|microsoft|google)\s+(certified|certification|associate|professional)\b/gi) || []).length;
  education += Math.min(2, certTerms * 1.0);
  console.log("--- DETERMINISTIC SCORE BREAKDOWN LOG ---", {
    keywords,
    technicalSkills,
    projects,
    formatting,
    education,
    hasExperienceSection,
    hasProjectsSection,
    hasEducation,
    hasDegree,
    hasCertifications,
    wordCount
  });

  return {
    keywords,
    technicalSkills,
    projects,
    formatting,
    education
  };
}

/**
 * Calculates a weighted Job Match percentage.
 * Required skills carry 80% weight, and Preferred skills carry 20% weight.
 * 
 * @param {Array<string>} matchedRequired - List of matched Required skills
 * @param {number} totalRequiredCount - Total count of Required skills in the JD
 * @param {Array<string>} matchedPreferred - List of matched Preferred skills
 * @param {number} totalPreferredCount - Total count of Preferred skills in the JD
 * @returns {number} - Match percentage in [0, 100]
 */
export function calculateWeightedResumeMatch(
  matchedRequired = [],
  totalRequiredCount = 0,
  matchedPreferred = [],
  totalPreferredCount = 0
) {
  if (totalRequiredCount === 0 && totalPreferredCount === 0) return 0;

  const reqMatchRate = totalRequiredCount > 0 ? (matchedRequired.length / totalRequiredCount) : 1.0;
  const prefMatchRate = totalPreferredCount > 0 ? (matchedPreferred.length / totalPreferredCount) : 1.0;

  if (totalRequiredCount > 0 && totalPreferredCount > 0) {
    return Math.round((reqMatchRate * 0.8 + prefMatchRate * 0.2) * 100);
  } else if (totalRequiredCount > 0) {
    return Math.round(reqMatchRate * 100);
  } else {
    return Math.round(prefMatchRate * 100);
  }
}


