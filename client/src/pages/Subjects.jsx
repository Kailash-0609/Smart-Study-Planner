import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import useFetch from '../hooks/useFetch';
import { daysBetween, dateStr, fmtDate, isoDay } from '../utils/format';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import Alert from '../components/Alert';

const COLORS = ['#0f766e', '#c2410c', '#4338ca', '#be185d', '#a16207', '#0369a1', '#4d7c0f', '#7e22ce'];
const blank = { name: '', description: '', examDate: '', color: COLORS[0] };

export default function Subjects() {
  const { data, loading, error, reload } = useFetch('/subjects');
  const [form, setForm] = useState(null); // null = closed
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [pageError, setPageError] = useState('');

  const openAdd = () => { setForm(blank); setEditId(null); setFormError(''); };
  const openEdit = (s) => { setForm({ name: s.name, description: s.description, examDate: isoDay(s.examDate), color: s.color }); setEditId(s._id); setFormError(''); };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) await api.put(`/subjects/${editId}`, form); else await api.post('/subjects', form);
      setForm(null); reload();
    } catch (err) { setFormError(errMsg(err)); }
  };
  const remove = async () => {
    try { await api.delete(`/subjects/${toDelete._id}`); setToDelete(null); reload(); }
    catch (err) { setPageError(errMsg(err)); setToDelete(null); }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <h2 className="page-title mb-0">Subjects</h2>
        <button className="btn btn-primary" onClick={openAdd}><i className="bi bi-plus-lg me-1" />Add subject</button>
      </div>
      <div className="mt-3">
        <Alert>{error || pageError}</Alert>
        {loading ? <Loader /> : data?.length === 0 ? (
          <div className="card"><EmptyState icon="bi-journal-plus" title="No subjects yet" text="Add your first subject and its exam date to start planning."><button className="btn btn-primary btn-sm" onClick={openAdd}>Add subject</button></EmptyState></div>
        ) : (
          <div className="row g-3">
            {data?.map((s) => {
              const left = daysBetween(dateStr(), isoDay(s.examDate));
              return (
                <div className="col-md-6 col-xl-4" key={s._id}>
                  <div className="card h-100" style={{ borderTop: `4px solid ${s.color}` }}><div className="card-body d-flex flex-column">
                    <h5 className="mb-1">{s.name}</h5>
                    <p className="text-secondary small flex-grow-1">{s.description || 'No description'}</p>
                    <div className="small mb-1"><i className="bi bi-calendar-event me-1" />Exam: {fmtDate(isoDay(s.examDate))} <span className={`badge bg-${left < 0 ? 'secondary' : left <= 7 ? 'danger' : 'primary'} ms-1`}>{left < 0 ? 'past' : left === 0 ? 'today' : `${left} days`}</span></div>
                    <div className="small mb-3"><i className="bi bi-list-check me-1" />{s.topicCount} topic(s), {s.completedCount} completed</div>
                    <div className="d-flex gap-2">
                      <Link to={`/topics?subject=${s._id}`} className="btn btn-sm btn-outline-primary">Topics</Link>
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => openEdit(s)}>Edit</button>
                      <button className="btn btn-sm btn-outline-danger ms-auto" onClick={() => setToDelete(s)}>Delete</button>
                    </div>
                  </div></div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {form && (
        <Modal title={editId ? 'Edit subject' : 'Add subject'} onClose={() => setForm(null)}>
          <Alert>{formError}</Alert>
          <form onSubmit={save}>
            <label className="form-label">Subject name</label>
            <input className="form-control mb-3" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label className="form-label">Description (optional)</label>
            <textarea className="form-control mb-3" rows={2} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <label className="form-label">Exam date</label>
            <input type="date" className="form-control mb-3" required value={form.examDate} onChange={(e) => setForm({ ...form, examDate: e.target.value })} />
            <label className="form-label d-block">Colour</label>
            <div className="d-flex gap-2 mb-4 flex-wrap">{COLORS.map((c) => (
              <button type="button" key={c} aria-label={c} onClick={() => setForm({ ...form, color: c })} className="btn p-0 rounded-circle" style={{ width: 28, height: 28, background: c, outline: form.color === c ? '3px solid #222' : 'none', outlineOffset: 2 }} />
            ))}</div>
            <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-light" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary">Save subject</button></div>
          </form>
        </Modal>
      )}
      {toDelete && <ConfirmModal message={`Delete "${toDelete.name}"? Its topics, timetable sessions and study history will be deleted too.`} onConfirm={remove} onCancel={() => setToDelete(null)} />}
    </>
  );
}
