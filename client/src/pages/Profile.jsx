import { useState } from 'react';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, email: user.email, university: user.university, course: user.course, semester: user.semester });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [msg, setMsg] = useState(null);
  const [pwMsg, setPwMsg] = useState(null);

  const saveProfile = async (e) => {
    e.preventDefault(); setMsg(null);
    try { const { data } = await api.put('/profile', form); setUser(data.user); setMsg({ type: 'success', text: 'Profile updated' }); }
    catch (err) { setMsg({ type: 'danger', text: errMsg(err) }); }
  };
  const savePassword = async (e) => {
    e.preventDefault(); setPwMsg(null);
    if (pw.newPassword !== pw.confirm) return setPwMsg({ type: 'danger', text: 'New passwords do not match' });
    try { await api.put('/profile/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword }); setPw({ currentPassword: '', newPassword: '', confirm: '' }); setPwMsg({ type: 'success', text: 'Password changed' }); }
    catch (err) { setPwMsg({ type: 'danger', text: errMsg(err) }); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <h2 className="page-title">Profile</h2>
      <div className="row g-3">
        <div className="col-lg-7"><div className="card"><div className="card-body">
          <h5>Personal and academic details</h5>
          {msg && <Alert type={msg.type}>{msg.text}</Alert>}
          <form onSubmit={saveProfile} className="row g-3">
            <div className="col-sm-6"><label className="form-label">Name</label><input className="form-control" required value={form.name} onChange={set('name')} /></div>
            <div className="col-sm-6"><label className="form-label">Email</label><input type="email" className="form-control" required value={form.email} onChange={set('email')} /></div>
            <div className="col-12"><label className="form-label">University / college</label><input className="form-control" value={form.university} onChange={set('university')} /></div>
            <div className="col-8"><label className="form-label">Course</label><input className="form-control" value={form.course} onChange={set('course')} /></div>
            <div className="col-4"><label className="form-label">Semester</label><input className="form-control" value={form.semester} onChange={set('semester')} /></div>
            <div className="col-12"><button className="btn btn-primary">Save profile</button></div>
          </form>
        </div></div></div>
        <div className="col-lg-5"><div className="card"><div className="card-body">
          <h5>Change password</h5>
          {pwMsg && <Alert type={pwMsg.type}>{pwMsg.text}</Alert>}
          <form onSubmit={savePassword}>
            <label className="form-label">Current password</label><input type="password" className="form-control mb-3" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            <label className="form-label">New password</label><input type="password" minLength={6} className="form-control mb-3" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            <label className="form-label">Confirm new password</label><input type="password" minLength={6} className="form-control mb-3" required value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
            <button className="btn btn-primary">Update password</button>
          </form>
        </div></div></div>
      </div>
    </>
  );
}
