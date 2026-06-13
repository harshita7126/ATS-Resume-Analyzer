/**
 * keywordProcessor.js
 * 
 * KEYWORD NORMALIZATION, DEDUPLICATION, AND CATEGORIZATION
 * 
 * This module ensures that:
 * 1. All keywords are normalized to lowercase for consistent comparison.
 * 2. Duplicates are removed (keeping the first occurrence's display text).
 * 3. Semantic equivalents are merged (e.g., "git" and "github" both → "Git").
 * 4. "Missing" keywords are truly missing — not just variants of skills already found.
 */

/**
 * Maps common keyword variants to a canonical representation.
 * This prevents duplicates and handles semantic matching.
 */
const semanticMapping = {
  // Programming Languages
  "javascript": "JavaScript",
  "js": "JavaScript",
  "javascript es6+": "JavaScript",
  "javascript es6": "JavaScript",
  "es6+": "JavaScript",
  "es6": "JavaScript",
  "typescript": "TypeScript",
  "ts": "TypeScript",
  "python": "Python",
  "java": "Java",
  "c++": "C++",
  "c#": "C#",
  "go": "Go",
  "golang": "Go",
  "rust": "Rust",
  "ruby": "Ruby",
  "php": "PHP",
  "swift": "Swift",
  "kotlin": "Kotlin",
  "sql": "SQL",
  "html": "HTML",
  "html5": "HTML",
  "css": "CSS",
  "css3": "CSS",

  // Frontend Frameworks & Libraries
  "react.js": "React",
  "reactjs": "React",
  "react": "React",
  "angular": "Angular",
  "angularjs": "Angular",
  "vue.js": "Vue.js",
  "vuejs": "Vue.js",
  "vue": "Vue.js",
  "next.js": "Next.js",
  "nextjs": "Next.js",
  "next": "Next.js",
  "svelte": "Svelte",
  "jquery": "jQuery",
  "tailwind css": "Tailwind CSS",
  "tailwind": "Tailwind CSS",
  "bootstrap": "Bootstrap",
  "vite": "Vite",
  "redux": "Redux",
  "react router": "React Router",
  "recharts": "Recharts",

  // Backend & Databases
  "node.js": "Node",
  "nodejs": "Node",
  "node": "Node",
  "express.js": "Express.js",
  "expressjs": "Express.js",
  "express": "Express.js",
  "fastapi": "FastAPI",
  "django": "Django",
  "flask": "Flask",
  "spring boot": "Spring Boot",
  "spring": "Spring Boot",
  "graphql": "GraphQL",
  "firebase": "Firebase",
  "redis": "Redis",
  "postgresql": "PostgreSQL",
  "postgressql": "PostgreSQL",
  "postgres": "PostgreSQL",
  "mysql": "MySQL",
  "mongodb": "MongoDB",
  "supabase": "Supabase",

  // API Concepts
  "rest apis": "API Development",
  "rest api": "API Development",
  "restful apis": "API Development",
  "restful api": "API Development",
  "api development": "API Development",
  "apis": "API Development",

  // Devops & Tools
  "git": "Git",
  "github": "Git",
  "git and github": "Git",
  "git/github": "Git",
  "version control": "Git",
  "vercel": "Vercel",
  "docker": "Docker",
  "aws": "AWS",
  "amazon web services": "AWS",
  "azure": "Azure",
  "gcp": "GCP",
  "google cloud platform": "GCP",
  "ci/cd": "CI/CD",
  "jira": "Jira",
  "postman": "Postman",
  "kubernetes": "Kubernetes",
  "terraform": "Terraform",

  // Security & Authentication
  "authentication and authorization": "Authentication",
  "authentication": "Authentication",
  "authorization": "Authentication",
  "auth": "Authentication",

  // Methodology & Practices
  "agile": "Agile",
  "scrum": "Scrum",
  "tdd": "TDD",
  "unit testing": "Unit Testing",
  "testing": "Unit Testing",
  "debugging": "Debugging",
  "troubleshooting": "Debugging",

  // Platforms/Sites
  "codechef": "CodeChef",
  "hackerearth": "HackerEarth",
  "leetcode": "LeetCode"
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
  return keyword.replace(/\s*\(.*?\)\s*/g, '').trim().toLowerCase();
}

