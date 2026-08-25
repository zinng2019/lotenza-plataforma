import React, { useState, useMemo } from 'react';
import { Lote } from '../types';
import { ArchiveBoxIcon, MapPinIcon, ChartBarIcon, MapIcon } from './ui/Icons';

interface ArchivedDashboardProps {
    lotes: Lote[];
    onBack: () => void;
    onViewDetails: (loteId: string) => void;
    onUpdateLote: (lote: Partial<Lote>) => Promise<void>;
}

const fmtBRL = (v: number) => v >= 1_000_000
    ? `R$ ${(v / 1_000_000).toFixed(1)}M`
    : v >= 1_000 ? `R$ ${(v / 1_000).toFixed(0)}K`
    : `R$ ${v.toLocaleString('pt-BR')}`;

const ArchivedDashboard: React.FC<ArchivedDashboardProps> = ({ lotes, onViewDetails, onUpdateLote }) => {
    const [search, setSearch] = useState('');
    const [tipoFiltro, setTipoFiltro] = useState<'todos' | 'lote' | 'terreno'>('todos');
    const [restoring, setRestoring] = useState<string | null>(null);

    const archived = useMemo(() =>
        (lotes || []).filter(l => l.status === 'Arquivada')
    , [lotes]);

    const filtered = useMemo(() => {
        return archived.filter(l => {
            const matchSearch = !search ||
                (l.nomeEmpreendimento || '').toLowerCase().includes(search.toLowerCase()) ||
                (l.cidade || '').toLowerCase().includes(search.toLowerCase()) ||
                (l.estado || '').toLowerCase().includes(search.toLowerCase());
            const matchTipo = tipoFiltro === 'todos' ||
                (tipoFiltro === 'terreno' && l.tipoAtivo === 'Terreno') ||
                (tipoFiltro === 'lote' && l.tipoAtivo !== 'Terreno');
            return matchSearch && matchTipo;
        });
    }, [archived, search, tipoFiltro]);

    const stats = useMemo(() => ({
        total: archived.length,
        lotes: archived.filter(l => l.tipoAtivo !== 'Terreno').length,
        terrenos: archived.filter(l => l.tipoAtivo === 'Terreno').length,
        valor: archived.reduce((s, l) => s + (l.valorAVista || 0), 0),
    }), [archived]);

    const handleRestore = async (lote: Lote, novoStatus: string) => {
        setRestoring(lote.id);
        try {
            await onUpdateLote({ ...lote, status: novoStatus as Lote['status'] });
        } finally {
            setRestoring(null);
        }
    };

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-800/80 border border-slate-700 p-5 rounded-xl">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-slate-600/40 rounded-xl">
                        <ArchiveBoxIcon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">Projetos Arquivados</h2>
                        <p className="text-sm text-white">{stats.total} projeto{stats.total !== 1 ? 's' : ''} arquivado{stats.total !== 1 ? 's' : ''}</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-3 items-center">
                    <input
                        type="text"
                        placeholder="Buscar projeto..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="bg-slate-700/60 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 w-52"
                    />
                    <div className="flex rounded-lg border border-slate-600 overflow-hidden">
                        {(['todos', 'lote', 'terreno'] as const).map(t => (
                            <button key={t} onClick={() => setTipoFiltro(t)}
                                className={`px-3 py-2 text-sm font-semibold transition-colors ${tipoFiltro === t ? 'bg-slate-600 text-white' : 'text-white hover:text-white hover:bg-slate-700/50'}`}>
                                {t === 'todos' ? 'Todos' : t === 'lote' ? 'Lotes' : 'Terrenos'}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-3">
                {[
                    { label: 'Total',     value: stats.total,           color: 'text-white',        border: 'border-slate-500/40' },
                    { label: 'Lotes',     value: stats.lotes,           color: 'text-emerald-300',  border: 'border-emerald-500/30' },
                    { label: 'Terrenos',  value: stats.terrenos,        color: 'text-blue-300',     border: 'border-blue-500/30' },
                    { label: 'Valor Total', value: fmtBRL(stats.valor), color: 'text-yellow-300',   border: 'border-yellow-500/30' },
                ].map(s => (
                    <div key={s.label} className={`bg-slate-800/60 border ${s.border} rounded-xl p-4 text-center`}>
                        <p className={`text-3xl font-black ${s.color}`}>{s.value}</p>
                        <p className="text-sm text-white font-semibold mt-1">{s.label}</p>
                    </div>
                ))}
            </div>

            {/* Lista */}
            {filtered.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtered.map(lote => {
                        const isTerreno = lote.tipoAtivo === 'Terreno';
                        const isRestoring = restoring === lote.id;
                        return (
                            <div key={lote.id}
                                className="bg-slate-800/60 border border-slate-700 rounded-xl p-5 flex flex-col gap-4 hover:border-slate-500 transition-all">
                                {/* Tipo badge + nome */}
                                <div className="flex items-start gap-3">
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isTerreno ? 'bg-blue-500/15 border border-blue-500/30' : 'bg-emerald-500/15 border border-emerald-500/30'}`}>
                                        {isTerreno
                                            ? <MapIcon className="w-5 h-5 text-blue-400" />
                                            : <ChartBarIcon className="w-5 h-5 text-emerald-400" />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1 inline-block ${isTerreno ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                                            {isTerreno ? 'Terreno' : 'Lote'}
                                        </span>
                                        <h3 className="text-base font-bold text-white truncate">{lote.nomeEmpreendimento || 'Sem nome'}</h3>
                                        {(lote.cidade || lote.estado) && (
                                            <p className="text-sm text-white/55 flex items-center gap-1 mt-0.5">
                                                <MapPinIcon className="w-3 h-3 flex-shrink-0" />
                                                {[lote.cidade, lote.estado].filter(Boolean).join('/')}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Info */}
                                <div className="flex gap-3 text-sm">
                                    {lote.valorAVista > 0 && (
                                        <span className="flex-1 bg-slate-700/50 rounded-lg px-3 py-2 text-center">
                                            <span className="block text-xs text-white font-semibold uppercase">Valor</span>
                                            <span className="font-bold text-yellow-300">{fmtBRL(lote.valorAVista)}</span>
                                        </span>
                                    )}
                                    {lote.metragem && (
                                        <span className="flex-1 bg-slate-700/50 rounded-lg px-3 py-2 text-center">
                                            <span className="block text-xs text-white font-semibold uppercase">Área</span>
                                            <span className="font-bold text-white/80">{lote.metragem.toLocaleString('pt-BR')} m²</span>
                                        </span>
                                    )}
                                    {lote.nomeIncorporadora && (
                                        <span className="flex-1 bg-slate-700/50 rounded-lg px-3 py-2 text-center min-w-0">
                                            <span className="block text-xs text-white font-semibold uppercase">Incorp.</span>
                                            <span className="font-bold text-white/80 text-xs truncate block">{lote.nomeIncorporadora}</span>
                                        </span>
                                    )}
                                </div>

                                {/* Ações */}
                                <div className="flex gap-2 pt-1 border-t border-slate-700">
                                    <button
                                        onClick={() => onViewDetails(lote.id)}
                                        className="flex-1 py-2 text-sm font-semibold text-white hover:text-white hover:bg-slate-700/60 rounded-lg transition-colors">
                                        Ver Detalhes
                                    </button>
                                    <div className="w-px bg-slate-700" />
                                    <div className="relative group flex-1">
                                        <button
                                            disabled={isRestoring}
                                            className="w-full py-2 text-sm font-semibold text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 rounded-lg transition-colors disabled:opacity-50">
                                            {isRestoring ? 'Restaurando…' : 'Restaurar →'}
                                        </button>
                                        {/* Dropdown status */}
                                        {!isRestoring && (
                                            <div className="absolute bottom-full mb-1 left-0 right-0 bg-slate-800 border border-slate-600 rounded-xl shadow-xl overflow-hidden z-10 hidden group-hover:block">
                                                {['Em análise', 'Negociando', 'pendente'].map(s => (
                                                    <button key={s} onClick={() => handleRestore(lote, s)}
                                                        className="w-full text-left px-4 py-2.5 text-sm text-white hover:bg-slate-700 transition-colors font-medium">
                                                        → {s}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="py-20 flex flex-col items-center justify-center text-white/30 border-2 border-dashed border-slate-700/50 rounded-xl">
                    <ArchiveBoxIcon className="w-14 h-14 mb-3 opacity-30" />
                    <p className="text-base font-medium">
                        {archived.length === 0 ? 'Nenhum projeto arquivado' : 'Nenhum resultado para os filtros aplicados'}
                    </p>
                    <p className="text-sm mt-1 opacity-60">
                        {archived.length === 0 ? 'Projetos arquivados aparecerão aqui' : 'Tente ajustar a busca ou filtros'}
                    </p>
                </div>
            )}
        </div>
    );
};

export default ArchivedDashboard;
