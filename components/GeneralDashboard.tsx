import React, { useMemo, useState } from 'react';
import { Lote } from '../types';
import { analyzeEngineering, analyzeLegal, analyzeArchitecture, analyzeMarket } from '../utils/scoring';

interface GeneralDashboardProps {
    lotes?: Lote[];
    onViewDetails?: (id: string) => void;
}

const BRAZIL_STATES = [
    'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG',
    'PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'
].sort();

const fmtBRL = (v?: number | null) => {
    if (v == null || isNaN(v) || v === 0) return '—';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
};

const fmtShort = (v?: number | null) => {
    if (!v || v === 0) return '—';
    if (v >= 1_000_000) return `R$ ${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000) return `R$ ${(v / 1_000).toFixed(0)}K`;
    return fmtBRL(v);
};

type SortKey = 'nomeEmpreendimento' | 'cidade' | 'metragem' | 'valorM2Sugerido' | 'valorAVista' | 'numeroParcelas' | 'valorEntrada' | 'valorParcela' | 'nomeCorretor';

const GeneralDashboard: React.FC<GeneralDashboardProps> = ({ lotes = [], onViewDetails }) => {
    const [sortKey, setSortKey] = useState<SortKey | null>(null);
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
    const [searchTerm, setSearchTerm] = useState('');
    const [filterEstado, setFilterEstado] = useState('');

    const requestSort = (key: SortKey) => {
        if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortKey(key); setSortDir('asc'); }
    };

    const dashboardData = useMemo(() => {
        const all = lotes || [];
        if (all.length === 0) return {
            analyzedLotes: [],
            stats: { total: 0, strategic: 0, intermediate: 0, critical: 0, valorTotal: 0, metragemTotal: 0 },
            geo: { stateData: {} as Record<string, { count: number; status: string }>, statesWithLots: [] as [string, { count: number; status: string }][], missingStates: BRAZIL_STATES },
        };

        const analyzedLotes = all.map(lote => {
            const eng = analyzeEngineering(lote);
            const leg = analyzeLegal(lote);
            const arc = analyzeArchitecture(lote);
            const mkt = analyzeMarket(lote);
            const masterScore = Math.round((eng.score + leg.score + arc.score + mkt.score) / 4);
            const classification = masterScore >= 80 ? 'Estratégico' : masterScore >= 60 ? 'Intermediário' : 'Crítico';
            return { ...lote, scores: { master: masterScore, engineering: eng.score, legal: leg.score, architecture: arc.score, market: mkt.score }, classification };
        });
        analyzedLotes.sort((a, b) => (b.scores.master) - (a.scores.master));

        const strategic = analyzedLotes.filter(l => l.classification === 'Estratégico').length;
        const intermediate = analyzedLotes.filter(l => l.classification === 'Intermediário').length;
        const critical = analyzedLotes.filter(l => l.classification === 'Crítico').length;
        const valorTotal = all.reduce((s, l) => s + (l.valorAVista || 0), 0);
        const metragemTotal = all.reduce((s, l) => s + (l.metragem || 0), 0);

        const stateData: Record<string, { count: number; status: string }> = {};
        BRAZIL_STATES.forEach(uf => { stateData[uf] = { count: 0, status: 'empty' }; });
        analyzedLotes.forEach(l => {
            const uf = l.estado?.toUpperCase().trim() || 'N/A';
            if (!stateData[uf]) stateData[uf] = { count: 0, status: 'empty' };
            stateData[uf].count += 1;
            if (l.classification === 'Estratégico') stateData[uf].status = 'green';
            else if (l.classification === 'Intermediário' && stateData[uf].status !== 'green') stateData[uf].status = 'yellow';
            else if (stateData[uf].status === 'empty') stateData[uf].status = 'red';
        });
        const statesWithLots = Object.entries(stateData).filter(([, d]) => d.count > 0) as [string, { count: number; status: string }][];
        const missingStates = BRAZIL_STATES.filter(uf => stateData[uf].count === 0);

        return { analyzedLotes, stats: { total: all.length, strategic, intermediate, critical, valorTotal, metragemTotal }, geo: { stateData, statesWithLots, missingStates } };
    }, [lotes]);

    const filteredLotes = useMemo(() => {
        let data = [...dashboardData.analyzedLotes];
        if (searchTerm) {
            const t = searchTerm.toLowerCase();
            data = data.filter(l =>
                (l.nomeEmpreendimento || '').toLowerCase().includes(t) ||
                (l.cidade || '').toLowerCase().includes(t) ||
                (l.nomeCorretor || '').toLowerCase().includes(t)
            );
        }
        if (filterEstado) data = data.filter(l => (l.estado || '').toUpperCase() === filterEstado);
        if (sortKey) {
            data.sort((a, b) => {
                const av = (a as any)[sortKey] ?? '';
                const bv = (b as any)[sortKey] ?? '';
                if (typeof av === 'number' && typeof bv === 'number') return sortDir === 'asc' ? av - bv : bv - av;
                return sortDir === 'asc' ? String(av).localeCompare(String(bv), 'pt-BR') : String(bv).localeCompare(String(av), 'pt-BR');
            });
        }
        return data;
    }, [dashboardData.analyzedLotes, searchTerm, filterEstado, sortKey, sortDir]);

    const estados = useMemo(() => {
        const set = new Set((lotes || []).map(l => l.estado?.toUpperCase().trim()).filter(Boolean));
        return Array.from(set).sort();
    }, [lotes]);

    const computeM2 = (lote: any) => {
        if (lote.valorAVista && lote.metragem > 0) return Math.round(lote.valorAVista / lote.metragem);
        return lote.valorM2Sugerido || lote.valorM2Mercado || 0;
    };

    const SortTh: React.FC<{ label: string; sKey: SortKey; center?: boolean; minW?: string }> = ({ label, sKey, center, minW }) => {
        const active = sortKey === sKey;
        return (
            <th
                scope="col"
                onClick={() => requestSort(sKey)}
                style={minW ? { minWidth: minW } : undefined}
                className={`px-4 py-3 text-[10px] font-black uppercase tracking-widest cursor-pointer select-none transition-colors whitespace-nowrap
                    ${center ? 'text-center' : 'text-left'}
                    ${active ? 'text-[#59dda9]' : 'text-[#6b7c74] hover:text-[#bccac0]'}`}
            >
                <span className="inline-flex items-center gap-1">
                    {label}
                    <span className={`material-symbols-outlined text-[13px] transition-transform ${active ? (sortDir === 'asc' ? 'rotate-180' : '') : 'opacity-40'}`}>
                        {active ? 'arrow_downward' : 'unfold_more'}
                    </span>
                </span>
            </th>
        );
    };

    const kpis = [
        { label: 'Total Lotes',     value: String(dashboardData.stats.total),           suffix: 'ativos',  icon: 'account_balance', border: '#59dda9', valColor: '#e1e1ef', iconColor: '#59dda9', glow: 'rgba(89,221,169,0.08)' },
        { label: 'Estratégicos',    value: String(dashboardData.stats.strategic),        suffix: 'lotes',   icon: 'star',            border: '#59dda9', valColor: '#59dda9', iconColor: '#59dda9', glow: 'rgba(89,221,169,0.1)'  },
        { label: 'Intermediários',  value: String(dashboardData.stats.intermediate),     suffix: 'lotes',   icon: 'trending_flat',   border: '#ffba38', valColor: '#ffba38', iconColor: '#ffba38', glow: 'rgba(255,186,56,0.08)' },
        { label: 'Críticos',        value: String(dashboardData.stats.critical),         suffix: 'lotes',   icon: 'warning',         border: '#ff6b6b', valColor: '#ff6b6b', iconColor: '#ff6b6b', glow: 'rgba(255,107,107,0.08)'},
        { label: 'Valor Total',     value: fmtShort(dashboardData.stats.valorTotal),     suffix: '',        icon: 'payments',        border: '#ffba38', valColor: '#ffba38', iconColor: '#ffba38', glow: 'rgba(255,186,56,0.08)' },
        {
            label: 'Metragem Total',
            value: dashboardData.stats.metragemTotal > 0
                ? dashboardData.stats.metragemTotal >= 1_000_000
                    ? `${(dashboardData.stats.metragemTotal / 1_000_000).toFixed(2)}M`
                    : dashboardData.stats.metragemTotal >= 1_000
                        ? `${(dashboardData.stats.metragemTotal / 1_000).toFixed(1)}K`
                        : String(Math.round(dashboardData.stats.metragemTotal))
                : '—',
            suffix: 'm²',
            icon: 'straighten',
            border: '#a78bfa', valColor: '#a78bfa', iconColor: '#a78bfa', glow: 'rgba(167,139,250,0.08)'
        },
    ];

    if (dashboardData.stats.total === 0) return (
        <div style={{ background: '#11131c', borderRadius: '16px', padding: '48px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', border: '1px dashed rgba(255,255,255,0.08)' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '56px', color: '#334155' }}>analytics</span>
            <p style={{ fontSize: '18px', fontWeight: 700, color: '#e1e1ef' }}>Nenhum lote cadastrado</p>
            <p style={{ fontSize: '13px', color: '#bccac0' }}>Os dados aparecerão aqui após o primeiro cadastro.</p>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '80px' }}>

            {/* ── KPI Cards ───────────────────────────────────────────────────── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
                {kpis.map(k => (
                    <div key={k.label} style={{
                        background: `linear-gradient(135deg, #1a1c27 0%, #141620 100%)`,
                        borderRadius: '14px',
                        padding: '16px',
                        borderLeft: `3px solid ${k.border}`,
                        border: `1px solid rgba(255,255,255,0.06)`,
                        borderLeftColor: k.border,
                        borderLeftWidth: '3px',
                        boxShadow: `0 4px 24px ${k.glow}, inset 0 1px 0 rgba(255,255,255,0.04)`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        {/* Subtle glow bg */}
                        <div style={{ position: 'absolute', top: 0, right: 0, width: '60px', height: '60px', borderRadius: '50%', background: k.glow, filter: 'blur(20px)', pointerEvents: 'none' }} />
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#6b7c74', fontFamily: 'monospace' }}>
                                {k.label}
                            </span>
                            <span className="material-symbols-outlined" style={{ fontSize: '18px', color: k.iconColor, fontVariationSettings: "'FILL' 1" }}>
                                {k.icon}
                            </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '26px', fontWeight: 900, lineHeight: 1, color: k.valColor, letterSpacing: '-0.02em' }}>{k.value}</span>
                            {k.suffix && <span style={{ fontSize: '11px', color: '#6b7c74' }}>{k.suffix}</span>}
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Mapa de Estados ─────────────────────────────────────────────── */}
            <div style={{ background: 'linear-gradient(135deg, #1a1c27 0%, #141620 100%)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.3)' }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(89,221,169,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#59dda9', fontVariationSettings: "'FILL' 1" }}>map</span>
                    </div>
                    <div>
                        <p style={{ fontSize: '13px', fontWeight: 700, color: '#e1e1ef', margin: 0 }}>Distribuição Geográfica</p>
                        <p style={{ fontSize: '11px', color: '#6b7c74', margin: 0 }}>
                            {dashboardData.geo.statesWithLots.length} estado{dashboardData.geo.statesWithLots.length !== 1 ? 's' : ''} com lotes · {dashboardData.geo.missingStates.length} gaps territoriais
                        </p>
                    </div>
                </div>
                <div style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(42px, 1fr))', gap: '6px' }}>
                        {BRAZIL_STATES.map(uf => {
                            const d = dashboardData.geo.stateData[uf] || { count: 0, status: 'empty' };
                            const hasLots = d.count > 0;
                            let bg = 'rgba(255,255,255,0.03)', border = 'rgba(255,255,255,0.07)', color = '#334155';
                            if (hasLots) {
                                if (d.status === 'green')  { bg = 'rgba(89,221,169,0.15)'; border = 'rgba(89,221,169,0.4)'; color = '#59dda9'; }
                                else if (d.status === 'yellow') { bg = 'rgba(255,186,56,0.15)'; border = 'rgba(255,186,56,0.4)'; color = '#ffba38'; }
                                else { bg = 'rgba(255,107,107,0.15)'; border = 'rgba(255,107,107,0.4)'; color = '#ff6b6b'; }
                            }
                            return (
                                <div key={uf} style={{ aspectRatio: '1', borderRadius: '8px', border: `1px solid ${border}`, background: bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: hasLots ? 1 : 0.35, transition: 'all 0.2s', cursor: hasLots ? 'default' : 'default' }}>
                                    <span style={{ fontSize: '10px', fontWeight: 800, color }}>{uf}</span>
                                    {hasLots && <span style={{ fontSize: '9px', fontWeight: 700, color, opacity: 0.85 }}>{d.count}</span>}
                                </div>
                            );
                        })}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '14px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                        {[
                            { label: 'Estratégicos',  bg: 'rgba(89,221,169,0.15)',  border: 'rgba(89,221,169,0.4)',  color: '#59dda9' },
                            { label: 'Intermediários', bg: 'rgba(255,186,56,0.15)', border: 'rgba(255,186,56,0.4)',  color: '#ffba38' },
                            { label: 'Críticos',      bg: 'rgba(255,107,107,0.15)', border: 'rgba(255,107,107,0.4)', color: '#ff6b6b' },
                            { label: 'Sem lotes',     bg: 'rgba(255,255,255,0.03)', border: 'rgba(255,255,255,0.07)',color: '#334155' },
                        ].map(item => (
                            <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: item.bg, border: `1px solid ${item.border}`, display: 'inline-block' }} />
                                <span style={{ fontSize: '11px', color: '#6b7c74' }}>{item.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── Tabela Integrada ─────────────────────────────────────────────── */}
            <div style={{ background: 'linear-gradient(135deg, #1a1c27 0%, #141620 100%)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden', boxShadow: '0 4px 32px rgba(0,0,0,0.4)' }}>

                {/* Table Header */}
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '200px' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(89,221,169,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#59dda9', fontVariationSettings: "'FILL' 1" }}>table_view</span>
                        </div>
                        <div>
                            <p style={{ fontSize: '13px', fontWeight: 700, color: '#e1e1ef', margin: 0 }}>Análise e Visão Integrada de Loteamentos</p>
                            <p style={{ fontSize: '11px', color: '#6b7c74', margin: 0 }}>{filteredLotes.length} empreendimento{filteredLotes.length !== 1 ? 's' : ''} encontrado{filteredLotes.length !== 1 ? 's' : ''}</p>
                        </div>
                    </div>

                    {/* Search & filter */}
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ position: 'relative' }}>
                            <span className="material-symbols-outlined" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '15px', color: '#6b7c74', pointerEvents: 'none' }}>search</span>
                            <input
                                type="text"
                                placeholder="Buscar empreendimento..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                style={{ paddingLeft: '32px', paddingRight: '12px', paddingTop: '8px', paddingBottom: '8px', borderRadius: '8px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', color: '#e1e1ef', fontSize: '12px', width: '200px', outline: 'none' }}
                            />
                        </div>
                        <select
                            value={filterEstado}
                            onChange={e => setFilterEstado(e.target.value)}
                            style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', color: '#e1e1ef', fontSize: '12px', cursor: 'pointer', outline: 'none' }}
                        >
                            <option value="" style={{ background: '#1a1c27' }}>Todos estados</option>
                            {estados.map(uf => <option key={uf} value={uf} style={{ background: '#1a1c27' }}>{uf}</option>)}
                        </select>
                    </div>
                </div>

                {/* Table scroll wrapper */}
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '960px' }}>
                        <thead>
                            <tr style={{ background: 'rgba(12,14,23,0.8)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                                <SortTh label="Nome do Empreendimento" sKey="nomeEmpreendimento" minW="200px" />
                                <SortTh label="Localização" sKey="cidade" />
                                <SortTh label="Metragem Total" sKey="metragem" />
                                <SortTh label="Valor m²" sKey="valorM2Sugerido" />
                                <SortTh label="Valor Total" sKey="valorAVista" />
                                <SortTh label="N. Parcelas" sKey="numeroParcelas" center />
                                <SortTh label="Entrada" sKey="valorEntrada" />
                                <SortTh label="Valor Parcela" sKey="valorParcela" />
                                <SortTh label="Corretor" sKey="nomeCorretor" />
                                <th scope="col" style={{ padding: '12px 16px', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#6b7c74', textAlign: 'center', whiteSpace: 'nowrap' }}>Score</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLotes.length > 0 ? filteredLotes.map((lote, idx) => {
                                const m2 = computeM2(lote);
                                const score = (lote as any).scores?.master ?? 0;
                                const scoreColor = score >= 80 ? '#59dda9' : score >= 60 ? '#ffba38' : '#ff6b6b';
                                const scoreBg = score >= 80 ? 'rgba(89,221,169,0.1)' : score >= 60 ? 'rgba(255,186,56,0.1)' : 'rgba(255,107,107,0.1)';
                                const scoreBorder = score >= 80 ? 'rgba(89,221,169,0.3)' : score >= 60 ? 'rgba(255,186,56,0.3)' : 'rgba(255,107,107,0.3)';
                                const initials = lote.nomeCorretor
                                    ? lote.nomeCorretor.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()
                                    : '?';
                                const rowBg = idx % 2 === 0 ? 'rgba(255,255,255,0.0)' : 'rgba(255,255,255,0.015)';
                                return (
                                    <tr key={lote.id}
                                        style={{ background: rowBg, borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}
                                        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(89,221,169,0.04)')}
                                        onMouseLeave={e => (e.currentTarget.style.background = rowBg)}
                                    >
                                        {/* Nome */}
                                        <td style={{ padding: '12px 16px', maxWidth: '230px' }}>
                                            {onViewDetails ? (
                                                <button
                                                    onClick={() => onViewDetails(lote.id)}
                                                    title={`Ver detalhes de ${lote.nomeEmpreendimento}`}
                                                    style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0, width: '100%' }}
                                                >
                                                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#59dda9', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        {lote.nomeEmpreendimento || '—'}
                                                    </span>
                                                </button>
                                            ) : (
                                                <span style={{ fontSize: '13px', fontWeight: 700, color: '#59dda9', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {lote.nomeEmpreendimento || '—'}
                                                </span>
                                            )}
                                            {lote.nomeIncorporadora && (
                                                <span style={{ fontSize: '11px', color: '#6b7c74', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {lote.nomeIncorporadora}
                                                </span>
                                            )}
                                        </td>

                                        {/* Localização */}
                                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <span className="material-symbols-outlined" style={{ fontSize: '13px', color: '#6b7c74' }}>location_on</span>
                                                <span style={{ fontSize: '12px', color: '#bccac0' }}>
                                                    {lote.cidade}{lote.estado ? `/${lote.estado}` : ''}
                                                </span>
                                            </div>
                                        </td>

                                        {/* Metragem */}
                                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                                            <span style={{ fontSize: '12px', fontWeight: 600, color: '#e1e1ef', fontFamily: 'monospace' }}>
                                                {lote.metragem ? `${lote.metragem.toLocaleString('pt-BR')} m²` : '—'}
                                            </span>
                                        </td>

                                        {/* Valor m² */}
                                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                                            <span style={{ fontSize: '12px', fontWeight: 700, color: '#34d399', fontFamily: 'monospace' }}>
                                                {m2 ? `${fmtBRL(m2)}/m²` : '—'}
                                            </span>
                                        </td>

                                        {/* Valor Total */}
                                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                                            <span style={{ fontSize: '12px', fontWeight: 700, color: '#e1e1ef', fontFamily: 'monospace' }}>
                                                {fmtBRL(lote.valorAVista)}
                                            </span>
                                        </td>

                                        {/* N. Parcelas */}
                                        <td style={{ padding: '12px 16px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                            {lote.numeroParcelas ? (
                                                <span style={{ background: 'rgba(89,221,169,0.1)', color: '#59dda9', border: '1px solid rgba(89,221,169,0.25)', borderRadius: '6px', padding: '2px 8px', fontSize: '11px', fontWeight: 800, fontFamily: 'monospace' }}>
                                                    {lote.numeroParcelas}x
                                                </span>
                                            ) : <span style={{ color: '#334155', fontSize: '12px' }}>—</span>}
                                        </td>

                                        {/* Entrada */}
                                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                                            <span style={{ fontSize: '12px', color: '#bccac0', fontFamily: 'monospace' }}>
                                                {fmtBRL(lote.valorEntrada)}
                                            </span>
                                        </td>

                                        {/* Valor Parcela */}
                                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                                            <span style={{ fontSize: '12px', color: '#bccac0', fontFamily: 'monospace' }}>
                                                {fmtBRL(lote.valorParcela)}
                                            </span>
                                        </td>

                                        {/* Corretor */}
                                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <div style={{ width: '26px', height: '26px', borderRadius: '50%', background: 'rgba(89,221,169,0.1)', border: '1px solid rgba(89,221,169,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: 800, color: '#59dda9', flexShrink: 0 }}>
                                                    {initials}
                                                </div>
                                                <span style={{ fontSize: '12px', color: '#bccac0', maxWidth: '110px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {lote.nomeCorretor || 'Não informado'}
                                                </span>
                                            </div>
                                        </td>

                                        {/* Score */}
                                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: scoreBg, border: `2px solid ${scoreBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 900, color: scoreColor }}>
                                                    {score}
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            }) : (
                                <tr>
                                    <td colSpan={10} style={{ padding: '60px 24px', textAlign: 'center' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                                            <span className="material-symbols-outlined" style={{ fontSize: '48px', color: '#334155' }}>search_off</span>
                                            <p style={{ fontSize: '14px', fontWeight: 600, color: '#bccac0', margin: 0 }}>Nenhum empreendimento encontrado</p>
                                            <p style={{ fontSize: '12px', color: '#6b7c74', margin: 0 }}>Tente ajustar os filtros de busca</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Footer */}
                {filteredLotes.length > 0 && (
                    <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                            {[
                                { color: '#59dda9', label: `${dashboardData.stats.strategic} Estratégico${dashboardData.stats.strategic !== 1 ? 's' : ''}` },
                                { color: '#ffba38', label: `${dashboardData.stats.intermediate} Intermediário${dashboardData.stats.intermediate !== 1 ? 's' : ''}` },
                                { color: '#ff6b6b', label: `${dashboardData.stats.critical} Crítico${dashboardData.stats.critical !== 1 ? 's' : ''}` },
                            ].map(item => (
                                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: item.color, display: 'inline-block', flexShrink: 0 }} />
                                    <span style={{ fontSize: '11px', color: '#6b7c74' }}>{item.label}</span>
                                </div>
                            ))}
                        </div>
                        <span style={{ fontSize: '11px', color: '#4a5568', fontFamily: 'monospace' }}>{filteredLotes.length} de {dashboardData.stats.total} registros</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default GeneralDashboard;
