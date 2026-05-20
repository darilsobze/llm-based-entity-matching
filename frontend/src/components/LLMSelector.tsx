import React from 'react';
import { HybridModel } from '../api';

interface Props {
  provider: string;
  ollamaModel: string;
  ollamaModels: string[];
  hybridModel: string;
  hybridModels: HybridModel[];
  onChange: (provider: string, model?: string) => void;
}

const providers = [
  { id: 'openai',  label: 'GPT-4o-mini',  icon: '⚡' },
  { id: 'ollama',  label: 'Ollama (Local)', icon: '🦙' },
  { id: 'hybrid',  label: 'Hybrid EM',     icon: '🔀' },
];

export default function LLMSelector({
  provider, ollamaModel, ollamaModels, hybridModel, hybridModels, onChange,
}: Props) {
  return (
    <div style={styles.wrapper}>
      <label style={styles.label}>Matching Provider</label>
      <div style={styles.pills}>
        {providers.map((p) => (
          <button
            key={p.id}
            style={{ ...styles.pill, ...(provider === p.id ? styles.pillActive : {}) }}
            onClick={() => onChange(p.id)}
            type="button"
          >
            {p.icon} {p.label}
          </button>
        ))}
      </div>

      {provider === 'ollama' && ollamaModels.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <label style={styles.sublabel}>Ollama Model</label>
          <select
            style={styles.select}
            value={ollamaModel}
            onChange={(e) => onChange('ollama', e.target.value)}
          >
            {ollamaModels.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      )}
      {provider === 'ollama' && ollamaModels.length === 0 && (
        <p style={styles.warn}>Ollama not reachable or no models found.</p>
      )}

      {provider === 'hybrid' && (
        <div style={{ marginTop: 10 }}>
          <label style={styles.sublabel}>Embedding Model</label>
          {hybridModels.length === 0 ? (
            <p style={styles.warn}>Loading models…</p>
          ) : (
            <div style={styles.modelGrid}>
              {hybridModels.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  style={{
                    ...styles.modelCard,
                    ...(hybridModel === m.id ? styles.modelCardActive : {}),
                    ...(m.available ? {} : styles.modelCardUnavailable),
                  }}
                  onClick={() => onChange('hybrid', m.id)}
                >
                  <div style={styles.modelCardTop}>
                    <span style={styles.modelId}>{m.id}</span>
                    {m.available ? (
                      <span style={styles.badgeOk}>installed</span>
                    ) : (
                      <span style={styles.badgeMissing}>pull needed</span>
                    )}
                  </div>
                  <div style={styles.modelMeta}>
                    <span style={styles.modelDesc}>{m.description}</span>
                    <span style={styles.modelSize}>{m.size}</span>
                  </div>
                  {!m.available && (
                    <code style={styles.pullCmd}>ollama pull {m.id}</code>
                  )}
                </button>
              ))}
            </div>
          )}
          <p style={styles.hybridNote}>
            Stage 1: Fuzzy match · Stage 2: Embedding similarity · Stage 3: LLM (ambiguous only)
          </p>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: { marginBottom: 24 },
  label: {
    display: 'block', fontSize: 13, fontWeight: 600, color: '#94a3b8',
    marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em',
  },
  sublabel: { display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 6 },
  pills: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  pill: {
    padding: '8px 16px', borderRadius: 8, border: '1px solid #2d3148',
    background: '#1a1d27', color: '#94a3b8', cursor: 'pointer', fontSize: 14,
    fontFamily: 'Inter, sans-serif', transition: 'all 0.15s',
  },
  pillActive: {
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    borderColor: 'transparent', color: '#fff', fontWeight: 600,
  },
  select: {
    background: '#1a1d27', border: '1px solid #2d3148', borderRadius: 8,
    color: '#e2e8f0', padding: '8px 12px', fontSize: 14, width: '100%',
    fontFamily: 'Inter, sans-serif',
  },
  warn: { fontSize: 12, color: '#f59e0b', marginTop: 6 },
  modelGrid: { display: 'flex', flexDirection: 'column', gap: 8 },
  modelCard: {
    background: '#151720', border: '1px solid #2d3148', borderRadius: 10,
    padding: '10px 14px', cursor: 'pointer', textAlign: 'left', width: '100%',
    fontFamily: 'Inter, sans-serif', transition: 'all 0.15s',
  },
  modelCardActive: {
    border: '1px solid #6366f1', background: '#6366f111',
    boxShadow: '0 0 0 2px #6366f133',
  },
  modelCardUnavailable: { opacity: 0.65 },
  modelCardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  modelId: { fontSize: 13, fontWeight: 600, color: '#e2e8f0', fontFamily: 'monospace' },
  modelMeta: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  modelDesc: { fontSize: 12, color: '#94a3b8' },
  modelSize: { fontSize: 11, color: '#64748b', background: '#2d3148', padding: '2px 6px', borderRadius: 4 },
  badgeOk: {
    fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 20,
    background: '#22c55e22', color: '#4ade80', border: '1px solid #22c55e44',
  },
  badgeMissing: {
    fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 20,
    background: '#f59e0b22', color: '#fbbf24', border: '1px solid #f59e0b44',
  },
  pullCmd: {
    display: 'block', marginTop: 6, fontSize: 11, color: '#64748b',
    background: '#0d0f18', padding: '4px 8px', borderRadius: 6, fontFamily: 'monospace',
  },
  hybridNote: {
    fontSize: 11, color: '#475569', marginTop: 10, lineHeight: 1.5,
  },
};