/**
 * Processes an array of keywords:
 * 1. Normalizes each keyword
 * 2. Maps to semantic equivalents where applicable
 * 3. Removes duplicates (first occurrence wins for display text)
 * 4. Filters out empty/whitespace-only entries
 * 
 * @param {Array} keywords - Raw keyword array
 * @returns {Array} - Deduplicated, normalized keyword array
 */
export function processKeywords(keywords) {
  if (!Array.isArray(keywords)) return [];
  
  const uniqueMap = new Map();
  
  keywords.forEach(keyword => {
    if (!keyword || typeof keyword !== 'string') return;
    
    let norm = normalize(keyword);
    if (!norm) return;

    let displayValue = keyword.trim();
    
    // Apply semantic mapping if exact match exists
    if (semanticMapping[norm]) {
      displayValue = semanticMapping[norm];
      norm = normalize(displayValue);
    }
    
    // Only keep the first occurrence
    if (!uniqueMap.has(norm)) {
      uniqueMap.set(norm, displayValue);
    }
  });
  
  return Array.from(uniqueMap.values());
}

/**
 * Filters out "missing" keywords that are actually present in the resume's detected skills.
 * Uses skillsMatch for robust, consistent, and safe semantic check.
 * 
 * @param {Array} missingKeywords - Keywords JD says are missing
 * @param {Array<Array>} existingSkillsArrays - Arrays of detected/matched skills
 * @returns {Array} - Only truly missing keywords
 */
export function filterMissingKeywords(missingKeywords, existingSkillsArrays) {
  const allExistingSkills = [];
  existingSkillsArrays.forEach(arr => {
    if (Array.isArray(arr)) {
      arr.forEach(skill => {
        if (skill) allExistingSkills.push(skill);
      });
    }
  });

  return missingKeywords.filter(keyword => {
    if (!keyword) return false;
    const isPresent = allExistingSkills.some(existing => skillsMatch(existing, keyword));
    return !isPresent;
  });
}

/**
 * Categorizes a flat list of skills into frontend, backend, languages, and tools
 * using regex pattern matching.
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
      /\bjavascript\b/i, /\bpython\b/i, /\bjava\b/i, /\bc\b/i, /\bc\+\+(?!\w)/i, /\bc#(?!\w)/i, /\btypescript\b/i, /\bgo\b/i, /\brust\b/i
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
      categories.tools.push(skill);
    }
  });

  return categories;
}

/**
 * Groups related keywords into a single canonical representation.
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
      regex: /\bagile(development( practices)?)?\b/i,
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
 * Prioritizes missing keywords into High, Medium, and Low buckets.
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

/**
 * Scans resume text for predefined skills using rules matching categorizeSkills
 * and returns a flat array of detected skills.
 * 
 * @param {string} text - The resume text
 * @returns {Array<string>} - Array of matching skill names
 */
