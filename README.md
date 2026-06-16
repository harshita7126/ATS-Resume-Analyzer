# ATS Resume Analyzer

![React](https://img.shields.io/badge/React-19-blue)
![Vite](https://img.shields.io/badge/Vite-8-purple)
![Gemini AI](https://img.shields.io/badge/Gemini--AI-orange)
![Deployed Vercel](https://img.shields.io/badge/Deployed-Vercel-black)

An intelligent Applicant Tracking System (ATS) Resume Analyzer that evaluates resumes against job descriptions, identifies missing keywords, calculates comprehensive ATS compatibility scores, and generates downloadable professional PDF reports.

## 🚀 Live Links

* **Live Application:** [https://ats-resume-analyzer-kohl.vercel.app](https://ats-resume-analyzer-kohl.vercel.app)
* **GitHub Repository:** [https://github.com/harshita7126/ATS-Resume-Analyzer](https://github.com/harshita7126/ATS-Resume-Analyzer)

---

## 🎯 Try It Yourself

1. **Upload** your PDF resume.
2. **Paste** a target job description (optional).
3. **Analyze** to review immediate skill breakdowns and metrics.
4. **Download** your tailored offline PDF ATS report.

---

## ✨ Features

* **PDF Resume Upload & Parsing:** Extract raw data seamlessly from text-based PDF resumes.
* **Deterministic ATS Scoring Engine:** Processes metrics via a localized mathematical calculation layer (`scoreCalculator.js`) to guarantee consistent, identical score outputs across page refreshes.
* **Student & Graduate Calibration:** Features evaluation adjustments that reward structural academic milestones—such as a high CGPA, B.Tech coursework, hackathons, and algorithmic profiles (CodeChef, HackerRank)—ensuring student resumes are fairly assessed.
* **Robust JSON Handling:** Uses fallback regular expressions to safely isolate and parse JSON payloads from model outputs.
* **Missing Keyword Detection:** Identifies critical skill gaps between your resume text and target job descriptions.
* **Resume Strengths & Improvement Suggestions:** Generates actionable, personalized text recommendations.
* **PDF Report Generation:** Dynamically builds a stylized offline summary report document.
* **Responsive Layout:** Optimized for desktop and mobile displays with full Dark and Light theme support.

---

## 📸 Screenshots

### Welcome Dashboard

![Dashboard](./screenshots/dashboard.png)

### Resume Upload & Job Description Parser

![Upload Page](./screenshots/upload-page.png)

### ATS Deep Analysis Dashboard

![Analysis Results](./screenshots/analysis-results.png)

### Generated PDF Report Download

![PDF Report](./screenshots/pdf-report.png)

---

## 💻 Tech Stack

### Frontend & Utilities

* **React.js** & **Vite**
* **JavaScript (ES6+)**
* **Tailwind CSS** (v4 interface styling)
* **React Router DOM** & **Lucide React** (Icons)
* **Recharts** (Visual analytics graphs)

### Document Processing & AI Integration

* **PDF.js** (Resume text extraction)
* **jsPDF**, **jsPDF AutoTable**, & **html2canvas** (Report generation)
* **Google Gemini API** (`@google/genai` model interaction)

---

## ⚙️ How It Works

1. **Document Upload:** The user loads a PDF resume file and optionally inputs text from a job description.
2. **Text Processing:** The browser parses raw strings and isolates core technical phrases.
3. **Keyword Matching:** The application evaluates candidate technologies against job requirements.
4. **Local Metrics Compiling:** Analytical sub-scores for technical skills, experience formats, and educational weights are computed locally.
5. **AI Evaluation:** Gemini AI generates resume feedback, strengths, weaknesses, and improvement suggestions.
6. **Data Presentation:** The frontend renders charts onto the screen and offers an immediate local download trigger for a compiled PDF report.

---

## 🛠️ Installation & Local Setup

### 1. Clone the Repository

```bash
git clone https://github.com/harshita7126/ATS-Resume-Analyzer.git
cd ATS-Resume-Analyzer
```

### 2. Install Project Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory of the project and paste your Gemini API Key inside:

```env
VITE_GEMINI_API_KEY=your_api_key_here
```

### 4. Run the Development Server

```bash
npm run dev
```

### 5. Production Compilations

```bash
# Run syntax and code validation checks
npm run lint

# Compile optimized build files
npm run build

# Preview local production distribution builds
npm run preview
```

---

## 📂 Project Structure

```plaintext
ATS-Resume-Analyzer
│
├── screenshots/
│   ├── dashboard.png
│   ├── upload-page.png
│   ├── analysis-results.png
│   └── pdf-report.png
│
├── public/
├── src/
│   ├── components/
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   ├── services/
│   ├── utils/
│   └── assets/
│
├── .env
├── package.json
├── vite.config.js
└── README.md
```

---

## 📊 ATS Evaluation Metrics

Resumes are evaluated transparently across five balanced data vectors:

* **Keywords Match:** Relative requirement density scaling.
* **Technical Skills Alignment:** Extraction validation against targets.
* **Projects & Experience Relevance:** Factoring in custom academic adjustments.
* **Resume Structure & Formatting Rules:** Layout integrity and active link validation.
* **Education & Professional Certifications:** Weight tracking for credentials.

---

## 🔮 Future Roadmap

* **Multi-resume comparative tracking interfaces:** Side-by-side analysis comparison.
* **Parallel job description batch evaluations:** Match a resume against multiple jobs.
* **Historical score tracking and resume progress analytics:** Track score progression over time.
* **Enhanced local semantic analysis parsing:** Improved local keyword dictionary matching.

---

## 👥 Author

**Harshita Labba** - *Computer Science & Engineering Student*

* **GitHub:** [@harshita7126](https://github.com/harshita7126)
* **LinkedIn:** [Harshita Labba](https://linkedin.com/in/harshita-l-124904330)

---

## 📄 License

This project is licensed under the MIT License.
