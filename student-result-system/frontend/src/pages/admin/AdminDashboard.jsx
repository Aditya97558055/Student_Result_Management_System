/**
 * pages/admin/AdminDashboard.jsx
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { StatCard, Spinner, GradeBadge, PassFailBadge } from '../../components/common/UIComponents';
import { formatDate } from '../../utils/helpers';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

const GRADE_COLORS = {
  'A+': '#10b981', 'A': '#22c55e', 'B+': '#14b8a6',
  'B': '#3b82f6', 'C': '#f59e0b', 'D': '#f97316', 'F': '#ef4444',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/admin')
      .then(({ data }) => setStats(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Spinner size="lg" />
    </div>
  );

  const { overview = {}, recentResults = [], gradeDistribution = [], classWiseStats = [] } = stats || {};

  return (
    <div>
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of the student result management system</p>
        </div>
        <span className="text-xs text-surface-400">{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Students" value={overview.totalStudents} sub={`${overview.activeStudents} active`} icon="🎓" color="primary" />
        <StatCard label="Teachers" value={overview.totalTeachers} icon="👨‍🏫" color="green" />
        <StatCard label="Subjects" value={overview.totalSubjects} icon="📚" color="blue" />
        <StatCard label="Pass Rate" value={`${overview.passPercentage ?? 0}%`} sub={`${overview.passedResults} / ${overview.publishedResults} published`} icon="✅" color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Grade distribution pie */}
        <div className="card">
          <h2 className="text-sm font-semibold text-surface-700 mb-4">Grade Distribution</h2>
          {gradeDistribution.length === 0 ? (
            <p className="text-xs text-surface-400 text-center py-8">No results published yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={gradeDistribution} dataKey="count" nameKey="grade" cx="50%" cy="50%" outerRadius={80} label={({ grade, percent }) => `${grade} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {gradeDistribution.map((entry) => (
                    <Cell key={entry.grade} fill={GRADE_COLORS[entry.grade] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip formatter={(val, name) => [val, `Grade ${name}`]} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Class-wise pass rate bar chart */}
        <div className="card lg:col-span-2">
          <h2 className="text-sm font-semibold text-surface-700 mb-4">Class-wise Pass Rate</h2>
          {classWiseStats.length === 0 ? (
            <p className="text-xs text-surface-400 text-center py-8">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={classWiseStats} margin={{ top: 0, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="class" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [`${v}%`, 'Pass Rate']} />
                <Bar dataKey="passRate" name="Pass Rate %" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent results table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-surface-700">Recent Results</h2>
          <Link to="/admin/results" className="text-xs text-primary-600 hover:text-primary-700 font-medium">View all →</Link>
        </div>
        {recentResults.length === 0 ? (
          <p className="text-xs text-surface-400 text-center py-8">No results entered yet</p>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Exam</th>
                  <th>Percentage</th>
                  <th>Grade</th>
                  <th>Status</th>
                  <th>Published</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentResults.map((r) => (
                  <tr key={r._id}>
                    <td className="font-medium text-surface-900">{r.student?.user?.name || '—'}</td>
                    <td>{r.student?.class}</td>
                    <td><span className="badge-blue">{r.examType}</span></td>
                    <td className="font-mono text-sm">{r.overallPercentage?.toFixed(1)}%</td>
                    <td><GradeBadge grade={r.overallGrade} /></td>
                    <td><PassFailBadge passed={r.isPassed} /></td>
                    <td>{r.isPublished ? <span className="badge-green">Yes</span> : <span className="badge-yellow">No</span>}</td>
                    <td className="text-surface-400 text-xs">{formatDate(r.createdAt)}</td>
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
