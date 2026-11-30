import { useState } from 'react';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';

export default function Settings() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ dailyStudyHours: user.dailyStudyHours, studyStartHour: user.studyStartHour, revisionDays: user.revisionDays, maxTopicsPerDay: user.maxTopicsPerDay });
  const [msg, setMsg] = useState(null);
  const [notifMsg, setNotifMsg] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: Number(e.target.value) });
  const supported = 'Notification' in window;

  const save = async (e) => {
    e.preventDefault(); setMsg(null);
    try { const { data } = await api.put('/profile', form); setUser(data.user); setMsg({ type: 'success', text: 'Settings saved. Regenerate your timetable on the Timetable page to apply them.' }); }
    catch (err) { setMsg({ type: 'danger', text: errMsg(err) }); }
  };
  const toggleBrowser = async (on) => {
    setNotifMsg(null);
    try {
      if (on) {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') return setNotifMsg({ type: 'warning', text: 'Permission was not granted. Allow notifications in your browser settings to turn this on.' });
      }
      const { data } = await api.put('/profile', { browserNotifications: on });
      setUser(data.user);
      setNotifMsg({ type: 'success', text: on ? 'Browser notifications are on.' : 'Browser notifications are off.' });
    } catch (err) { setNotifMsg({ type: 'danger', text: errMsg(err) }); }
  };

  return (
    <>
      <h2 className="page-title">Settings</h2>
      <div className="row g-3">
        <div className="col-lg-7"><div className="card"><div className="card-body">
          <h5>Study preferences</h5>
          <p className="text-secondary small">The scheduler uses these when it builds your timetable.</p>
          {msg && <Alert type={msg.type}>{msg.text}</Alert>}
          <form onSubmit={save} className="row g-3">
            <div className="col-sm-6"><label className="form-label">Study hours per day</label><input type="number" min={1} max={16} className="form-control" required value={form.dailyStudyHours} onChange={set('dailyStudyHours')} /></div>
            <div className="col-sm-6"><label className="form-label">Daily start time (hour, 0-20)</label><input type="number" min={0} max={20} className="form-control" required value={form.studyStartHour} onChange={set('studyStartHour')} /></div>
            <div className="col-sm-6"><label className="form-label">Revision days before each exam</label><input type="number" min={0} max={7} className="form-control" required value={form.revisionDays} onChange={set('revisionDays')} /></div>
            <div className="col-sm-6"><label className="form-label">Max topics per day</label><input type="number" min={1} max={8} className="form-control" required value={form.maxTopicsPerDay} onChange={set('maxTopicsPerDay')} /></div>
            <div className="col-12"><button className="btn btn-primary">Save settings</button></div>
          </form>
        </div></div></div>
        <div className="col-lg-5"><div className="card"><div className="card-body">
          <h5>Browser notifications</h5>
          <p className="text-secondary small">Show reminders as pop-ups while the app is open in your browser. In-app notifications always work.</p>
          {notifMsg && <Alert type={notifMsg.type}>{notifMsg.text}</Alert>}
          {supported ? (
            <div className="form-check form-switch"><input id="bn" className="form-check-input" type="checkbox" role="switch" checked={user.browserNotifications} onChange={(e) => toggleBrowser(e.target.checked)} /><label htmlFor="bn" className="form-check-label">Enable browser notifications</label></div>
          ) : <Alert type="warning">Your browser does not support notifications.</Alert>}
        </div></div></div>
      </div>
    </>
  );
}
