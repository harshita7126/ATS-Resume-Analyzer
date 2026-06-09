/**
 * keywordProcessor.js
 * 
 * KEYWORD NORMALIZATION, DEDUPLICATION, AND CATEGORIZATION
 * 
 * This module ensures that:
 * 1. All keywords are normalized to lowercase for consistent comparison.
 * 2. Duplicates are removed (keeping the first occurrence's display text).
 * 3. Semantic equivalents are merged (e.g., "git" and "github" both → "Version Control").
 * 4. "Missing" keywords are truly missing — not just variants of skills already found.
 * 
 * Production fix: Added substring/containment checks in filterMissingKeywords()
 * to prevent false "missing" reports (e.g., "React" marked missing when "React.js" exists).
 */

/**
 * Maps common keyword variants to a canonical representation.
 * This prevents duplicates like "git" + "github" from inflating counts.
 */
const semanticMapping = {
  "java": "Object-Oriented Programming",
  "c++": "Object-Oriented Programming",
  "git/github": "Version Control",
  "git": "Version Control",
  "github": "Version Control",
  "codechef": "Problem Solving",
  "hackerearth": "Problem Solving",
  "leetcode": "Problem Solving",
  "react.js": "React",
  "node.js": "Node",
  "rest apis": "API Development",
  "team projects": "Collaboration",
  "open source contributions": "Code Reviews",
  "debugging": "Troubleshooting"
};

/**
 * Normalizes a keyword for comparison.
 * - Lowercases and trims whitespace
 * - Strips parenthetical annotations (e.g., "React (explicit mention)" → "react")
 * - Returns empty string for non-string/falsy inputs
 * 
 * @param {string} keyword - The raw keyword
 * @returns {string} - Normalized keyword for comparison
 */
export function normalize(keyword) {
  if (!keyword || typeof keyword !== 'string') return '';
  // Remove content in parentheses, e.g., "(explicit mention)"
  return keyword.replace(/\s*\(.*?\)\s*/g, '').trim().toLowerCase();
}

/**
 * Processes an array of keywords:
 * 1. Normalizes each keyword
 * 2. Maps to semantic equivalents where applicable
 * 3. Removes duplicates (first occurrence wins for display text)
 * 4. Filters out empty/whitespace-only entries
 * 
 * Why: Gemini sometimes returns ["React", "React.js", "ReactJS"] — all the same skill.
 * This collapses them into a single entry.
 * 
 * @param {Array} keywords - Raw keyword array from Gemini
 * @returns {Array} - Deduplicated, normalized keyword array
 */
export function processKeywords(keywords) {
  if (!Array.isArray(keywords)) return [];
  
  const uniqueMap = new Map();
  
  keywords.forEach(keyword => {
    if (!keyword || typeof keyword !== 'string') return;
    
    let norm = normalize(keyword);
    // Skip empty strings that result from normalization (e.g., keywords that were only parenthetical text)
    if (!norm) return;

    let displayValue = keyword.trim();
    
    // Apply semantic mapping if exact match exists
    if (semanticMapping[norm]) {
      displayValue = semanticMapping[norm];
      norm = normalize(displayValue);
    }
    
    // Only keep the first occurrence — prevents duplicates from inflating counts
    if (!uniqueMap.has(norm)) {
      uniqueMap.set(norm, displayValue);
    }
  });
  
  return Array.from(uniqueMap.values());
}

/**
 * Filters out "missing" keywords that are actually present in the resume's detected skills.
 * 
 * Uses THREE levels of matching to catch false positives:
 * 1. Exact normalized match (e.g., "react" === "react")
 * 2. Semantic mapping match (e.g., "git" → "version control" matches existing "Version Control")
 * 3. Substring containment (e.g., "React" is contained within existing "React.js",
 *    or existing "Node" is contained within missing "Node.js")
 * 
 * Production fix: Level 3 was added because Gemini frequently reports "React" as missing
 * when the resume has "React.js", or vice versa. Simple exact-match wasn't catching these.
 * 
 * @param {Array} missingKeywords - Keywords Gemini says are missing
 * @param {Array<Array>} existingSkillsArrays - Arrays of detected/matched skills
 * @returns {Array} - Only truly missing keywords
 */
export function filterMissingKeywords(missingKeywords, existingSkillsArrays) {
  // Build a Set of all existing skill normalizations for O(1) lookup
  const allExistingNorm = new Set();
  
  existingSkillsArrays.forEach(arr => {
    if (Array.isArray(arr)) {
      arr.forEach(skill => {
        let norm = normalize(skill);
        if (semanticMapping[norm]) {
          norm = normalize(semanticMapping[norm]);
        }
        if (norm) allExistingNorm.add(norm);
      });
    }
  });

  // Convert Set to Array once for substring checks (avoids repeated conversions)
  const existingNormArray = Array.from(allExistingNorm);

  return missingKeywords.filter(keyword => {
    let norm = normalize(keyword);
    if (!norm) return false; // Empty keywords are not "missing", they're nothing
    
    if (semanticMapping[norm]) {
      norm = normalize(semanticMapping[norm]);
    }
    
    // Level 1: Exact match — this keyword is already detected
    if (allExistingNorm.has(norm)) return false;
    
    // Level 2 & 3: Substring containment check
    // If the missing keyword contains or is contained by any existing skill,
    // it's almost certainly the same technology (e.g., "React" vs "React.js")
    const isSubstringMatch = existingNormArray.some(existing =>
      norm.includes(existing) || existing.includes(norm)
    );
    if (isSubstringMatch) return false;
    
    return true; // Truly missing
  });
}

