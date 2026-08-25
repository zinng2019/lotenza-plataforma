import React, { useMemo, useState } from 'react';
import { Lote, View } from '../types';
import { ClockIcon, ArrowLeftIcon, ExclamationTriangleIcon } from './ui/Icons';

interface Props { lotes: Lote[]; setView: (v: View) => void; onViewDetails: (id: string) => void; }

const fmtBRL = (v: number) => v >= 1_000_000 ? `R$ ${(v / 1_000_000).toFixed(2)}M` : `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

interface ParcelaView {
    loteId: string; nomeEmpreendimento: string; cidade: string; estado: string;
    vencimento: Date; valor: number; descricao: string; parcela: string;
    statusOriginal: 'PAGO' | 'A VENCER' | 'ATRASADO';
}

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const LotesVencerDashboard: React.FC<Props> = ({ lotes, setView, onViewDetails }) => {
    const [mesSelecionado, setMesSelecionado] = useState(new Date().getMonth());
    const [anoSelecionado, setAnoSelecionado] = useState(new Date().getFullYear());
    const [filtroStatus, setFiltroStatus] = useState<'todos' | 'A VENCER' | 'ATRASADO' | 'PAGO'>('todos');

    // Build parcelas list from lote.financiamento[] for acquisition lots
    const parcelas = useMemo<ParcelaView[]>(() => {
        const aqStatus = ['Aquisição', 'Negociando', 'Em análise', 'analisado'];
        const lista: ParcelaView[] = [];
        lotes
            .filter(l => aqStatus.includes(l.status || ''))
            .forEach(l => {
                if (!l.financiamento?.length) return;
                l.financiamento.forEach(f => {
                    if (!f.data || !f.valor) return;
                    lista.push({
                        loteId: l.id,
                        nomeEmpreendimento: l.nomeEmpreendimento || '—',
                        cidade: l.cidade || '',
                        estado: l.estado || '',
                        vencimento: new Date(f.data),
                        valor: Number(f.valor),
                        descricao: f.tipo || 'Parcela',
                        parcela: f.parcela || '',
                        statusOriginal: f.status,
                    });
                });
            });
        return lista.sort((a, b) => a.vencimento.getTime() - b.vencimento.getTime());
    }, [lotes]);

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const atrasadas = parcelas.filter(p => p.statusOriginal === 'ATRASADO' || (p.statusOriginal !== 'PAGO' && p.vencimento < hoje));
    const proximos7 = parcelas.filter(p => {
        const diff = (p.vencimento.getTime() - hoje.getTime()) / 86400000;
        return p.statusOriginal !== 'PAGO' && diff >= 0 && diff <= 7;
    });
    const doMes = parcelas.filter(p =>
        p.vencimento.getMonth() === mesSelecionado &&
        p.vencimento.getFullYear() === anoSelecionado &&
        (filtroStatus === 'todos' || p.statusOriginal === filtroStatus)
    );
    const totalMes = doMes.filter(p => p.statusOriginal !== 'PAGO').reduce((s, p) => s + p.valor, 0);
    const totalPagoMes = doMes.filter(p => p.statusOriginal === 'PAGO').reduce((s, p) => s + p.valor, 0);

    // Agrupar por lote para mostrar na lista
    const porLote = useMemo(() => {
        const map: Record<string, { nome: string; cidade: string; estado: string; parcelas: ParcelaView[] }> = {};
        doMes.forEach(p => {
            if (!map[p.loteId]) map[p.loteId] = { nome: p.nomeEmpreendimento, cidade: p.cidade, estado: p.estado, parcelas: [] };
            map[p.loteId].parcelas.push(p);
        });
        return Object.entries(map);
    }, [doMes]);

    const navMes = (dir: 1 | -1) => {
        setMesSelecionado(m => {
            const next = m + dir;
            if (next < 0) { setAnoSelecionado(a => a - 1); return 11; }
            if (next > 11) { setAnoSelecionado(a => a + 1); return 0; }
            return next;
        });
    };

    const statusColor = (p: ParcelaView) => {
        if (p.statusOriginal === 'PAGO') return 'bg-emerald-400';
        if (p.statusOriginal === 'ATRASADO' || p.vencimento < hoje) return 'bg-red-400';
        const diff = (p.vencimento.getTime() - hoje.getTime()) / 86400000;
        return diff <= 7 ? 'bg-amber-400' : 'bg-blue-400';
    };

    const statusLabel = (p: ParcelaView) => {
        if (p.statusOriginal === 'PAGO') return <span className="text-emerald-400 font-bold">✓ Pago</span>;
        if (p.statusOriginal === 'ATRASADO') return <span className="text-red-400 font-bold">Atrasado</span>;
        const diff = Math.ceil((p.vencimento.getTime() - hoje.getTime()) / 86400000);
        if (diff < 0) return <span className="text-red-400 font-bold">Venceu há {Math.abs(diff)}d</span>;
        if (diff === 0) return <span className="text-amber-400 font-bold">Vence hoje!</span>;
        if (diff <= 7) return <span className="text-amber-400 font-bold">em {diff}d</span>;
        return <span className="text-white">{p.vencimento.toLocaleDateString('pt-BR')}</span>;
    };

    const hasData = parcelas.length > 0;

    return (
        <div className="space-y-5 p-6">
            {/* Header */}
            <div className="flex items-center gap-4">
                <button onClick={() => setView({ type: 'painel' })} className="p-2 rounded-lg bg-[#151720] hover:bg-[#1e202d] transition-colors border" style={{ borderColor: 'rgba(255,255,255,0.07)', color: '#ffffff' }}>
                    <ArrowLeftIcon className="w-5 h-5" />
                </button>
                <div>
                    <h2 className="text-2xl font-black flex items-center gap-3" style={{ color: '#0f172a' }}>
                        Lotes a Vencer
                    </h2>
                    <p className="text-sm font-semibold mt-0.5" style={{ color: '#334155' }}>Vencimentos dos lotes em aquisição</p>
                </div>
            </div>

            {!hasData ? (
                <div className="rounded-2xl border p-10 text-center" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.07)' }}>
                    <div className="text-4xl mb-3">📅</div>
                    <p className="font-bold mb-1" style={{ color: '#ffffff' }}>Nenhum registro de pagamento encontrado</p>
                    <p className="text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>Adicione parcelas na aba de Financiamento dentro de cada lote em aquisição.</p>
                    <button onClick={() => setView({ type: 'acquisition-dashboard' })} className="mt-4 px-4 py-2 bg-[#5203d5] hover:bg-[#5203d5]/80 text-white font-bold rounded-xl text-sm transition-colors">
                        Ver lotes em aquisição →
                    </button>
                </div>
            ) : (
                <>
                    {/* KPIs */}
                    <div className="grid grid-cols-4 gap-3">
                        <div className="rounded-2xl p-4 text-center border" style={{ backgroundColor: '#151720', borderColor: 'rgba(239, 68, 68, 0.3)' }}>
                            <div className="text-3xl font-black text-red-400">{atrasadas.length}</div>
                            <div className="text-xs text-red-300 mt-1 font-medium flex items-center justify-center gap-1">
                                Atrasadas
                            </div>
                        </div>
                        <div className="rounded-2xl p-4 text-center border" style={{ backgroundColor: '#151720', borderColor: 'rgba(245, 158, 11, 0.3)' }}>
                            <div className="text-3xl font-black text-amber-400">{proximos7.length}</div>
                            <div className="text-xs text-amber-300 mt-1 font-medium">Próx. 7 dias</div>
                        </div>
                        <div className="rounded-2xl p-4 text-center border" style={{ backgroundColor: '#151720', borderColor: 'rgba(59, 130, 246, 0.3)' }}>
                            <div className="text-2xl font-black text-blue-300">{fmtBRL(totalMes)}</div>
                            <div className="text-xs text-blue-300 mt-1 font-medium">A vencer no mês</div>
                        </div>
                        <div className="rounded-2xl p-4 text-center border" style={{ backgroundColor: '#151720', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
                            <div className="text-2xl font-black text-emerald-400">{fmtBRL(totalPagoMes)}</div>
                            <div className="text-xs text-emerald-300 mt-1 font-medium">Pago no mês</div>
                        </div>
                    </div>

                    {/* Navegação de mês + filtro status */}
                    <div className="rounded-2xl overflow-hidden shadow-xl" style={{ backgroundColor: '#151720', border: '1px solid rgba(255,255,255,0.07)' }}>
                        <div className="flex items-center justify-between px-5 py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)', backgroundColor: '#0e1018' }}>
                            <div className="flex items-center gap-3">
                                <button onClick={() => navMes(-1)} className="w-7 h-7 flex items-center justify-center rounded-lg text-sm transition-colors border hover:bg-white/10" style={{ backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }}>‹</button>
                                <span className="font-bold text-sm min-w-[100px] text-center" style={{ color: '#ffffff' }}>{MESES[mesSelecionado]} {anoSelecionado}</span>
                                <button onClick={() => navMes(1)} className="w-7 h-7 flex items-center justify-center rounded-lg text-sm transition-colors border hover:bg-white/10" style={{ backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }}>›</button>
                            </div>
                            <div className="flex gap-1.5">
                                {(['todos', 'A VENCER', 'ATRASADO', 'PAGO'] as const).map(s => (
                                    <button key={s} onClick={() => setFiltroStatus(s)}
                                        className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-colors border ${filtroStatus === s ? 'bg-[#5203d5] text-white border-[#5203d5]' : 'hover:bg-white/10'}`}
                                        style={filtroStatus !== s ? { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' } : {}}>
                                        {s === 'todos' ? 'Todos' : s === 'A VENCER' ? 'A Vencer' : s === 'ATRASADO' ? 'Atrasado' : 'Pago'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {porLote.length === 0 ? (
                            <p className="text-center text-white py-8 text-sm">Nenhum registro em {MESES[mesSelecionado]} {anoSelecionado}</p>
                        ) : (
                            <div className="divide-y divide-slate-700/50">
                                {porLote.map(([loteId, info]) => (
                                    <div key={loteId} className="p-4">
                                        {/* Lote header */}
                                        <button onClick={() => onViewDetails(loteId)} className="flex items-center gap-2 mb-3 hover:text-amber-400 transition-colors group w-full text-left">
                                            <div className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                                            <span className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">{info.nome}</span>
                                            <span className="text-xs text-white">{info.cidade}/{info.estado}</span>
                                            <span className="ml-auto text-[10px] text-white">{info.parcelas.length} registro{info.parcelas.length !== 1 ? 's' : ''}</span>
                                        </button>
                                        {/* Parcelas do lote */}
                                        <div className="space-y-1.5 pl-4">
                                            {info.parcelas.map((p, i) => (
                                                <div key={i} className={`flex items-center justify-between py-2 px-3 rounded-xl border text-sm ${p.statusOriginal === 'PAGO' ? 'bg-emerald-500/5 border-emerald-500/20' : p.statusOriginal === 'ATRASADO' || p.vencimento < hoje ? 'bg-red-500/5 border-red-500/20' : 'bg-slate-800/60 border-slate-700/50'}`}>
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${statusColor(p)}`} />
                                                        <div className="min-w-0">
                                                            <span className="text-white font-semibold text-xs">{p.descricao}</span>
                                                            {p.parcela && <span className="text-white text-[10px] ml-1.5">#{p.parcela}</span>}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-4 flex-shrink-0">
                                                        <span className="text-xs">{statusLabel(p)}</span>
                                                        <span className="font-black text-white text-sm">{fmtBRL(p.valor)}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Resumo por lote */}
                    <div className="rounded-2xl overflow-hidden shadow-xl" style={{ backgroundColor: '#151720', border: '1px solid rgba(255,255,255,0.07)' }}>
                        <div className="px-5 py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)', backgroundColor: '#0e1018' }}>
                            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: '#ffffff' }}>Resumo por lote — todos os períodos</p>
                        </div>
                        <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                            {(() => {
                                const porLoteAll: Record<string, { nome: string; cidade: string; estado: string; avencer: number; atrasado: number; pago: number }> = {};
                                parcelas.forEach(p => {
                                    if (!porLoteAll[p.loteId]) porLoteAll[p.loteId] = { nome: p.nomeEmpreendimento, cidade: p.cidade, estado: p.estado, avencer: 0, atrasado: 0, pago: 0 };
                                    if (p.statusOriginal === 'PAGO') porLoteAll[p.loteId].pago += p.valor;
                                    else if (p.statusOriginal === 'ATRASADO' || p.vencimento < hoje) porLoteAll[p.loteId].atrasado += p.valor;
                                    else porLoteAll[p.loteId].avencer += p.valor;
                                });
                                return Object.entries(porLoteAll).map(([id, info]) => (
                                    <button key={id} onClick={() => onViewDetails(id)} className="w-full flex items-center gap-4 px-5 py-3 hover:bg-slate-700/30 transition-colors group text-left">
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors truncate">{info.nome}</p>
                                            <p className="text-xs text-white">{info.cidade}/{info.estado}</p>
                                        </div>
                                        <div className="flex gap-4 flex-shrink-0 text-right">
                                            {info.atrasado > 0 && <div><p className="text-xs font-black text-red-400">{fmtBRL(info.atrasado)}</p><p className="text-[9px] text-red-600">atrasado</p></div>}
                                            {info.avencer > 0 && <div><p className="text-xs font-black text-blue-300">{fmtBRL(info.avencer)}</p><p className="text-[9px] text-white">a vencer</p></div>}
                                            {info.pago > 0 && <div><p className="text-xs font-black text-emerald-400">{fmtBRL(info.pago)}</p><p className="text-[9px] text-white">pago</p></div>}
                                        </div>
                                    </button>
                                ));
                            })()}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default LotesVencerDashboard;
