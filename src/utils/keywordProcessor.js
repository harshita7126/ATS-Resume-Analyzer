/**
 * keywordProcessor.js
 * * KEYWORD NORMALIZATION, DEDUPLICATION, AND CATEGORIZATION
 * * This module ensures that:
 * 1. All keywords are normalized to lowercase for consistent comparison.
 * 2. Duplicates are removed (keeping the first occurrence's display text).
 * 3. Semantic equivalents are merged (e.g., "git" and "github" both → "Git").
 * 4. "Missing" keywords are truly missing — not just variants of skills already found.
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
  "mongodb": "MongoDB",
  "mongod8": "MongoDB",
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
  "gib": "Git",
  "githob": "Git",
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

  // Platforms/Sites
  "codechef": "CodeChef",
  "hackerrank": "HackerRank",
  "leetcode": "LeetCode",

  // Data Structures and Algorithms
  "data structures and algorithms": "Data Structures and Algorithms",
  "data structures & algorithms": "Data Structures and Algorithms",
  "data structures": "Data Structures and Algorithms",
  "dsa": "Data Structures and Algorithms",

  // Responsive Web Design
  "responsive web design": "Responsive Web Design",
  "responsive design": "Responsive Web Design",
  "rwd": "Responsive Web Design"
};

/**
 * Normalizes a keyword for comparison.
 */
export function normalize(keyword) {
  if (!keyword || typeof keyword !== 'string') return '';
  return keyword.replace(/\s*\(.*?\)\s*/g, '').trim().toLowerCase();
}

/**
 * Processes an array of keywords.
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
 * Filters out missing keywords that are already detected.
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
    return !allExistingSkills.some(existing => skillsMatch(existing, keyword));
  });
}

/**
 * Categorizes skills into distinct groups.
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
      /\breact\s*router\b/i, /\brecharts\b/i, /\b(responsive(\s*web)?\s*design|rwd)\b/i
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
    } else {
      categories.tools.push(skill);
    }
  });

  return categories;
}

/**
 * Extracts individual unique tech skills out of content text string blocks.
 */
export function extractSkillsFromText(text) {
  if (!text || typeof text !== 'string') return [];
  const skillsList = Object.values(semanticMapping);
  const detected = [];

  skillsList.forEach(skillName => {
    const escaped = skillName.replace(/[-[\]{}()*+?.,\\^$|#]/g, '\\$&');
    const regex = new RegExp('\\b' + escaped + '\\b', 'i');
    if (regex.test(text)) {
      detected.push(skillName);
    }
  });

  return Array.from(new Set(detected)).sort((a, b) => a.localeCompare(b));
}

/**
 * Extracts candidate name from resume text.
 */
export function extractCandidateName(resumeText) {
  if (!resumeText) return "Applicant";
  const lines = resumeText.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length > 0) {
    const firstLine = lines[0];
    if (firstLine.length > 1 && firstLine.length < 50 && !/\b(resume|cv|curriculum)\b/i.test(firstLine)) {
      return firstLine;
    }
  }
  return "Applicant";
}

/**
 * Extracts job role from job description context.
 * FIXED: Removed unused parameter to satisfy ESLint constraints.
 */
export function extractJobRole(jobDescription) {
  if (jobDescription) {
    const lines = jobDescription.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length > 0 && lines[0].length < 60) return lines[0];
  }
  return "Software Developer";
}

/**
 * Splits a Job Description text into Required and Preferred qualifications.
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
 * Validates semantic matching parameters.
 */
export function skillsMatch(a, b) {
  let normA = normalize(a);
  let normB = normalize(b);

  if (!normA || !normB) return false;

  if (semanticMapping[normA]) {
    normA = normalize(semanticMapping[normA]);
  }
  if (semanticMapping[normB]) {
    normB = normalize(semanticMapping[normB]);
  }

  return normA === normB;
}

/**
 * Groups related keywords into a single canonical representation.
 * Added back to prevent Analysis.jsx import crashes.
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