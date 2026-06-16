# ATS Resume Analyzer

![React](https://img.shields.io/badge/React-19-blue)
![Vite](https://img.shields.io/badge/Vite-7-purple)
![Gemini-AI-orange](https://img.shields.io/badge/Gemini-AI-orange)
![Vercel](https://img.shields.io/badge/Deployed-Vercel-black)

An intelligent Applicant Tracking System (ATS) Resume Analyzer that evaluates resumes against job descriptions, identifies missing keywords, calculates ATS scores, and generates professional PDF reports.

## 🚀 Live Links
* **Live Application:** https://ats-resume-analyzer-kohl.vercel.app
* **GitHub Repository:** https://github.com/harshita7126/ATS-Resume-Analyzer

## 🎯 Try It Yourself
1. **Upload** a PDF resume.
2. **Paste** a job description.
3. **Analyze** the resume to get real-time feedback.
4. **Download** the generated ATS report as a PDF.

---

## ✨ Features
- PDF Resume Upload & Parsing
- ATS Score Calculation
- Job Description Matching
- Missing Keyword Detection
- Skill Categorization
- Resume Strength Analysis
- Personalized Improvement Suggestions
- PDF Report Generation
- Mobile Responsive Design
- Dark & Light Theme Support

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

### Frontend & Core Utilities
* **React.js** & **Vite** (Build Tool)
* **JavaScript (ES6+)**
* **Tailwind CSS** (v4 Styling Interface)
* **React Router** & **Lucide React** (Icons)
* **Recharts** (Visual Analytics Layouts)

### Document Processing & AI
* **PDF.js** (Resume Extraction)
* **jsPDF**, **jsPDF AutoTable**, & **html2canvas** (Report Generators)
* **Google Gemini API** (`@google/genai` Engine Interaction)

### Deployment
* **Vercel**

---

## ⚙️ How It Works
1. **Document Upload:** The user uploads a PDF resume and optionally pastes a target Job Description.
2. **Text Parsing:** The browser extracts raw text and identifies individual technical elements.
3. **Keyword Alignment:** The processor matches candidate technologies against job requirements.
4. **Local Metrics Calculation:** Sub-scores for Keywords, Projects, Layout Formatting, and Academic Achievements are dynamically calculated.
5. **AI Evaluation:** Gemini AI evaluates the text to provide personalized, non-duplicate career suggestions and feedback.
6. **Export:** Results are rendered on the UI dashboard and can be compiled into an offline PDF report.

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
# Run strict syntax and variable lint checks
npm run lint

# Compile optimized bundle configurations
npm run build

# Preview local production distributions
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
The application evaluates resumes objectively based on five primary data weights:

* **Keywords Match:** Checks for keyword density and relevance.
* **Technical Skills Alignment:** Extracts and compares skills against target requirements.
* **Projects & Experience Relevance:** Evaluates achievements, projects, and coursework.
* **Resume Structure & Formatting Rules:** Validates contact information links and layout structures.
* **Education & Professional Certifications:** Tracks degrees, certifications, and academic history.

---

## 🔮 Future Roadmap
* **Multi-resume comparison:** Analyze and rank multiple resumes side-by-side.
* **Multiple job descriptions:** Compare a single resume against different job requirements.
* **History tracking:** Track resume scoring trends over multiple uploads.
* **Advanced contextual parsing:** Extract skills and experience using enhanced natural language parsing.
* **Cloud profile integration:** Save, load, and manage candidate profiles securely.

---

## 👥 Author
**Harshita Labba** - *Computer Science & Engineering Student*

* **GitHub:** [@harshita7126](https://github.com/harshita7126)
* **LinkedIn:** [Harshita Labba](https://linkedin.com/in/harshita-l-124904330)

---

## 📄 License
This project is licensed under the MIT License.