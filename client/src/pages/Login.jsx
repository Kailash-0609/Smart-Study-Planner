import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import Alert from '../components/Alert';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try { await login(form.email, form.password); navigate('/dashboard'); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 440 }}>
      <Link to="/" className="text-decoration-none small"><i className="bi bi-arrow-left" /> Back to home</Link>
      <div className="card mt-3"><div className="card-body p-4">
        <h3 className="mb-1">Welcome back</h3>
        <p className="text-secondary">Log in to see today's study plan.</p>
        <Alert>{error}</Alert>
        <form onSubmit={submit}>
          <label className="form-label">Email</label>
          <input type="email" className="form-control mb-3" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <label className="form-label">Password</label>
          <input type="password" className="form-control mb-3" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        </form>
        <p className="text-center small mt-3 mb-0">New here? <Link to="/register">Create an account</Link></p>
      </div></div>
    </div>
  );
}
