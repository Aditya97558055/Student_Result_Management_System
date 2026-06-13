/**
 * pages/student/ResultDetailPage.jsx — Full result with PDF download
 */
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../utils/api';
import { Spinner, GradeBadge, PassFailBadge } from '../../components/common/UIComponents';
import { generateResultPDF, formatDate, gradeConfig } from '../../utils/helpers';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';
import { useAuth } from '../../context/AuthContext';

export default function ResultDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    api.get(`/results/${id}`)
      .then(({ data }) => setResult(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      // Fetch full student profile
      const { data } = await api.get('/auth/me');
      generateResultPDF(result, data.user, data.user.studentProfile);
    } catch {
      // Fallback: use what we have
      generateResultPDF(result, result?.student?.user, result?.student);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  if (!result) return (
    <div className="text-center py-16">
      <p className="text-surface-500">Result not found.</p>
      <Link to="/student/results" className="text-primary-600 text-sm mt-2 inline-block">← Back to Results</Link>
    </div>
  );

  // Radar chart data
  const radarData = result.marks?.map((m) => ({
    subject: m.subject?.name?.split(' ')[0] || 'N/A',
    score: m.percentage || 0,
    fullMark: 100,
  })) || [];

  const gradeInfo = gradeConfig[result.overallGrade] || gradeConfig['F'];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back link */}
      <Link to="/student/results" className="inline-flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 mb-4 font-medium">
        ← Back to Results
      </Link>

      {/* Header card */}
      <div className="card mb-6 bg-gradient-to-br from-surface-900 to-primary-900 text-white border-0">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="badge bg-white/20 text-white">{result.examType}</span>
              <span className="text-primary-300 text-sm">{result.academicYear}</span>
            </div>
            <h1 className="text-2xl font-bold mb-1">{result.student?.user?.name || user?.name}</h1>
            <p className="text-primary-300 text-sm">
              Roll: {result.student?.rollNumber} · Class {result.student?.class}-{result.student?.section}
            </p>
            <div className="flex items-center gap-3 mt-3">
              <PassFailBadge passed={result.isPassed} />
              <span className="text-primary-200 text-xs">Published {formatDate(result.publishedAt)}</span>
            </div>
          </div>
          <div className="text-center sm:text-right">
            <p className="text-primary-300 text-xs mb-1">Overall Percentage</p>
            <p className="text-5xl font-black">{result.overallPercentage?.toFixed(1)}%</p>
            <div className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg ${gradeInfo.bg}`}>
              <span className={`text-xl font-bold ${gradeInfo.color}`}>{result.overallGrade}</span>
              <span className={`text-sm ${gradeInfo.color}`}>{gradeInfo.label}</span>
            </div>
          </div>
        </div>

        {/* Summary row */}
        <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-white/10">
          <div className="text-center">
            <p className="text-primary-300 text-xs">Total Marks</p>
            <p className="text-2xl font-bold">{result.totalMarksObtained}</p>
            <p className="text-primary-400 text-xs">out of {result.totalMaxMarks}</p>
          </div>
          <div className="text-center">
            <p className="text-primary-300 text-xs">Subjects Passed</p>
            <p className="text-2xl font-bold">{result.marks?.filter((m) => m.isPassed).length}</p>
            <p className="text-primary-400 text-xs">out of {result.marks?.length}</p>
          </div>
          <div className="text-center">
            <p className="text-primary-300 text-xs">Result</p>
            <p className="text-2xl font-bold">{result.isPassed ? '✅' : '❌'}</p>
            <p className="text-primary-400 text-xs">{result.isPassed ? 'PASSED' : 'FAILED'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Radar chart */}
        {radarData.length >= 3 && (
          <div className="card">
            <h2 className="text-sm font-semibold text-surface-700 mb-4">Performance Radar</h2>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                <Radar dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
                <Tooltip formatter={(v) => [`${v}%`, 'Score']} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Subject list */}
        <div className={`card ${radarData.length >= 3 ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <h2 className="text-sm font-semibold text-surface-700 mb-4">Subject-wise Breakdown</h2>
          <div className="space-y-3">
            {result.marks?.map((m) => (
              <div key={m._id} className={`p-3 rounded-xl border ${m.isPassed ? 'border-green-100 bg-green-50/50' : 'border-red-100 bg-red-50/50'}`}>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="font-medium text-surface-800 text-sm">{m.subject?.name}</p>
                    <p className="text-xs text-surface-400">{m.subject?.code}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <GradeBadge grade={m.grade} />
                    <span className={`badge text-xs ${m.isPassed ? 'badge-green' : 'badge-red'}`}>{m.isPassed ? 'Pass' : 'Fail'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 bg-white rounded-full border border-surface-200">
                    <div
                      className={`h-2 rounded-full ${m.isPassed ? 'bg-green-500' : 'bg-red-400'}`}
                      style={{ width: `${Math.min(m.percentage, 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-bold font-mono text-surface-800 whitespace-nowrap">
                    {m.marksObtained} / {m.maxMarks}
                  </span>
                  <span className="text-xs text-surface-500 w-10 text-right">{m.percentage?.toFixed(1)}%</span>
                </div>
                {m.remarks && (
                  <p className="text-xs text-surface-500 mt-1.5 italic">Remarks: {m.remarks}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Download button */}
      <div className="flex justify-center">
        <button
          onClick={handleDownloadPDF}
          disabled={downloading}
          className="btn-primary btn-lg gap-3 shadow-lg shadow-primary-200"
        >
          {downloading ? (
            <>
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Generating PDF…
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Result PDF
            </>
          )}
        </button>
      </div>
    </div>
  );
}
