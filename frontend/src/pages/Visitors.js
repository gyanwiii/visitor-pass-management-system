import React, { useState, useEffect, useCallback } from 'react';
import API from '../api';

function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
}

export default function Visitors() {
  const user       = getUser();
  const canApprove = ['admin', 'security'].includes(user.role);
  const canDelete  = user.role === 'admin';

  const [visitors,   setVisitors]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [showForm,   setShowForm]   = useState(false);
  const [busy,       setBusy]       = useState(false);
  const [msg,        setMsg]        = useState('');
  const [search,     setSearch]     = useState('');
  const [statusFilter, setStatus]   = useState('');

  const [form, setForm] = useState({
    name:'', email:'', phone:'', company:'', purpose:'', hostId:'',
  });
  const [photo, setPhoto] = useState(null);
  const [hosts, setHosts] = useState([]);

  const fetchVisitors = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search)       params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const { data } = await API.get(`/visitors?${params}`);
      setVisitors(data.visitors);
    } catch (err) {
      console.error(err.message);
    } finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => { fetchVisitors(); }, [fetchVisitors]);

  useEffect(() => {
    if (canApprove) {
      API.get('/auth/users').then(({ data }) =>
        setHosts(data.users.filter(u => u.role === 'employee'))
      ).catch(() => {});
    }
  }, [canApprove]);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => v && fd.append(k, v));
      if (photo) fd.append('photo', photo);
      await API.post('/visitors', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMsg('✅ Visitor registered successfully');
      setForm({ name:'', email:'', phone:'', company:'', purpose:'', hostId:'' });
      setPhoto(null);
      setShowForm(false);
      fetchVisitors();
    } catch (err) {
      setMsg('❌ ' + (err.response?.data?.message || 'Failed'));
    } finally { setBusy(false); }
  };

  const handleStatus = async (id, status) => {
    try { await API.put(`/visitors/${id}`, { status }); fetchVisitors(); }
    catch (err) { alert(err.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async id => {
    if (!window.confirm('Delete this visitor?')) return;
    try { await API.delete(`/visitors/${id}`); fetchVisitors(); }
    catch { alert('Delete failed'); }
  };

  if (loading) return <div className="loading">Loading visitors…</div>;

  return (
    <div>
      {msg && <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}>{msg}</div>}

      {/* Toolbar */}
      <div className="toolbar">
        <input className="search" placeholder="Search name, email, company…"
          value={search} onChange={e => setSearch(e.target.value)} />
        <select value={statusFilter} onChange={e => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <div className="spacer" />
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancel' : '+ Register Visitor'}
        </button>
      </div>

      {/* Register form */}
      {showForm && (
        <div className="card">
          <h2>Register New Visitor</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Full Name *</label>
                <input name="name" value={form.name} onChange={handleChange} required placeholder="John Doe" />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input name="email" type="email" value={form.email} onChange={handleChange} required placeholder="john@example.com" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Phone *</label>
                <input name="phone" value={form.phone} onChange={handleChange} required placeholder="9876543210" />
              </div>
              <div className="form-group">
                <label>Company</label>
                <input name="company" value={form.company} onChange={handleChange} placeholder="ABC Corp" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Purpose of Visit *</label>
                <input name="purpose" value={form.purpose} onChange={handleChange} required placeholder="Meeting, Delivery…" />
              </div>
              {canApprove && (
                <div className="form-group">
                  <label>Host / Employee</label>
                  <select name="hostId" value={form.hostId} onChange={handleChange}>
                    <option value="">— Select host —</option>
                    {hosts.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="form-group">
              <label>Visitor Photo (optional)</label>
              <input type="file" accept="image/*" onChange={e => setPhoto(e.target.files[0])} />
            </div>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? 'Registering…' : 'Register Visitor'}
            </button>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="card">
        <h2>All Visitors ({visitors.length})</h2>
        {visitors.length === 0 ? (
          <div className="empty">No visitors found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Photo</th><th>Visitor</th><th>Phone</th>
                  <th>Company</th><th>Purpose</th><th>Status</th>
                  <th>Host</th><th>Date</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visitors.map(v => (
                  <tr key={v._id}>
                    <td>
                      {v.photo
                        ? <img src={v.photo} alt="visitor" style={{ width:36, height:36, borderRadius:'50%', objectFit:'cover', border:'1px solid #e5e7eb' }} />
                        : <div style={{ width:36, height:36, borderRadius:'50%', background:'#e5e7eb', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>👤</div>
                      }
                    </td>
                    <td>
                      <strong>{v.name}</strong>
                      <div style={{ fontSize:11, color:'#94a3b8' }}>{v.email}</div>
                    </td>
                    <td>{v.phone}</td>
                    <td>{v.company || '—'}</td>
                    <td>{v.purpose}</td>
                    <td><span className={`badge badge-${v.status}`}>{v.status}</span></td>
                    <td style={{ fontSize:12 }}>{v.hostId?.name || '—'}</td>
                    <td style={{ fontSize:11, color:'#94a3b8', whiteSpace:'nowrap' }}>
                      {new Date(v.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div className="btn-group">
                        {canApprove && v.status === 'pending' && (
                          <>
                            <button className="btn btn-success btn-sm" onClick={() => handleStatus(v._id, 'approved')}>✓</button>
                            <button className="btn btn-danger btn-sm"  onClick={() => handleStatus(v._id, 'rejected')}>✕</button>
                          </>
                        )}
                        {canDelete && (
                          <button className="btn btn-secondary btn-sm" onClick={() => handleDelete(v._id)}>🗑</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
