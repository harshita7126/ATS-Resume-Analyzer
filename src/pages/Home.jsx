import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { FileSearch, Zap, ShieldCheck } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center text-center pt-16 pb-24">
      <div className="mb-6 inline-flex items-center rounded-full border border-primary-200 dark:border-primary-900/50 bg-primary-50 dark:bg-primary-950/40 px-3 py-1 text-sm font-medium text-primary-700 dark:text-primary-300">
        ✨ AI-Powered Resume Analysis
      </div>
      
      <h1 className="mb-6 max-w-3xl text-4xl font-extrabold tracking-tight text-text-main sm:text-5xl lg:text-6xl">
        Optimize Your Resume for <span className="text-primary-600 dark:text-primary-400">Applicant Tracking Systems</span>
      </h1>
      
      <p className="max-w-2xl mx-auto text-center text-text-muted text-lg mt-4 mb-10">
        Get instant feedback, discover missing keywords, and improve your chances of landing your dream job with our advanced resume analyzer.
      </p>
      
      <Button size="lg" onClick={() => navigate('/upload')} className="group">
        Analyze My Resume
        <FileSearch className="ml-2 h-5 w-5 transition-transform group-hover:scale-110" />
      </Button>

      <div className="mt-24 grid w-full max-w-4xl grid-cols-1 gap-8 sm:grid-cols-3">
        <FeatureCard 
          icon={<Zap className="h-6 w-6 text-amber-500" />}
          title="Instant Feedback"
          description="Get an ATS score and actionable insights within seconds of uploading."
        />
        <FeatureCard 
          icon={<FileSearch className="h-6 w-6 text-primary-500" />}
          title="Keyword Analysis"
          description="Identify missing skills and keywords relevant to your target role."
        />
        <FeatureCard 
          icon={<ShieldCheck className="h-6 w-6 text-emerald-500" />}
          title="Privacy First"
          description="Your resume data is processed securely and never shared with third parties."
        />
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-card p-6 shadow-sm border border-border">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-surface">
        {icon}
      </div>
      <h3 className="mb-2 text-lg font-semibold text-text-main">{title}</h3>
      <p className="text-center text-sm text-text-muted">{description}</p>
    </div>
  );
}
