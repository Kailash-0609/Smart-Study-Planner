import { useMemo, useState } from 'react';
import useFetch from '../hooks/useFetch';
import { addDays, dateStr, fmtLong, isoDay, parseDate, pad } from '../utils/format';
import SlotCard from '../components/SlotCard';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import Alert from '../components/Alert';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function CalendarPage() {
  const today = dateStr();
  const [month, setMonth] = useState(today.slice(0, 7)); // "YYYY-MM"
  const [selected, setSelected] = useState(today);
  const [y, m] = month.split('-').map(Number);

  // 6 weeks grid starting on the Monday on/before the 1st
  const cells = useMemo(() => {
    const first = `${month}-01`;
    const start = addDays(first, -((parseDate(first).getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [month]);
  const slots = useFetch('/schedule', { from: cells[0], to: cells[41] });
  const subjects = useFetch('/subjects');

  const shift = (n) => { const d = new Date(y, m - 1 + n, 1); setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); };
  const exams = (d) => (subjects.data || []).filter((s) => isoDay(s.examDate) === d);
  const dayList = (slots.data || []).filter((s) => s.date === selected);

  return (
    <>
      <h2 className="page-title">Calendar</h2>
      <Alert>{slots.error || subjects.error}</Alert>
      <div className="row g-3">
        <div className="col-lg-8">
          <div className="card"><div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <button className="btn btn-light border" onClick={() => shift(-1)} aria-label="Previous month"><i className="bi bi-chevron-left" /></button>
              <h5 className="mb-0">{new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h5>
              <button className="btn btn-light border" onClick={() => shift(1)} aria-label="Next month"><i className="bi bi-chevron-right" /></button>
            </div>
            {slots.loading ? <Loader /> : (
              <div className="cal-grid">
                {WEEK.map((w) => <div key={w} className="cal-head">{w}</div>)}
                {cells.map((d) => {
                  const list = (slots.data || []).filter((s) => s.date === d);
                  const ex = exams(d);
                  return (
                    <div key={d} onClick={() => setSelected(d)} className={`cal-cell ${d.slice(0, 7) !== month ? 'other' : ''} ${d === today ? 'today' : ''} ${d === selected ? 'sel' : ''}`}>
                      <div className="fw-semibold">{Number(d.slice(8))}</div>
                      {ex.map((s) => <div key={s._id} className="badge bg-danger text-truncate d-block text-start" title={`${s.name} exam`}>Exam</div>)}
                      <div>{list.slice(0, 6).map((s) => <span key={s._id} className="dot" style={{ background: s.status === 'missed' ? '#dc2626' : s.status === 'completed' ? '#9ca3af' : s.subject?.color }} />)}</div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="small text-secondary mt-3"><span className="dot" style={{ background: '#0f766e' }} />planned (subject colour) &nbsp;<span className="dot" style={{ background: '#9ca3af' }} />completed &nbsp;<span className="dot" style={{ background: '#dc2626' }} />missed &nbsp;<span className="badge bg-danger">Exam</span></div>
          </div></div>
        </div>
        <div className="col-lg-4">
          <div className="card"><div className="card-body">
            <h5>{fmtLong(selected)}</h5>
            {exams(selected).map((s) => <div key={s._id} className="alert alert-danger py-2"><i className="bi bi-exclamation-triangle me-1" />{s.name} exam</div>)}
            {dayList.length ? dayList.map((s) => <SlotCard key={s._id} slot={s} />) : <EmptyState icon="bi-calendar" title="Nothing planned" text="Pick another date or generate your timetable." />}
          </div></div>
        </div>
      </div>
    </>
  );
}
