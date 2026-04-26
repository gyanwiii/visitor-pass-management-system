import React, { useState, useEffect } from 'react';
import API from '../api';

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [tab,     setTab]     = useState('visitors'); // 'visitors' | 'passes' | 'logs'
  const [rows,    setRows]    = useState([]);
  const [loading, setLoading] = useState(false);

  // Shared filters
  const [from,    setFrom]    = useState('');
  const [to,      setTo]      = useState('');
  const [statusF, setStatusF] = useState('');
  const [actionF, setActionF] = useState('');

  // Load summary on mount
  useEffect(() => {
    API.get('/reports/summary')
      .then(({ data }) => setSummary(data))
      .catch(err => console.error(err.message));
  }, []);

  // Load table data whenever tab / filters change
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (from)    params.set('from', from);
        if (to)      params.set('to', to);
        if (tab !== 'logs' && statusF) params.set('status', statusF);
        if (tab === 'logs' && actionF) params.set('action', actionF);

        const { data } = await API.get(`/reports/${tab}?${params}`);
        setRows(data.visitors || data.passes || data.logs || []);
      } catch (err) { console.error(err.message); }
      finally { setLoading(false); }
    };
    load();
  }, [tab, from, to, statusF, actionF]);

  const exportCSV = async () => {
    const params = new URLSearchParams({ format: 'csv' });
    if (from)    params.set('from', from);
    if (to)      params.set('to', to);
    if (tab !== 'logs' && statusF) params.set('status', statusF);
    if (tab === 'logs' && actionF) params.set('action', actionF);

    const token = localStorage.getItem('token');
    const res   = await fetch(`/api/reports/${tab}?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const blob  = await res.blob();
    const url   = URL.createObjectURL(blob);
    const a     = document.createElement('a');
    a.href = url; a.download = `${tab}-report.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const tabBtn = (id, label) => (
    <button
      className={`btn ${tab === id ? 'btn-primary' : 'btn-secondary'}`}
      onClick={() => { setTab(id); setRows([]); setStatusF(''); setActionF(''); }}
    >
      {label}
    </button>
  );

  return (
    <div>
      {/* Summary stats */}
      {summary && (
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <div className="stat-box">
            <div className="num">{summary.visitors.total}</div>
            <div className="lbl">Total Visitors</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#d97706' }}>{summary.visitors.pending}</div>
            <div className="lbl">Pending</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#16a34a' }}>{summary.visitors.approved}</div>
            <div className="lbl">Approved</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#2563eb' }}>{summary.passes.total}</div>
            <div className="lbl">Passes Issued</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#2563eb' }}>{summary.passes.active}</div>
            <div className="lbl">Active Passes</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#7c3aed' }}>{summary.appointments.total}</div>
            <div className="lbl">Appointments</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#059669' }}>{summary.logs.checkins}</div>
            <div className="lbl">Check-ins</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#7c3aed' }}>{summary.logs.checkouts}</div>
            <div className="lbl">Check-outs</div>
          </div>
        </div>
      )}

      {/* Tab selector */}
      <div className="card">
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          {tabBtn('visitors', ' Visitors')}
          {tabBtn('passes',   ' Passes')}
          {tabBtn('logs',     ' Check Logs')}
        </div>

        {/* Filters */}
        <div className="toolbar" style={{ marginBottom: 16 }}>
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} title="From" />
          <input type="date" value={to}   onChange={e => setTo(e.target.value)}   title="To" />

          {tab === 'visitors' && (
            <select value={statusF} onChange={e => setStatusF(e.target.value)}>
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          )}
          {tab === 'passes' && (
            <select value={statusF} onChange={e => setStatusF(e.target.value)}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="revoked">Revoked</option>
            </select>
          )}
          {tab === 'logs' && (
            <select value={actionF} onChange={e => setActionF(e.target.value)}>
              <option value="">All actions</option>
              <option value="checkin">Check-in</option>
              <option value="checkout">Check-out</option>
            </select>
          )}

          <div className="spacer" />
          <button className="btn btn-secondary" onClick={exportCSV}>⬇ Export CSV</button>
        </div>

        <h2 style={{ marginBottom: 12 }}>
          {tab === 'visitors' ? 'Visitor Report' : tab === 'passes' ? 'Pass Report' : 'Check Log Report'}
          {' '}({rows.length} records)
        </h2>

        {loading ? (
          <div className="loading">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="empty">No records found for the selected filters.</div>
        ) : (
          <div className="table-wrap">

            {/* Visitors table */}
            {tab === 'visitors' && (
              <table>
                <thead>
                  <tr>
                    <th>Name</th><th>Email</th><th>Phone</th>
                    <th>Company</th><th>Purpose</th><th>Status</th>
                    <th>Host</th><th>Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(v => (
                    <tr key={v._id}>
                      <td><strong>{v.name}</strong></td>
                      <td style={{ fontSize: 12 }}>{v.email}</td>
                      <td style={{ fontSize: 12 }}>{v.phone}</td>
                      <td>{v.company || '—'}</td>
                      <td>{v.purpose}</td>
                      <td><span className={`badge badge-${v.status}`}>{v.status}</span></td>
                      <td style={{ fontSize: 12 }}>{v.hostId?.name || '—'}</td>
                      <td style={{ fontSize: 11, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                        {new Date(v.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Passes table */}
            {tab === 'passes' && (
              <table>
                <thead>
                  <tr>
                    <th>Pass #</th><th>Visitor</th><th>Company</th>
                    <th>Purpose</th><th>Status</th><th>Checked In</th>
                    <th>Checked Out</th><th>Valid Until</th><th>Issued By</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(p => (
                    <tr key={p._id}>
                      <td>
                        <code style={{ fontSize: 11, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>
                          {p.passNumber}
                        </code>
                      </td>
                      <td>
                        <strong>{p.visitorId?.name}</strong>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>{p.visitorId?.email}</div>
                      </td>
                      <td>{p.visitorId?.company || '—'}</td>
                      <td>{p.visitorId?.purpose || '—'}</td>
                      <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                      <td style={{ textAlign: 'center' }}>{p.checkedIn  ? '✅' : '—'}</td>
                      <td style={{ textAlign: 'center' }}>{p.checkedOut ? '✅' : '—'}</td>
                      <td style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                        {new Date(p.validUntil).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td style={{ fontSize: 12 }}>{p.issuedBy?.name || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Logs table */}
            {tab === 'logs' && (
              <table>
                <thead>
                  <tr>
                    <th>Action</th><th>Pass #</th><th>Visitor</th>
                    <th>Company</th><th>Performed By</th><th>Timestamp</th><th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(l => (
                    <tr key={l._id}>
                      <td>
                        <span className={`badge badge-${l.action}`}>
                          {l.action === 'checkin' ? '↗ Check In' : '↙ Check Out'}
                        </span>
                      </td>
                      <td>
                        <code style={{ fontSize: 11, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>
                          {l.passId?.passNumber || '—'}
                        </code>
                      </td>
                      <td>
                        <strong>{l.visitorId?.name || '—'}</strong>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>{l.visitorId?.email}</div>
                      </td>
                      <td style={{ fontSize: 12 }}>{l.visitorId?.company || '—'}</td>
                      <td style={{ fontSize: 12 }}>{l.performedBy?.name || '—'}</td>
                      <td style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                        {new Date(l.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td style={{ fontSize: 12, color: '#94a3b8' }}>{l.note || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
