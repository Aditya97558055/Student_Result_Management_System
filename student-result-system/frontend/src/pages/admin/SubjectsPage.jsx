/**
 * pages/admin/SubjectsPage.jsx — Admin subject management
 */
import { useState, useEffect, useCallback } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Modal, EmptyState, ConfirmDialog, SearchInput, Spinner, Pagination } from '../../components/common/UIComponents';

const INITIAL_FORM = { name: '', code: '', class: '', maxMarks: 100, passMarks: '', teacher: '', description: '' };

export default function SubjectsPage() {
  const [subjects, setSubjects]     = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [teachers, setTeachers]     = useState([]);
  const [modal, setModal]           = useState({ open: false, mode: 'create', subject: null });
  const [form, setForm]             = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving]         = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, subject: null });
  const [deleting, setDeleting]     = useState(false);

  const fetchSubjects = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: pagination.limit });
      if (search) params.set('search', search);
      const { data } = await api.get(`/subjects?${params}`);
      setSubjects(data.data);
      setPagination((p) => ({ ...p, ...data.pagination, page }));
    } catch { toast.error('Failed to load subjects'); }
    finally { setLoading(false); }
  }, [search, pagination.limit]);

  useEffect(() => { fetchSubjects(1); }, [search]);
  useEffect(() => {
    api.get('/users/teachers').then(({ data }) => setTeachers(data.data)).catch(() => {});
  }, []);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Required';
    if (!form.code.trim()) e.code = 'Required';
    if (!form.class.trim()) e.class = 'Required';
    if (!form.maxMarks || form.maxMarks < 1) e.maxMarks = 'Must be ≥ 1';
    setFormErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form, teacher: form.teacher || undefined };
      if (modal.mode === 'create') {
        await api.post('/subjects', payload);
        toast.success('Subject created');
      } else {
        await api.put(`/subjects/${modal.subject._id}`, payload);
        toast.success('Subject updated');
      }
      setModal({ open: false });
      fetchSubjects(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/subjects/${deleteDialog.subject._id}`);
      toast.success('Subject deactivated');
      setDeleteDialog({ open: false, subject: null });
      fetchSubjects(pagination.page);
    } catch { toast.error('Failed'); }
    finally { setDeleting(false); }
  };

  const openCreate = () => { setForm(INITIAL_FORM); setFormErrors({}); setModal({ open: true, mode: 'create', subject: null }); };
  const openEdit = (s) => {
    setForm({ name: s.name, code: s.code, class: s.class, maxMarks: s.maxMarks, passMarks: s.passMarks, teacher: s.teacher?._id || '', description: s.description || '' });
    setFormErrors({});
    setModal({ open: true, mode: 'edit', subject: s });
  };

  const F = (field) => ({ value: form[field], onChange: (e) => setForm((f) => ({ ...f, [field]: e.target.value })) });

  return (
    <div>
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="page-title">Subjects</h1>
          <p className="page-subtitle">{pagination.total} total subjects</p>
        </div>
        <button onClick={openCreate} className="btn-primary">+ Add Subject</button>
      </div>

      <div className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name or code…" className="max-w-sm" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16"><Spinner size="lg" /></div>
      ) : subjects.length === 0 ? (
        <EmptyState title="No subjects found" description="Create your first subject" action={<button onClick={openCreate} className="btn-primary btn-sm">Add Subject</button>} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.map((s) => (
              <div key={s._id} className="card group hover:shadow-card-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <span className="font-mono text-xs bg-primary-50 text-primary-700 px-2 py-0.5 rounded font-semibold">{s.code}</span>
                    <h3 className="font-semibold text-surface-900 mt-2">{s.name}</h3>
                    <p className="text-xs text-surface-400">Class {s.class}</p>
                  </div>
                  <span className={s.isActive ? 'badge-green' : 'badge-red'}>{s.isActive ? 'Active' : 'Inactive'}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-4">
                  <div className="bg-surface-50 rounded-lg p-2.5 text-center">
                    <p className="text-xs text-surface-500">Max Marks</p>
                    <p className="text-lg font-bold text-surface-900">{s.maxMarks}</p>
                  </div>
                  <div className="bg-surface-50 rounded-lg p-2.5 text-center">
                    <p className="text-xs text-surface-500">Pass Marks</p>
                    <p className="text-lg font-bold text-surface-900">{s.passMarks}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-4 text-xs text-surface-500">
                  <span>👨‍🏫</span>
                  <span className="truncate">{s.teacher?.name || <span className="italic text-surface-300">No teacher assigned</span>}</span>
                </div>

                <div className="flex gap-2">
                  <button onClick={() => openEdit(s)} className="btn-secondary btn-sm flex-1">Edit</button>
                  <button onClick={() => setDeleteDialog({ open: true, subject: s })} className="btn-danger btn-sm">✕</button>
                </div>
              </div>
            ))}
          </div>
          <Pagination {...pagination} onPageChange={fetchSubjects} />
        </>
      )}

      {/* Modal */}
      <Modal open={modal.open} onClose={() => setModal((m) => ({ ...m, open: false }))} title={modal.mode === 'create' ? 'Add Subject' : 'Edit Subject'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Subject Name *</label>
              <input className={`input ${formErrors.name ? 'input-error' : ''}`} {...F('name')} placeholder="Mathematics" />
              {formErrors.name && <p className="form-error">{formErrors.name}</p>}
            </div>
            <div>
              <label className="label">Subject Code *</label>
              <input className={`input ${formErrors.code ? 'input-error' : ''}`} {...F('code')} placeholder="MATH10" />
              {formErrors.code && <p className="form-error">{formErrors.code}</p>}
            </div>
            <div>
              <label className="label">Class *</label>
              <input className={`input ${formErrors.class ? 'input-error' : ''}`} {...F('class')} placeholder="10" />
              {formErrors.class && <p className="form-error">{formErrors.class}</p>}
            </div>
            <div>
              <label className="label">Max Marks *</label>
              <input type="number" min="1" max="1000" className={`input ${formErrors.maxMarks ? 'input-error' : ''}`} {...F('maxMarks')} />
              {formErrors.maxMarks && <p className="form-error">{formErrors.maxMarks}</p>}
            </div>
            <div>
              <label className="label">Pass Marks <span className="text-surface-400 text-xs">(auto: 35%)</span></label>
              <input type="number" min="1" className="input" {...F('passMarks')} placeholder="35" />
            </div>
            <div>
              <label className="label">Assign Teacher</label>
              <select className="select" {...F('teacher')}>
                <option value="">— Unassigned —</option>
                {teachers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none" rows={2} {...F('description')} placeholder="Optional subject description" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModal((m) => ({ ...m, open: false }))} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : modal.mode === 'create' ? 'Create Subject' : 'Update Subject'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, subject: null })} onConfirm={handleDelete}
        title="Deactivate Subject" message={`Deactivate "${deleteDialog.subject?.name}"?`} confirmLabel="Deactivate" loading={deleting} />
    </div>
  );
}