/**
 * Categorizes a flat list of skills into frontend, backend, languages, and tools
 * using regex pattern matching.
 * 
 * Skills that don't match any category fall into "tools" as a catch-all.
 * Each skill is processed only once (tracked via normalized Set) to prevent
 * the same skill appearing in multiple categories.
 * 
 * @param {Array} allSkills - Flat array of processed skill strings
 * @returns {Object} - { languages, frontend, backend, tools }
 */
export function categorizeSkills(allSkills) {
  const categories = {
    languages: [],
    frontend: [],
    backend: [],
    tools: []
  };

  const rules = {
    languages: [
      /\bjavascript\b/i, /\bpython\b/i, /\bjava\b/i, /\bc\b/i, /\bc\+\+\b/i, /\bc#\b/i, /\btypescript\b/i, /\bgo\b/i, /\brust\b/i
    ],
    frontend: [
      /\breact\b/i, /\breact\.js\b/i, /\bhtml\b/i, /\bcss\b/i,
      /\btailwind\s*css\b/i, /\btailwind\b/i, /\bbootstrap\b/i, /\bvite\b/i, 
      /\breact\s*router\b/i, /\brecharts\b/i
    ],
    backend: [
      /\bnode\.js\b/i, /\bnode\b/i, /\bexpress\.js\b/i, /\bexpress\b/i, /\bfastapi\b/i, 
      /\brest\s*apis\b/i, /\bapi\s*development\b/i,
      /\bobject[- ]oriented\s*programming\b/i, /\bauthentication( & authorization)?\b/i,
      /\bpostgresql\b/i, /\bpostgres\b/i, /\bmysql\b/i, /\bmongodb\b/i, /\bsupabase\b/i
    ],
    tools: [
      /\bgit\b/i, /\bgithub\b/i, /\bversion\s*control\b/i, /\bvercel\b/i, 
      /\bdocker\b/i, /\baws\b/i, /\bazure\b/i, /\bgcp\b/i, /\bci\/cd\b/i, 
      /\bjira\b/i, /\bpostman\b/i
    ]
  };

  // Track processed skills by normalized name to prevent double-counting.
  // Without this, "React" and "react" would both appear.
  const processed = new Set();

  allSkills.forEach(skill => {
    if (!skill || typeof skill !== 'string') return;
    
    const norm = skill.trim().toLowerCase();
    if (processed.has(norm)) return;
    processed.add(norm);

    if (rules.languages.some(r => r.test(skill))) {
      categories.languages.push(skill);
    } else if (rules.frontend.some(r => r.test(skill))) {
      categories.frontend.push(skill);
    } else if (rules.backend.some(r => r.test(skill))) {
      categories.backend.push(skill);
    } else if (rules.tools.some(r => r.test(skill))) {
      categories.tools.push(skill);
    } else {
      categories.tools.push(skill); // Default fallback — uncategorized skills go to "tools"
    }
  });

  return categories;
}

/**
 * Groups related keywords into a single canonical representation.
 * 
 * For example, if missing keywords include both "AWS" and "Azure",
 * they get merged into "Cloud Platforms (AWS/Azure/GCP)" — one actionable item
 * instead of three separate entries.
 * 
 * @param {Array} keywords - Raw keyword array
 * @returns {Array} - Grouped and deduplicated keywords
 */
export function groupKeywords(keywords) {
  const processed = processKeywords(keywords);

  const groups = [
    {
      regex: /\b(aws|azure|gcp|cloud platforms?|aws\/azure\/gcp)\b/i,
      replacement: "Cloud Platforms (AWS/Azure/GCP)"
    },
    {
      regex: /\bagile( development( practices)?)?\b/i,
      replacement: "Agile Development Practices"
    },
    {
      regex: /\bcode review(s)?\b/i,
      replacement: "Code Reviews"
    },
    {
      regex: /\b(good\s*)?communication( skills)?\b/i,
      replacement: "Communication Skills"
    }
  ];

  const groupedMap = new Map();

  processed.forEach(kw => {
    let replaced = false;
    for (const group of groups) {
      if (group.regex.test(kw)) {
        groupedMap.set(group.replacement, group.replacement);
        replaced = true;
        break;
      }
    }
    if (!replaced) {
      groupedMap.set(normalize(kw), kw);
    }
  });

  return Array.from(groupedMap.values());
}

/**
 * Prioritizes missing keywords into High, Medium, and Low buckets
 * for the UI and PDF report.
 * 
 * - High: Industry-standard tools that ATS systems heavily weight (Docker, CI/CD, cloud, testing)
 * - Medium: Everything else — specific frameworks, libraries, domain skills
 * - Low: Soft skills that are nice-to-have but rarely cause ATS rejection
 * 
 * @param {Array} keywords - Processed missing keyword array
 * @returns {Object} - { high: [], medium: [], low: [] }
 */
export function prioritizeKeywords(keywords) {
  const highPriorityRegex = /\b(docker|ci\/cd|cloud|aws|azure|gcp|unit testing)\b/i;
  const lowPriorityRegex = /\b(communication|collaboration|clean code)\b/i;

  const result = {
    high: [],
    medium: [],
    low: []
  };

  keywords.forEach(kw => {
    if (highPriorityRegex.test(kw)) {
      result.high.push(kw);
    } else if (lowPriorityRegex.test(kw)) {
      result.low.push(kw);
    } else {
      result.medium.push(kw);
    }
  });

  return result;
}
