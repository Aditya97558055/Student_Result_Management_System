/**
 * pages/admin/TeachersPage.jsx — Admin teacher management
 */
import { useState, useEffect, useCallback } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Modal, EmptyState, ConfirmDialog, SearchInput, Spinner } from '../../components/common/UIComponents';
import { formatDate, getInitials } from '../../utils/helpers';

const INITIAL_FORM = { name: '', email: '', password: '' };

export default function TeachersPage() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [modal, setModal]       = useState({ open: false, mode: 'create', teacher: null });
  const [form, setForm]         = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving]     = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, teacher: null });
  const [deleting, setDeleting] = useState(false);
  const [allSubjects, setAllSubjects] = useState([]);
  const [assignModal, setAssignModal] = useState({ open: false, teacher: null, selected: [] });

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const params = search ? `?search=${encodeURIComponent(search)}&role=teacher` : '?role=teacher';
      const { data } = await api.get(`/users${params}`);
      setTeachers(data.data.filter((u) => u.role === 'teacher'));
    } catch { toast.error('Failed to load teachers'); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchTeachers(); }, [fetchTeachers]);
  useEffect(() => {
    api.get('/subjects?limit=100').then(({ data }) => setAllSubjects(data.data)).catch(() => {});
  }, []);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Required';
    if (!form.email.trim()) e.email = 'Required';
    if (modal.mode === 'create' && !form.password) e.password = 'Required';
    setFormErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (modal.mode === 'create') {
        await api.post('/users', { ...form, role: 'teacher' });
        toast.success('Teacher created');
      } else {
        await api.put(`/users/${modal.teacher._id}`, form);
        toast.success('Teacher updated');
      }
      setModal({ open: false, mode: 'create', teacher: null });
      fetchTeachers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/users/${deleteDialog.teacher._id}`);
      toast.success('Teacher deactivated');
      setDeleteDialog({ open: false, teacher: null });
      fetchTeachers();
    } catch { toast.error('Failed'); }
    finally { setDeleting(false); }
  };

  const openAssign = (teacher) => {
    const currentIds = teacher.assignedSubjects?.map((s) => s._id || s) || [];
    setAssignModal({ open: true, teacher, selected: currentIds });
  };

  const handleAssignSave = async () => {
    try {
      await api.patch(`/users/${assignModal.teacher._id}/assign-subjects`, { subjectIds: assignModal.selected });
      toast.success('Subjects assigned');
      setAssignModal({ open: false, teacher: null, selected: [] });
      fetchTeachers();
    } catch { toast.error('Failed to assign subjects'); }
  };

  const F = (field) => ({
    value: form[field],
    onChange: (e) => setForm((f) => ({ ...f, [field]: e.target.value })),
  });

  const filteredTeachers = teachers.filter((t) =>
    !search || t.name?.toLowerCase().includes(search.toLowerCase()) || t.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="page-title">Teachers</h1>
          <p className="page-subtitle">{filteredTeachers.length} teacher(s)</p>
        </div>
        <button onClick={() => { setForm(INITIAL_FORM); setFormErrors({}); setModal({ open: true, mode: 'create', teacher: null }); }} className="btn-primary">
          + Add Teacher
        </button>
      </div>

      <div className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search teachers…" className="max-w-xs" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16"><Spinner size="lg" /></div>
      ) : filteredTeachers.length === 0 ? (
        <EmptyState title="No teachers found" description="Add your first teacher account" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTeachers.map((t) => (
            <div key={t._id} className="card">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-emerald-700">{getInitials(t.name)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-surface-900 truncate">{t.name}</p>
                  <p className="text-xs text-surface-400 truncate">{t.email}</p>
                </div>
                <span className={t.isActive ? 'badge-green' : 'badge-red'}>{t.isActive ? 'Active' : 'Inactive'}</span>
              </div>

              <div className="mb-4">
                <p className="text-xs font-medium text-surface-500 mb-2">Assigned Subjects ({t.assignedSubjects?.length || 0})</p>
                <div className="flex flex-wrap gap-1.5">
                  {t.assignedSubjects?.length > 0
                    ? t.assignedSubjects.map((s) => (
                        <span key={s._id || s} className="badge-blue text-xs">{s.code || s}</span>
                      ))
                    : <span className="text-xs text-surface-300 italic">None assigned</span>}
                </div>
              </div>

              <div className="text-xs text-surface-400 mb-4">
                Last login: {t.lastLogin ? formatDate(t.lastLogin) : 'Never'}
              </div>

              <div className="flex gap-2">
                <button onClick={() => openAssign(t)} className="btn-secondary btn-sm flex-1">Assign Subjects</button>
                <button onClick={() => { setForm({ name: t.name, email: t.email, password: '' }); setFormErrors({}); setModal({ open: true, mode: 'edit', teacher: t }); }} className="btn-secondary btn-sm">Edit</button>
                <button onClick={() => setDeleteDialog({ open: true, teacher: t })} className="btn-danger btn-sm">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal open={modal.open} onClose={() => setModal((m) => ({ ...m, open: false }))} title={modal.mode === 'create' ? 'Add Teacher' : 'Edit Teacher'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input className={`input ${formErrors.name ? 'input-error' : ''}`} {...F('name')} placeholder="Dr. Priya Sharma" />
            {formErrors.name && <p className="form-error">{formErrors.name}</p>}
          </div>
          <div>
            <label className="label">Email *</label>
            <input type="email" className={`input ${formErrors.email ? 'input-error' : ''}`} {...F('email')} />
            {formErrors.email && <p className="form-error">{formErrors.email}</p>}
          </div>
          <div>
            <label className="label">{modal.mode === 'create' ? 'Password *' : 'New Password (leave blank to keep)'}</label>
            <input type="password" className={`input ${formErrors.password ? 'input-error' : ''}`} {...F('password')} placeholder="Min 6 characters" />
            {formErrors.password && <p className="form-error">{formErrors.password}</p>}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModal((m) => ({ ...m, open: false }))} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : modal.mode === 'create' ? 'Create Teacher' : 'Update Teacher'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Subjects Modal */}
      <Modal open={assignModal.open} onClose={() => setAssignModal({ open: false, teacher: null, selected: [] })} title={`Assign Subjects — ${assignModal.teacher?.name}`} size="md">
        <p className="text-xs text-surface-500 mb-3">Select subjects to assign to this teacher</p>
        <div className="space-y-2 max-h-80 overflow-y-auto scrollbar-thin">
          {allSubjects.map((s) => {
            const checked = assignModal.selected.includes(s._id);
            return (
              <label key={s._id} className="flex items-center gap-3 p-3 rounded-lg border border-surface-100 hover:bg-surface-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setAssignModal((m) => ({
                      ...m,
                      selected: checked ? m.selected.filter((id) => id !== s._id) : [...m.selected, s._id],
                    }))
                  }
                  className="w-4 h-4 text-primary-600 rounded"
                />
                <div>
                  <p className="text-sm font-medium text-surface-800">{s.name}</p>
                  <p className="text-xs text-surface-400">{s.code} · Class {s.class}</p>
                </div>
              </label>
            );
          })}
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={() => setAssignModal({ open: false, teacher: null, selected: [] })} className="btn-secondary">Cancel</button>
          <button onClick={handleAssignSave} className="btn-primary">Save Assignments</button>
        </div>
      </Modal>

      <ConfirmDialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, teacher: null })} onConfirm={handleDelete}
        title="Deactivate Teacher" message={`Deactivate ${deleteDialog.teacher?.name}?`} confirmLabel="Deactivate" loading={deleting} />
    </div>
  );
}
