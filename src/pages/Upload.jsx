import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractTextFromPDF } from '../utils/pdfParser';
import { analyzeResume } from '../services/aiService';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, File, XCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export default function Upload() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [analysisStep, setAnalysisStep] = useState('idle'); // 'idle' | 'extracting' | 'analyzing' | 'generating'
  const [errorMsg, setErrorMsg] = useState('');

  const isAnalyzing = analysisStep !== 'idle';

  const onDrop = useCallback(acceptedFiles => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setErrorMsg('');
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
    disabled: isAnalyzing
  });

  const handleAnalyze = async () => {
    if (!file) {
      setErrorMsg('Please upload a PDF resume.');
      return;
    }
    setErrorMsg('');

    if (file.type !== 'application/pdf') {
      setErrorMsg('Only PDF files are supported.');
      return;
    }

    if (jobDescription && jobDescription.trim().length < 100) {
      setErrorMsg("Job description is too short. Paste a complete job description for accurate ATS matching.");
      return;
    }

    try {
      setAnalysisStep('extracting');
      const extractedText = await extractTextFromPDF(file);
      if (!extractedText || extractedText.trim().length < 100) {
        setErrorMsg("The uploaded PDF contains very little readable text (less than 100 characters). If this is a scanned document or image-only PDF, please perform OCR or upload a text-based PDF resume.");
        setAnalysisStep('idle');
        return;
      }
      
      setAnalysisStep('analyzing');
      const analysisResult = await analyzeResume(extractedText, jobDescription);
      
      setAnalysisStep('generating');
      await new Promise(resolve => setTimeout(resolve, 1200)); // Smooth transition for generation
      
      setAnalysisStep('completed');
      await new Promise(resolve => setTimeout(resolve, 1000)); // Let the user see the final checkmark
      
      navigate('/analysis', { state: { analysisResult, jobDescriptionProvided: !!jobDescription, fileName: file.name } });
    } catch (error) {
      console.error('Failed to parse or analyze PDF:', error);
      setErrorMsg(error.message || "Something went wrong during analysis.");
      setAnalysisStep('idle');
    }
  };

  if (isAnalyzing) {
    const progress = getProgressInfo(analysisStep);
    const isCompletedStep = analysisStep === 'completed';

    return (
      <div className="mx-auto max-w-xl py-12 px-4 sm:px-6 flex flex-col items-center justify-center min-h-[70vh]">
        <Card className="w-full overflow-hidden border border-border shadow-md">
          <div className="bg-card p-6 sm:p-10 flex flex-col justify-center min-h-[380px] transition-all duration-500">
            <div className="w-full">
              <div className="text-center mb-8">
                <div 
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 mb-3 shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                  role="presentation"
                >
                  {isCompletedStep ? (
                    <CheckCircle2 className="h-6 w-6 text-emerald-500 animate-[bounce_1.5s_ease-in-out_infinite]" />
                  ) : (
                    <Loader2 className="h-6 w-6 animate-spin text-primary-500" />
                  )}
                </div>
                <h1 className={`text-2xl font-bold tracking-tight transition-colors duration-300 ${isCompletedStep ? 'text-emerald-600' : 'text-text-main'}`}>
                  {isCompletedStep ? 'Analysis Complete!' : 'Analyzing Resume'}
                </h1>
                <p className="mt-1.5 text-sm text-text-muted">
                  {isCompletedStep ? 'Your report is ready. Redirecting...' : 'Please wait while we evaluate your application profile.'}
                </p>
              </div>

              {/* Progress Indicator */}
              <div className="mb-8" aria-live="polite">
                <div className="flex justify-between items-center text-xs font-semibold text-text-muted mb-2">
                  <span>{progress.text}</span>
                  <span>{progress.percentage}%</span>
                </div>
                <div 
                  role="progressbar"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-valuenow={progress.percentage}
                  aria-label="Resume analysis progress"
                  className="h-2 w-full bg-surface rounded-full overflow-hidden"
                >
                  <div 
                    className="h-full bg-primary-600 rounded-full transition-all duration-500 ease-out" 
                    style={{ width: `${progress.percentage}%` }}
                  />
                </div>
              </div>

              {/* Steps */}
              <div className="relative space-y-6 pl-1" role="status" aria-live="polite">
                {/* The vertical connector line */}
                <div className="absolute left-[11px] top-3 bottom-3 w-[2px] bg-border z-0"></div>
                
                {getStepsData(analysisStep).map((step) => (
                  <StepItem 
                    key={step.id} 
                    label={step.label} 
                    status={step.status} 
                  />
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl py-12 px-4 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-text-main">Upload Your Resume</h1>
        <p className="mt-2 text-text-muted">Upload your PDF resume to get instant ATS feedback.</p>
      </div>

      {errorMsg && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg bg-rose-50 dark:bg-rose-950/20 p-4 text-sm text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900/30" role="alert">
          <div className="flex items-start gap-3">
            <XCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" aria-hidden="true" />
            <p className="whitespace-pre-line leading-relaxed">{errorMsg}</p>
          </div>
          {(errorMsg.toLowerCase().includes("busy") || 
            errorMsg.toLowerCase().includes("rate limit") || 
            errorMsg.toLowerCase().includes("quota") || 
            errorMsg.toLowerCase().includes("connection") || 
            errorMsg.toLowerCase().includes("offline") || 
            errorMsg.toLowerCase().includes("internet")) && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleAnalyze}
              className="shrink-0 bg-white dark:bg-slate-900 border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950 hover:text-rose-900 dark:hover:text-rose-200 text-rose-800 dark:text-rose-300 font-semibold shadow-sm transition-all"
            >
              Retry
            </Button>
          )}
        </div>
      )}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div 
            {...getRootProps()} 
            className={`flex cursor-pointer flex-col items-center justify-center border-2 border-dashed p-12 sm:p-16 transition-colors
              ${isDragActive ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/20' : 'border-border hover:bg-surface'}
              ${isDragReject ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/20' : ''}
              ${file ? 'bg-surface' : 'bg-card'}
            `}
          >
            <input {...getInputProps()} aria-label="Upload resume PDF file" />
            
            {!file ? (
              <>
                <div className="mb-4 rounded-full bg-primary-100 dark:bg-primary-950/40 p-4 text-primary-600 transition-transform">
                  <UploadCloud className="h-8 w-8" />
                </div>
                <p className="mb-1 text-lg font-medium text-text-main text-center">
                  {isDragActive ? 'Drop your resume here' : 'Drag & drop your PDF resume'}
                </p>
                <p className="text-sm text-text-muted">or click to browse files</p>
              </>
            ) : (
              <div className="flex flex-col items-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-xl bg-primary-100 dark:bg-primary-950/40 text-primary-600 shadow-sm">
                  <File className="h-8 w-8" />
                </div>
                <p className="font-medium text-text-main text-center break-all px-4">{file.name}</p>
                <p className="mt-1 text-sm text-text-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-6 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800 transition-colors"
                  aria-label="Remove uploaded resume file"
                  onClick={(e) => { e.stopPropagation(); setFile(null); setErrorMsg(''); }}
                >
                  Remove file
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="mt-8">
        <label htmlFor="job-desc" className="block text-sm font-medium text-text-main mb-2">
          Job Description (Optional)
        </label>
        <textarea
          id="job-desc"
          rows={4}
          disabled={isAnalyzing}
          placeholder="Paste the job description here for a tailored ATS analysis..."
          className="w-full rounded-lg border border-border bg-card px-4 py-3 text-sm text-text-main placeholder:text-text-muted focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-50 transition-shadow"
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
        />
      </div>

      <div className="mt-8 flex justify-end">
        <Button 
          size="lg" 
          disabled={isAnalyzing} 
          onClick={handleAnalyze}
          className="w-full sm:w-auto shadow-md hover:shadow-lg transition-shadow"
          aria-label={isAnalyzing ? "Processing analysis" : "Analyze Resume"}
        >
          {isAnalyzing ? 'Processing...' : 'Analyze Resume'}
        </Button>
      </div>
    </div>
  );
}

const getProgressInfo = (step) => {
  switch (step) {
    case 'extracting':
      return { text: "Step 2 of 4", percentage: 25 };
    case 'analyzing':
      return { text: "Step 3 of 4", percentage: 50 };
    case 'generating':
      return { text: "Step 4 of 4", percentage: 75 };
    case 'completed':
      return { text: "Step 4 of 4", percentage: 100 };
    default:
      return { text: "Step 1 of 4", percentage: 0 };
  }
};

const getStepsData = (currentStep) => {
  const step1 = {
    id: 'uploaded',
    label: 'Resume Uploaded',
    status: 'completed',
  };

  const step2 = {
    id: 'extracting',
    label: ['analyzing', 'generating', 'completed'].includes(currentStep)
      ? 'Resume Text Extracted'
      : 'Resume Text Extraction',
    status: currentStep === 'extracting'
      ? 'active'
      : (['analyzing', 'generating', 'completed'].includes(currentStep) ? 'completed' : 'pending'),
  };

  const step3 = {
    id: 'analyzing',
    label: ['generating', 'completed'].includes(currentStep)
      ? 'AI Analysis Completed'
      : 'AI Analysis',
    status: currentStep === 'analyzing'
      ? 'active'
      : (['generating', 'completed'].includes(currentStep) ? 'completed' : 'pending'),
  };

  const step4 = {
    id: 'generating',
    label: currentStep === 'completed'
      ? 'ATS Report Generated'
      : (currentStep === 'generating' ? 'ATS Report Generation' : 'ATS Report Pending'),
    status: currentStep === 'completed'
      ? 'completed'
      : (currentStep === 'generating' ? 'active' : 'pending'),
  };

  return [step1, step2, step3, step4];
};

function StepItem({ label, status }) {
  const isCompleted = status === 'completed';
  const isActive = status === 'active';
  const isPending = status === 'pending';

  let statusText = 'Pending';
  if (isCompleted) statusText = 'Completed';
  else if (isActive) statusText = 'In Progress';

  return (
    <div 
      className={`flex items-start gap-4 transition-all duration-300 ${isPending ? 'opacity-50' : 'opacity-100'}`}
      aria-label={`${label} - Status: ${statusText}`}
    >
      <div className="relative flex h-6 w-6 shrink-0 items-center justify-center" role="presentation">
        {isCompleted && (
          <CheckCircle2 className="h-6 w-6 text-emerald-500 bg-card z-10 shrink-0" aria-hidden="true" />
        )}
        {isActive && (
          <div className="h-6 w-6 flex items-center justify-center bg-card z-10 shrink-0" aria-hidden="true">
            <Loader2 className="h-5 w-5 animate-spin text-primary-500" />
          </div>
        )}
        {isPending && (
          <div className="h-5 w-5 rounded-full border-2 border-border bg-card z-10 shrink-0" aria-hidden="true" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4">
          <p className={`text-[15px] font-semibold transition-colors duration-300 
            ${isActive ? 'text-primary-600' : isCompleted ? 'text-text-main' : 'text-text-muted'}`}>
            {label}
          </p>
          <div className="shrink-0 flex" role="presentation">
            {isCompleted && (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
                Completed
              </span>
            )}
            {isActive && (
              <span className="inline-flex items-center gap-1 rounded bg-primary-50 dark:bg-primary-950/20 px-2 py-0.5 text-xs font-semibold text-primary-600 dark:text-primary-400 border border-primary-100 dark:border-primary-900/30 animate-pulse">
                In Progress
              </span>
            )}
            {isPending && (
              <span className="inline-flex items-center gap-1 rounded bg-surface px-2 py-0.5 text-xs font-medium text-text-muted border border-border">
                Pending
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