export function extractSkillsFromText(text) {
  if (!text || typeof text !== 'string') return [];
  
  const skillsMap = [
    // Languages
    { name: "JavaScript", regex: /\bjavascript\b/i },
    { name: "TypeScript", regex: /\btypescript\b/i },
    { name: "Python", regex: /\bpython\b/i },
    { name: "Java", regex: /\bjava\b/i },
    { name: "C++", regex: /\bc\+\+(?!\w)/i },
    { name: "C#", regex: /\bc#(?!\w)/i },
    { name: "Go", regex: /\b(golang|go\s+programming|go\s+language)\b/i },
    { name: "C", regex: /\b(c\s+programming|c\s+language|clang)\b/i },
    { name: "Rust", regex: /\brust\b/i },
    { name: "Ruby", regex: /\bruby\b/i },
    { name: "PHP", regex: /\bphp\b/i },
    { name: "Swift", regex: /\bswift\b/i },
    { name: "Kotlin", regex: /\bkotlin\b/i },
    { name: "SQL", regex: /\bsql\b/i },
    { name: "HTML", regex: /\bhtml5?\b/i },
    { name: "CSS", regex: /\bcss3?\b/i },

    // Frontend
    { name: "React", regex: /\breact(\.js)?\b/i },
    { name: "Angular", regex: /\bangular(\.js)?\b/i },
    { name: "Vue.js", regex: /\bvue(\.js)?\b/i },
    { name: "Next.js", regex: /\bnext(\.js)?\b/i },
    { name: "Tailwind CSS", regex: /\btailwind(\s*css)?\b/i },
    { name: "Bootstrap", regex: /\bbootstrap\b/i },
    { name: "Vite", regex: /\bvite\b/i },
    { name: "Redux", regex: /\bredux\b/i },
    { name: "React Router", regex: /\breact\s*router\b/i },
    { name: "Recharts", regex: /\brecharts\b/i },
    { name: "Svelte", regex: /\bsvelte\b/i },
    { name: "jQuery", regex: /\bjquery\b/i },

    // Backend
    { name: "Node", regex: /\bnode(\.js)?\b/i },
    { name: "Express.js", regex: /\bexpress(\.js)?\b/i },
    { name: "FastAPI", regex: /\bfastapi\b/i },
    { name: "PostgreSQL", regex: /\bpostgres(ql)?\b/i },
    { name: "MySQL", regex: /\bmysql\b/i },
    { name: "MongoDB", regex: /\bmongodb\b/i },
    { name: "Supabase", regex: /\bsupabase\b/i },
    { name: "REST APIs", regex: /\brest\s*apis?\b/i },
    { name: "API Development", regex: /\bapi\s*development\b/i },
    { name: "Object-Oriented Programming", regex: /\bobject[- ]oriented\s*programming\b/i },
    { name: "Authentication", regex: /\bauthentication( & authorization)?\b/i },
    { name: "Django", regex: /\bdjango\b/i },
    { name: "Flask", regex: /\bflask\b/i },
    { name: "Spring Boot", regex: /\bspring(\s*boot)?\b/i },
    { name: "GraphQL", regex: /\bgraphql\b/i },
    { name: "Firebase", regex: /\bfirebase\b/i },
    { name: "Redis", regex: /\bredis\b/i },

    // Tools & Databases & Cloud
    { name: "Git", regex: /\bgit\b/i },
    { name: "GitHub", regex: /\bgithub\b/i },
    { name: "Version Control", regex: /\bversion\s*control\b/i },
    { name: "Vercel", regex: /\bvercel\b/i },
    { name: "Docker", regex: /\bdocker\b/i },
    { name: "AWS", regex: /\baws\b/i },
    { name: "Azure", regex: /\bazure\b/i },
    { name: "GCP", regex: /\bgcp\b/i },
    { name: "CI/CD", regex: /\bci\/cd\b/i },
    { name: "Jira", regex: /\bjira\b/i },
    { name: "Postman", regex: /\bpostman\b/i },
    { name: "Kubernetes", regex: /\bkubernetes\b/i },
    { name: "Terraform", regex: /\bterraform\b/i },

    // Concepts & Keywords
    { name: "Agile", regex: /\bagile\b/i },
    { name: "Scrum", regex: /\bscrum\b/i },
    { name: "TDD", regex: /\btdd\b/i },
    { name: "Unit Testing", regex: /\bunit\s*testing\b/i },
    { name: "Microservices", regex: /\bmicroservices\b/i },
    { name: "System Design", regex: /\bsystem\s*design\b/i },
    { name: "Cloud Computing", regex: /\bcloud\s*computing\b/i },
  ];

  const detected = [];
  skillsMap.forEach(skill => {
    if (skill.regex.test(text)) {
      detected.push(skill.name);
    }
  });

  const uniqueSkills = Array.from(new Set(detected));
  uniqueSkills.sort((a, b) => a.localeCompare(b));

  return uniqueSkills;
}

/**
 * Extracts candidate name from resume text.
 */
export function extractCandidateName(resumeText) {
  if (!resumeText) return "Applicant";
  const lines = resumeText.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length > 0) {
    const firstLine = lines[0];
    if (firstLine.length > 1 && firstLine.length < 50 && !/\b(resume|cv|curriculum\s*vitae)\b/i.test(firstLine)) {
      return firstLine;
    }
  }
  return "Applicant";
}

