import React, { useState, useEffect, useCallback } from 'react';
import API from '../api';

export default function Logs() {
  const [logs,    setLogs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [action,  setAction]  = useState('');
  const [from,    setFrom]    = useState('');
  const [to,      setTo]      = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (action) params.set('action', action);
      if (from)   params.set('from', from);
      if (to)     params.set('to', to);
      const { data } = await API.get(`/logs?${params}`);
      setLogs(data.logs);
    } catch (err) { console.error(err.message); }
    finally { setLoading(false); }
  }, [action, from, to]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const exportCSV = async () => {
    const params = new URLSearchParams({ format: 'csv' });
    if (action) params.set('action', action);
    if (from)   params.set('from', from);
    if (to)     params.set('to', to);
    const token = localStorage.getItem('token');
    const res   = await fetch(`/api/reports/logs?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'check-logs.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="toolbar">
        <select value={action} onChange={e => setAction(e.target.value)}>
          <option value="">All actions</option>
          <option value="checkin">Check-in</option>
          <option value="checkout">Check-out</option>
        </select>
        <input type="date" value={from} onChange={e => setFrom(e.target.value)} title="From date" />
        <input type="date" value={to}   onChange={e => setTo(e.target.value)}   title="To date" />
        <div className="spacer" />
        <button className="btn btn-secondary" onClick={exportCSV}>⬇ Export CSV</button>
      </div>

      <div className="card">
        <h2>Check-In / Check-Out Audit Log ({logs.length})</h2>

        {loading ? (
          <div className="loading">Loading logs…</div>
        ) : logs.length === 0 ? (
          <div className="empty">No log entries found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Pass #</th>
                  <th>Visitor</th>
                  <th>Company</th>
                  <th>Performed By</th>
                  <th>Role</th>
                  <th>Timestamp</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(l => (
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
                    <td>
                      {l.performedBy?.role && (
                        <span className={`badge badge-${l.performedBy.role}`}>{l.performedBy.role}</span>
                      )}
                    </td>
                    <td style={{ fontSize: 12, color: '#374151', whiteSpace: 'nowrap' }}>
                      {new Date(l.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td style={{ fontSize: 12, color: '#94a3b8' }}>{l.note || '—'}</td>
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
