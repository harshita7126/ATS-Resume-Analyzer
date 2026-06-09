import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export function generatePDFReport(data, scoreBreakdown, candidateNameStr, jdProvided, prioritizedMissing) {
  const doc = new jsPDF();
  
  let candidateName = candidateNameStr || 'Applicant';

  const overallScore = data.score || 0;
  const resumeMatch = data.resumeMatch || 0;

  const margin = 14;
  let yPos = 20;

  // Modern Header background
  doc.setFillColor(30, 41, 59); // slate-800
  doc.rect(0, 0, 210, 30, 'F');

  // Decorative Logo Icon (Circle with a checkmark)
  doc.setFillColor(99, 102, 241); // indigo-500
  doc.circle(20, 15, 6, 'F');
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(1.5);
  doc.line(17, 15, 19, 17);
  doc.line(19, 17, 23, 12);

  // Title
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text('ATS Resume Analyzer', 32, 21);

  yPos = 40;

  // Candidate Info
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.setFont(undefined, 'bold');
  doc.text(`Candidate: ${candidateName}`, margin, yPos);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105); // slate-500
  doc.setFont(undefined, 'normal');
  doc.text(`Role: ${data.jobRole || 'Applicant'}`, margin, yPos + 6);
  const analyzedOn = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
  doc.text(`Analyzed On: ${analyzedOn}`, margin, yPos + 12);

  // Summary Metrics Score Boxes
  let boxY = 38;
  doc.setTextColor(255, 255, 255);
  
  // Score Box
  let atsColor = [244, 63, 94]; // rose-500
  let atsLabel = "Needs Improvement";
  if (overallScore >= 80) { atsColor = [16, 185, 129]; atsLabel = "Excellent"; }
  else if (overallScore >= 60) { atsColor = [245, 158, 11]; atsLabel = "Average"; }

  doc.setFillColor(...atsColor);
  doc.roundedRect(110, boxY, 86, 20, 2, 2, 'F');
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text('Overall ATS Score', 115, boxY + 7);
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text(`${overallScore}% (${atsLabel})`, 115, boxY + 15);
  
  // Match Box
  if (jdProvided && resumeMatch > 0) {
    boxY += 24;
    let matchColor = [244, 63, 94];
    let matchLabel = "Poor Match";
    if (resumeMatch >= 80) { matchColor = [16, 185, 129]; matchLabel = "Good Match"; }
    else if (resumeMatch >= 60) { matchColor = [245, 158, 11]; matchLabel = "Average Match"; }

    doc.setFillColor(...matchColor);
    doc.roundedRect(110, boxY, 86, 20, 2, 2, 'F');
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text('Job Match Score', 115, boxY + 7);
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text(`${resumeMatch}% (${matchLabel})`, 115, boxY + 15);
  }

  yPos = Math.max(yPos + 24, boxY + 28);

  // Helper to draw section headers
  const drawSectionHeader = (title) => {
    if (yPos > 260) { doc.addPage(); yPos = 20; }
    // Draw background
    doc.setFillColor(248, 250, 252); // slate-50
    doc.rect(margin, yPos - 6, 182, 10, 'F');
    // Draw left accent bar
    doc.setFillColor(99, 102, 241); // indigo-500
    doc.rect(margin, yPos - 6, 2, 10, 'F');
    // Draw bottom border
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.5);
    doc.line(margin, yPos + 4, 196, yPos + 4);
    
    doc.setFontSize(14);
    doc.setTextColor(30, 41, 59); // slate-800
    doc.setFont(undefined, 'bold');
    doc.text(title, margin + 5, yPos + 1);
    yPos += 12;
  };

  // Executive Summary
  if (data.executiveSummary) {
    drawSectionHeader('Executive Summary');
    doc.setFontSize(11);
    doc.setTextColor(71, 85, 105);
    doc.setFont(undefined, 'normal');
    const summaryLines = doc.splitTextToSize(data.executiveSummary, 182);
    doc.text(summaryLines, margin, yPos);
    yPos += summaryLines.length * 5 + 8;
  }

  // Strengths
  if (data.strengths && data.strengths.length > 0) {
    drawSectionHeader('Resume Strengths');
    const strengthsData = data.strengths.map(s => [s]);
    autoTable(doc, {
      startY: yPos,
      body: strengthsData,
      theme: 'plain',
      styles: { cellPadding: 2.5, fontSize: 10, textColor: [51, 65, 85] },
      columnStyles: { 0: { cellWidth: 182 } },
      didParseCell: function (data) {
        data.cell.text = '• ' + data.cell.text;
      }
    });
    yPos = doc.lastAutoTable.finalY + 8;
  }

  // Areas for Improvement
  if (data.weaknesses && data.weaknesses.length > 0) {
    drawSectionHeader('Areas for Improvement');
    const weaknessData = data.weaknesses.map(w => [w]);
    autoTable(doc, {
      startY: yPos,
      body: weaknessData,
      theme: 'plain',
      styles: { cellPadding: 2.5, fontSize: 10, textColor: [51, 65, 85] },
      columnStyles: { 0: { cellWidth: 182 } },
      didParseCell: function (data) {
        data.cell.text = '• ' + data.cell.text;
      }
    });
    yPos = doc.lastAutoTable.finalY + 8;
  }

  // Missing Keywords
  const high = prioritizedMissing?.high || [];
  const medium = prioritizedMissing?.medium || [];
  const low = prioritizedMissing?.low || [];
  if (high.length > 0 || medium.length > 0 || low.length > 0) {
    drawSectionHeader('Missing Keywords');

    const drawKeywords = (title, words, color) => {
      if (!words || words.length === 0) return;
      if (yPos > 270) { doc.addPage(); yPos = 20; }
      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(...color);
      doc.text(title, margin, yPos);
      yPos += 5;
      doc.setFont(undefined, 'normal');
      doc.setTextColor(71, 85, 105);
      const kwLines = doc.splitTextToSize(words.join(', '), 182);
      doc.text(kwLines, margin, yPos);
      yPos += kwLines.length * 5 + 4;
    };

    drawKeywords('High Priority', high, [225, 29, 72]); // rose-600
    drawKeywords('Medium Priority', medium, [217, 119, 6]); // amber-600
    drawKeywords('Low Priority', low, [100, 116, 139]); // slate-500
    
    yPos += 4;
  }

  // ATS Score Breakdown
  if (scoreBreakdown) {
    drawSectionHeader('ATS Score Breakdown');
    
    const breakdownItems = [
      { label: 'Keywords Match', score: scoreBreakdown.keywords, max: 40 },
      { label: 'Technical Skills', score: scoreBreakdown.technicalSkills, max: 20 },
      { label: 'Projects & Experience', score: scoreBreakdown.projects, max: 20 },
      { label: 'Resume Structure & Formatting', score: scoreBreakdown.formatting, max: 10 },
      { label: 'Education & Certifications', score: scoreBreakdown.education, max: 10 }
    ];

    const breakdownData = breakdownItems.map(item => {
      const percentage = Math.round((item.score / item.max) * 100) || 0;
      return [item.label, `${item.score}/${item.max} (${percentage}%)`, ''];
    });

    autoTable(doc, {
      startY: yPos + 2,
      head: [['Category', 'Score', 'Progress']],
      body: breakdownData,
      theme: 'grid',
      headStyles: { fillColor: [99, 102, 241], textColor: [255,255,255] }, // indigo-500
      styles: { fontSize: 10, cellPadding: 4, valign: 'middle', textColor: [51, 65, 85] },
      columnStyles: {
        0: { cellWidth: 70, fontStyle: 'bold' },
        1: { cellWidth: 32 },
        2: { cellWidth: 80 }
      },
      didDrawCell: function(data) {
        if (data.section === 'body' && data.column.index === 2) {
          const itemIndex = data.row.index;
          const item = breakdownItems[itemIndex];
          const percentage = Math.round((item.score / item.max) * 100) || 0;
          
          let color = [244, 63, 94]; // Red
          if (percentage >= 80) color = [16, 185, 129]; // Green
          else if (percentage >= 60) color = [245, 158, 11]; // Yellow
          
          const x = data.cell.x + 3;
          const y = data.cell.y + (data.cell.height / 2) - 2;
          const width = data.cell.width - 6;
          
          // Background bar
          doc.setFillColor(241, 245, 249); // slate-100
          doc.roundedRect(x, y, width, 4, 1, 1, 'F');
          
          // Progress bar
          if (percentage > 0) {
            const progressWidth = (percentage / 100) * width;
            doc.setFillColor(...color);
            doc.roundedRect(x, y, progressWidth, 4, 1, 1, 'F');
          }
        }
      }
    });
    yPos = doc.lastAutoTable.finalY + 8;
  }

  // Skills Analysis
  drawSectionHeader('Skills Analysis');
  
  const languages = (data.skills?.languages || []).join(', ') || 'None detected';
  const frontend = (data.skills?.frontend || []).join(', ') || 'None detected';
  const backend = (data.skills?.backend || []).join(', ') || 'None detected';
  const tools = (data.skills?.tools || []).join(', ') || 'None detected';
  
  const skillsData = [
    ['Languages', languages],
    ['Frontend', frontend],
    ['Backend', backend],
    ['Tools & Other', tools]
  ];

  autoTable(doc, {
    startY: yPos + 2,
    head: [['Category', 'Identified Skills']],
    body: skillsData,
    theme: 'grid',
    headStyles: { fillColor: [99, 102, 241], textColor: [255,255,255] },
    styles: { fontSize: 10, cellPadding: 4, textColor: [51, 65, 85] },
    columnStyles: {
      0: { cellWidth: 40, fontStyle: 'bold' },
      1: { cellWidth: 142 }
    }
  });

  // Add Footers
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    
    // Top border line for footer
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.5);
    doc.line(margin, 280, 196, 280);

    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.setFont(undefined, 'normal');
    doc.text(`Generated by ATS Resume Analyzer | ${analyzedOn}`, margin, 286);
    doc.text(`Page ${i} of ${pageCount}`, 196 - margin, 286, { align: 'right' });
  }

  // Download the PDF
  const safeName = candidateName.replace(/[^a-z0-9]/gi, '_');
  doc.save(`ATS_Report_${safeName}.pdf`);
}
