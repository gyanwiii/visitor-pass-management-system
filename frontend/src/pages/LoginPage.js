import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [tab,  setTab]  = useState('login'); 
  const [msg,  setMsg]  = useState('');
  const [ok,   setOk]   = useState(false);
  const [busy, setBusy] = useState(false);

  const [loginForm, setLogin] = useState({ email: '', password: '' });
  const [regForm,   setReg]   = useState({ name: '', email: '', password: '', role: 'employee', phone: '', company: '' });

  const flash = (text, success = false) => { setMsg(text); setOk(success); };

  // ── Login ──────────────────────────────────────────────────────────────────
  const handleLogin = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      const { data } = await API.post('/auth/login', loginForm);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/dashboard');
    } catch (err) {
      flash(err.response?.data?.message || 'Login failed');
    } finally { setBusy(false); }
  };

  // ── Register ───────────────────────────────────────────────────────────────
  const handleRegister = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      const { data } = await API.post('/auth/register', regForm);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/dashboard');
    } catch (err) {
      flash(err.response?.data?.message || 'Registration failed');
    } finally { setBusy(false); }
  };

  const chLogin = e => setLogin(f => ({ ...f, [e.target.name]: e.target.value }));
  const chReg   = e => setReg(f  => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Visitor Pass System</h1>

        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          <button className={`btn ${tab === 'login' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setTab('login'); setMsg(''); }}>Sign In</button>
          <button className={`btn ${tab === 'register' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setTab('register'); setMsg(''); }}>Register</button>
        </div>

        {msg && <div className={`alert ${ok ? 'alert-success' : 'alert-error'}`}>{msg}</div>}

        {/* ── Login form ── */}
        {tab === 'login' && (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email</label>
              <input name="email" type="email" value={loginForm.email} onChange={chLogin} required placeholder="you@example.com" />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input name="password" type="password" value={loginForm.password} onChange={chLogin} required placeholder="••••••••" />
            </div>
            <button className="btn btn-primary" style={{ width: '100%', alignItems: 'center', justifyContent: 'center',textAlign: 'center' }} disabled={busy}>
              {busy ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        )}

        {/* ── Register form ── */}
        {tab === 'register' && (
          <form onSubmit={handleRegister}>
            <div className="form-row">
              <div className="form-group">
                <label>Full Name</label>
                <input name="name" value={regForm.name} onChange={chReg} required placeholder="Jane Doe" />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select name="role" value={regForm.role} onChange={chReg}>
                  <option value="employee">Employee</option>
                  <option value="visitor">Visitor</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Email</label>
              <input name="email" type="email" value={regForm.email} onChange={chReg} required placeholder="you@example.com" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Phone</label>
                <input name="phone" value={regForm.phone} onChange={chReg} placeholder="+91 9876543210" />
              </div>
              <div className="form-group">
                <label>Company</label>
                <input name="company" value={regForm.company} onChange={chReg} placeholder="ACME Corp" />
              </div>
            </div>
            <div className="form-group">
              <label>Password</label>
              <input name="password" type="password" value={regForm.password} onChange={chReg} required placeholder="min 6 characters" minLength={6} />
            </div>
            <button className="btn btn-primary" style={{ width: '100%', alignItems: 'center', justifyContent: 'center' }} disabled={busy}>
              {busy ? 'Registering…' : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
