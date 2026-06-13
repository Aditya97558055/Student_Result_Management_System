/**
 * pages/student/StudentDashboard.jsx
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { StatCard, Spinner, GradeBadge, PassFailBadge } from '../../components/common/UIComponents';
import { getInitials, formatDate } from '../../utils/helpers';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function StudentDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/student')
      .then(({ data }) => setStats(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  const {
    student, totalExams = 0, passedExams = 0,
    bestResult, latestResult, performanceTrend = [], subjectWiseBest = [],
  } = stats || {};

  const user = student?.user;

  return (
    <div>
      {/* Profile header */}
      <div className="card mb-6 bg-gradient-to-r from-primary-600 to-primary-700 text-white border-0">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <span className="text-xl font-bold">{getInitials(user?.name)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold">{user?.name}</h1>
            <p className="text-primary-200 text-sm">Roll No: {student?.rollNumber} · Class {student?.class}-{student?.section}</p>
            <p className="text-primary-300 text-xs">{student?.academicYear}</p>
          </div>
          <div className="hidden sm:block text-right">
            <p className="text-primary-200 text-xs">Best Grade</p>
            <p className="text-3xl font-bold">{bestResult?.overallGrade || '—'}</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Exams Taken" value={totalExams} icon="📝" color="primary" />
        <StatCard label="Exams Passed" value={passedExams} sub={`${totalExams > 0 ? Math.round((passedExams / totalExams) * 100) : 0}% pass rate`} icon="✅" color="green" />
        <StatCard label="Best %" value={bestResult ? `${bestResult.overallPercentage?.toFixed(1)}%` : '—'} sub={bestResult?.examType} icon="🏆" color="amber" />
        <StatCard label="Latest %" value={latestResult ? `${latestResult.overallPercentage?.toFixed(1)}%` : '—'} sub={latestResult?.examType} icon="📊" color="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Performance trend */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-surface-700">Performance Trend</h2>
            <Link to="/student/results" className="text-xs text-primary-600 font-medium">View all →</Link>
          </div>
          {performanceTrend.length < 2 ? (
            <p className="text-xs text-surface-400 text-center py-8">Take more exams to see your trend</p>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={performanceTrend} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="examType" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => [`${v}%`, 'Percentage']} />
                <Line type="monotone" dataKey="percentage" stroke="#6366f1" strokeWidth={2} dot={{ r: 4, fill: '#6366f1' }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Subject-wise best */}
        <div className="card">
          <h2 className="text-sm font-semibold text-surface-700 mb-4">Subject Best Scores</h2>
          {subjectWiseBest.length === 0 ? (
            <p className="text-xs text-surface-400 text-center py-8">No results yet</p>
          ) : (
            <div className="space-y-3">
              {subjectWiseBest.map((s) => (
                <div key={s.code}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-surface-700 truncate">{s.subject}</span>
                    <div className="flex items-center gap-1.5 ml-2">
                      <GradeBadge grade={s.grade} />
                      <span className="text-xs text-surface-500">{s.percentage?.toFixed(0)}%</span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-surface-100 rounded-full">
                    <div
                      className={`h-1.5 rounded-full ${s.percentage >= 70 ? 'bg-green-400' : s.percentage >= 35 ? 'bg-yellow-400' : 'bg-red-400'}`}
                      style={{ width: `${Math.min(s.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Latest result preview */}
      {latestResult && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-surface-700">Latest Result — {latestResult.examType}</h2>
              <p className="text-xs text-surface-400">{latestResult.academicYear}</p>
            </div>
            <div className="flex items-center gap-3">
              <PassFailBadge passed={latestResult.isPassed} />
              <Link to={`/student/results/${latestResult._id}`} className="btn-secondary btn-sm">View Details</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-surface-50 rounded-xl p-3 text-center">
              <p className="text-xs text-surface-500">Total Marks</p>
              <p className="text-xl font-bold text-surface-900">{latestResult.totalMarksObtained}</p>
              <p className="text-xs text-surface-400">out of {latestResult.totalMaxMarks}</p>
            </div>
            <div className="bg-primary-50 rounded-xl p-3 text-center">
              <p className="text-xs text-primary-500">Percentage</p>
              <p className="text-xl font-bold text-primary-700">{latestResult.overallPercentage?.toFixed(2)}%</p>
            </div>
            <div className="bg-surface-50 rounded-xl p-3 text-center">
              <p className="text-xs text-surface-500">Overall Grade</p>
              <p className="text-2xl font-bold">{latestResult.overallGrade}</p>
            </div>
            <div className="bg-surface-50 rounded-xl p-3 text-center">
              <p className="text-xs text-surface-500">Subjects</p>
              <p className="text-xl font-bold">{latestResult.marks?.length}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
