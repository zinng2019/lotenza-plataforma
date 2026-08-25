import React, { useMemo } from 'react';
import { Lote, MunicipioDir, View } from '../types';
import {
    calculateEngineeringScore, calculateArchitectureScore,
    calculateMarketScore, calculateLegalScore
} from '../utils/scoring';

interface PainelDashboardProps {
    lotes: Lote[];
    municipios?: MunicipioDir[];
    setView: (view: View) => void;
    onViewDetails: (loteId: string) => void;
}


function computeDocScore(lote: Lote): number {
    const j = lote.docJuridicos || [], u = lote.docUrbanos || [], l = lote.docLicencas || [], t = lote.docTopografia || [];
    let s = 0;
    if (j.length >= 1) s += 10; if (lote.numeroMatricula) s += 5; if (lote.tipoDocumento) s += 4;
    if (u.length >= 1) s += 15; if (lote.tipoConstrucaoPermitida) s += 5;
    if (l.length >= 1) s += 15; if (lote.alvaraConstrucao) s += 4;
    if (t.length >= 1) s += 5; if (lote.levantamentoTopografico) s += 3;
    return Math.min(100, s);
}

function masterScore(lote: Lote): number {
    return Math.round((computeDocScore(lote) + calculateLegalScore(lote) + calculateEngineeringScore(lote) + calculateArchitectureScore(lote) + calculateMarketScore(lote)) / 5);
}

const fmtBRL = (v: any) => {
    const num = Number(v);
    if (isNaN(num)) return 'R$ 0,00';
    return num >= 1_000_000 ? `R$ ${(num / 1_000_000).toFixed(1)}M` : num >= 1_000 ? `R$ ${(num / 1_000).toFixed(0)}K` : `R$ ${num.toLocaleString('pt-BR')}`;
};
const fmtShort = (v: any) => {
    const num = Number(v);
    if (isNaN(num)) return '0';
    return num >= 1_000_000 ? `${(num / 1_000_000).toFixed(1)}M` : num >= 1_000 ? `${(num / 1_000).toFixed(0)}K` : `${num.toLocaleString('pt-BR')}`;
};

