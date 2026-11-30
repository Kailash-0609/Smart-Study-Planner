import { useEffect, useMemo, useState } from 'react';
import api, { errMsg } from '../services/api';
import useFetch from '../hooks/useFetch';
import { addDays, dateStr, fmtDate, fmtLong, mondayOf } from '../utils/format';
import SlotCard from '../components/SlotCard';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import Alert from '../components/Alert';

export default function Timetable() {
  const [view, setView] = useState('day');
  const [date, setDate] = useState(dateStr());
  const from = view === 'day' ? date : mondayOf(date);
  const to = view === 'day' ? date : addDays(from, 6);
  const slots = useFetch('/schedule', { from, to });
  const subjects = useFetch('/subjects');
  const topics = useFetch('/topics');
  const [msg, setMsg] = useState(null); // { type, text }
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState('');
  const [toDelete, setToDelete] = useState(null);

  // Re-plan missed sessions whenever the page opens
  useEffect(() => {
    api.post('/schedule/auto-adjust').then((r) => {
      if (r.data.adjusted) { setMsg({ type: 'warning', text: `Schedule adjusted: ${r.data.missed} missed session(s) were moved to upcoming slots.` }); slots.reload(); }
    }).catch(() => {});
    // eslint-disable-next-line
  }, []);

  const generate = async () => {
    setBusy(true); setMsg(null);
    try { const r = await api.post('/schedule/generate'); setMsg({ type: r.data.unscheduled ? 'warning' : 'success', text: r.data.message }); slots.reload(); }
    catch (e) { setMsg({ type: 'danger', text: errMsg(e) }); } finally { setBusy(false); }
  };
  const toggleDone = async (s) => {
    try { await api.put(`/schedule/${s._id}`, { status: s.status === 'completed' ? 'planned' : 'completed' }); slots.reload(); }
    catch (e) { setMsg({ type: 'danger', text: errMsg(e) }); }
  };
  const openAdd = () => { setForm({ subject: subjects.data?.[0]?._id || '', topic: '', date, startTime: '09:00', durationMinutes: 60, type: 'study', status: 'planned' }); setEditId(null); setFormError(''); };
  const openEdit = (s) => { setForm({ subject: s.subject._id, topic: s.topic?._id || '', date: s.date, startTime: s.startTime, durationMinutes: s.durationMinutes, type: s.type, status: s.status }); setEditId(s._id); setFormError(''); };
  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) await api.put(`/schedule/${editId}`, { date: form.date, startTime: form.startTime, durationMinutes: Number(form.durationMinutes), type: form.type, status: form.status });
      else await api.post('/schedule', form);
      setForm(null); slots.reload();
    } catch (err) { setFormError(errMsg(err)); }
  };
  const remove = async () => {
    try { await api.delete(`/schedule/${toDelete._id}`); setToDelete(null); slots.reload(); }
    catch (e) { setMsg({ type: 'danger', text: errMsg(e) }); setToDelete(null); }
  };

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(from, i)), [from]);
  const step = view === 'day' ? 1 : 7;
  const topicOptions = (topics.data || []).filter((t) => t.subject?._id === form?.subject && t.status !== 'completed');
  const card = (s) => <SlotCard key={s._id} slot={s} onDone={toggleDone} onEdit={openEdit} onDelete={setToDelete} />;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <h2 className="page-title mb-0">Study timetable</h2>
        <div className="d-flex gap-2 flex-wrap">
          <button className="btn btn-outline-primary" onClick={openAdd} disabled={!subjects.data?.length}><i className="bi bi-plus-lg me-1" />Add session</button>
          <button className="btn btn-primary" onClick={generate} disabled={busy}><i className="bi bi-magic me-1" />{busy ? 'Planning...' : 'Generate / regenerate'}</button>
        </div>
      </div>
      <div className="d-flex align-items-center gap-2 my-3 flex-wrap">
        <div className="btn-group">
          <button className={`btn btn-${view === 'day' ? 'primary' : 'outline-primary'}`} onClick={() => setView('day')}>Daily</button>
          <button className={`btn btn-${view === 'week' ? 'primary' : 'outline-primary'}`} onClick={() => setView('week')}>Weekly</button>
        </div>
        <button className="btn btn-light border" onClick={() => setDate(addDays(date, -step))} aria-label="Previous"><i className="bi bi-chevron-left" /></button>
        <input type="date" className="form-control w-auto" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <button className="btn btn-light border" onClick={() => setDate(addDays(date, step))} aria-label="Next"><i className="bi bi-chevron-right" /></button>
        <button className="btn btn-link" onClick={() => setDate(dateStr())}>Today</button>
      </div>
      {msg && <Alert type={msg.type} onClose={() => setMsg(null)}>{msg.text}</Alert>}
      <Alert>{slots.error}</Alert>
      {slots.loading ? <Loader /> : view === 'day' ? (
        <>
          <h5 className="mb-3">{fmtLong(date)}</h5>
          {slots.data?.length ? slots.data.map(card) : <div className="card"><EmptyState icon="bi-calendar-check" title="No sessions on this day" text="Choose another day, add a session, or generate your timetable." /></div>}
        </>
      ) : (
        <div className="row g-2 row-cols-1 row-cols-md-2 row-cols-xl-4">
          {days.map((d) => {
            const list = (slots.data || []).filter((s) => s.date === d);
            return (
              <div className="col" key={d}><div className="card h-100"><div className="card-body">
                <div className={`fw-semibold mb-2 ${d === dateStr() ? 'text-warning' : ''}`}>{fmtDate(d)}</div>
                {list.length ? list.map(card) : <div className="small text-secondary">Free day</div>}
              </div></div></div>
            );
          })}
        </div>
      )}

      {form && (
        <Modal title={editId ? 'Edit session' : 'Add session manually'} onClose={() => setForm(null)}>
          <Alert>{formError}</Alert>
          <form onSubmit={save}>
            <label className="form-label">Subject</label>
            <select className="form-select mb-3" required disabled={!!editId} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value, topic: '' })}>
              {subjects.data.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
            {!editId && <>
              <label className="form-label">Topic (optional)</label>
              <select className="form-select mb-3" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
                <option value="">No specific topic</option>{topicOptions.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
              </select>
            </>}
            <div className="row g-3 mb-3">
              <div className="col-12 col-sm-5"><label className="form-label">Date</label><input type="date" className="form-control" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div className="col-6 col-sm-3"><label className="form-label">Start</label><input type="time" className="form-control" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
              <div className="col-6 col-sm-4"><label className="form-label">Minutes</label><input type="number" min={5} step={5} className="form-control" required value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></div>
            </div>
            <div className="row g-3 mb-4">
              <div className="col-6"><label className="form-label">Type</label><select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="study">Study</option><option value="revision">Revision</option></select></div>
              {editId && <div className="col-6"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="planned">Planned</option><option value="completed">Completed</option><option value="missed">Missed</option></select></div>}
            </div>
            <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-light" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary">Save session</button></div>
          </form>
        </Modal>
      )}
      {toDelete && <ConfirmModal title="Remove session?" confirmText="Remove" message={`Remove this ${toDelete.type} session on ${toDelete.date} at ${toDelete.startTime}?`} onConfirm={remove} onCancel={() => setToDelete(null)} />}
    </>
  );
}
