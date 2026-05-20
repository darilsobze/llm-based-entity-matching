import React from 'react';
import { MatchResult } from '../api';

interface Props {
  results: MatchResult[];
  durationMs: number;
  provider: string;
  hybridModel?: string;
  selected: MatchResult | null;
  ignored: boolean;
  onSelect: (r: MatchResult) => void;
  onIgnore: () => void;
}

function providerLabel(provider: string, hybridModel?: string): string {
  if (provider === 'openai') return '⚡ GPT-4o-mini';
  if (provider === 'hybrid') return `🔀 Hybrid${hybridModel ? ` · ${hybridModel}` : ''}`;
  return '🦙 Ollama';
}

export default function MatchProposals({
  results, durationMs, provider, hybridModel, selected, ignored, onSelect, onIgnore,
}: Props) {
  if (results.length === 0) {
    return (
      <div style={styles.noMatch}>
        <span style={styles.noMatchIcon}>🔍</span>
        <p>No similar company found in the database yet.</p>
        <p style={styles.sub}>You can enter this as a new company below.</p>
      </div>
    );
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.header}>
        <span style={styles.title}>Top Matches</span>
        <span style={styles.timer}>
          {providerLabel(provider, hybridModel)} — {durationMs}ms
        </span>
      </div>

      <div style={styles.cards}>
        {results.map((r) => {
          const isSelected = selected?.id === r.id && !ignored;
          return (
            <button
              key={r.id}
              type="button"
              style={{ ...styles.card, ...(isSelected ? styles.cardSelected : {}) }}
              onClick={() => onSelect(r)}
            >
              <div style={styles.cardTop}>
                <span style={styles.companyName}>{r.firm_name}</span>
                <ScoreBadge score={r.score} />
              </div>
              {r.address && <p style={styles.address}>{r.address}</p>}
              <p style={styles.reason}>"{r.reason}"</p>
              {isSelected && <span style={styles.checkmark}>✓ Selected</span>}
            </button>
          );
        })}
      </div>

      {!ignored && (
        <button type="button" style={styles.ignoreBtn} onClick={onIgnore}>
          Ignore suggestions — enter as new company
        </button>
      )}
      {ignored && (
        <div style={styles.ignoredBadge}>
          ↩ Suggestions ignored — entering as new company
        </div>
      )}
    </div>
  );
}

function ScoreBadge({ score }: { score: number }) {
  const color = score >= 80 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <span style={{ ...styles.badge, background: color + '22', color, border: `1px solid ${color}55` }}>
      {score}%
    </span>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: { marginBottom: 24 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 13, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' },
  timer: { fontSize: 12, color: '#6366f1', background: '#6366f111', padding: '4px 10px', borderRadius: 20, border: '1px solid #6366f133' },
  cards: { display: 'flex', flexDirection: 'column', gap: 8 },
  card: {
    background: '#1a1d27', border: '1px solid #2d3148', borderRadius: 12,
    padding: '14px 16px', cursor: 'pointer', textAlign: 'left', width: '100%',
    transition: 'all 0.15s', fontFamily: 'Inter, sans-serif', color: '#e2e8f0',
    position: 'relative',
  },
  cardSelected: {
    border: '1px solid #6366f1', background: '#6366f111',
    boxShadow: '0 0 0 2px #6366f133',
  },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  companyName: { fontWeight: 600, fontSize: 15 },
  badge: { fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 20 },
  address: { fontSize: 13, color: '#94a3b8', marginBottom: 4 },
  reason: { fontSize: 12, color: '#64748b', fontStyle: 'italic' },
  checkmark: { position: 'absolute', top: 10, right: 44, fontSize: 12, color: '#6366f1', fontWeight: 700 },
  ignoreBtn: {
    marginTop: 10, width: '100%', padding: '10px', borderRadius: 8,
    border: '1px dashed #3a3f5c', background: 'transparent', color: '#64748b',
    cursor: 'pointer', fontSize: 13, fontFamily: 'Inter, sans-serif', transition: 'all 0.15s',
  },
  ignoredBadge: {
    marginTop: 10, padding: '10px 14px', borderRadius: 8,
    background: '#f59e0b11', border: '1px solid #f59e0b33', color: '#f59e0b', fontSize: 13,
  },
  noMatch: {
    textAlign: 'center', padding: '24px', borderRadius: 12,
    background: '#1a1d27', border: '1px solid #2d3148', marginBottom: 24,
  },
  noMatchIcon: { fontSize: 32, display: 'block', marginBottom: 8 },
  sub: { color: '#64748b', fontSize: 13, marginTop: 4 },
};
