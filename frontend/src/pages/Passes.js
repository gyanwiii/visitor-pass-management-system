import React, { useState, useEffect, useCallback } from 'react';
import API from '../api';

export default function Passes() {
  const [passes,   setPasses]   = useState([]);
  const [visitors, setVisitors] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [busy,     setBusy]     = useState(false);
  const [msg,      setMsg]      = useState('');
  const [search,   setSearch]   = useState('');
  const [statusF,  setStatusF]  = useState('');

  const [form, setForm] = useState({ visitorId: '', validHours: 8 });

  const fetchAll = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search)  params.set('search', search);
      if (statusF) params.set('status', statusF);
      const [pRes, vRes] = await Promise.all([
        API.get(`/passes?${params}`),
        API.get('/visitors?status=approved'),
      ]);
      setPasses(pRes.data.passes);
      setVisitors(vRes.data.visitors);
    } catch (err) { console.error(err.message); }
    finally { setLoading(false); }
  }, [search, statusF]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleIssue = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      await API.post('/passes', form);
      setMsg('✅ Pass issued! Visitor notified by email.');
      setShowForm(false);
      setForm({ visitorId: '', validHours: 8 });
      fetchAll();
    } catch (err) {
      setMsg('❌ ' + (err.response?.data?.message || 'Failed'));
    } finally { setBusy(false); }
  };

  const checkIn  = async id => {
    try { await API.put(`/passes/${id}/checkin`);  fetchAll(); }
    catch (err) { setMsg('❌ ' + (err.response?.data?.message || 'Check-in failed')); }
  };
  const checkOut = async id => {
    try { await API.put(`/passes/${id}/checkout`); fetchAll(); }
    catch (err) { setMsg('❌ ' + (err.response?.data?.message || 'Check-out failed')); }
  };
  const revoke   = async id => {
    if (!window.confirm('Revoke this pass?')) return;
    try { await API.put(`/passes/${id}/revoke`); fetchAll(); }
    catch { setMsg('❌ Revoke failed'); }
  };

  const expired = pass => new Date() > new Date(pass.validUntil);

  if (loading) return <div className="loading">Loading passes…</div>;

  return (
    <div>
      {msg && <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}>{msg}</div>}

      <div className="toolbar">
        <input className="search" placeholder="Search pass number, visitor…"
          value={search} onChange={e => setSearch(e.target.value)} />
        <select value={statusF} onChange={e => setStatusF(e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
          <option value="revoked">Revoked</option>
        </select>
        <div className="spacer" />
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancel' : '🪪 Issue Pass'}
        </button>
      </div>

      {/* Issue form */}
      {showForm && (
        <div className="card">
          <h2>Issue Visitor Pass</h2>
          {visitors.length === 0 ? (
            <div className="alert alert-info">No approved visitors. Approve a visitor first.</div>
          ) : (
            <form onSubmit={handleIssue}>
              <div className="form-row">
                <div className="form-group">
                  <label>Select Approved Visitor *</label>
                  <select value={form.visitorId} onChange={e => setForm(f => ({ ...f, visitorId: e.target.value }))} required>
                    <option value="">— Choose visitor —</option>
                    {visitors.map(v => (
                      <option key={v._id} value={v._id}>{v.name} ({v.company || v.email})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Valid for (hours)</label>
                  <input type="number" min="1" max="24" value={form.validHours}
                    onChange={e => setForm(f => ({ ...f, validHours: parseInt(e.target.value) }))} />
                </div>
              </div>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? 'Issuing…' : 'Issue Pass & Notify Visitor'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Table */}
      <div className="card">
        <h2>All Passes ({passes.length})</h2>
        {passes.length === 0 ? (
          <div className="empty">No passes issued yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pass #</th><th>Visitor</th><th>QR</th>
                  <th>Valid Until</th><th>Status</th><th>Check Status</th>
                  <th>Issued By</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {passes.map(p => (
                  <tr key={p._id}>
                    <td>
                      <code style={{ fontSize:11, background:'#f1f5f9', padding:'2px 6px', borderRadius:4 }}>
                        {p.passNumber}
                      </code>
                    </td>
                    <td>
                      <strong>{p.visitorId?.name}</strong>
                      <div style={{ fontSize:11, color:'#94a3b8' }}>{p.visitorId?.company}</div>
                    </td>
                    <td>
                      {p.qrCode && <img src={p.qrCode} alt="QR" className="qr-img" />}
                    </td>
                    <td style={{ fontSize:12, color: expired(p) ? '#dc2626' : '#374151', whiteSpace:'nowrap' }}>
                      {new Date(p.validUntil).toLocaleString([], { dateStyle:'short', timeStyle:'short' })}
                      {expired(p) && <div style={{ fontSize:10, color:'#dc2626', fontWeight:600 }}>EXPIRED</div>}
                    </td>
                    <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                    <td style={{ fontSize:12 }}>
                      {p.checkedIn  && <div style={{ color:'#16a34a' }}>✅ In</div>}
                      {p.checkedOut && <div style={{ color:'#7c3aed' }}>🏁 Out</div>}
                      {!p.checkedIn && !p.checkedOut && <div style={{ color:'#94a3b8' }}>Not arrived</div>}
                    </td>
                    <td style={{ fontSize:12 }}>{p.issuedBy?.name || '—'}</td>
                    <td>
                      <div className="btn-group" style={{ flexDirection:'column' }}>
                        {!p.checkedIn && p.status === 'active' && !expired(p) && (
                          <button className="btn btn-success btn-sm" onClick={() => checkIn(p._id)}>↗ Check In</button>
                        )}
                        {p.checkedIn && !p.checkedOut && (
                          <button className="btn btn-secondary btn-sm" onClick={() => checkOut(p._id)}>↙ Check Out</button>
                        )}
                        {p.pdfPath && (
                          <a className="btn btn-secondary btn-sm"
                            href={`/api/passes/${p._id}/download`} target="_blank" rel="noreferrer">
                            ⬇ Badge PDF
                          </a>
                        )}
                        {p.status === 'active' && (
                          <button className="btn btn-danger btn-sm" onClick={() => revoke(p._id)}>Revoke</button>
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
