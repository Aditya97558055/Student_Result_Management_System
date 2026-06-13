/**
 * pages/student/MyResultsPage.jsx
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { Spinner, EmptyState, GradeBadge, PassFailBadge } from '../../components/common/UIComponents';
import { formatDate } from '../../utils/helpers';

export default function MyResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/results/my-results')
      .then(({ data }) => setResults(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Results</h1>
        <p className="page-subtitle">All published exam results</p>
      </div>

      {results.length === 0 ? (
        <EmptyState title="No results published yet" description="Your results will appear here once they are published by your teacher." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((r) => {
            const pct = r.overallPercentage;
            const colorClass = pct >= 75 ? 'border-green-300 bg-green-50' : pct >= 50 ? 'border-blue-200 bg-blue-50' : pct >= 35 ? 'border-yellow-200 bg-yellow-50' : 'border-red-200 bg-red-50';
            return (
              <div key={r._id} className={`card border-2 hover:shadow-card-md transition-shadow ${colorClass}`}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <span className="badge-blue">{r.examType}</span>
                    <p className="text-xs text-surface-400 mt-1">{r.academicYear}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-surface-900">{pct?.toFixed(1)}%</p>
                    <GradeBadge grade={r.overallGrade} />
                  </div>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs text-surface-500">Total Marks</p>
                    <p className="font-semibold text-surface-800">{r.totalMarksObtained} / {r.totalMaxMarks}</p>
                  </div>
                  <PassFailBadge passed={r.isPassed} />
                </div>

                {/* Mini subject bars */}
                <div className="space-y-1.5 mb-4">
                  {r.marks?.slice(0, 4).map((m) => (
                    <div key={m._id} className="flex items-center gap-2">
                      <span className="text-xs text-surface-500 w-20 truncate">{m.subject?.name}</span>
                      <div className="flex-1 h-1.5 bg-white/60 rounded-full">
                        <div
                          className={`h-1.5 rounded-full ${m.isPassed ? 'bg-primary-400' : 'bg-red-400'}`}
                          style={{ width: `${Math.min(m.percentage, 100)}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-surface-600 w-8 text-right">{m.marksObtained}</span>
                    </div>
                  ))}
                  {r.marks?.length > 4 && <p className="text-xs text-surface-400">+{r.marks.length - 4} more subjects</p>}
                </div>

                <div className="flex gap-2">
                  <Link to={`/student/results/${r._id}`} className="btn-primary btn-sm flex-1 text-center">View Details</Link>
                </div>

                <p className="text-xs text-surface-400 mt-2 text-center">Published {formatDate(r.publishedAt)}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
