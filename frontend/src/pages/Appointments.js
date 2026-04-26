import React, { useState, useEffect, useCallback } from 'react';
import API from '../api';

function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
}

export default function Appointments() {
  const user       = getUser();
  const canManage  = ['admin', 'security'].includes(user.role);

  const [appts,    setAppts]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [busy,     setBusy]     = useState(false);
  const [msg,      setMsg]      = useState('');
  const [search,   setSearch]   = useState('');
  const [statusF,  setStatusF]  = useState('');

  const [form, setForm] = useState({
    visitorName:'', visitorEmail:'', visitorPhone:'', visitorCompany:'',
    purpose:'', scheduledDate:'', notes:'',
  });

  const fetchAppts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search)  params.set('search', search);
      if (statusF) params.set('status', statusF);
      const { data } = await API.get(`/appointments?${params}`);
      setAppts(data.appointments);
    } catch (err) { console.error(err.message); }
    finally { setLoading(false); }
  }, [search, statusF]);

  useEffect(() => { fetchAppts(); }, [fetchAppts]);

  const ch = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleCreate = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      await API.post('/appointments', form);
      setMsg('✅ Appointment created. Awaiting approval.');
      setForm({ visitorName:'', visitorEmail:'', visitorPhone:'', visitorCompany:'', purpose:'', scheduledDate:'', notes:'' });
      setShowForm(false);
      fetchAppts();
    } catch (err) {
      setMsg('❌ ' + (err.response?.data?.message || 'Failed'));
    } finally { setBusy(false); }
  };

  const changeStatus = async (id, status) => {
    try {
      await API.put(`/appointments/${id}/status`, { status });
      fetchAppts();
    } catch (err) { alert(err.response?.data?.message || 'Failed'); }
  };

  const statusColor = s => ({ pending:'#d97706', approved:'#16a34a', rejected:'#dc2626', completed:'#2563eb', cancelled:'#6b7280' }[s] || '#6b7280');

  if (loading) return <div className="loading">Loading appointments…</div>;

  return (
    <div>
      {msg && <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}>{msg}</div>}

      <div className="toolbar">
        <input className="search" placeholder="Search visitor, purpose…"
          value={search} onChange={e => setSearch(e.target.value)} />
        <select value={statusF} onChange={e => setStatusF(e.target.value)}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <div className="spacer" />
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancel' : '+ New Appointment'}
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="card">
          <h2>Pre-Register / Invite Visitor</h2>
          <form onSubmit={handleCreate}>
            <div className="form-row">
              <div className="form-group">
                <label>Visitor Name *</label>
                <input name="visitorName" value={form.visitorName} onChange={ch} required placeholder="Alice Brown" />
              </div>
              <div className="form-group">
                <label>Visitor Email *</label>
                <input name="visitorEmail" type="email" value={form.visitorEmail} onChange={ch} required placeholder="alice@example.com" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Phone *</label>
                <input name="visitorPhone" value={form.visitorPhone} onChange={ch} required placeholder="9876543210" />
              </div>
              <div className="form-group">
                <label>Company</label>
                <input name="visitorCompany" value={form.visitorCompany} onChange={ch} placeholder="Startup XYZ" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Purpose *</label>
                <input name="purpose" value={form.purpose} onChange={ch} required placeholder="Partnership Discussion" />
              </div>
              <div className="form-group">
                <label>Scheduled Date & Time *</label>
                <input name="scheduledDate" type="datetime-local" value={form.scheduledDate} onChange={ch} required />
              </div>
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea name="notes" value={form.notes} onChange={ch} placeholder="Additional instructions…" />
            </div>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? 'Creating…' : 'Create Appointment'}
            </button>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="card">
        <h2>Appointments ({appts.length})</h2>
        {appts.length === 0 ? (
          <div className="empty">No appointments found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Visitor</th><th>Company</th><th>Purpose</th>
                  <th>Scheduled</th><th>Host</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appts.map(a => (
                  <tr key={a._id}>
                    <td>
                      <strong>{a.visitorName}</strong>
                      <div style={{ fontSize:11, color:'#94a3b8' }}>{a.visitorEmail}</div>
                      <div style={{ fontSize:11, color:'#94a3b8' }}>{a.visitorPhone}</div>
                    </td>
                    <td>{a.visitorCompany || '—'}</td>
                    <td>{a.purpose}</td>
                    <td style={{ fontSize:12, whiteSpace:'nowrap' }}>
                      {new Date(a.scheduledDate).toLocaleString([], { dateStyle:'short', timeStyle:'short' })}
                    </td>
                    <td style={{ fontSize:12 }}>{a.hostId?.name || '—'}</td>
                    <td>
                      <span className={`badge badge-${a.status}`}>{a.status}</span>
                    </td>
                    <td>
                      {canManage && a.status === 'pending' && (
                        <div className="btn-group">
                          <button className="btn btn-success btn-sm" onClick={() => changeStatus(a._id, 'approved')}>✓ Approve</button>
                          <button className="btn btn-danger btn-sm"  onClick={() => changeStatus(a._id, 'rejected')}>✕ Reject</button>
                        </div>
                      )}
                      {canManage && a.status === 'approved' && (
                        <button className="btn btn-secondary btn-sm" onClick={() => changeStatus(a._id, 'completed')}>Mark Done</button>
                      )}
                      {(user.role === 'employee' || canManage) && a.status === 'pending' && (
                        <button className="btn btn-secondary btn-sm" style={{ marginLeft:4 }} onClick={() => changeStatus(a._id, 'cancelled')}>Cancel</button>
                      )}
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
