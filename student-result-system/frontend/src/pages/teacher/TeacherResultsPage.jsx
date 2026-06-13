/**
 * pages/teacher/TeacherResultsPage.jsx
 */
import { useState, useEffect, useCallback } from 'react';
import api from '../../utils/api';
import { Pagination, EmptyState, SearchInput, Spinner, GradeBadge, PassFailBadge } from '../../components/common/UIComponents';
import { formatDate } from '../../utils/helpers';
import { Link } from 'react-router-dom';

const EXAM_TYPES = ['', 'Unit Test 1', 'Unit Test 2', 'Mid-Term', 'Pre-Final', 'Final', 'Annual'];

export default function TeacherResultsPage() {
  const [results, setResults]       = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [examType, setExamType]     = useState('');

  const fetchResults = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: pagination.limit });
      if (search) params.set('search', search);
      if (examType) params.set('examType', examType);
      const { data } = await api.get(`/results?${params}`);
      setResults(data.data);
      setPagination((p) => ({ ...p, ...data.pagination, page }));
    } catch {}
    finally { setLoading(false); }
  }, [search, examType, pagination.limit]);

  useEffect(() => { fetchResults(1); }, [search, examType]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Results</h1>
        <p className="page-subtitle">Results for your assigned classes</p>
      </div>

      <div className="flex gap-3 mb-4 flex-wrap">
        <SearchInput value={search} onChange={setSearch} placeholder="Search student…" className="flex-1 min-w-48" />
        <select className="select w-40" value={examType} onChange={(e) => setExamType(e.target.value)}>
          {EXAM_TYPES.map((t) => <option key={t} value={t}>{t || 'All Exams'}</option>)}
        </select>
        <Link to="/teacher/enter-marks" className="btn-primary whitespace-nowrap">+ Enter Marks</Link>
      </div>

      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : results.length === 0 ? (
          <EmptyState title="No results found" description="Enter marks using the 'Enter Marks' button" action={<Link to="/teacher/enter-marks" className="btn-primary btn-sm">Enter Marks</Link>} />
        ) : (
          <>
            <div className="table-wrapper rounded-none border-0">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll No.</th>
                    <th>Class</th>
                    <th>Exam</th>
                    <th>Marks</th>
                    <th>%</th>
                    <th>Grade</th>
                    <th>Result</th>
                    <th>Published</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r._id}>
                      <td className="font-medium text-surface-900">{r.student?.user?.name || '—'}</td>
                      <td><span className="font-mono text-xs">{r.student?.rollNumber}</span></td>
                      <td>{r.class}–{r.section}</td>
                      <td><span className="badge-blue">{r.examType}</span></td>
                      <td className="font-mono text-xs">{r.totalMarksObtained}/{r.totalMaxMarks}</td>
                      <td className="font-semibold">{r.overallPercentage?.toFixed(1)}%</td>
                      <td><GradeBadge grade={r.overallGrade} /></td>
                      <td><PassFailBadge passed={r.isPassed} /></td>
                      <td>{r.isPublished ? <span className="badge-green">Yes</span> : <span className="badge-yellow">Pending</span>}</td>
                      <td className="text-xs text-surface-400">{formatDate(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-4">
              <Pagination {...pagination} onPageChange={fetchResults} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
