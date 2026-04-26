import React, { useState, useEffect } from 'react';
import API from '../api';

export default function MyPasses() {
  const [passes,  setPasses]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/passes/my')
      .then(({ data }) => setPasses(data.passes))
      .catch(err => console.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading your passes…</div>;

  return (
    <div>
      <div className="card">
        <h2>My Visitor Passes</h2>
        {passes.length === 0 ? (
          <div className="empty">
            <p>You have no passes yet.</p>
            <p style={{ marginTop: 8, fontSize: 12 }}>
              Passes are issued by security/admin after your visit is registered.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {passes.map(p => {
              const expired = new Date() > new Date(p.validUntil);
              return (
                <div key={p._id} style={{
                  border: '1px solid var(--border)', borderRadius: 10,
                  overflow: 'hidden', background: 'var(--card)',
                }}>
                  {/* Badge header */}
                  <div style={{ background: '#1e40af', color: '#fff', padding: '12px 16px' }}>
                    <div style={{ fontSize: 11, opacity: .8, textTransform: 'uppercase', letterSpacing: '.04em' }}>Visitor Pass</div>
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>{p.passNumber}</div>
                  </div>

                  {/* QR Code */}
                  {p.qrCode && (
                    <div style={{ padding: 16, textAlign: 'center', background: '#f8fafc', borderBottom: '1px solid var(--border)' }}>
                      <img src={p.qrCode} alt="QR Code" style={{ width: 140, height: 140 }} />
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 6 }}>Show this at entry</div>
                    </div>
                  )}

                  {/* Details */}
                  <div style={{ padding: 14 }}>
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.04em' }}>Purpose</div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{p.visitorId?.purpose || '—'}</div>
                    </div>
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.04em' }}>Valid Until</div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: expired ? '#dc2626' : '#111827' }}>
                        {new Date(p.validUntil).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                        {expired && <span style={{ fontSize: 11, marginLeft: 6, fontWeight: 700, color: '#dc2626' }}>EXPIRED</span>}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}>
                      <span className={`badge badge-${p.status}`}>{p.status}</span>
                      {p.checkedIn  && <span className="badge badge-checkin">Checked In</span>}
                      {p.checkedOut && <span className="badge badge-checkout">Checked Out</span>}
                    </div>

                    {p.pdfPath && (
                      <a
                        href={`/api/passes/${p._id}/download`}
                        target="_blank" rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}
                      >
                        ⬇ Download Badge PDF
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
