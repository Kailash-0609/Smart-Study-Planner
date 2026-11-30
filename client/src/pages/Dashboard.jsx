import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { fmtDuration, fmtDate } from '../utils/format';
import StatCard from '../components/StatCard';
import SlotCard from '../components/SlotCard';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import Alert from '../components/Alert';

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [adjusted, setAdjusted] = useState(null);

  const load = async () => {
    try {
      const adj = await api.post('/schedule/auto-adjust'); // re-plan missed sessions, if any
      if (adj.data.adjusted) setAdjusted(adj.data.missed);
      setD((await api.get('/progress')).data);
    } catch (e) { setError(errMsg(e)); }
  };
  useEffect(() => { load(); }, []);

  if (!d) return error ? <Alert>{error}</Alert> : <Loader />;
  const { totals, tasks } = d;
  const markDone = async (slot) => {
    await api.put(`/schedule/${slot._id}`, { status: slot.status === 'completed' ? 'planned' : 'completed' });
    load();
  };

  return (
    <>
      <h2 className="page-title">Hello, {user.name.split(' ')[0]}</h2>
      {adjusted && <Alert type="warning" onClose={() => setAdjusted(null)}>Your schedule was adjusted: {adjusted} missed session(s) were moved to upcoming slots.</Alert>}
      <div className="row g-3 mb-4">
        {[
          ['bi-journal-bookmark', 'Subjects', totals.subjects, '#0f766e'], ['bi-list-check', 'Topics', totals.topics, '#4338ca'],
          ['bi-calendar-event', 'Upcoming exams', d.upcomingExams.length, '#c2410c'], ['bi-check2-circle', 'Completed tasks', tasks.completed, '#16a34a'],
          ['bi-hourglass-split', 'Pending tasks', tasks.pending, '#d97706'], ['bi-pie-chart', 'Overall completion', `${totals.completionPercent}%`, '#0f766e'],
          ['bi-clock-history', 'Total study time', fmtDuration(totals.totalSeconds), '#4338ca'], ['bi-sun', 'Studied today / this week', `${fmtDuration(totals.todaySeconds)} / ${fmtDuration(totals.weekSeconds)}`, '#c2410c'],
        ].map(([icon, label, value, color]) => <div className="col-6 col-lg-3" key={label}><StatCard icon={icon} label={label} value={value} color={color} /></div>)}
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card h-100"><div className="card-body">
            <div className="d-flex justify-content-between"><h5>Today's study tasks</h5><Link to="/timetable" className="small">Open timetable</Link></div>
            {d.todayTasks.length === 0
              ? <EmptyState icon="bi-calendar-check" title="Nothing planned for today" text="Generate your timetable to get a plan."><Link to="/timetable" className="btn btn-sm btn-primary">Go to timetable</Link></EmptyState>
              : d.todayTasks.map((s) => <SlotCard key={s._id} slot={s} onDone={markDone} />)}
          </div></div>
        </div>
        <div className="col-lg-6">
          <div className="card h-100"><div className="card-body">
            <h5>Upcoming examinations</h5>
            {d.upcomingExams.length === 0 ? <EmptyState icon="bi-calendar-x" title="No upcoming exams" text="Add a subject with an exam date."><Link to="/subjects" className="btn btn-sm btn-primary">Add subject</Link></EmptyState> :
              d.upcomingExams.map((e) => (
                <div key={e._id} className="mb-3">
                  <div className="d-flex justify-content-between"><strong><span className="dot" style={{ background: e.color }} />{e.name}</strong><span className="small text-secondary">{fmtDate(e.examDate)} &middot; {e.daysLeft === 0 ? 'today' : `${e.daysLeft} day(s) left`}</span></div>
                  <div className="progress mt-1" style={{ height: 8 }}><div className="progress-bar" style={{ width: `${e.percent}%`, background: e.color }} /></div>
                </div>))}
          </div></div>
        </div>
        <div className="col-lg-6">
          <div className="card h-100"><div className="card-body">
            <h5>Subject-wise completion (%)</h5>
            {d.subjectProgress.length === 0 ? <EmptyState icon="bi-bar-chart" title="No data yet" /> :
              <div style={{ height: 250 }}><ResponsiveContainer><BarChart data={d.subjectProgress}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis domain={[0, 100]} /><Tooltip /><Bar dataKey="percent" name="Completed %" radius={[4, 4, 0, 0]}>{d.subjectProgress.map((s) => <Cell key={s._id} fill={s.color} />)}</Bar></BarChart></ResponsiveContainer></div>}
          </div></div>
        </div>
        <div className="col-lg-6">
          <div className="card h-100"><div className="card-body">
            <h5>Study hours: last 7 days</h5>
            <div style={{ height: 250 }}><ResponsiveContainer><BarChart data={d.daily}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Bar dataKey="hours" name="Hours" fill="#0f766e" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
          </div></div>
        </div>
        <div className="col-lg-6">
          <div className="card h-100"><div className="card-body">
            <h5>Topics: completed vs pending</h5>
            {totals.topics === 0 ? <EmptyState icon="bi-pie-chart" title="No topics yet" /> :
              <div style={{ height: 230 }}><ResponsiveContainer><PieChart><Pie data={[{ name: 'Completed', value: totals.completedTopics }, { name: 'Pending', value: totals.pendingTopics }]} dataKey="value" innerRadius={50} outerRadius={85} label><Cell fill="#16a34a" /><Cell fill="#e8a317" /></Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div>}
          </div></div>
        </div>
        <div className="col-lg-6">
          <div className="card h-100"><div className="card-body">
            <h5>Weekly study statistics</h5>
            <div style={{ height: 230 }}><ResponsiveContainer><BarChart data={d.weekly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" fontSize={11} /><YAxis /><Tooltip /><Bar dataKey="hours" name="Hours" fill="#4338ca" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
          </div></div>
        </div>
      </div>
    </>
  );
}
