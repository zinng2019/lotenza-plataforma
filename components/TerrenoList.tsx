import React, { useState, useMemo } from 'react';
import { Lote } from '../types';
import LotTable from './LotTable';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';
import { PlusIcon, DownloadIcon, ChartBarIcon, InboxIcon, PresentationChartLineIcon, MapPinIcon, MagnifyingGlassIcon } from './ui/Icons';
import AgendaDashboard from './AgendaDashboard';
import GeneralDashboard from './GeneralDashboard';
import { analyzeEngineering } from '../utils/scoring';

interface TerrenoListProps {
    lotes: Lote[];
    onAdd: () => void;
    onEdit: (id: string) => void;
    onDelete: (id: string) => void;
    onViewDetails: (id: string) => void;
    isReadOnly?: boolean;
    onCorretorClick?: (nome: string) => void;
}

type TabType = 'analisados' | 'pendentes' | 'painel';

const TerrenoList: React.FC<TerrenoListProps> = ({ lotes, onAdd, onEdit, onDelete, onViewDetails, isReadOnly = false, onCorretorClick }) => {
    const [activeTab, setActiveTab] = useState<TabType>('analisados');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState<{ key: keyof Lote; direction: 'ascending' | 'descending' } | null>(null);
    const [filterCidade, setFilterCidade] = useState('');

    const terrenos = useMemo(() => (lotes || []).filter(l => l.tipoAtivo === 'Terreno'), [lotes]);

    const analyzedTerrenos = useMemo(() => {
        let result = terrenos.filter(t => {
            if (!t) return false;
            const isAnalyzed = t.status === 'analisado' || t.status === 'Aquisição';
            const matchesSearch = searchTerm === '' || Object.values(t).some(val => String(val).toLowerCase().includes(searchTerm.toLowerCase()));
            const matchesCidade = filterCidade === '' || (t.cidade || '').toLowerCase().includes(filterCidade.toLowerCase());
            return isAnalyzed && matchesSearch && matchesCidade;
        });

        const scored = result.map(t => ({ ...t, _tempScore: analyzeEngineering(t).score }));
        scored.sort((a, b) => {
            if (sortConfig) {
                const key = sortConfig.key;
                // @ts-ignore
                if (a[key] < b[key]) return sortConfig.direction === 'ascending' ? -1 : 1;
                // @ts-ignore
                if (a[key] > b[key]) return sortConfig.direction === 'ascending' ? 1 : -1;
            }
            return b._tempScore - a._tempScore;
        });
        return scored;
    }, [terrenos, searchTerm, filterCidade, sortConfig]);

    const pendingTerrenos = useMemo(() => {
        return terrenos.filter(t => t && (t.status === 'pendente' || !t.status));
    }, [terrenos]);

    const requestSort = (key: keyof Lote) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const cidades = useMemo(() => [...new Set(terrenos.map(t => t.cidade).filter(Boolean))], [terrenos]);

  // Tab definitions
  const tabs: { key: TabType; label: string; count?: number }[] = [
    { key: 'analisados', label: 'Terrenos Analisados', count: analyzedTerrenos.length },
    { key: 'pendentes',  label: 'Últimos terrenos enviados', count: pendingTerrenos.length },
    { key: 'painel',     label: 'Painel Geral' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', overflow: 'hidden', background: 'transparent', borderRadius: '16px', padding: '24px', minHeight: '100%' }}>
      <AgendaDashboard lotes={terrenos} onViewDetails={onViewDetails} />

      {/* ── Header: title + action buttons ── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#1e293b', margin: 0, letterSpacing: '-0.01em' }}>
            Análise e Visão Integrada de Terrenos
          </h2>
          <p style={{ fontSize: '12px', color: '#6b7c74', margin: '3px 0 0 0' }}>
            Desenvolvedora e Programadora:{' '}
            <span style={{ color: '#e1e1ef', fontWeight: 700 }}>Zinng Group</span>
          </p>
        </div>

        {/* Actions — only on first two tabs */}
        {activeTab !== 'painel' && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => exportToCSV(analyzedTerrenos, 'terrenos_analisados')}
              style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#1a1c27', color: '#e1e1ef', border: '1px solid rgba(255,255,255,0.1)', padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.04em', textTransform: 'uppercase' as const }}
            >
              <DownloadIcon /> Exportar CSV
            </button>
            <button
              onClick={() => exportToPDF(analyzedTerrenos, 'terrenos_analisados')}
              style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#1a1c27', color: '#e1e1ef', border: '1px solid rgba(255,255,255,0.1)', padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.04em', textTransform: 'uppercase' as const }}
            >
              <DownloadIcon /> Exportar PDF
            </button>
            {!isReadOnly && (
              <button
                onClick={onAdd}
                style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#065f46', color: '#ffffff', border: '1px solid #047857', padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.04em', textTransform: 'uppercase' as const }}
              >
                <PlusIcon /> Adicionar Novo Terreno
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Tabs: uppercase, underline active ── */}
      <div style={{ borderBottom: '1px solid #e2e8f0', background: 'transparent', marginLeft: '-24px', marginRight: '-24px', paddingLeft: '24px', paddingRight: '24px' }}>
        <nav style={{ display: 'flex', gap: '0' }}>
          {tabs.map(tab => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 20px',
                  background: 'none',
                  border: 'none',
                  borderBottom: active ? '2px solid #059669' : '2px solid transparent',
                  color: active ? '#059669' : '#64748b',
                  fontWeight: 700,
                  fontSize: '11px',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase' as const,
                  cursor: 'pointer',
                  marginBottom: '-1px',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s',
                }}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span style={{
                    background: active ? 'rgba(89,221,169,0.12)' : 'rgba(255,255,255,0.05)',
                    color: active ? '#059669' : '#64748b',
                    border: `1px solid ${active ? 'rgba(89,221,169,0.25)' : 'rgba(255,255,255,0.08)'}`,
                    borderRadius: '20px',
                    padding: '1px 8px',
                    fontSize: '10px',
                    fontWeight: 800,
                    fontFamily: 'monospace',
                  }}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* ── Tab Content ── */}

      {/* TAB 1: Analisados */}
      {activeTab === 'analisados' && (
        <div className="animate-fade-in space-y-4">
          <div className="flex flex-wrap gap-3 items-center" style={{ paddingBottom: '12px' }}>
            <div className="relative flex-1 min-w-[200px]">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar terrenos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#e1e1ef', padding: '10px 10px 10px 36px', borderRadius: '8px', width: '100%', fontSize: '13px' }}
              />
            </div>
            <select
              value={filterCidade}
              onChange={(e) => setFilterCidade(e.target.value)}
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#e1e1ef', padding: '10px 16px', borderRadius: '8px', fontSize: '13px', minWidth: '150px' }}
            >
              <option value="" style={{ color: 'black' }}>Todas as cidades</option>
              {cidades.map(c => <option key={c} value={c} style={{ color: 'black' }}>{c}</option>)}
            </select>
          </div>
          <LotTable
            lotes={analyzedTerrenos}
            onEdit={onEdit}
            onDelete={onDelete}
            onViewDetails={onViewDetails}
            requestSort={requestSort}
            sortConfig={sortConfig}
            isReadOnly={isReadOnly}
            onCorretorClick={onCorretorClick}
          />
        </div>
      )}

      {/* TAB 2: Pendentes */}
      {activeTab === 'pendentes' && (
        <div className="animate-fade-in space-y-4">
          <LotTable
            lotes={pendingTerrenos}
            onEdit={onEdit}
            onDelete={onDelete}
            onViewDetails={onViewDetails}
            requestSort={() => {}}
            sortConfig={null}
            isReadOnly={isReadOnly}
            onCorretorClick={onCorretorClick}
          />
        </div>
      )}

      {/* TAB 3: Painel Geral */}
      {activeTab === 'painel' && (
        <div className="animate-fade-in">
          <GeneralDashboard lotes={terrenos} onViewDetails={onViewDetails} />
        </div>
      )}
    </div>
  );
};

export default TerrenoList;
