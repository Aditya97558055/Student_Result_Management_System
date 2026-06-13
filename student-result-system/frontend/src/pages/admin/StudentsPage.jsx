/**
 * pages/admin/StudentsPage.jsx — Admin student management (full CRUD)
 */
import { useState, useEffect, useCallback } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
  Pagination, Modal, EmptyState, ConfirmDialog,
  SearchInput, Spinner, PassFailBadge,
} from '../../components/common/UIComponents';
import { formatDate, getInitials } from '../../utils/helpers';

const INITIAL_FORM = {
  name: '', email: '', password: '', rollNumber: '', class: '',
  section: 'A', academicYear: '', gender: 'Male',
  dateOfBirth: '', guardianName: '', guardianContact: '', address: '',
};

export default function StudentsPage() {
  const [students, setStudents]   = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [classes, setClasses]     = useState([]);
  const [modal, setModal]         = useState({ open: false, mode: 'create', student: null });
  const [form, setForm]           = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving]       = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, student: null });
  const [deleting, setDeleting]   = useState(false);

  const fetchStudents = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: pagination.limit });
      if (search) params.set('search', search);
      if (filterClass) params.set('class', filterClass);
      const { data } = await api.get(`/students?${params}`);
      setStudents(data.data);
      setPagination((p) => ({ ...p, ...data.pagination, page }));
    } catch {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [search, filterClass, pagination.limit]);

  useEffect(() => { fetchStudents(1); }, [search, filterClass]);
  useEffect(() => {
    api.get('/students/classes').then(({ data }) => setClasses(data.data)).catch(() => {});
  }, []);

  const openCreate = () => {
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModal({ open: true, mode: 'create', student: null });
  };
  const openEdit = (student) => {
    setForm({
      name: student.user?.name || '',
      email: student.user?.email || '',
      password: '',
      rollNumber: student.rollNumber,
      class: student.class,
      section: student.section,
      academicYear: student.academicYear,
      gender: student.gender,
      dateOfBirth: student.dateOfBirth ? student.dateOfBirth.slice(0, 10) : '',
      guardianName: student.guardianName || '',
      guardianContact: student.guardianContact || '',
      address: student.address || '',
    });
    setFormErrors({});
    setModal({ open: true, mode: 'edit', student });
  };

  const validateForm = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Required';
    if (!form.email.trim()) e.email = 'Required';
    if (modal.mode === 'create' && !form.password) e.password = 'Required';
    if (!form.rollNumber.trim()) e.rollNumber = 'Required';
    if (!form.class.trim()) e.class = 'Required';
    if (!form.academicYear.match(/^\d{4}-\d{4}$/)) e.academicYear = 'Format: YYYY-YYYY';
    setFormErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    try {
      if (modal.mode === 'create') {
        await api.post('/students', form);
        toast.success('Student created successfully');
      } else {
        await api.put(`/students/${modal.student._id}`, form);
        toast.success('Student updated successfully');
      }
      setModal({ open: false, mode: 'create', student: null });
      fetchStudents(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save student');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/students/${deleteDialog.student._id}`);
      toast.success('Student deactivated');
      setDeleteDialog({ open: false, student: null });
      fetchStudents(pagination.page);
    } catch {
      toast.error('Failed to deactivate student');
    } finally {
      setDeleting(false);
    }
  };

  const F = (field) => ({
    value: form[field],
    onChange: (e) => setForm((f) => ({ ...f, [field]: e.target.value })),
  });

  return (
    <div>
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">{pagination.total} total students</p>
        </div>
        <button onClick={openCreate} className="btn-primary">+ Add Student</button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name, email, roll…" className="flex-1" />
        <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} className="select w-full sm:w-40">
          <option value="">All Classes</option>
          {classes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><Spinner size="lg" /></div>
        ) : students.length === 0 ? (
          <EmptyState title="No students found" description="Add your first student or adjust filters" action={<button onClick={openCreate} className="btn-primary btn-sm">Add Student</button>} />
        ) : (
          <>
            <div className="table-wrapper rounded-none border-0">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll No.</th>
                    <th>Class</th>
                    <th>Academic Year</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-bold text-primary-700">{getInitials(s.user?.name)}</span>
                          </div>
                          <div>
                            <p className="font-medium text-surface-900">{s.user?.name}</p>
                            <p className="text-xs text-surface-400">{s.user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td><span className="font-mono text-xs bg-surface-100 px-2 py-1 rounded">{s.rollNumber}</span></td>
                      <td>{s.class} – {s.section}</td>
                      <td>{s.academicYear}</td>
                      <td>
                        {s.isActive
                          ? <span className="badge-green">Active</span>
                          : <span className="badge-red">Inactive</span>}
                      </td>
                      <td className="text-surface-400 text-xs">{formatDate(s.createdAt)}</td>
                      <td>
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(s)} className="btn-secondary btn-sm">Edit</button>
                          <button onClick={() => setDeleteDialog({ open: true, student: s })} className="btn-danger btn-sm">Remove</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-4">
              <Pagination {...pagination} onPageChange={fetchStudents} />
            </div>
          </>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal open={modal.open} onClose={() => setModal((m) => ({ ...m, open: false }))} title={modal.mode === 'create' ? 'Add New Student' : 'Edit Student'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name *</label>
              <input className={`input ${formErrors.name ? 'input-error' : ''}`} {...F('name')} placeholder="Arjun Mehta" />
              {formErrors.name && <p className="form-error">{formErrors.name}</p>}
            </div>
            <div>
              <label className="label">Email *</label>
              <input type="email" className={`input ${formErrors.email ? 'input-error' : ''}`} {...F('email')} placeholder="student@school.com" />
              {formErrors.email && <p className="form-error">{formErrors.email}</p>}
            </div>
            {modal.mode === 'create' && (
              <div>
                <label className="label">Password *</label>
                <input type="password" className={`input ${formErrors.password ? 'input-error' : ''}`} {...F('password')} placeholder="Min 6 characters" />
                {formErrors.password && <p className="form-error">{formErrors.password}</p>}
              </div>
            )}
            <div>
              <label className="label">Roll Number *</label>
              <input className={`input ${formErrors.rollNumber ? 'input-error' : ''}`} {...F('rollNumber')} placeholder="10-A-001" />
              {formErrors.rollNumber && <p className="form-error">{formErrors.rollNumber}</p>}
            </div>
            <div>
              <label className="label">Class *</label>
              <input className={`input ${formErrors.class ? 'input-error' : ''}`} {...F('class')} placeholder="10" />
              {formErrors.class && <p className="form-error">{formErrors.class}</p>}
            </div>
            <div>
              <label className="label">Section</label>
              <input className="input" {...F('section')} placeholder="A" />
            </div>
            <div>
              <label className="label">Academic Year *</label>
              <input className={`input ${formErrors.academicYear ? 'input-error' : ''}`} {...F('academicYear')} placeholder="2024-2025" />
              {formErrors.academicYear && <p className="form-error">{formErrors.academicYear}</p>}
            </div>
            <div>
              <label className="label">Gender</label>
              <select className="select" {...F('gender')}>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="label">Date of Birth</label>
              <input type="date" className="input" {...F('dateOfBirth')} />
            </div>
            <div>
              <label className="label">Guardian Name</label>
              <input className="input" {...F('guardianName')} />
            </div>
            <div>
              <label className="label">Guardian Contact</label>
              <input className="input" {...F('guardianContact')} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address</label>
              <textarea className="input resize-none" rows={2} {...F('address')} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModal((m) => ({ ...m, open: false }))} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : modal.mode === 'create' ? 'Create Student' : 'Update Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, student: null })}
        onConfirm={handleDelete}
        title="Deactivate Student"
        message={`Are you sure you want to deactivate ${deleteDialog.student?.user?.name}? They will lose access to the system.`}
        confirmLabel="Deactivate"
        loading={deleting}
      />
    </div>
  );
}
