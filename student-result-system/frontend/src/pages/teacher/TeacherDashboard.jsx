/**
 * pages/teacher/TeacherDashboard.jsx
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { StatCard, Spinner, GradeBadge } from '../../components/common/UIComponents';
import { formatDate } from '../../utils/helpers';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function TeacherDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/teacher')
      .then(({ data }) => setStats(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  const { assignedSubjects = 0, classes = [], totalResults = 0, recentResults = [], subjectPerformance = [] } = stats || {};

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Teacher Dashboard</h1>
        <p className="page-subtitle">Overview of your subjects and student performance</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <StatCard label="Assigned Subjects" value={assignedSubjects} icon="📚" color="primary" />
        <StatCard label="Classes" value={classes.length} sub={classes.join(', ')} icon="🏫" color="blue" />
        <StatCard label="Results Entered" value={totalResults} icon="📊" color="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Subject performance chart */}
        <div className="card">
          <h2 className="text-sm font-semibold text-surface-700 mb-4">Subject-wise Avg Performance</h2>
          {subjectPerformance.length === 0 ? (
            <p className="text-xs text-surface-400 text-center py-8">No results entered yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={subjectPerformance} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="code" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v, n) => [`${v}%`, n === 'avgPercentage' ? 'Avg %' : n]} />
                <Bar dataKey="avgPercentage" name="avgPercentage" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Subject stats table */}
        <div className="card">
          <h2 className="text-sm font-semibold text-surface-700 mb-4">Subject Summary</h2>
          {subjectPerformance.length === 0 ? (
            <p className="text-xs text-surface-400 text-center py-8">No data</p>
          ) : (
            <div className="space-y-3">
              {subjectPerformance.map((s) => (
                <div key={s.code} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium truncate">{s.subject}</span>
                      <span className="text-xs text-surface-500 ml-2">{s.avgPercentage?.toFixed(1)}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-100 rounded-full">
                      <div
                        className="h-1.5 rounded-full bg-primary-500"
                        style={{ width: `${Math.min(s.avgPercentage, 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className={`text-xs font-medium whitespace-nowrap ${s.passRate >= 70 ? 'text-green-600' : s.passRate >= 40 ? 'text-yellow-600' : 'text-red-600'}`}>
                    {s.passRate}% pass
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent results */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-surface-700">Recent Results Entered</h2>
          <Link to="/teacher/results" className="text-xs text-primary-600 font-medium">View all →</Link>
        </div>
        {recentResults.length === 0 ? (
          <p className="text-xs text-surface-400 text-center py-8">No results yet. <Link to="/teacher/enter-marks" className="text-primary-600">Enter marks →</Link></p>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead><tr><th>Student</th><th>Class</th><th>Exam</th><th>%</th><th>Grade</th><th>Published</th><th>Date</th></tr></thead>
              <tbody>
                {recentResults.map((r) => (
                  <tr key={r._id}>
                    <td className="font-medium">{r.student?.user?.name || '—'}</td>
                    <td>{r.class}</td>
                    <td><span className="badge-blue">{r.examType}</span></td>
                    <td>{r.overallPercentage?.toFixed(1)}%</td>
                    <td><GradeBadge grade={r.overallGrade} /></td>
                    <td>{r.isPublished ? <span className="badge-green">Yes</span> : <span className="badge-yellow">No</span>}</td>
                    <td className="text-xs text-surface-400">{formatDate(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
