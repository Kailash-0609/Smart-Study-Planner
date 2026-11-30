import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useFetch from '../hooks/useFetch';
import { fmtDuration } from '../utils/format';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import Alert from '../components/Alert';

const Chart = ({ title, children, height = 260 }) => (
  <div className="col-lg-6"><div className="card h-100"><div className="card-body"><h5>{title}</h5><div style={{ height }}><ResponsiveContainer>{children}</ResponsiveContainer></div></div></div></div>
);

export default function Progress() {
  const { data: d, loading, error } = useFetch('/progress');
  if (loading) return <Loader />;
  if (error) return <Alert>{error}</Alert>;
  const { totals, tasks } = d;
  if (totals.topics === 0) return <><h2 className="page-title">Progress &amp; analytics</h2><div className="card"><EmptyState icon="bi-graph-up" title="No data to show yet" text="Add subjects and topics, then complete topics and study sessions to see your progress." /></div></>;

  return (
    <>
      <h2 className="page-title">Progress &amp; analytics</h2>
      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3"><StatCard icon="bi-pie-chart" label="Overall preparation" value={`${totals.completionPercent}%`} /></div>
        <div className="col-6 col-lg-3"><StatCard icon="bi-check2-circle" label="Topics completed" value={`${totals.completedTopics}/${totals.topics}`} color="#16a34a" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="bi-clock-history" label="Total study time" value={fmtDuration(totals.totalSeconds)} color="#4338ca" /></div>
        <div className="col-6 col-lg-3"><StatCard icon="bi-exclamation-circle" label="Missed sessions" value={tasks.missed} color="#dc2626" /></div>
      </div>
      <div className="row g-3">
        <Chart title="Subject-wise completion (%)"><BarChart data={d.subjectProgress}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis domain={[0, 100]} /><Tooltip /><Bar dataKey="percent" name="Completed %" radius={[4, 4, 0, 0]}>{d.subjectProgress.map((s) => <Cell key={s._id} fill={s.color} />)}</Bar></BarChart></Chart>
        <Chart title="Completed vs pending (timetable tasks)"><PieChart><Pie data={[{ name: 'Completed', value: tasks.completed }, { name: 'Pending', value: tasks.pending }, { name: 'Missed', value: tasks.missed }].filter((x) => x.value > 0)} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} label>{[['Completed', '#16a34a'], ['Pending', '#e8a317'], ['Missed', '#dc2626']].map(([n, c]) => <Cell key={n} fill={c} />)}</Pie><Tooltip /><Legend /></PieChart></Chart>
        <Chart title="Study hours: last 7 days"><BarChart data={d.daily}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Bar dataKey="hours" name="Hours" fill="#0f766e" radius={[4, 4, 0, 0]} /></BarChart></Chart>
        <Chart title="Study hours: last 4 weeks"><LineChart data={d.weekly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" fontSize={11} /><YAxis /><Tooltip /><Line type="monotone" dataKey="hours" name="Hours" stroke="#4338ca" strokeWidth={3} /></LineChart></Chart>
        <div className="col-12"><div className="card"><div className="card-body">
          <h5>Estimated vs actual time (minutes)</h5>
          {d.estimatedVsActual.length === 0 ? <EmptyState icon="bi-stopwatch" title="No timer data yet" text="Record study sessions with the timer to compare estimates with reality." /> :
            <div style={{ height: 280 }}><ResponsiveContainer><BarChart data={d.estimatedVsActual}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={11} /><YAxis /><Tooltip /><Legend /><Bar dataKey="estimated" name="Estimated" fill="#c2410c" radius={[4, 4, 0, 0]} /><Bar dataKey="actual" name="Actual" fill="#0f766e" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>}
        </div></div></div>
        <div className="col-12"><div className="card"><div className="card-body">
          <h5>Subject details</h5>
          <div className="table-responsive"><table className="table align-middle mb-0">
            <thead><tr><th>Subject</th><th>Topics done</th><th style={{ width: '30%' }}>Progress</th><th>Estimated</th><th>Studied</th></tr></thead>
            <tbody>{d.subjectProgress.map((s) => (
              <tr key={s._id}><td><span className="dot" style={{ background: s.color }} />{s.name}</td><td>{s.completed}/{s.total}</td>
                <td><div className="progress" style={{ height: 10 }}><div className="progress-bar" style={{ width: `${s.percent}%`, background: s.color }} /></div><span className="small">{s.percent}%</span></td>
                <td>{Math.round(s.estimatedMinutes / 60 * 10) / 10} h</td><td>{Math.round(s.actualMinutes / 60 * 10) / 10} h</td></tr>
            ))}</tbody>
          </table></div>
        </div></div></div>
        <div className="col-12"><div className="card"><div className="card-body">
          <h5>Study history</h5>
          {d.history.length === 0 ? <EmptyState icon="bi-clock-history" title="No study history yet" /> : (
            <div className="table-responsive"><table className="table table-sm mb-0">
              <thead><tr><th>Date</th><th>Subject</th><th>Topic</th><th>Duration</th></tr></thead>
              <tbody>{d.history.map((h) => <tr key={h._id}><td>{new Date(h.endedAt).toLocaleString()}</td><td>{h.subject?.name}</td><td>{h.topic?.name || '-'}</td><td>{fmtDuration(h.durationSeconds)}</td></tr>)}</tbody>
            </table></div>
          )}
        </div></div></div>
      </div>
    </>
  );
}
