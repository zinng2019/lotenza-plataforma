import React, { useState, useMemo } from 'react';
import { Lote } from '../types';
import LotTable from './LotTable';
import FilterBar from './FilterBar';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';
import { PlusIcon, DownloadIcon, ChartBarIcon, InboxIcon, PresentationChartLineIcon } from './ui/Icons';
import AgendaDashboard from './AgendaDashboard';
import GeneralDashboard from './GeneralDashboard';
import { mockPendingLotes } from '../data/mockData';
import { analyzeEngineering } from '../utils/scoring';

interface LotListProps {
  lotes: Lote[];
  onAddNew: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onViewDetails: (id: string) => void;
  showFilterBar: boolean;
  isReadOnly?: boolean;
  onCorretorClick?: (nome: string) => void;
  onTransferToAquisicao?: (id: string) => void;
}

type TabType = 'analisados' | 'aquisicao' | 'pendentes' | 'painel';

const LotList: React.FC<LotListProps> = ({ lotes, onAddNew, onEdit, onDelete, onViewDetails, showFilterBar, isReadOnly = false, onCorretorClick, onTransferToAquisicao }) => {
  const [activeTab, setActiveTab] = useState<TabType>('analisados');

  const [filters, setFilters] = useState({
    cidade: '',
    valorMin: '',
    valorMax: '',
    infraestrutura: '',
    loteEstrategico: '',
    tipoDocumento: '',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof Lote; direction: 'ascending' | 'descending' } | null>(null);

  const filteredLotes = useMemo(() => {
    let result = (lotes || []).filter(lote => {
      if (!lote) return false;
      return (
        lote.status === 'analisado' &&
        (filters.cidade === '' || (lote.cidade || '').toLowerCase().includes(filters.cidade.toLowerCase())) &&
        (filters.valorMin === '' || lote.valorAVista >= parseFloat(filters.valorMin)) &&
        (filters.valorMax === '' || lote.valorAVista <= parseFloat(filters.valorMax)) &&
        (filters.infraestrutura === '' || lote.statusInfraestrutura === filters.infraestrutura) &&
        (filters.loteEstrategico === '' || String(lote.loteEstrategico) === filters.loteEstrategico) &&
        (filters.tipoDocumento === '' || lote.tipoDocumento === filters.tipoDocumento) &&
        (searchTerm === '' || Object.values(lote).some(val => String(val).toLowerCase().includes(searchTerm.toLowerCase())))
      );
    });

    const scoredLotes = result.map(l => ({ ...l, _tempScore: analyzeEngineering(l).score }));
    scoredLotes.sort((a, b) => {
      if (sortConfig !== null) {
        const key = sortConfig.key;
        // @ts-ignore
        if (a[key] < b[key]) return sortConfig.direction === 'ascending' ? -1 : 1;
        // @ts-ignore
        if (a[key] > b[key]) return sortConfig.direction === 'ascending' ? 1 : -1;
      }
      if (b._tempScore !== a._tempScore) return b._tempScore - a._tempScore;
      return (Number(b.loteEstrategico) - Number(a.loteEstrategico));
    });
    return scoredLotes;
  }, [lotes, filters, searchTerm, sortConfig]);

  const pendingLotes = useMemo(() => {
    return (lotes || []).filter(lote => lote && (lote.status === 'pendente' || !lote.status));
  }, [lotes]);

  const aquisicaoLotes = useMemo(() => {
    return (lotes || []).filter(lote => lote && lote.status === 'Aquisição');
  }, [lotes]);

  const requestSort = (key: keyof Lote) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') direction = 'descending';
    setSortConfig({ key, direction });
  };

  // Tab definitions — matching reference image: uppercase, with count badges
  const tabs: { key: TabType; label: string; count?: number }[] = [
    { key: 'analisados', label: 'Empreendimentos Analisados', count: filteredLotes.length },
    { key: 'aquisicao',  label: 'Aquisição',                  count: aquisicaoLotes.length },
    { key: 'pendentes',  label: 'Últimos lotes enviados',     count: pendingLotes.length },
    { key: 'painel',     label: 'Painel Geral' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', overflow: 'hidden', background: 'transparent', borderRadius: '16px', padding: '24px', minHeight: '100%' }}>
      <AgendaDashboard lotes={lotes} onViewDetails={onViewDetails} />

      {/* ── Header: title + action buttons ── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#1e293b', margin: 0, letterSpacing: '-0.01em' }}>
            Análise e Visão Integrada de Loteamentos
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
              onClick={() => exportToCSV(filteredLotes, 'lotes_analisados')}
              style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#1a1c27', color: '#e1e1ef', border: '1px solid rgba(255,255,255,0.1)', padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.04em', textTransform: 'uppercase' as const }}
            >
              <DownloadIcon /> Exportar CSV
            </button>
            <button
              onClick={() => exportToPDF(filteredLotes, 'lotes_analisados')}
              style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#1a1c27', color: '#e1e1ef', border: '1px solid rgba(255,255,255,0.1)', padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.04em', textTransform: 'uppercase' as const }}
            >
              <DownloadIcon /> Exportar PDF
            </button>
            {!isReadOnly && (
              <button
                onClick={onAddNew}
                style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#065f46', color: '#ffffff', border: '1px solid #047857', padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.04em', textTransform: 'uppercase' as const }}
              >
                <PlusIcon /> Adicionar Novo Lote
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

      {/* TAB 1: Empreendimentos Analisados */}
      {activeTab === 'analisados' && (
        <div className="animate-fade-in space-y-4">
          <div
            className="transition-all duration-300 ease-in-out overflow-hidden"
            style={{ maxHeight: showFilterBar ? '500px' : '0', opacity: showFilterBar ? 1 : 0 }}
          >
            <FilterBar
              filters={filters}
              setFilters={setFilters}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              lotes={lotes}
            />
          </div>
          <LotTable
            lotes={filteredLotes}
            onEdit={onEdit}
            onDelete={onDelete}
            onViewDetails={onViewDetails}
            requestSort={requestSort}
            sortConfig={sortConfig}
            isReadOnly={isReadOnly}
            onCorretorClick={onCorretorClick}
            onTransferToAquisicao={onTransferToAquisicao}
          />
        </div>
      )}

      {/* TAB: Aquisição */}
      {activeTab === 'aquisicao' && (
        <div className="animate-fade-in space-y-4">
          <LotTable
            lotes={aquisicaoLotes}
            onEdit={onEdit}
            onDelete={onDelete}
            onViewDetails={onViewDetails}
            requestSort={requestSort}
            sortConfig={sortConfig}
            isReadOnly={isReadOnly}
            onCorretorClick={onCorretorClick}
            onTransferToAquisicao={onTransferToAquisicao}
          />
        </div>
      )}

      {/* TAB 2: Pendentes */}
      {activeTab === 'pendentes' && (
        <div className="animate-fade-in space-y-4">
          <LotTable
            lotes={pendingLotes}
            onEdit={onEdit}
            onDelete={onDelete}
            onViewDetails={onViewDetails}
            requestSort={() => {}}
            sortConfig={null}
            isReadOnly={isReadOnly}
            onCorretorClick={onCorretorClick}
            onTransferToAquisicao={onTransferToAquisicao}
          />
        </div>
      )}

      {/* TAB 3: Painel Geral */}
      {activeTab === 'painel' && (
        <GeneralDashboard lotes={lotes} onViewDetails={onViewDetails} />
      )}
    </div>
  );
};

export default LotList;