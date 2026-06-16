/**
 * scoreCalculator.js
 * * DETERMINISTIC SCORE CALCULATION MODULE
 * * Sums clamped sub-scores via local arithmetic to enforce perfectly stable outputs.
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
 */
function clampScore(value, max) {
  const num = Number(value);
  if (Number.isNaN(num)) return 0;
  return Math.min(Math.max(Math.round(num), 0), max);
}

/**
 * Takes a raw scoreBreakdown object from Gemini and clamps every field.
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
 */
export function calculateTotalScore(clampedBreakdown) {
  const bd = clampedBreakdown || {};
  const total =
    (bd.keywords || 0) +
    (bd.technicalSkills || 0) +
    (bd.projects || 0) +
    (bd.formatting || 0) +
    (bd.education || 0);

  return Math.min(Math.max(total, 0), 100);
}

/**
 * Calculates all 5 sub-scores deterministically.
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
    if (totalRequiredCount > 0 && totalPreferredCount > 0) {
      keywords = Math.round(((matchedRequiredCount / totalRequiredCount) * 0.8 + (matchedPreferredCount / totalPreferredCount) * 0.2) * 40);
      technicalSkills = Math.round(((matchedRequiredCount / totalRequiredCount) * 0.8 + (matchedPreferredCount / totalPreferredCount) * 0.2) * 20);
    } else if (totalRequiredCount > 0) {
      keywords = Math.round((matchedRequiredCount / totalRequiredCount) * 40);
      technicalSkills = Math.round((matchedRequiredCount / totalRequiredCount) * 20);
    } else if (totalPreferredCount > 0) {
      keywords = Math.round((matchedPreferredCount / totalPreferredCount) * 40);
      technicalSkills = Math.round((matchedPreferredCount / totalPreferredCount) * 20);
    }
  } else {
    keywords = Math.min(40, Math.round(detectedSkillsCount * 2.5));
    technicalSkills = Math.min(20, Math.round(detectedSkillsCount * 1.5));
  }

  // Experience Section Evaluation
  let experienceScore = 0;
  const hasExperienceSection = /\b(experience|employment|work history|work experience)\b/i.test(resumeText);
  if (hasExperienceSection) experienceScore += 40;
  
  const experienceTerms = (resumeText.match(/\b(engineer|developer|analyst|intern|manager|designer)\b/gi) || []).length;
  experienceScore += Math.min(10, experienceTerms * 2.5);

  // Projects Section Evaluation
  let projectsScore = 0;
  const hasProjectsSection = /\b(projects?|portfolio|personal projects?|academic projects?)\b/i.test(resumeText);
  if (hasProjectsSection) projectsScore += 40;
  
  const projectTerms = (resumeText.match(/\b(project|github\.com\/|gitlab\.com\/)\b/gi) || []).length;
  projectsScore += Math.min(10, projectTerms * 2.5);

  // Student New Graduate Academic Compensation Rule
  let academicCompensate = 0;
  const hasHighCgpa = /\b(cgpa|gpa|b\.tech|m\.tech|coursework|academic)\b/i.test(resumeText);
  const hasCodingProfiles = /\b(codechef|hackerrank|leetcode|github\.com|hackathon)\b/i.test(resumeText);
  if (hasHighCgpa) academicCompensate += 25;
  if (hasCodingProfiles) academicCompensate += 25;

  if (!hasExperienceSection) {
    experienceScore = Math.max(experienceScore, academicCompensate);
  }

  const projectSubScore = Math.min(100, Math.round(experienceScore + projectsScore));

  // Structure & Formatting Evaluation
  let formattingScore = 0;
  let sectionsFound = 0;
  if (/\b(education|academic|university)\b/i.test(resumeText)) sectionsFound++;
  if (/\b(experience|employment|work history)\b/i.test(resumeText)) sectionsFound++;
  if (/\b(skills|technical skills|technologies)\b/i.test(resumeText)) sectionsFound++;
  if (/\b(projects?|portfolio)\b/i.test(resumeText)) sectionsFound++;
  if (/\b(summary|executive summary|objective)\b/i.test(resumeText)) sectionsFound++;
  formattingScore += sectionsFound * 10;

  if (/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(resumeText)) formattingScore += 10;
  if (/\b(\+?\d{1,4}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{2,4}\b/.test(resumeText)) formattingScore += 10;
  if (/\b(linkedin\.com|github\.com)\b/i.test(resumeText)) formattingScore += 10;

  const wordCount = resumeText.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount >= 200 && wordCount <= 1200) formattingScore += 20;
  const formattingSubScore = Math.min(100, Math.round(formattingScore));

  // Education & Certifications Evaluation
  let educationScore = 0;
  if (/\b(education|academic|university|college)\b/i.test(resumeText)) educationScore += 30;
  if (/\b(bachelor|master|degree|b\.tech|m\.tech|cgpa|gpa)\b/i.test(resumeText)) educationScore += 20;
  if (/\b(certifications?|certified|courses?)\b/i.test(resumeText)) educationScore += 30;
  
  const certTerms = (resumeText.match(/\b(aws|azure|gcp|scrum|microsoft|google)\s+(certified|certification)\b/gi) || []).length;
  educationScore += Math.min(20, certTerms * 10);
  const educationSubScore = Math.min(100, Math.round(educationScore));

  return {
    keywords: clampScore(keywords, SCORE_LIMITS.keywords),
    technicalSkills: clampScore(technicalSkills, SCORE_LIMITS.technicalSkills),
    projects: Math.round(projectSubScore / 5), // Scaled 0-20
    formatting: Math.round(formattingSubScore / 10), // Scaled 0-10
    education: Math.round(educationSubScore / 10), // Scaled 0-10
    projectSubScore,
    educationSubScore,
    formattingSubScore
  };
}

/**
 * Calculates a weighted Job Match percentage.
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