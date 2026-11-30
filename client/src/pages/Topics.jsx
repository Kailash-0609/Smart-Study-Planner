import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import useFetch from '../hooks/useFetch';
import { fmtMinutes, priorityClass, statusClass } from '../utils/format';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import Alert from '../components/Alert';

const blank = (subject = '') => ({ subject, name: '', description: '', difficulty: 'Medium', estimatedMinutes: 60 });

export default function Topics() {
  const [params, setParams] = useSearchParams();
  const subjectFilter = params.get('subject') || '';
  const subjects = useFetch('/subjects');
  const topics = useFetch('/topics', subjectFilter ? { subject: subjectFilter } : {});
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [pageError, setPageError] = useState('');

  const openAdd = () => { setForm(blank(subjectFilter || subjects.data?.[0]?._id || '')); setEditId(null); setFormError(''); };
  const openEdit = (t) => { setForm({ subject: t.subject._id, name: t.name, description: t.description, difficulty: t.difficulty, estimatedMinutes: t.estimatedMinutes }); setEditId(t._id); setFormError(''); };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) await api.put(`/topics/${editId}`, form); else await api.post('/topics', form);
      setForm(null); topics.reload(); subjects.reload();
    } catch (err) { setFormError(errMsg(err)); }
  };
  const changeStatus = async (t, status) => {
    try { await api.patch(`/topics/${t._id}/status`, { status }); topics.reload(); }
    catch (err) { setPageError(errMsg(err)); }
  };
  const remove = async () => {
    try { await api.delete(`/topics/${toDelete._id}`); setToDelete(null); topics.reload(); }
    catch (err) { setPageError(errMsg(err)); setToDelete(null); }
  };

  const noSubjects = subjects.data && subjects.data.length === 0;
  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <h2 className="page-title mb-0">Topics</h2>
        <div className="d-flex gap-2">
          <select className="form-select" value={subjectFilter} onChange={(e) => setParams(e.target.value ? { subject: e.target.value } : {})}>
            <option value="">All subjects</option>
            {subjects.data?.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <button className="btn btn-primary text-nowrap" onClick={openAdd} disabled={noSubjects}><i className="bi bi-plus-lg me-1" />Add topic</button>
        </div>
      </div>
      <div className="mt-3">
        <Alert>{topics.error || pageError}</Alert>
        {topics.loading || subjects.loading ? <Loader /> : noSubjects ? (
          <div className="card"><EmptyState icon="bi-journal-plus" title="Add a subject first" text="Topics belong to a subject. Create one on the Subjects page." /></div>
        ) : topics.data?.length === 0 ? (
          <div className="card"><EmptyState icon="bi-list-check" title="No topics here yet" text="Break each subject into topics so the planner can schedule them."><button className="btn btn-primary btn-sm" onClick={openAdd}>Add topic</button></EmptyState></div>
        ) : (
          <div className="card"><div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead><tr><th>Topic</th><th>Subject</th><th>Difficulty</th><th>Estimate</th><th>Priority</th><th>Status</th><th /></tr></thead>
              <tbody>
                {topics.data.map((t) => (
                  <tr key={t._id}>
                    <td><div className="fw-semibold">{t.name}</div>{t.description && <div className="small text-secondary">{t.description}</div>}</td>
                    <td><span className="dot" style={{ background: t.subject?.color }} />{t.subject?.name}</td>
                    <td>{t.difficulty}</td>
                    <td>{fmtMinutes(t.estimatedMinutes)}</td>
                    <td>{t.status === 'completed' ? '-' : <span className={`badge bg-${priorityClass[t.priority]}`}>{t.priority}</span>}</td>
                    <td style={{ minWidth: 130 }}>
                      <select className={`form-select form-select-sm border-${statusClass[t.status]}`} value={t.status} onChange={(e) => changeStatus(t, e.target.value)}>
                        <option value="pending">Pending</option><option value="in-progress">In progress</option><option value="completed">Completed</option>
                      </select>
                    </td>
                    <td className="text-nowrap">
                      <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => openEdit(t)} aria-label="Edit"><i className="bi bi-pencil" /></button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => setToDelete(t)} aria-label="Delete"><i className="bi bi-trash" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        )}
      </div>

      {form && (
        <Modal title={editId ? 'Edit topic' : 'Add topic'} onClose={() => setForm(null)}>
          <Alert>{formError}</Alert>
          <form onSubmit={save}>
            <label className="form-label">Subject</label>
            <select className="form-select mb-3" required disabled={!!editId} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
              <option value="">Choose a subject</option>{subjects.data.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
            <label className="form-label">Topic name</label>
            <input className="form-control mb-3" required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label className="form-label">Description (optional)</label>
            <textarea className="form-control mb-3" rows={2} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <div className="row g-3 mb-4">
              <div className="col-6"><label className="form-label">Difficulty</label>
                <select className="form-select" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}><option>Easy</option><option>Medium</option><option>Hard</option></select></div>
              <div className="col-6"><label className="form-label">Estimated time (minutes)</label>
                <input type="number" min={5} max={1440} step={5} className="form-control" required value={form.estimatedMinutes} onChange={(e) => setForm({ ...form, estimatedMinutes: e.target.value })} /></div>
            </div>
            <p className="small text-secondary">Priority is set automatically from the exam date, difficulty and missed sessions.</p>
            <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-light" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary">Save topic</button></div>
          </form>
        </Modal>
      )}
      {toDelete && <ConfirmModal message={`Delete the topic "${toDelete.name}"? Its planned sessions will be removed.`} onConfirm={remove} onCancel={() => setToDelete(null)} />}
    </>
  );
}
