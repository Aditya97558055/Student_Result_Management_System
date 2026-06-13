/**
 * pages/teacher/EnterMarksPage.jsx
 * Teacher enters marks per student per subject for a given exam.
 * Handles both create (new) and update (existing) result.
 */
import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Spinner } from '../../components/common/UIComponents';

const EXAM_TYPES = ['Unit Test 1', 'Unit Test 2', 'Mid-Term', 'Pre-Final', 'Final', 'Annual'];

export default function EnterMarksPage() {
  const [step, setStep]           = useState(1); // 1=select, 2=enter marks
  const [students, setStudents]   = useState([]);
  const [subjects, setSubjects]   = useState([]); // teacher's subjects
  const [selection, setSelection] = useState({ studentId: '', examType: 'Final', academicYear: '2024-2025' });
  const [existingResult, setExistingResult] = useState(null);
  const [marks, setMarks]         = useState([]); // [{ subjectId, subjectName, maxMarks, passMarks, marksObtained, remarks }]
  const [loading, setLoading]     = useState(false);
  const [checking, setChecking]   = useState(false);
  const [saving, setSaving]       = useState(false);
  const [errors, setErrors]       = useState({});

  // Load teacher's assigned subjects and students of those classes
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [subjRes] = await Promise.all([
          api.get('/subjects?limit=100'),
        ]);
        const mySubjects = subjRes.data.data;
        setSubjects(mySubjects);

        // Get students for classes covered by this teacher
        const classes = [...new Set(mySubjects.map((s) => s.class))];
        if (classes.length > 0) {
          const stuRes = await api.get(`/students?limit=100&class=${classes[0]}`);
          setStudents(stuRes.data.data);
        }
      } catch { toast.error('Failed to load data'); }
      finally { setLoading(false); }
    };
    loadData();
  }, []);

  // When class of selected student changes, reload students
  const handleStudentClass = async (classVal) => {
    try {
      const { data } = await api.get(`/students?limit=100&class=${classVal}`);
      setStudents(data.data);
    } catch {}
  };

  // Step 1 submit — check if result already exists
  const handleSelectSubmit = async (e) => {
    e.preventDefault();
    const { studentId, examType, academicYear } = selection;
    if (!studentId || !examType || !academicYear) {
      toast.error('Please fill all fields');
      return;
    }
    if (!/^\d{4}-\d{4}$/.test(academicYear)) {
      toast.error('Academic year format: YYYY-YYYY');
      return;
    }

    setChecking(true);
    try {
      // Find student's class to filter subjects
      const student = students.find((s) => s._id === studentId);
      const studentClass = student?.class;

      // Get subjects for student's class that are assigned to this teacher
      const classSubjects = subjects.filter((s) => s.class === studentClass);

      // Check for existing result
      const { data } = await api.get(`/results/student/${studentId}?examType=${encodeURIComponent(examType)}&academicYear=${encodeURIComponent(academicYear)}`);
      const existing = data.data.find((r) => r.examType === examType && r.academicYear === academicYear);

      if (existing) {
        setExistingResult(existing);
        // Pre-fill marks from existing result
        setMarks(classSubjects.map((subj) => {
          const existingMark = existing.marks.find((m) => (m.subject?._id || m.subject) === subj._id);
          return {
            subjectId: subj._id,
            subjectName: subj.name,
            subjectCode: subj.code,
            maxMarks: subj.maxMarks,
            passMarks: subj.passMarks,
            marksObtained: existingMark ? existingMark.marksObtained : '',
            remarks: existingMark ? existingMark.remarks : '',
          };
        }));
      } else {
        setExistingResult(null);
        setMarks(classSubjects.map((subj) => ({
          subjectId: subj._id,
          subjectName: subj.name,
          subjectCode: subj.code,
          maxMarks: subj.maxMarks,
          passMarks: subj.passMarks,
          marksObtained: '',
          remarks: '',
        })));
      }

      setStep(2);
    } catch {
      toast.error('Failed to check existing result');
    } finally {
      setChecking(false);
    }
  };

  // Update a mark entry
  const updateMark = (subjectId, field, value) => {
    setMarks((m) => m.map((mk) => mk.subjectId === subjectId ? { ...mk, [field]: value } : mk));
    // Clear error
    setErrors((e) => { const ne = { ...e }; delete ne[subjectId]; return ne; });
  };

  // Validate all marks
  const validateMarks = () => {
    const e = {};
    marks.forEach((mk) => {
      const val = parseFloat(mk.marksObtained);
      if (mk.marksObtained === '' || isNaN(val)) {
        e[mk.subjectId] = 'Required';
      } else if (val < 0) {
        e[mk.subjectId] = 'Cannot be negative';
      } else if (val > mk.maxMarks) {
        e[mk.subjectId] = `Max is ${mk.maxMarks}`;
      }
    });
    setErrors(e);
    return !Object.keys(e).length;
  };

  // Step 2 submit — save result
  const handleSaveMarks = async (e) => {
    e.preventDefault();
    if (!validateMarks()) {
      toast.error('Fix validation errors before saving');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        studentId: selection.studentId,
        examType: selection.examType,
        academicYear: selection.academicYear,
        marks: marks.map((mk) => ({
          subjectId: mk.subjectId,
          marksObtained: parseFloat(mk.marksObtained),
          remarks: mk.remarks,
        })),
      };

      if (existingResult) {
        await api.put(`/results/${existingResult._id}`, payload);
        toast.success('Result updated successfully!');
      } else {
        await api.post('/results', payload);
        toast.success('Result saved successfully!');
      }

      // Reset to step 1
      setStep(1);
      setSelection((s) => ({ ...s, studentId: '' }));
      setExistingResult(null);
      setMarks([]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save result');
    } finally {
      setSaving(false);
    }
  };

  // Live percentage preview
  const totalObtained = marks.reduce((sum, m) => sum + (parseFloat(m.marksObtained) || 0), 0);
  const totalMax = marks.reduce((sum, m) => sum + m.maxMarks, 0);
  const previewPct = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(1) : 0;

  const selectedStudent = students.find((s) => s._id === selection.studentId);

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="page-header">
        <h1 className="page-title">Enter Marks</h1>
        <p className="page-subtitle">Enter or update student exam marks</p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-4 mb-6">
        {[{ n: 1, label: 'Select Student & Exam' }, { n: 2, label: 'Enter Marks' }].map((s, i) => (
          <div key={s.n} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${step >= s.n ? 'bg-primary-600 text-white' : 'bg-surface-200 text-surface-500'}`}>{s.n}</div>
            <span className={`text-sm font-medium ${step >= s.n ? 'text-surface-800' : 'text-surface-400'}`}>{s.label}</span>
            {i < 1 && <span className="text-surface-300 ml-2">→</span>}
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="card">
          <h2 className="text-base font-semibold text-surface-800 mb-4">Step 1: Select Student & Exam</h2>
          <form onSubmit={handleSelectSubmit} className="space-y-4">
            <div>
              <label className="label">Student *</label>
              <select className="select" value={selection.studentId} onChange={(e) => setSelection((s) => ({ ...s, studentId: e.target.value }))} required>
                <option value="">— Select a student —</option>
                {students.map((st) => (
                  <option key={st._id} value={st._id}>{st.user?.name} ({st.rollNumber}) — Class {st.class}-{st.section}</option>
                ))}
              </select>
              {subjects.length > 0 && (
                <p className="text-xs text-surface-400 mt-1">
                  Filter by class:&nbsp;
                  {[...new Set(subjects.map((s) => s.class))].map((c) => (
                    <button key={c} type="button" onClick={() => handleStudentClass(c)} className="text-primary-600 hover:underline mr-2">Class {c}</button>
                  ))}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Exam Type *</label>
                <select className="select" value={selection.examType} onChange={(e) => setSelection((s) => ({ ...s, examType: e.target.value }))}>
                  {EXAM_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Academic Year *</label>
                <input className="input" value={selection.academicYear} onChange={(e) => setSelection((s) => ({ ...s, academicYear: e.target.value }))} placeholder="2024-2025" />
              </div>
            </div>
            <button type="submit" disabled={checking} className="btn-primary w-full">
              {checking ? <><span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />Checking…</> : 'Continue →'}
            </button>
          </form>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          {/* Student info banner */}
          <div className={`rounded-xl p-4 border ${existingResult ? 'bg-amber-50 border-amber-200' : 'bg-green-50 border-green-200'}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-surface-800">{selectedStudent?.user?.name} — {selection.examType} ({selection.academicYear})</p>
                <p className="text-xs text-surface-500 mt-0.5">Roll: {selectedStudent?.rollNumber} · Class {selectedStudent?.class}-{selectedStudent?.section}</p>
              </div>
              <span className={`badge ${existingResult ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                {existingResult ? '✏️ Updating existing result' : '✨ New result'}
              </span>
            </div>
          </div>

          {marks.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-surface-500">No subjects assigned to you for this student's class.</p>
              <p className="text-xs text-surface-400 mt-1">Contact admin to assign subjects.</p>
            </div>
          ) : (
            <form onSubmit={handleSaveMarks}>
              <div className="card p-0 overflow-hidden mb-4">
                <div className="px-4 py-3 bg-surface-50 border-b border-surface-100 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-surface-700">Marks Entry</h3>
                  {/* Live preview */}
                  <div className="flex items-center gap-4 text-xs">
                    <span className="text-surface-500">Total: <strong className="text-surface-800">{totalObtained}/{totalMax}</strong></span>
                    <span className={`font-bold ${parseFloat(previewPct) >= 35 ? 'text-green-600' : 'text-red-600'}`}>{previewPct}%</span>
                  </div>
                </div>
                <table className="table">
                  <thead>
                    <tr>
                      <th className="w-8">#</th>
                      <th>Subject</th>
                      <th>Max</th>
                      <th>Pass</th>
                      <th>Marks Obtained *</th>
                      <th>Remarks</th>
                      <th>Preview</th>
                    </tr>
                  </thead>
                  <tbody>
                    {marks.map((mk, i) => {
                      const val = parseFloat(mk.marksObtained);
                      const pct = !isNaN(val) ? ((val / mk.maxMarks) * 100).toFixed(0) : null;
                      const passed = !isNaN(val) && val >= mk.passMarks;
                      return (
                        <tr key={mk.subjectId}>
                          <td className="text-surface-400">{i + 1}</td>
                          <td>
                            <p className="font-medium text-surface-800">{mk.subjectName}</p>
                            <p className="text-xs text-surface-400">{mk.subjectCode}</p>
                          </td>
                          <td className="font-mono text-sm">{mk.maxMarks}</td>
                          <td className="font-mono text-sm text-surface-400">{mk.passMarks}</td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              max={mk.maxMarks}
                              step="0.5"
                              value={mk.marksObtained}
                              onChange={(e) => updateMark(mk.subjectId, 'marksObtained', e.target.value)}
                              className={`input w-24 font-mono text-center ${errors[mk.subjectId] ? 'input-error' : ''}`}
                              placeholder="0"
                            />
                            {errors[mk.subjectId] && <p className="form-error">{errors[mk.subjectId]}</p>}
                          </td>
                          <td>
                            <input
                              type="text"
                              value={mk.remarks}
                              onChange={(e) => updateMark(mk.subjectId, 'remarks', e.target.value)}
                              className="input w-32 text-xs"
                              placeholder="Optional"
                              maxLength={200}
                            />
                          </td>
                          <td>
                            {pct !== null && (
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-sm font-semibold">{pct}%</span>
                                <span className={`badge text-xs ${passed ? 'badge-green' : 'badge-red'}`}>{passed ? 'P' : 'F'}</span>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => { setStep(1); setMarks([]); setErrors({}); }} className="btn-secondary">← Back</button>
                <button type="submit" disabled={saving} className="btn-primary btn-lg">
                  {saving ? 'Saving…' : existingResult ? '✏️ Update Result' : '✅ Save Result'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
