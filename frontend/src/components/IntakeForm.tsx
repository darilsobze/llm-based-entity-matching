import React, { useState, useCallback, useRef } from 'react';
import { MatchResult, fetchMatch } from '../api';
import MatchProposals from './MatchProposals';

interface Props {
  provider: string;
  hybridModel?: string;
  onSubmit: (data: {
    firm_name: string;
    address: string;
    requirements: string;
    matchedId: number | null;
  }) => Promise<void>;
}

type MatchState = {
  results: MatchResult[];
  durationMs: number;
  triggered: boolean;
};

export default function IntakeForm({ provider, hybridModel, onSubmit }: Props) {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [requirements, setRequirements] = useState('');
  const [match, setMatch] = useState<MatchState>({ results: [], durationMs: 0, triggered: false });
  const [selected, setSelected] = useState<MatchResult | null>(null);
  const [ignored, setIgnored] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const nameTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addrTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerMatch = useCallback(
    async (n: string, a: string) => {
      if (!n.trim() || n.trim().length < 2) return;
      setLoading(true);
      setError('');
      try {
        const embModel = provider === 'hybrid' ? hybridModel : undefined;
        const data = await fetchMatch(n, a, provider, embModel);
        setMatch({ results: data.results, durationMs: data.durationMs, triggered: true });
        setSelected(null);
        setIgnored(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Match request failed');
      } finally {
        setLoading(false);
      }
    },
    [provider, hybridModel]
  );

  const handleNameChange = (val: string) => {
    setName(val);
    setMatch({ results: [], durationMs: 0, triggered: false });
    setSelected(null);
    setIgnored(false);
    if (nameTimer.current) clearTimeout(nameTimer.current);
    if (val.trim().length >= 2) {
      nameTimer.current = setTimeout(() => triggerMatch(val, address), 600);
    }
  };

  const handleAddressChange = (val: string) => {
    setAddress(val);
    if (addrTimer.current) clearTimeout(addrTimer.current);
    if (name.trim().length >= 2) {
      addrTimer.current = setTimeout(() => triggerMatch(name, val), 800);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Company name is required.'); return; }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await onSubmit({
        firm_name: selected && !ignored ? selected.firm_name : name,
        address: selected && !ignored ? selected.address : address,
        requirements,
        matchedId: selected && !ignored ? selected.id : null,
      });
      setSuccess(selected && !ignored
        ? `Requirements added to "${selected.firm_name}".`
        : `New company "${name}" created.`
      );
      setName(''); setAddress(''); setRequirements('');
      setMatch({ results: [], durationMs: 0, triggered: false });
      setSelected(null); setIgnored(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submit failed');
    } finally {
      setSubmitting(false);
    }
  };

  const loadingLabel =
    provider === 'hybrid' ? 'Hybrid matching…'
    : provider === 'openai' ? 'LLM matching…'
    : 'Ollama matching…';

  return (
    <form onSubmit={handleSubmit} style={styles.form}>
      <div style={styles.field}>
        <label style={styles.label}>Company Name *</label>
        <div style={styles.inputWrap}>
          <input
            style={styles.input}
            placeholder="e.g. Meier GmbH"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
          />
          {loading && <span className="llm-input-dot" style={styles.inputDot} />}
        </div>
      </div>

      {loading && (
        <div style={styles.loadingZone}>
          <div style={styles.loadingDots}>
            <span className="llm-dot" />
            <span className="llm-dot" />
            <span className="llm-dot" />
          </div>
          <span style={styles.loadingText}>{loadingLabel}</span>
        </div>
      )}

      {!loading && match.triggered && (
        <MatchProposals
          results={match.results}
          durationMs={match.durationMs}
          provider={provider}
          hybridModel={hybridModel}
          selected={selected}
          ignored={ignored}
          onSelect={(r) => { setSelected(r); setIgnored(false); }}
          onIgnore={() => { setSelected(null); setIgnored(true); }}
        />
      )}

      <div style={styles.field}>
        <label style={styles.label}>Address</label>
        <input
          style={styles.input}
          placeholder="e.g. Darmstädter Str. 31, 64285 Darmstadt, Germany"
          value={address}
          onChange={(e) => handleAddressChange(e.target.value)}
        />
      </div>

      {selected && !ignored && (
        <div style={styles.selectedBanner}>
          <strong>Matched:</strong> {selected.firm_name} — {selected.address || 'no address'}
          <br />
          <span style={styles.bannerSub}>Notes will be appended to this existing company record.</span>
        </div>
      )}

      <div style={styles.field}>
        <label style={styles.label}>Notes / Requirements</label>
        <textarea
          style={styles.textarea}
          rows={4}
          placeholder="Enter requirements, notes, or context..."
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
        />
      </div>

      {error && <div style={styles.error}>{error}</div>}
      {success && <div style={styles.successMsg}>{success}</div>}

      <button type="submit" style={styles.submitBtn} disabled={submitting}>
        {submitting ? 'Submitting...' : selected && !ignored ? '✓ Update Existing Company' : '+ Add New Company'}
      </button>
    </form>
  );
}

const styles: Record<string, React.CSSProperties> = {
  form: { display: 'flex', flexDirection: 'column', gap: 0 },
  field: { marginBottom: 20 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' },
  inputWrap: { position: 'relative' },
  input: {
    width: '100%', padding: '12px 16px', borderRadius: 10,
    border: '1px solid #2d3148', background: '#151720', color: '#e2e8f0',
    fontSize: 15, fontFamily: 'Inter, sans-serif', outline: 'none',
    transition: 'border-color 0.15s',
  },
  inputDot: {
    position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
  },
  loadingZone: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '18px 20px', marginBottom: 24, borderRadius: 12,
    background: '#1a1d27', border: '1px solid #2d3148',
  },
  loadingDots: { display: 'flex', gap: 6, alignItems: 'center' },
  loadingText: { fontSize: 13, color: '#6366f1', fontWeight: 500 },
  textarea: {
    width: '100%', padding: '12px 16px', borderRadius: 10,
    border: '1px solid #2d3148', background: '#151720', color: '#e2e8f0',
    fontSize: 14, fontFamily: 'Inter, sans-serif', outline: 'none', resize: 'vertical',
  },
  selectedBanner: {
    marginBottom: 20, padding: '12px 16px', borderRadius: 10,
    background: '#6366f111', border: '1px solid #6366f133', color: '#a5b4fc', fontSize: 14,
  },
  bannerSub: { fontSize: 12, color: '#64748b', marginTop: 2, display: 'block' },
  error: { padding: '10px 14px', borderRadius: 8, background: '#ef444411', border: '1px solid #ef444433', color: '#f87171', fontSize: 13, marginBottom: 16 },
  successMsg: { padding: '10px 14px', borderRadius: 8, background: '#22c55e11', border: '1px solid #22c55e33', color: '#4ade80', fontSize: 13, marginBottom: 16 },
  submitBtn: {
    width: '100%', padding: '14px', borderRadius: 10, border: 'none',
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff',
    fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
    transition: 'opacity 0.15s', letterSpacing: '0.02em',
  },
};
