import { useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CheckCircle2, XCircle, AlertTriangle, TrendingUp, RefreshCw, Briefcase, Target, Info, Download, Loader2 } from 'lucide-react';
import { groupKeywords, prioritizeKeywords, categorizeSkills } from '../utils/keywordProcessor';
import { generatePDFReport } from '../utils/pdfGenerator';

export default function Analysis() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const data = location.state?.analysisResult;
  const jdProvided = location.state?.jobDescriptionProvided;
  const fileName = location.state?.fileName;

  if (!data) {
    return <Navigate to="/upload" replace />;
  }

  // Basic safety check
  const isValid = data && typeof data.score === 'number';

  if (!isValid) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center">
        <XCircle className="mx-auto h-12 w-12 text-rose-500 mb-4" />
        <h2 className="text-2xl font-bold text-text-main mb-2">Analysis Format Error</h2>
        <p className="text-text-muted mb-8">The AI returned an invalid analysis format or was missing expected fields. We could not process the resume properly. Please try again.</p>
        <Button onClick={() => navigate('/upload')}>Try Again</Button>
      </div>
    );
  }

  // Extract and clamp properties
  const overallScore = Math.min(Math.max(data.score || 0, 0), 100);
  const resumeMatch = Math.min(Math.max(data.resumeMatch || 0, 0), 100);
  const summary = data.executiveSummary || "";
  
  // Re-categorize on the fly to fix cached browser states
  const rawSkills = data.skills || {};
  const allSkillsRaw = [
    ...(rawSkills.languages || []),
    ...(rawSkills.frontend || []),
    ...(rawSkills.backend || []),
    ...(rawSkills.tools || [])
  ];
  const skills = allSkillsRaw.length > 0 
    ? categorizeSkills(allSkillsRaw) 
    : { languages: [], frontend: [], backend: [], tools: [] };
    
  const missingKeywordsRaw = data.missingKeywords || [];
  const strengths = data.strengths || [];
  const weaknesses = data.weaknesses || [];
  const matchedSkills = data.matchedSkills || [];
  const missingSkillsRaw = data.missingSkills || [];
  // Group and prioritize missing keywords
  const allMissingKeywordsRaw = [...missingKeywordsRaw, ...missingSkillsRaw];
  const groupedMissing = groupKeywords(allMissingKeywordsRaw);
  const prioritizedMissing = prioritizeKeywords(groupedMissing);

  // Use the realistic score breakdown provided by AI
  const scoreBreakdown = data.scoreBreakdown || {
    keywords: 0,
    technicalSkills: 0,
    projects: 0,
    formatting: 0,
    education: 0
  };

  const handleDownload = async () => {
    if (isGeneratingPDF) return;
    setIsGeneratingPDF(true);
    setDownloadError('');
    try {
      await new Promise(r => setTimeout(r, 100)); // small delay for UI to render loading state
      const candidateNameToPass = data.candidateName && data.candidateName !== "Applicant" ? data.candidateName : (fileName ? fileName.replace('.pdf', '').replace(/[-_]/g, ' ') : "Applicant");
      generatePDFReport({ ...data, skills }, scoreBreakdown, candidateNameToPass, jdProvided, prioritizedMissing);
    } catch (error) {
      console.error("Error generating PDF", error);
      setDownloadError("Failed to generate report. Please try again.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  // Determine overall score color and label
  let scoreColorText = "text-rose-600";
  let scoreLabel = "Needs Improvement";
  if (overallScore >= 80) {
    scoreColorText = "text-emerald-600";
    scoreLabel = "Excellent";
  } else if (overallScore >= 60) {
    scoreColorText = "text-amber-500";
    scoreLabel = "Average";
  }

  let matchColorText = "text-rose-600";
  let matchLabel = "Poor Match";
  if (resumeMatch >= 80) {
    matchColorText = "text-emerald-600";
    matchLabel = "Good Match";
  } else if (resumeMatch >= 60) {
    matchColorText = "text-amber-500";
    matchLabel = "Average Match";
  }

  return (
    <div className="mx-auto max-w-[1400px] w-full py-8 px-4 sm:px-6 lg:px-8">
      <div className="mb-8 bg-card p-6 rounded-2xl shadow-sm border border-border overflow-hidden">
        {/* Desktop layout: wraps gracefully on medium laptops */}
        <div className="hidden md:flex md:flex-wrap md:items-end md:gap-x-6 md:gap-y-4">
          {/* Title — takes available space, pushes scores to the right */}
          <div className="shrink-0 mr-auto">
            <h1 className="text-3xl font-bold tracking-tight text-text-main">Analysis Results</h1>
            <p className="mt-2 text-text-muted text-lg">
              Based on your upload, here is how your resume performs.
            </p>
          </div>

          {/* Score cards */}
          <div className="flex gap-6 items-end bg-surface p-4 rounded-xl border border-border">
            <div className="flex flex-col items-end">
              <span className="text-sm font-semibold text-text-muted uppercase tracking-wider flex items-center gap-1.5 mb-1">
                Overall ATS Score
                <Info 
                  className="h-4 w-4 text-text-muted cursor-help hover:text-primary-500 transition-colors" 
                  title="ATS score is AI-generated based on skills, projects, achievements, keyword coverage, and resume quality." 
                />
              </span>
              <div className={`text-5xl font-black tracking-tight ${scoreColorText}`}>{overallScore}%</div>
              <div className={`text-sm font-medium mt-1 ${scoreColorText}`}>{scoreLabel}</div>
            </div>
            {jdProvided && resumeMatch > 0 && (
              <div className="flex flex-col items-end pl-6 border-l-2 border-border">
                <span className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-1">Job Match</span>
                <div className={`text-5xl font-black tracking-tight ${matchColorText}`}>{resumeMatch}%</div>
                <div className={`text-sm font-medium mt-1 ${matchColorText}`}>{matchLabel}</div>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3 relative">
            {downloadError && (
              <div className="absolute -bottom-8 right-0 text-rose-500 text-sm font-medium">
                {downloadError}
              </div>
            )}
            <Button variant="outline" onClick={() => navigate('/upload')} className="shadow-sm hover:shadow-md transition-shadow whitespace-nowrap">
              <RefreshCw className="mr-2 h-4 w-4 shrink-0" />
              Analyze Another Resume
            </Button>
            <Button onClick={handleDownload} disabled={isGeneratingPDF} className="shadow-sm hover:shadow-md transition-shadow whitespace-nowrap">
              {isGeneratingPDF ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating PDF...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4 shrink-0" />
                  Download ATS Report
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Mobile layout: stacked rows */}
        <div className="flex flex-col gap-4 md:hidden">
          {/* Row 1: Title */}
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-main">Analysis Results</h1>
            <p className="mt-1 text-text-muted text-base">
              Based on your upload, here is how your resume performs.
            </p>
          </div>

          {/* Row 2: ATS Score and Job Match side by side */}
          <div className="grid grid-cols-2 gap-3 w-full">
            <div className="flex flex-col items-center bg-surface p-4 rounded-xl border border-border">
              <span className="text-xs font-semibold text-text-muted uppercase tracking-wider flex items-center gap-1 mb-1 text-center">
                ATS Score
                <Info 
                  className="h-3.5 w-3.5 text-text-muted cursor-help shrink-0" 
                  title="ATS score is AI-generated based on skills, projects, achievements, keyword coverage, and resume quality." 
                />
              </span>
              <div className={`text-4xl font-black tracking-tight ${scoreColorText}`}>{overallScore}%</div>
              <div className={`text-xs font-medium mt-1 ${scoreColorText}`}>{scoreLabel}</div>
            </div>
            {jdProvided && resumeMatch > 0 ? (
              <div className="flex flex-col items-center bg-surface p-4 rounded-xl border border-border">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-1 text-center">Job Match</span>
                <div className={`text-4xl font-black tracking-tight ${matchColorText}`}>{resumeMatch}%</div>
                <div className={`text-xs font-medium mt-1 ${matchColorText}`}>{matchLabel}</div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center bg-surface/50 p-4 rounded-xl border border-dashed border-border">
                <span className="text-xs text-text-muted text-center">No job description provided</span>
              </div>
            )}
          </div>

          {/* Row 3: Analyze Another Resume - full width */}
          <Button variant="outline" onClick={() => navigate('/upload')} className="w-full shadow-sm hover:shadow-md transition-shadow">
            <RefreshCw className="mr-2 h-4 w-4" />
            Analyze Another Resume
          </Button>

          {/* Row 4: Download ATS Report - full width */}
          <div className="relative">
            {downloadError && (
              <div className="mb-2 text-rose-500 text-sm font-medium text-center">
                {downloadError}
              </div>
            )}
            <Button onClick={handleDownload} disabled={isGeneratingPDF} className="w-full shadow-sm hover:shadow-md transition-shadow">
              {isGeneratingPDF ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating PDF...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Download ATS Report
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <Card className="mb-8 shadow-sm border-border">
        <CardHeader className="pb-4 border-b border-border/30 mb-2">
          <CardTitle className="text-xl">ATS Score Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <BreakdownRow label="Keywords Match" score={scoreBreakdown.keywords} max={40} />
            <BreakdownRow label="Technical Skills" score={scoreBreakdown.technicalSkills} max={20} />
            <BreakdownRow label="Projects & Experience" score={scoreBreakdown.projects} max={20} />
            <BreakdownRow label="Resume Structure & Formatting" score={scoreBreakdown.formatting} max={10} />
            <BreakdownRow label="Education & Certifications" score={scoreBreakdown.education} max={10} />
          </div>
        </CardContent>
      </Card>

      {summary && (
        <Card className="mb-8 border-border bg-gradient-to-r from-primary-50/10 to-card shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-primary-100 dark:bg-primary-950/40 rounded-lg text-primary-600 dark:text-primary-400">
                <Briefcase className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-bold text-text-main">Executive Summary</h3>
            </div>
            <p className="text-text-main leading-relaxed text-lg">{summary}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Column - Job Match Details & Missing Keywords */}
        <div className="space-y-8 lg:col-span-1">
          {jdProvided && (
            <Card className="border-indigo-200 dark:border-indigo-900/40 bg-indigo-50/50 dark:bg-indigo-950/20 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 dark:bg-indigo-950/40 rounded-lg text-indigo-600 dark:text-indigo-400">
                    <Target className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-indigo-900 dark:text-indigo-300 text-xl">Job Match Skills</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="text-sm font-bold text-indigo-900/70 dark:text-indigo-300/85 uppercase tracking-wider mb-3">Matched Requirements</h4>
                  <div className="flex flex-wrap gap-2">
                    {matchedSkills.length > 0 ? (
                      matchedSkills.map((skill, idx) => (
                        <Badge key={idx} className="bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200 hover:-translate-y-0.5 transition-transform px-3 py-1 shadow-sm whitespace-normal text-left">{skill}</Badge>
                      ))
                    ) : (
                      <p className="text-sm text-text-muted italic">No specific matching skills found.</p>
                    )}
                  </div>
                </div>

                {resumeMatch > 0 && (
                  <div className="bg-card/60 p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/30">
                    <h4 className="text-sm font-bold text-text-main mb-3">Make Match Factors</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-100 dark:border-emerald-900/30 flex flex-col items-center justify-center shadow-sm">
                        <span className="text-2xl font-black text-emerald-600">{matchedSkills.length}</span>
                        <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider text-center mt-1">Matched Skills</span>
                      </div>
                      <div className="bg-rose-50 dark:bg-rose-950/20 p-3 rounded-lg border border-rose-100 dark:border-rose-900/30 flex flex-col items-center justify-center shadow-sm">
                        <span className="text-2xl font-black text-rose-600">{allMissingKeywordsRaw.length}</span>
                        <span className="text-xs font-semibold text-rose-800 dark:text-rose-400 uppercase tracking-wider text-center mt-1">Missing Skills</span>
                      </div>
                      <div className="bg-indigo-50 dark:bg-indigo-950/20 p-3 rounded-lg border border-indigo-100 dark:border-indigo-900/30 flex flex-col items-center justify-center shadow-sm">
                        <span className="text-2xl font-black text-indigo-600">{Math.round((scoreBreakdown.keywords / 40) * 100) || 0}%</span>
                        <span className="text-xs font-semibold text-indigo-800 dark:text-indigo-400 uppercase tracking-wider text-center mt-1">Keyword Coverage</span>
                      </div>
                      <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg border border-amber-100 dark:border-amber-900/30 flex flex-col items-center justify-center shadow-sm">
                        <span className="text-2xl font-black text-amber-600">{Math.round((scoreBreakdown.technicalSkills / 20) * 100) || 0}%</span>
                        <span className="text-xs font-semibold text-amber-800 dark:text-amber-400 uppercase tracking-wider text-center mt-1">Tech Skills Coverage</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card className="shadow-sm hover:shadow-md transition-shadow h-full max-h-min border-border">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 dark:bg-amber-950/40 rounded-lg text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <CardTitle className="text-xl">Missing Keywords</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="mb-5 text-sm text-text-muted">Consider adding these high-impact keywords expected for this role to pass ATS filters.</p>
              {groupedMissing.length > 0 ? (
                <div className="space-y-4 w-full">
                  {prioritizedMissing.high.length > 0 && (
                    <div className="w-full">
                      <h4 className="text-sm font-bold text-rose-600 uppercase tracking-wider mb-2">High Priority</h4>
                      <ul className="flex flex-wrap gap-2 w-full m-0 p-0 list-none">
                        {prioritizedMissing.high.map((kw, idx) => renderKeyword(kw, idx, 'high'))}
                      </ul>
                    </div>
                  )}
                  {prioritizedMissing.medium.length > 0 && (
                    <div className="w-full">
                      <h4 className="text-sm font-bold text-amber-600 uppercase tracking-wider mb-2">Medium Priority</h4>
                      <ul className="flex flex-wrap gap-2 w-full m-0 p-0 list-none">
                        {prioritizedMissing.medium.map((kw, idx) => renderKeyword(kw, idx, 'medium'))}
                      </ul>
                    </div>
                  )}
                  {prioritizedMissing.low.length > 0 && (
                    <div className="w-full">
                      <h4 className="text-sm font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">Low Priority</h4>
                      <ul className="flex flex-wrap gap-2 w-full m-0 p-0 list-none">
                        {prioritizedMissing.low.map((kw, idx) => renderKeyword(kw, idx, 'low'))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-lg border border-emerald-100 dark:border-emerald-900/30">
                  <CheckCircle2 className="h-4 w-4" />
                  No major keywords missing!
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Strengths, Weaknesses, Skills */}
        <div className="space-y-8 lg:col-span-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            <Card className="shadow-sm hover:shadow-md transition-shadow border-border">
              <CardHeader className="pb-4 border-b border-border/30 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 dark:bg-emerald-950/40 rounded-lg text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-xl">Resume Strengths</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                {strengths.length > 0 ? (
                  strengths.map((str, idx) => (
                    <InsightItem key={idx} text={str} />
                  ))
                ) : (
                  <p className="text-sm text-text-muted italic">No specific strengths identified.</p>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-sm hover:shadow-md transition-shadow border-border">
              <CardHeader className="pb-4 border-b border-border/30 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-rose-100 dark:bg-rose-950/40 rounded-lg text-rose-600 dark:text-rose-400">
                    <XCircle className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-xl">Areas for Improvement</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                {weaknesses.length > 0 ? (
                  weaknesses.map((wk, idx) => (
                    <InsightItem key={idx} isNegative text={wk} />
                  ))
                ) : (
                  <p className="text-sm text-text-muted italic flex items-center gap-2 bg-surface p-3 rounded-lg border border-border">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    No major weaknesses identified.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-sm hover:shadow-md transition-shadow border-border">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-100 dark:bg-primary-950/40 rounded-lg text-primary-600 dark:text-primary-400">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <CardTitle className="text-xl">Skills Analysis</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2">
                <SkillCategory title="Languages" items={skills.languages} />
                <SkillCategory title="Frontend" items={skills.frontend} />
                <SkillCategory title="Backend" items={skills.backend} />
                <SkillCategory title="Tools & Other" items={skills.tools} isOutline />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}function SkillCategory({ title, items, isOutline = false }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 hover:bg-surface transition-colors shadow-sm">
      <h4 className="mb-4 font-bold text-text-main tracking-tight">{title}</h4>
      <div className="flex flex-wrap gap-2">
        {items && items.length > 0 ? (
          items.map((s, i) => (
            <Badge 
              key={i} 
              variant={isOutline ? "outline" : "primary"}
              className="hover:-translate-y-0.5 transition-transform px-2.5 py-0.5 shadow-sm bg-card whitespace-normal text-left"
            >
              {s}
            </Badge>
          ))
        ) : (
          <span className="text-sm text-text-muted italic">None detected</span>
        )}
      </div>
    </div>
  );
}

function InsightItem({ text, isNegative = false }) {
  return (
    <div className="flex items-start gap-3 group">
      <div className="mt-1.5 shrink-0 transition-transform group-hover:scale-110">
        {isNegative ? (
          <div className="h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]" />
        ) : (
          <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
        )}
      </div>
      <p className="text-[15px] text-text-muted leading-relaxed font-medium group-hover:text-text-main transition-colors">{text}</p>
    </div>
  );
}

function BreakdownRow({ label, score, max }) {
  const percentage = Math.round((score / max) * 100) || 0;
  
  let barColor = "bg-rose-500";
  let textColor = "text-rose-500";
  if (percentage >= 80) { barColor = "bg-emerald-500"; textColor = "text-emerald-500"; }
  else if (percentage >= 60) { barColor = "bg-amber-500"; textColor = "text-amber-500"; }

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <span className="font-semibold text-text-main">{label}</span>
        <span className="font-bold text-text-main">{score}/{max} <span className={`font-medium ml-1 ${textColor}`}>({percentage}%)</span></span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
        <div className={`h-full rounded-full ${barColor} transition-all duration-1000`} style={{ width: `${percentage}%` }}></div>
      </div>
    </div>
  );
}


function renderKeyword(kw, idx, priority) {
  let badgeVariant = "outline";
  if (priority === 'high') badgeVariant = "danger";
  else if (priority === 'medium') badgeVariant = "warning";

  if (kw.length > 25) {
    return (
      <li key={idx} className="w-full">
        <Badge 
          variant={badgeVariant} 
          className="hover:-translate-y-0.5 transition-transform px-3 py-1.5 shadow-sm w-full flex items-start gap-2 whitespace-normal text-left font-medium"
        >
          <span className="mt-0.5 font-bold">•</span>
          <span className="flex-1 leading-tight break-words">{kw}</span>
        </Badge>
      </li>
    );
  }
  return (
    <li key={idx} className="block">
      <Badge 
        variant={badgeVariant} 
        className="hover:-translate-y-0.5 transition-transform px-3 py-1 shadow-sm whitespace-normal text-left font-medium"
      >
        {kw}
      </Badge>
    </li>
  );
}
