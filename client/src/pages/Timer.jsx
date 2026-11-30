import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import { clock, dateStr, fmtDuration } from '../utils/format';
import Loader from '../components/Loader';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';

export default function Timer() {
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [todaySlots, setTodaySlots] = useState([]);
  const [history, setHistory] = useState([]);
  const [form, setForm] = useState({ schedule: '', subject: '', topic: '' });
  const [completeTopic, setCompleteTopic] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    try {
      const [a, s, t, sl, h] = await Promise.all([
        api.get('/sessions/active'), api.get('/subjects'), api.get('/topics'),
        api.get('/schedule', { params: { from: dateStr(), to: dateStr() } }), api.get('/sessions', { params: { limit: 20 } }),
      ]);
      setActive(a.data || null); setSubjects(s.data); setTopics(t.data); setTodaySlots(sl.data.filter((x) => x.status === 'planned')); setHistory(h.data);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const id = setInterval(() => setTick((n) => n + 1), 1000); return () => clearInterval(id); }, []);

  const elapsed = active ? active.accumulatedSeconds + (active.status === 'running' ? (Date.now() - new Date(active.lastResumedAt).getTime()) / 1000 : 0) : 0;
  void tick; // re-render every second

  const act = async (fn) => { setError(''); try { await fn(); await load(); } catch (e) { setError(errMsg(e)); } };
  const start = () => act(async () => {
    setResult(null);
    const body = form.schedule ? { schedule: form.schedule } : { subject: form.subject, topic: form.topic || undefined };
    if (!form.schedule && !form.subject) throw new Error('Choose a subject or a scheduled session');
    await api.post('/sessions/start', body);
  });
  const pause = () => act(() => api.put(`/sessions/${active._id}/pause`));
  const resume = () => act(() => api.put(`/sessions/${active._id}/resume`));
  const stop = () => act(async () => {
    const r = await api.put(`/sessions/${active._id}/stop`, { completeTopic });
    setResult(r.data); setCompleteTopic(false);
  });
  const remove = () => act(async () => { await api.delete(`/sessions/${toDelete._id}`); setToDelete(null); });

  const pickSlot = (id) => {
    const s = todaySlots.find((x) => x._id === id);
    setForm(s ? { schedule: id, subject: s.subject._id, topic: s.topic?._id || '' } : { schedule: '', subject: '', topic: '' });
  };

  if (loading) return <Loader />;
  const topicOptions = topics.filter((t) => t.subject?._id === form.subject && t.status !== 'completed');

  return (
    <>
      <h2 className="page-title">Study timer</h2>
      <Alert onClose={() => setError('')}>{error}</Alert>
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card h-100"><div className="card-body text-center">
            {active ? (
              <>
                <div className="text-secondary">{active.subject?.name}{active.topic ? ` - ${active.topic.name}` : ''}</div>
                <div className="timer-clock my-2">{clock(elapsed)}</div>
                <span className={`badge bg-${active.status === 'running' ? 'success' : 'warning text-dark'} mb-3`}>{active.status}</span>
                {active.estimatedMinutes > 0 && <div className="small text-secondary mb-3">Estimated: {active.estimatedMinutes} min &middot; {Math.round((elapsed / 60 / active.estimatedMinutes) * 100)}% of estimate</div>}
                <div className="d-flex justify-content-center gap-2 mb-3">
                  {active.status === 'running' ? <button className="btn btn-warning" onClick={pause}><i className="bi bi-pause-fill" /> Pause</button> : <button className="btn btn-success" onClick={resume}><i className="bi bi-play-fill" /> Resume</button>}
                  <button className="btn btn-danger" onClick={stop}><i className="bi bi-stop-fill" /> Stop &amp; save</button>
                </div>
                {active.topic && <div className="form-check d-inline-block text-start"><input id="ct" className="form-check-input" type="checkbox" checked={completeTopic} onChange={(e) => setCompleteTopic(e.target.checked)} /><label htmlFor="ct" className="form-check-label">Mark this topic as completed when I stop</label></div>}
              </>
            ) : (
              <div className="text-start">
                <h5>Start a study session</h5>
                {subjects.length === 0 ? <EmptyState icon="bi-journal-plus" title="Add a subject first" /> : (
                  <>
                    {todaySlots.length > 0 && <>
                      <label className="form-label">Today's planned session</label>
                      <select className="form-select mb-3" value={form.schedule} onChange={(e) => pickSlot(e.target.value)}>
                        <option value="">Choose manually below</option>
                        {todaySlots.map((s) => <option key={s._id} value={s._id}>{s.startTime} - {s.topic?.name || `${s.subject.name} revision`} ({s.durationMinutes} min)</option>)}
                      </select></>}
                    <label className="form-label">Subject</label>
                    <select className="form-select mb-3" disabled={!!form.schedule} value={form.subject} onChange={(e) => setForm({ schedule: '', subject: e.target.value, topic: '' })}>
                      <option value="">Choose a subject</option>{subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                    </select>
                    <label className="form-label">Topic (optional)</label>
                    <select className="form-select mb-3" disabled={!!form.schedule || !form.subject} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
                      <option value="">No specific topic</option>{topicOptions.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                    </select>
                    <button className="btn btn-primary w-100" onClick={start}><i className="bi bi-play-fill" /> Start timer</button>
                  </>
                )}
              </div>
            )}
          </div></div>
        </div>
        <div className="col-lg-6">
          <div className="card h-100"><div className="card-body">
            {result ? (
              <>
                <h5>Session saved</h5>
                <p className="mb-1">Time studied: <strong>{fmtDuration(result.durationSeconds)}</strong></p>
                {result.estimatedMinutes > 0 ? <p>Estimated: <strong>{result.estimatedMinutes} min</strong> &middot; Actual: <strong>{Math.round(result.durationSeconds / 60)} min</strong> ({Math.round(result.durationSeconds / 60) <= result.estimatedMinutes ? 'within estimate' : 'over estimate'})</p> : <p className="text-secondary">No estimate was set for this session.</p>}
                <p className="small text-secondary mb-0">Your progress and timetable have been updated.</p>
              </>
            ) : <><h5>How it works</h5><p className="text-secondary mb-0">Pick a subject (or today's planned session), start the timer and study. Pausing stops the clock. When you stop, the actual time is saved, the timetable slot is marked complete, and your progress charts update.</p></>}
          </div></div>
        </div>
        <div className="col-12">
          <div className="card"><div className="card-body">
            <h5>Recent sessions</h5>
            {history.length === 0 ? <EmptyState icon="bi-stopwatch" title="No study sessions yet" text="Finished sessions appear here." /> : (
              <div className="table-responsive"><table className="table table-sm align-middle mb-0">
                <thead><tr><th>Date</th><th>Subject</th><th>Topic</th><th>Estimated</th><th>Actual</th><th /></tr></thead>
                <tbody>{history.map((h) => (
                  <tr key={h._id}><td>{new Date(h.endedAt).toLocaleString()}</td><td>{h.subject?.name}</td><td>{h.topic?.name || '-'}</td><td>{h.estimatedMinutes ? `${h.estimatedMinutes} min` : '-'}</td><td>{fmtDuration(h.durationSeconds)}</td>
                    <td><button className="btn btn-sm btn-outline-danger" onClick={() => setToDelete(h)} aria-label="Delete"><i className="bi bi-trash" /></button></td></tr>
                ))}</tbody>
              </table></div>
            )}
          </div></div>
        </div>
      </div>
      {toDelete && <ConfirmModal message="Delete this study session from your history? Time already added to the topic is kept." onConfirm={remove} onCancel={() => setToDelete(null)} />}
    </>
  );
}
