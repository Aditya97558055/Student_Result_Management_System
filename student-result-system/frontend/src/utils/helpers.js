/**
 * utils/helpers.js — Shared utility functions
 */
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// ── Grade color mapping ────────────────────────────────────────────────────────
export const gradeConfig = {
  'A+': { color: 'text-emerald-700', bg: 'bg-emerald-100', label: 'Outstanding' },
  'A':  { color: 'text-green-700',   bg: 'bg-green-100',   label: 'Excellent'    },
  'B+': { color: 'text-teal-700',    bg: 'bg-teal-100',    label: 'Very Good'    },
  'B':  { color: 'text-blue-700',    bg: 'bg-blue-100',    label: 'Good'         },
  'C':  { color: 'text-yellow-700',  bg: 'bg-yellow-100',  label: 'Average'      },
  'D':  { color: 'text-orange-700',  bg: 'bg-orange-100',  label: 'Pass'         },
  'F':  { color: 'text-red-700',     bg: 'bg-red-100',     label: 'Fail'         },
};

export const getGradeBadgeClass = (grade) => {
  const cfg = gradeConfig[grade] || gradeConfig['F'];
  return `${cfg.bg} ${cfg.color}`;
};

// ── Format date ────────────────────────────────────────────────────────────────
export const formatDate = (dateStr, opts = {}) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', ...opts,
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

// ── Truncate text ──────────────────────────────────────────────────────────────
export const truncate = (str, n = 40) =>
  str && str.length > n ? str.slice(0, n) + '…' : str;

// ── Capitalize first letter ────────────────────────────────────────────────────
export const capitalize = (str) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : '';

// ── Get initials for avatar ────────────────────────────────────────────────────
export const getInitials = (name = '') => {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
};

// ── Percentage color class ─────────────────────────────────────────────────────
export const getPercentageColor = (pct) => {
  if (pct >= 75) return 'text-emerald-600';
  if (pct >= 50) return 'text-blue-600';
  if (pct >= 35) return 'text-yellow-600';
  return 'text-red-600';
};

// ── Build query string from object (skip empty values) ────────────────────────
export const buildQueryString = (params) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, v);
  });
  return qs.toString() ? `?${qs.toString()}` : '';
};

// ── PDF Generation ─────────────────────────────────────────────────────────────
export const generateResultPDF = (result, studentUser, studentProfile) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;

  // ── Header ─────────────────────────────────────────────────────────────────
  doc.setFillColor(79, 70, 229); // primary-600
  doc.rect(0, 0, pageWidth, 36, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('EduTrack', margin, 16);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Student Result Management System', margin, 25);

  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - margin, 25, { align: 'right' });

  // ── Student Info ────────────────────────────────────────────────────────────
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('RESULT CARD', margin, 50);

  const infoY = 58;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);

  const infoLeft = [
    ['Student Name', studentUser?.name || '—'],
    ['Roll Number',  studentProfile?.rollNumber || '—'],
    ['Class',        `${studentProfile?.class || '—'} - ${studentProfile?.section || '—'}`],
  ];
  const infoRight = [
    ['Exam Type',     result.examType],
    ['Academic Year', result.academicYear],
    ['Status',        result.isPassed ? 'PASSED ✓' : 'FAILED ✗'],
  ];

  infoLeft.forEach(([label, value], i) => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, margin, infoY + i * 8);
    doc.setFont('helvetica', 'normal');
    doc.text(value, margin + 34, infoY + i * 8);
  });
  infoRight.forEach(([label, value], i) => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, pageWidth / 2, infoY + i * 8);
    doc.setFont('helvetica', 'normal');
    const color = label === 'Status'
      ? (result.isPassed ? [22, 163, 74] : [220, 38, 38])
      : [71, 85, 105];
    doc.setTextColor(...color);
    doc.text(value, pageWidth / 2 + 30, infoY + i * 8);
    doc.setTextColor(71, 85, 105);
  });

  // ── Marks Table ─────────────────────────────────────────────────────────────
  const tableBody = result.marks.map((m) => [
    m.subject?.name || '—',
    m.subject?.code || '—',
    m.maxMarks,
    m.passMarks,
    m.marksObtained,
    `${m.percentage?.toFixed(1)}%`,
    m.grade,
    m.isPassed ? 'Pass' : 'Fail',
  ]);

  doc.autoTable({
    startY: infoY + 30,
    head: [['Subject', 'Code', 'Max', 'Pass', 'Obtained', '%', 'Grade', 'Result']],
    body: tableBody,
    styles: { fontSize: 9, cellPadding: 3, font: 'helvetica' },
    headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 45 },
      6: { fontStyle: 'bold' },
      7: {
        fontStyle: 'bold',
        textColor: (cell) =>
          cell.raw === 'Pass' ? [22, 163, 74] : [220, 38, 38],
      },
    },
    margin: { left: margin, right: margin },
  });

  // ── Summary ─────────────────────────────────────────────────────────────────
  const finalY = doc.lastAutoTable.finalY + 8;
  doc.setFillColor(240, 242, 255);
  doc.roundedRect(margin, finalY, pageWidth - margin * 2, 28, 3, 3, 'F');

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  const summaryItems = [
    ['Total Marks', `${result.totalMarksObtained} / ${result.totalMaxMarks}`],
    ['Percentage', `${result.overallPercentage?.toFixed(2)}%`],
    ['Overall Grade', result.overallGrade],
  ];

  const colW = (pageWidth - margin * 2) / 3;
  summaryItems.forEach(([label, value], i) => {
    const x = margin + i * colW + colW / 2;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.text(label, x, finalY + 9, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(79, 70, 229);
    doc.text(value, x, finalY + 22, { align: 'center' });
  });

  // ── Footer ──────────────────────────────────────────────────────────────────
  const footerY = doc.internal.pageSize.getHeight() - 14;
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.text('This is a computer-generated document. No signature required.', pageWidth / 2, footerY, {
    align: 'center',
  });

  // ── Save ────────────────────────────────────────────────────────────────────
  const filename = `Result_${studentProfile?.rollNumber || 'student'}_${result.examType.replace(' ', '-')}_${result.academicYear}.pdf`;
  doc.save(filename);
};
