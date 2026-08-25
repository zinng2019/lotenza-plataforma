import React, { useState, useMemo } from 'react';
import { Lote, View } from '../types';
import { BuildingOffice2Icon, MapPinIcon, BanknotesIcon, MagnifyingGlassIcon } from './ui/Icons';
import FilterDropdown from './ui/FilterDropdown';
import { analyzeEngineering } from '../utils/scoring';

interface EmpreendimentoListProps {
  lotes: Lote[];
  setView: React.Dispatch<React.SetStateAction<View>>;
  onUpdateEmpreendimento?: (oldName: string, newData: Partial<Lote>) => void;
}

const statusColor: Record<string, string> = {
  analisado: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Em análise': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  Negociando: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  Aquisição: 'bg-green-500/20 text-green-400 border-green-500/30',
  Arquivada: 'bg-slate-500/20 text-white border-slate-500/30',
  pendente: 'bg-slate-600/20 text-white border-slate-600/30',
};

const EmpreendimentoList: React.FC<EmpreendimentoListProps> = ({ lotes, setView }) => {
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [cidadeFiltro, setCidadeFiltro] = useState('');
  const [search, setSearch] = useState('');

  const uniqueEstados = useMemo(() => Array.from(new Set((lotes || []).map(l => l.estado))).sort(), [lotes]);
  const uniqueCidades = useMemo(() => {
    if (!estadoFiltro) return [];
    return Array.from(new Set((lotes || []).filter(l => l.estado === estadoFiltro).map(l => l.cidade))).sort();
  }, [lotes, estadoFiltro]);

  const empreendimentos = useMemo(() => {
    const filtered = (lotes || []).filter(l => {
      const eMatch = !estadoFiltro || l.estado === estadoFiltro;
      const cMatch = !cidadeFiltro || l.cidade === cidadeFiltro;
      const sMatch = !search || l.nomeEmpreendimento.toLowerCase().includes(search.toLowerCase()) || l.nomeIncorporadora.toLowerCase().includes(search.toLowerCase());
      return eMatch && cMatch && sMatch;
    });

    const map = new Map<string, { data: Lote; allLotes: Lote[] }>();
    filtered.forEach(lote => {
      const existing = map.get(lote.nomeEmpreendimento);
      if (existing) {
        existing.allLotes.push(lote);
      } else {
        map.set(lote.nomeEmpreendimento, { data: lote, allLotes: [lote] });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.allLotes.length - a.allLotes.length);
  }, [lotes, estadoFiltro, cidadeFiltro, search]);

  const handleEstadoChange = (value: string) => { setEstadoFiltro(value); setCidadeFiltro(''); };

  const getCoverImage = (data: Lote, allLotes: Lote[]): string | null => {
    if (data.logoEmpreendimento) return data.logoEmpreendimento;
    for (const l of allLotes) {
      if (typeof l.fotoLote === 'string' && l.fotoLote) return l.fotoLote;
      if (Array.isArray(l.fotos) && l.fotos.length > 0 && typeof l.fotos[0] === 'string') return l.fotos[0] as string;
    }
    return null;
  };

  const getAvgScore = (allLotes: Lote[]): number => {
    if (!allLotes.length) return 0;
    const sum = allLotes.reduce((acc, l) => acc + analyzeEngineering(l).score, 0);
    return Math.round(sum / allLotes.length);
  };

  const getTotalValue = (allLotes: Lote[]): number =>
    allLotes.reduce((acc, l) => acc + (l.valorAVista || 0), 0);

  const getStatusCounts = (allLotes: Lote[]) => {
    const counts: Record<string, number> = {};
    allLotes.forEach(l => {
      const s = l.status || 'pendente';
      counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  };

  const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 }).format(v);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', overflow: 'hidden', background: 'transparent', borderRadius: '16px', padding: '24px', minHeight: '100%' }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#1e293b', margin: 0, letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BuildingOffice2Icon className="w-6 h-6" style={{ color: '#59dda9' }} />
            Empreendimentos
          </h2>
          <p style={{ fontSize: '12px', color: '#64748b', margin: '3px 0 0 0' }}>
            {empreendimentos.length} empreendimentos cadastrados
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar empreendimento..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                padding: '8px 12px 8px 36px',
                background: '#151720',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#e1e1ef',
                fontSize: '12px',
                borderRadius: '8px',
                width: '200px',
                outline: 'none',
              }}
              onFocus={e => (e.currentTarget.style.border = '1px solid #59dda9')}
              onBlur={e => (e.currentTarget.style.border = '1px solid rgba(255,255,255,0.1)')}
            />
          </div>
          <FilterDropdown label="Todos os Estados" options={uniqueEstados} selectedValue={estadoFiltro} onSelect={handleEstadoChange} />
          <FilterDropdown label="Todas as Cidades" options={uniqueCidades} selectedValue={cidadeFiltro} onSelect={setCidadeFiltro} disabled={!estadoFiltro} />
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {empreendimentos.length > 0 ? empreendimentos.map(({ data, allLotes }) => {
          const cover = getCoverImage(data, allLotes);
          const score = getAvgScore(allLotes);
          const totalVal = getTotalValue(allLotes);
          const statusCounts = getStatusCounts(allLotes);
          
          return (
            <div
              key={data.nomeEmpreendimento}
              onClick={() => setView({ type: 'detail-empreendimento', empreendimentoNome: data.nomeEmpreendimento })}
              style={{
                background: '#151720',
                borderRadius: '14px',
                border: '1px solid rgba(255,255,255,0.07)',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.border = '1px solid rgba(89,221,169,0.3)';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.4)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.border = '1px solid rgba(255,255,255,0.07)';
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {/* Cover Image */}
              <div style={{ height: '180px', position: 'relative', overflow: 'hidden', background: '#0e1018' }}>
                {cover ? (
                  <img src={cover} alt={data.nomeEmpreendimento} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <BuildingOffice2Icon className="w-16 h-16 text-slate-800" />
                  </div>
                )}
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(15,17,23,0.9) 0%, rgba(15,17,23,0.4) 40%, rgba(15,17,23,0) 100%)', pointerEvents: 'none' }} />

                {/* Score badge */}
                <div style={{ position: 'absolute', top: '12px', right: '12px', padding: '4px 8px', borderRadius: '8px', background: 'rgba(89,221,169,0.15)', border: '1px solid rgba(89,221,169,0.3)', color: '#59dda9', fontSize: '11px', fontWeight: 800, backdropFilter: 'blur(4px)' }}>
                  {score}pts
                </div>

                {/* Lote count */}
                <div style={{ position: 'absolute', top: '12px', left: '12px', padding: '4px 8px', borderRadius: '8px', background: 'rgba(15,17,23,0.8)', border: '1px solid rgba(255,255,255,0.1)', color: '#e1e1ef', fontSize: '11px', fontWeight: 700, backdropFilter: 'blur(4px)' }}>
                  {allLotes.length} {allLotes.length === 1 ? 'lote' : 'lotes'}
                </div>

                {/* Name over image */}
                <div style={{ position: 'absolute', bottom: '0', left: '0', right: '0', padding: '12px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#e1e1ef', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {data.nomeEmpreendimento}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Location + Incorporadora */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#ffffff' }}>
                  <MapPinIcon className="w-4 h-4" style={{ color: '#59dda9' }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {data.cidade} – {data.estado}
                  </span>
                  {data.nomeIncorporadora && (
                    <>
                      <span style={{ color: 'rgba(255,255,255,0.2)' }}>•</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#9ca3af' }}>
                        {data.nomeIncorporadora}
                      </span>
                    </>
                  )}
                </div>

                {/* Value + Status pills */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <BanknotesIcon className="w-4 h-4" style={{ color: '#59dda9' }} />
                    <span style={{ fontSize: '14px', fontWeight: 800, color: '#59dda9', fontFamily: 'monospace' }}>
                      {fmt(totalVal)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {Object.entries(statusCounts).map(([status, count]) => {
                       const isGreen = status === 'Aquisição' || status === 'analisado';
                       return (
                        <span
                          key={status}
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: isGreen ? 'rgba(89,221,169,0.1)' : 'rgba(255,255,255,0.05)',
                            border: '1px solid rgba(89,221,169,0.3)',
                            color: isGreen ? '#59dda9' : '#9ca3af',
                          }}
                        >
                          {count} {status.charAt(0).toUpperCase() + status.slice(1)}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        }) : (
          <div style={{ gridColumn: '1 / -1', padding: '60px 20px', textAlign: 'center' }}>
            <BuildingOffice2Icon className="w-12 h-12 mx-auto mb-3" style={{ color: '#2a3040' }} />
            <p style={{ color: '#5a6a64', fontSize: '14px', fontWeight: 600 }}>Nenhum empreendimento encontrado.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmpreendimentoList;
