/**
 * pages/admin/ResultsAdminPage.jsx — Admin results view with publish/bulk-publish
 */
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Pagination, EmptyState, SearchInput, Spinner, GradeBadge, PassFailBadge, ConfirmDialog } from '../../components/common/UIComponents';
import { formatDate } from '../../utils/helpers';

const EXAM_TYPES = ['', 'Unit Test 1', 'Unit Test 2', 'Mid-Term', 'Pre-Final', 'Final', 'Annual'];

export default function ResultsAdminPage() {
  const [results, setResults]       = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [filters, setFilters]       = useState({ examType: '', academicYear: '', isPublished: '' });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, result: null });
  const [deleting, setDeleting]     = useState(false);
  const [bulkForm, setBulkForm]     = useState({ examType: 'Final', academicYear: '2024-2025', class: '' });
  const [bulkLoading, setBulkLoading] = useState(false);

  const fetchResults = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: pagination.limit, ...filters });
      if (search) params.set('search', search);
      const { data } = await api.get(`/results?${params}`);
      setResults(data.data);
      setPagination((p) => ({ ...p, ...data.pagination, page }));
    } catch { toast.error('Failed to load results'); }
    finally { setLoading(false); }
  }, [search, filters, pagination.limit]);

  useEffect(() => { fetchResults(1); }, [search, filters]);

  const handlePublish = async (id) => {
    try {
      await api.patch(`/results/${id}/publish`);
      toast.success('Result published');
      fetchResults(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/results/${deleteDialog.result._id}`);
      toast.success('Result deleted');
      setDeleteDialog({ open: false, result: null });
      fetchResults(pagination.page);
    } catch { toast.error('Failed'); }
    finally { setDeleting(false); }
  };

  const handleBulkPublish = async (e) => {
    e.preventDefault();
    if (!bulkForm.examType || !bulkForm.academicYear) {
      toast.error('Exam type and academic year required');
      return;
    }
    setBulkLoading(true);
    try {
      const { data } = await api.patch('/results/publish-bulk', bulkForm);
      toast.success(data.message);
      fetchResults(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setBulkLoading(false); }
  };

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val }));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Results</h1>
        <p className="page-subtitle">{pagination.total} total result records</p>
      </div>

      {/* Bulk Publish */}
      <div className="card mb-4">
        <h2 className="text-sm font-semibold text-surface-700 mb-3">Bulk Publish Results</h2>
        <form onSubmit={handleBulkPublish} className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="label text-xs">Exam Type</label>
            <select className="select w-40" value={bulkForm.examType} onChange={(e) => setBulkForm((f) => ({ ...f, examType: e.target.value }))}>
              {EXAM_TYPES.filter(Boolean).map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-xs">Academic Year</label>
            <input className="input w-36" value={bulkForm.academicYear} onChange={(e) => setBulkForm((f) => ({ ...f, academicYear: e.target.value }))} placeholder="2024-2025" />
          </div>
          <div>
            <label className="label text-xs">Class (optional)</label>
            <input className="input w-24" value={bulkForm.class} onChange={(e) => setBulkForm((f) => ({ ...f, class: e.target.value }))} placeholder="10" />
          </div>
          <button type="submit" disabled={bulkLoading} className="btn-primary">
            {bulkLoading ? 'Publishing…' : '📢 Publish All'}
          </button>
        </form>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by student name or roll…" className="flex-1 min-w-48" />
        <select className="select w-36" value={filters.examType} onChange={(e) => setFilter('examType', e.target.value)}>
          {EXAM_TYPES.map((t) => <option key={t} value={t}>{t || 'All Exams'}</option>)}
        </select>
        <select className="select w-36" value={filters.isPublished} onChange={(e) => setFilter('isPublished', e.target.value)}>
          <option value="">All Status</option>
          <option value="true">Published</option>
          <option value="false">Unpublished</option>
        </select>
        <input className="input w-36" value={filters.academicYear} onChange={(e) => setFilter('academicYear', e.target.value)} placeholder="2024-2025" />
      </div>

      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><Spinner size="lg" /></div>
        ) : results.length === 0 ? (
          <EmptyState title="No results found" description="Adjust filters or enter marks from the teacher panel" />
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
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r._id}>
                      <td className="font-medium">{r.student?.user?.name || '—'}</td>
                      <td><span className="font-mono text-xs">{r.student?.rollNumber}</span></td>
                      <td>{r.class} – {r.section}</td>
                      <td><span className="badge-blue">{r.examType}</span></td>
                      <td className="font-mono text-xs">{r.totalMarksObtained}/{r.totalMaxMarks}</td>
                      <td className="font-semibold">{r.overallPercentage?.toFixed(1)}%</td>
                      <td><GradeBadge grade={r.overallGrade} /></td>
                      <td><PassFailBadge passed={r.isPassed} /></td>
                      <td>
                        {r.isPublished
                          ? <span className="badge-green">Published</span>
                          : <button onClick={() => handlePublish(r._id)} className="badge bg-yellow-100 text-yellow-800 cursor-pointer hover:bg-yellow-200 transition-colors">Publish</button>}
                      </td>
                      <td>
                        <div className="flex gap-1.5">
                          <Link to={`/admin/results`} className="btn-secondary btn-sm text-xs">View</Link>
                          <button onClick={() => setDeleteDialog({ open: true, result: r })} className="btn-danger btn-sm text-xs">Del</button>
                        </div>
                      </td>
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

      <ConfirmDialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, result: null })} onConfirm={handleDelete}
        title="Delete Result" message="This will permanently delete this result record. This cannot be undone." confirmLabel="Delete Permanently" loading={deleting} />
    </div>
  );
}