/**
 * Extracts job role from job description or resume.
 */
export function extractJobRole(jobDescription, resumeText) {
  if (jobDescription) {
    const lines = jobDescription.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length > 0) {
      for (const line of lines) {
        if (line.length > 3 && line.length < 60 && !/\b(job\s*description|job\s*posting|requirements)\b/i.test(line)) {
          return line;
        }
      }
    }
  }
  const lines = resumeText.split('\n').map(l => l.trim()).filter(Boolean);
  for (let i = 1; i < Math.min(5, lines.length); i++) {
    const line = lines[i];
    if (/\b(developer|engineer|analyst|manager|designer|consultant|specialist|student|graduate)\b/i.test(line) && line.length < 50) {
      return line;
    }
  }
  return "Applicant";
}

/**
 * Splits a Job Description text into Required and Preferred qualifications/sections.
 */
export function parseJobDescription(jobDescription) {
  if (!jobDescription) {
    return { requiredText: "", preferredText: "" };
  }

  const preferredHeadings = [
    /\b(preferred\s+(qualifications|skills|experience|requirements|criteria|attributes)|nice\s*to\s*haves?|bonus\s+(skills|points|qualifications)|desired\s+(qualifications|skills|experience|requirements)|pluses|plus)\b/i
  ];

  let preferredStartIdx = -1;

  for (const regex of preferredHeadings) {
    const match = jobDescription.match(regex);
    if (match && match.index !== undefined) {
      if (preferredStartIdx === -1 || match.index < preferredStartIdx) {
        preferredStartIdx = match.index;
      }
    }
  }

  if (preferredStartIdx !== -1) {
    const requiredText = jobDescription.substring(0, preferredStartIdx).trim();
    const preferredText = jobDescription.substring(preferredStartIdx).trim();
    return { requiredText, preferredText };
  }

  return { requiredText: jobDescription, preferredText: "" };
}

/**
 * Determines if two skill strings match semantically or by substring containment.
 * 
 * @param {string} a - The first skill string
 * @param {string} b - The second skill string
 * @returns {boolean} - True if they match semantically, false otherwise
 */
export function skillsMatch(a, b) {
  let normA = normalize(a);
  let normB = normalize(b);

  if (!normA || !normB) return false;

  // Apply semantic mapping to clean/canonical form
  if (semanticMapping[normA]) {
    normA = normalize(semanticMapping[normA]);
  }
  if (semanticMapping[normB]) {
    normB = normalize(semanticMapping[normB]);
  }

  // Exact Match
  if (normA === normB) return true;

  // Safe substring/containment check using word boundary
  // Only check if length of shorter string is >= 4 to avoid false matches (like "go", "c", "sql", etc.)
  const lenA = normA.length;
  const lenB = normB.length;
  const shorter = lenA < lenB ? normA : normB;
  const longer = lenA < lenB ? normB : normA;

  if (shorter.length >= 4) {
    const escaped = shorter.replace(/[-[\]{}()*+?.,\\^$|#]/g, '\\$&');
    const regex = new RegExp('\\b' + escaped + '\\b', 'i');
    if (regex.test(longer)) return true;
  }

  return false;
}
