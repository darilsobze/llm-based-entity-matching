import React, { useState, useEffect, useCallback } from 'react';
import LLMSelector from './components/LLMSelector';
import IntakeForm from './components/IntakeForm';
import CompanyTable from './components/CompanyTable';
import { fetchCompanies, createCompany, patchCompany, fetchOllamaModels, fetchHybridModels, HybridModel, Company, FALLBACK_HYBRID_MODELS } from './api';

export default function App() {
  const [provider, setProvider] = useState('openai');
  const [ollamaModel, setOllamaModel] = useState('');
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [hybridModel, setHybridModel] = useState('nomic-embed-text');
  const [hybridModels, setHybridModels] = useState<HybridModel[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [tab, setTab] = useState<'intake' | 'database'>('intake');

  const loadCompanies = useCallback(async () => {
    try {
      const data = await fetchCompanies();
      setCompanies(data);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    loadCompanies();
    fetchOllamaModels().then((models) => {
      setOllamaModels(models);
      if (models.length > 0) setOllamaModel(models[0]);
    });
    fetchHybridModels()
      .then((models) => {
        setHybridModels(models);
        const first = models.find((m) => m.available);
        if (first) setHybridModel(first.id);
      })
      .catch(() => setHybridModels(FALLBACK_HYBRID_MODELS));
  }, [loadCompanies]);

  const handleProviderChange = (p: string, model?: string) => {
    setProvider(p);
    if (p === 'ollama' && model) setOllamaModel(model);
    if (p === 'hybrid' && model) setHybridModel(model);
  };

  const handleSubmit = async (data: {
    firm_name: string;
    address: string;
    requirements: string;
    matchedId: number | null;
  }) => {
    if (data.matchedId !== null) {
      await patchCompany(data.matchedId, data.requirements);
    } else {
      await createCompany(data.firm_name, data.address, data.requirements);
    }
    await loadCompanies();
  };

  return (
    <div style={styles.root}>
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.logo}>
            <span style={styles.logoIcon}>⚙</span>
            <span style={styles.logoText}>Entity Matcher</span>
            <span style={styles.logoBadge}>LLM</span>
          </div>
          <p style={styles.tagline}>Intelligent Company Intake with LLM-based deduplication</p>
        </div>
      </header>

      <main style={styles.main}>
        <div style={styles.container}>
          <div style={styles.tabs}>
            <button
              type="button"
              style={{ ...styles.tab, ...(tab === 'intake' ? styles.tabActive : {}) }}
              onClick={() => setTab('intake')}
            >
              New Intake
            </button>
            <button
              type="button"
              style={{ ...styles.tab, ...(tab === 'database' ? styles.tabActive : {}) }}
              onClick={() => { setTab('database'); loadCompanies(); }}
            >
              Database ({companies.length})
            </button>
          </div>

          {tab === 'intake' && (
            <div style={styles.card}>
              <LLMSelector
                provider={provider}
                ollamaModel={ollamaModel}
                ollamaModels={ollamaModels}
                hybridModel={hybridModel}
                hybridModels={hybridModels}
                onChange={handleProviderChange}
              />
              <div style={styles.divider} />
              <IntakeForm
                provider={provider}
                hybridModel={hybridModel}
                onSubmit={handleSubmit}
              />
            </div>
          )}

          {tab === 'database' && (
            <CompanyTable companies={companies} onRefresh={loadCompanies} />
          )}
        </div>
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: { minHeight: '100vh', display: 'flex', flexDirection: 'column' },
  header: {
    background: 'linear-gradient(135deg, #151720 0%, #1a1d2e 100%)',
    borderBottom: '1px solid #2d3148', padding: '24px 0',
  },
  headerInner: { maxWidth: 760, margin: '0 auto', padding: '0 24px' },
  logo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 },
  logoIcon: { fontSize: 24 },
  logoText: { fontSize: 22, fontWeight: 700, color: '#e2e8f0' },
  logoBadge: {
    fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff',
    letterSpacing: '0.05em',
  },
  tagline: { color: '#64748b', fontSize: 14 },
  main: { flex: 1, padding: '32px 24px' },
  container: { maxWidth: 760, margin: '0 auto' },
  tabs: { display: 'flex', gap: 8, marginBottom: 24 },
  tab: {
    padding: '10px 20px', borderRadius: 8, border: '1px solid #2d3148',
    background: '#1a1d27', color: '#64748b', cursor: 'pointer', fontSize: 14,
    fontFamily: 'Inter, sans-serif', fontWeight: 500, transition: 'all 0.15s',
  },
  tabActive: {
    background: '#6366f111', borderColor: '#6366f1', color: '#a5b4fc', fontWeight: 600,
  },
  card: {
    background: '#1a1d27', border: '1px solid #2d3148', borderRadius: 16,
    padding: '28px', boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
  },
  divider: { height: 1, background: '#2d3148', margin: '24px 0' },
};
