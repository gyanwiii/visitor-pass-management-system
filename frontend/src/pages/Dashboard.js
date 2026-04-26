import React, { useState, useEffect } from 'react';
import API from '../api';

function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
}

export default function Dashboard() {
  const [summary, setSummary]   = useState(null);
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading]   = useState(true);
  const user = getUser();

  useEffect(() => {
    const load = async () => {
      try {
        if (['admin', 'security'].includes(user.role)) {
          const [s, v] = await Promise.all([
            API.get('/reports/summary'),
            API.get('/visitors?'),
          ]);
          setSummary(s.data);
          setVisitors(v.data.visitors.slice(0, 8));
        } else if (user.role === 'employee') {
          const v = await API.get('/visitors');
          setVisitors(v.data.visitors.slice(0, 8));
        }
      } catch (err) {
        console.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user.role]);

  if (loading) return <div className="loading">Loading dashboard…</div>;

  return (
    <div>
      {summary && (
        <div className="stats-grid">
          <div className="stat-box">
            <div className="num">{summary.visitors.total}</div>
            <div className="lbl">Total Visitors</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color:'#d97706' }}>{summary.visitors.pending}</div>
            <div className="lbl">Pending Approval</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color:'#16a34a' }}>{summary.visitors.approved}</div>
            <div className="lbl">Approved</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color:'#2563eb' }}>{summary.passes.active}</div>
            <div className="lbl">Active Passes</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color:'#7c3aed' }}>{summary.appointments.pending}</div>
            <div className="lbl">Pending Appts</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color:'#059669' }}>{summary.logs.checkins}</div>
            <div className="lbl">Total Check-ins</div>
          </div>
        </div>
      )}

      <div className="card">
        <h2>Recent Visitors</h2>
        {visitors.length === 0 ? (
          <div className="empty">No visitors yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Purpose</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {visitors.map(v => (
                  <tr key={v._id}>
                    <td>
                      <strong>{v.name}</strong>
                      <div style={{ fontSize:11, color:'#94a3b8' }}>{v.email}</div>
                    </td>
                    <td>{v.company || '—'}</td>
                    <td>{v.purpose}</td>
                    <td><span className={`badge badge-${v.status}`}>{v.status}</span></td>
                    <td style={{ color:'#94a3b8', fontSize:12 }}>
                      {new Date(v.createdAt).toLocaleDateString()}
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
