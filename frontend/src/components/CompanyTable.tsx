import React from 'react';
import { Company } from '../api';

interface Props {
  companies: Company[];
  onRefresh: () => void;
}

export default function CompanyTable({ companies, onRefresh }: Props) {
  return (
    <div style={styles.wrapper}>
      <div style={styles.header}>
        <h2 style={styles.title}>Company Database</h2>
        <button type="button" style={styles.refreshBtn} onClick={onRefresh}>↻ Refresh</button>
      </div>

      {companies.length === 0 ? (
        <div style={styles.empty}>No companies yet. Submit the form above to get started.</div>
      ) : (
        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>#</th>
                <th style={styles.th}>Company Name</th>
                <th style={styles.th}>Address</th>
                <th style={styles.th}>Requirements / Notes</th>
                <th style={styles.th}>Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c, i) => (
                <tr key={c.id} style={i % 2 === 0 ? styles.rowEven : styles.rowOdd}>
                  <td style={styles.tdNum}>{c.id}</td>
                  <td style={styles.tdName}>{c.firm_name}</td>
                  <td style={styles.td}>{c.address || '—'}</td>
                  <td style={styles.tdReq}>
                    {c.requirements ? (
                      <pre style={styles.pre}>{c.requirements}</pre>
                    ) : '—'}
                  </td>
                  <td style={styles.tdDate}>
                    {new Date(c.updated_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: { marginTop: 40 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 20, fontWeight: 700, color: '#e2e8f0' },
  refreshBtn: {
    background: '#1a1d27', border: '1px solid #2d3148', borderRadius: 8,
    color: '#94a3b8', cursor: 'pointer', padding: '6px 14px', fontSize: 13,
    fontFamily: 'Inter, sans-serif', transition: 'all 0.15s',
  },
  tableWrapper: { overflowX: 'auto', borderRadius: 12, border: '1px solid #2d3148' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  th: {
    padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600,
    color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em',
    background: '#151720', borderBottom: '1px solid #2d3148',
  },
  rowEven: { background: '#1a1d27' },
  rowOdd: { background: '#161824' },
  td: { padding: '12px 16px', color: '#94a3b8', verticalAlign: 'top', borderBottom: '1px solid #1e2235' },
  tdNum: { padding: '12px 16px', color: '#4a5568', verticalAlign: 'top', borderBottom: '1px solid #1e2235', width: 40 },
  tdName: { padding: '12px 16px', color: '#e2e8f0', fontWeight: 600, verticalAlign: 'top', borderBottom: '1px solid #1e2235' },
  tdReq: { padding: '12px 16px', color: '#94a3b8', verticalAlign: 'top', borderBottom: '1px solid #1e2235', maxWidth: 300 },
  tdDate: { padding: '12px 16px', color: '#4a5568', verticalAlign: 'top', borderBottom: '1px solid #1e2235', whiteSpace: 'nowrap', fontSize: 12 },
  pre: { whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'Inter, sans-serif', fontSize: 13, margin: 0 },
  empty: {
    textAlign: 'center', padding: '40px', color: '#4a5568', fontSize: 14,
    background: '#1a1d27', borderRadius: 12, border: '1px solid #2d3148',
  },
};