const PainelDashboard: React.FC<PainelDashboardProps> = ({ lotes, setView, onViewDetails }) => {
    const d = useMemo(() => {
        const all = lotes || [];
        const ativos = all.filter(l => l.tipoAtivo !== 'Terreno' && l.status !== 'Arquivada');
        const aqStatus = ['Aquisição', 'Negociando', 'Em análise', 'analisado'];
        const aquisicoes = all.filter(l => l.status === 'Aquisição');
        const aqIds = new Set(all.filter(l => aqStatus.includes(l.status || '')).map(l => l.id));
        const valorTotal = all.reduce((s, l) => s + (l.valorAVista || 0), 0);
        const scored = all.filter(l => l.status !== 'Arquivada').map(l => ({ ...l, _score: masterScore(l) })).sort((a, b) => b._score - a._score);
        const scoredAq = aquisicoes.map(l => ({ ...l, _score: masterScore(l) }));

        let vgvTotal = 0, capexTotal = 0, lucroTotal = 0, unidadesTotal = 0;
        try {
            const projecoes: any[] = JSON.parse(localStorage.getItem('lotenza_projecoes') || '[]');
            projecoes.filter(p => aqIds.has(p.loteId)).forEach(p => {
                const n = (v: any) => Number(v) || 0;
                const capex = n(p.custoTerreno) + n(p.custoConstrucao) + n(p.custoInfra) + n(p.custoLegal) + n(p.custoMarketing) + n(p.custoOutros);
                const vgv = n(p.vgv) || n(p.unidades) * n(p.precoMedioUnidade);
                const impostos = vgv * (n(p.impostosPct) / 100);
                const comissao = vgv * (n(p.comissaoPct) / 100);
                vgvTotal += vgv;
                capexTotal += capex;
                lucroTotal += vgv - capex - impostos - comissao;
            });
            const hipoteses: any[] = JSON.parse(localStorage.getItem('lotenza_hipoteses') || '[]');
            hipoteses.filter(h => aqIds.has(h.loteId)).forEach(h => { unidadesTotal += Number(h.unidades) || 0; });
        } catch { /* localStorage indisponível */ }

        return { all, ativos, aquisicoes, aqIds, valorTotal, scored, scoredAq, vgvTotal, capexTotal, lucroTotal, unidadesTotal };
    }, [lotes]);

    const quickMenu = [
        { label: 'Financeiro',     view: 'financeiro-dashboard' as const,     icon: 'payments',     colorClass: 'bg-[#00a878]/10 border-[#00a878]/20 hover:bg-[#00a878]/20', iconClass: 'bg-[#00a878]/30 text-[#00a878]',     textClass: 'text-[#00a878]' },
        { label: 'Lotes a Vencer', action: () => setView({ type: 'financeiro-dashboard', initialQuickFilter: 'A_VENCER' }),   icon: 'schedule',     colorClass: 'bg-[#c38800]/10 border-[#c38800]/20 hover:bg-[#c38800]/20', iconClass: 'bg-[#c38800]/30 text-[#c38800]',     textClass: 'text-[#c38800]' },
        { label: 'Contas a Pagar', action: () => setView({ type: 'financeiro-dashboard', initialQuickFilter: 'CUSTOS' }),   icon: 'description',  colorClass: 'bg-[#93000a]/10 border-[#93000a]/20 hover:bg-[#93000a]/20', iconClass: 'bg-[#93000a]/30 text-[#ffb4ab]',     textClass: 'text-[#ffb4ab]' },
        { label: 'Hipóteses',      view: 'hipoteses-dashboard' as const,      icon: 'biotech',      colorClass: 'bg-[#5203d5]/10 border-[#5203d5]/20 hover:bg-[#5203d5]/20', iconClass: 'bg-[#5203d5]/30 text-[#cdbdff]',     textClass: 'text-[#cdbdff]' },
        { label: 'Projeções',      view: 'projecoes-dashboard' as const,      icon: 'trending_up',  colorClass: 'bg-[#0369a1]/10 border-[#0369a1]/20 hover:bg-[#0369a1]/20', iconClass: 'bg-[#0369a1]/30 text-[#0284c7] dark:text-[#38bdf8]', textClass: 'text-[#0284c7] dark:text-[#38bdf8]' },
        { label: 'Referências',    view: 'referencias-dashboard' as const,    icon: 'history_edu',  colorClass: 'bg-[#475569]/10 border-[#475569]/20 hover:bg-[#475569]/20', iconClass: 'bg-[#475569]/30 text-[#475569] dark:text-[#94a3b8]', textClass: 'text-[#475569] dark:text-[#94a3b8]' },
    ];

    const kpis = [
        { label: 'Portfólio',      value: String(d.all.length),                      suffix: 'total',      icon: 'account_balance', color: 'border-[#59dda9]',    valClass: 'text-[#e1e1ef]',  iconClass: 'text-[#59dda9]' },
        { label: 'Valor Total',    value: d.valorTotal > 0 ? fmtShort(d.valorTotal) : '—', prefix: 'R$', icon: 'payments',         color: 'border-[#ffba38]',    valClass: 'text-[#ffba38]',  iconClass: 'text-[#ffba38]' },
        { label: 'VGV Projetado',  value: d.vgvTotal > 0 ? fmtShort(d.vgvTotal) : '—',    prefix: 'R$', icon: 'trending_up',      color: 'border-[#59dda9]',    valClass: 'text-[#59dda9]',  iconClass: 'text-[#59dda9]', onClick: () => setView({ type: 'projecoes-dashboard' }) },
        { label: 'CAPEX Total',    value: d.capexTotal > 0 ? fmtShort(d.capexTotal) : '—', prefix: 'R$', icon: 'savings',          color: 'border-[#ffb4ab]',    valClass: 'text-[#ffb4ab]',  iconClass: 'text-[#ffb4ab]', onClick: () => setView({ type: 'projecoes-dashboard' }) },
        { label: 'Lucro Projetado',value: d.lucroTotal !== 0 ? fmtShort(d.lucroTotal) : '—', prefix: 'R$', icon: 'monitoring',   color: 'border-[#cdbdff]',    valClass: d.lucroTotal >= 0 ? 'text-[#cdbdff]' : 'text-[#ffb4ab]', iconClass: 'text-[#cdbdff]', onClick: () => setView({ type: 'projecoes-dashboard' }) },
        { label: 'Unidades',       value: d.unidadesTotal > 0 ? String(d.unidadesTotal) : '—', suffix: 'planejadas', icon: 'maps_home_work', color: 'border-[#00a878]', valClass: 'text-[#e1e1ef]', iconClass: 'text-[#00a878]', onClick: () => setView({ type: 'hipoteses-dashboard' }) },
    ];

    return (
        <div className="flex flex-col gap-6">

            {/* ── Top Header Section (KPIs + Quick Menu) ────────────────────── */}
            <div className="flex flex-col lg:flex-row gap-4 items-stretch">
                {/* Portfólio and Valor Total Cards */}
                <div className="grid grid-cols-2 gap-3 w-full lg:w-[35%] xl:w-[30%] flex-shrink-0">
                    {kpis.slice(0, 2).map(k => (
                        <div key={k.label}
                            onClick={k.onClick}
                            className={`kpi-card glass-card p-3 rounded-xl flex flex-col justify-between border-l-4 ${k.color} ${k.onClick ? 'cursor-pointer hover:brightness-110 transition-all' : ''}`}>
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#bccac0]">{k.label}</span>
                                <span className={`material-symbols-outlined text-[18px] ${k.iconClass}`}>{k.icon}</span>
                            </div>
                            <div className="flex items-baseline gap-1 mt-1">
                                {k.prefix && <span className={`text-xs font-bold ${k.valClass}`}>{k.prefix}</span>}
                                <span className={`text-2xl font-extrabold leading-none ${k.valClass}`}>{k.value}</span>
                                {k.suffix && <span className="text-xs text-[#bccac0]">{k.suffix}</span>}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Quick Menu Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2 w-full items-stretch">
                    {quickMenu.map(item => (
                        <button key={item.label}
                            onClick={item.action ? item.action : () => setView({ type: item.view as any })}
                            className={`quick-menu-btn flex items-center gap-2 px-3.5 py-3 rounded-xl border transition-all group ${item.colorClass}`}>
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform ${item.iconClass}`}>
                                <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>{item.icon}</span>
                            </div>
                            <span className={`text-sm font-extrabold leading-tight ${item.textClass}`}>{item.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* ── Lotes em Aquisição (full width) ──────────────────────────── */}
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <span>🔥</span>
                        <h2 className="text-[20px] font-semibold leading-7 text-slate-800">Lotes em Aquisição</h2>
                        <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold">{d.aquisicoes.length}</span>
                    </div>
                    <button onClick={() => setView({ type: 'acquisition-dashboard' })}
                        className="hover:underline text-xs flex items-center gap-1 font-semibold"
                        style={{ color: '#000000' }}>
                        ver todos <span className="material-symbols-outlined text-[16px]" style={{ color: '#000000' }}>arrow_forward</span>
                    </button>
                </div>

                {d.scoredAq.length === 0 ? (
                    <div className="rounded-xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center min-h-[220px] gap-2">
                        <p className="text-3xl">🏗️</p>
                        <p className="text-sm font-semibold text-[#bccac0]">Nenhum lote em aquisição</p>
                        <button onClick={() => setView({ type: 'list-lotes' })}
                            className="text-xs text-[#59dda9] hover:text-[#78fac3] font-bold">+ Adicionar lote</button>
                    </div>
                ) : (
                    <div className="flex gap-5 overflow-x-auto hide-scrollbar pb-2" style={{ scrollSnapType: 'x mandatory' }}>
                        {d.scoredAq.map(lote => {
                            const foto = typeof lote.fotoLote === 'string' ? lote.fotoLote
                                : Array.isArray(lote.fotos) && typeof lote.fotos[0] === 'string' ? lote.fotos[0]
                                : null;
                            const logo = typeof lote.logoIncorporadora === 'string' ? lote.logoIncorporadora : null;
                            const gradients = ['from-emerald-800 to-teal-900', 'from-blue-800 to-indigo-900', 'from-violet-800 to-purple-900', 'from-amber-800 to-orange-900', 'from-rose-800 to-pink-900', 'from-cyan-800 to-sky-900'];
                            const grad = gradients[Math.abs(lote.id.charCodeAt(0) + lote.id.charCodeAt(1)) % gradients.length];

                            // Financiamento derivations
                            const fin = lote.financiamento || [];
                            const pagos = fin.filter(r => r.status === 'PAGO').sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
                            const pendentes = fin.filter(r => r.status !== 'PAGO').sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());
                            const ultimoPgto = pagos[0]?.data ? new Date(pagos[0].data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '—';
                            const proxVenc = pendentes[0]?.data ? new Date(pendentes[0].data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : (lote.proximoVencimento ? new Date(lote.proximoVencimento).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '--/--');
                            const valorParcela = pendentes[0]?.valor || lote.valorParcela || 0;
                            const pagamento = lote.valorParcelado > 0 ? 'Parcelado' : 'À Vista';
                            const valorTotal = lote.valorAVista > 0 ? fmtBRL(lote.valorAVista) : lote.valorParcelado > 0 ? fmtBRL(lote.valorParcelado) : null;

                            return (
                                <div key={lote.id}
                                    className="group rounded-2xl overflow-hidden shadow-xl cursor-pointer transition-all hover:-translate-y-1 hover:shadow-2xl bg-white"
                                    style={{ scrollSnapAlign: 'start', minWidth: '300px', width: 'calc(33.33% - 14px)', flexShrink: 0 }}
                                    onClick={() => onViewDetails(lote.id)}>

                                    {/* Image */}
                                    <div className="relative h-44 overflow-hidden">
                                        {foto ? (
                                            <img src={foto} alt={lote.nomeEmpreendimento}
                                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                        ) : (
                                            <div className={`w-full h-full bg-gradient-to-br ${grad} flex items-center justify-center`}>
                                                <span className="text-5xl opacity-20">🏗️</span>
                                            </div>
                                        )}

                                        {/* Status badge */}
                                        <div className="absolute top-3 left-3">
                                            <span className="px-3 py-1 rounded-lg text-[11px] font-black uppercase tracking-wide bg-emerald-700 cover-text-white shadow-lg">
                                                {lote.status || 'Aquisição'}
                                            </span>
                                        </div>

                                        {/* Logo removed as requested */}

                                        {/* Valor Total top-right */}
                                        {valorTotal && (
                                            <div className="absolute top-3 right-3 bg-[#065f46] rounded-xl px-3 py-1.5 shadow-lg text-right">
                                                <p className="text-[9px] font-black uppercase tracking-widest text-white-force-muted">Valor Total</p>
                                                <p className="text-base font-black text-white-force leading-tight">{valorTotal}</p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Card body */}
                                    <div className="px-4 pt-2.5 pb-3">
                                        <h3 className="font-bold text-[17px] text-slate-900 leading-tight truncate group-hover:text-emerald-600 transition-colors">
                                            {lote.nomeEmpreendimento || '—'}
                                        </h3>
                                        <div className="flex items-center gap-1 mt-0.5 mb-2">
                                            <span className="material-symbols-outlined text-[13px] text-emerald-600">location_on</span>
                                            <span className="text-xs text-slate-500">{lote.cidade}{lote.estado ? ` - ${lote.estado}` : ''}</span>
                                        </div>

                                        <div className="border-t border-slate-100 pt-2 grid grid-cols-3 gap-2 mb-1.5">
                                            {[
                                                { label: 'Lote', value: lote.numero || lote.quadra || '—' },
                                                { label: 'Metragem', value: lote.metragem ? `${lote.metragem.toLocaleString('pt-BR')} m²` : '—' },
                                                { label: 'Pagamento', value: pagamento },
                                            ].map(item => (
                                                <div key={item.label} className="text-center">
                                                    <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 mb-0.5">{item.label}</p>
                                                    <p className="text-sm font-extrabold text-slate-800 truncate">{item.value}</p>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="border-t border-slate-100 pt-1.5 grid grid-cols-3 gap-2 mb-2">
                                            {[
                                                { label: 'Valor Parcela', value: valorParcela > 0 ? fmtBRL(valorParcela) : '—', accent: true },
                                                { label: 'Próx. Venc.', value: proxVenc },
                                                { label: 'Último Pgto', value: ultimoPgto },
                                            ].map(item => (
                                                <div key={item.label} className="text-center">
                                                    <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 mb-0.5">{item.label}</p>
                                                    <p className={`text-sm font-extrabold truncate ${(item as any).accent ? 'text-emerald-600' : 'text-slate-800'}`}>{item.value}</p>
                                                </div>
                                            ))}
                                        </div>

                                        <button
                                            onClick={e => { e.stopPropagation(); onViewDetails(lote.id); }}
                                            className="w-full flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 active:scale-[0.98] text-white font-bold py-2 rounded-xl text-sm transition-all shadow-md shadow-emerald-900/20">
                                            <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>bar_chart</span>
                                            Detalhes da Negociação
                                        </button>
                                    </div>
                                </div>
                            );
                        })}

                    </div>
                )}

                {/* ── Projections & Hypotheses KPI Cards below the lot cards ── */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                    {kpis.slice(2).map(k => (
                        <div key={k.label}
                            onClick={k.onClick}
                            className={`kpi-card glass-card p-3 rounded-xl flex flex-col gap-1 border-l-4 ${k.color} ${k.onClick ? 'cursor-pointer hover:brightness-110 transition-all' : ''}`}>
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#bccac0]">{k.label}</span>
                                <span className={`material-symbols-outlined text-[18px] ${k.iconClass}`}>{k.icon}</span>
                            </div>
                            <div className="flex items-baseline gap-1 mt-1">
                                {k.prefix && <span className={`text-xs font-bold ${k.valClass}`}>{k.prefix}</span>}
                                <span className={`text-2xl font-extrabold leading-none ${k.valClass}`}>{k.value}</span>
                                {k.suffix && <span className="text-xs text-[#bccac0]">{k.suffix}</span>}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

        </div>
    );
};

export default PainelDashboard;
