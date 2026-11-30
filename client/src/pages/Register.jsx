import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import Alert from '../components/Alert';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', university: '', course: '', semester: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    setBusy(true);
    try { await register(form); navigate('/dashboard'); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 520 }}>
      <Link to="/" className="text-decoration-none small"><i className="bi bi-arrow-left" /> Back to home</Link>
      <div className="card mt-3"><div className="card-body p-4">
        <h3 className="mb-1">Create your account</h3>
        <p className="text-secondary">It takes a minute. You can add academic details now or later.</p>
        <Alert>{error}</Alert>
        <form onSubmit={submit} className="row g-3">
          <div className="col-12"><label className="form-label">Full name</label><input className="form-control" required value={form.name} onChange={set('name')} /></div>
          <div className="col-12"><label className="form-label">Email</label><input type="email" className="form-control" required value={form.email} onChange={set('email')} /></div>
          <div className="col-12"><label className="form-label">Password (min. 6 characters)</label><input type="password" className="form-control" required value={form.password} onChange={set('password')} /></div>
          <div className="col-12"><label className="form-label">University / college</label><input className="form-control" value={form.university} onChange={set('university')} /></div>
          <div className="col-8"><label className="form-label">Course</label><input className="form-control" value={form.course} onChange={set('course')} /></div>
          <div className="col-4"><label className="form-label">Semester</label><input className="form-control" value={form.semester} onChange={set('semester')} /></div>
          <div className="col-12"><button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Creating account...' : 'Sign up'}</button></div>
        </form>
        <p className="text-center small mt-3 mb-0">Already registered? <Link to="/login">Log in</Link></p>
      </div></div>
    </div>
  );
}
