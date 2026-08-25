
import React, { useMemo } from 'react';
import { Lote } from '../types';
import { BanknotesIcon, ArrowLeftIcon, CheckBadgeIcon, ChartBarIcon, MapPinIcon } from './ui/Icons';

interface AcquisitionDashboardProps {
    lotes: Lote[];
    onBack: () => void;
    onViewDetails: (loteId: string) => void;
}

const fmtBRL = (v: any) => {
    const num = Number(v);
    if (isNaN(num)) return 'R$ 0,00';
    return num >= 1_000_000 ? `R$ ${(num / 1_000_000).toFixed(1)}M` : num >= 1_000 ? `R$ ${(num / 1_000).toFixed(0)}K` : `R$ ${num.toLocaleString('pt-BR')}`;
};

const AcquisitionDashboard: React.FC<AcquisitionDashboardProps> = ({ lotes, onBack, onViewDetails }) => {
    
    // Filter logic for Acquisition status
    const acquisitionLotes = useMemo(() => {
        return (lotes || []).filter(l => l.status === 'Aquisição');
    }, [lotes]);

    const totalInvestment = useMemo(() => {
        return (acquisitionLotes || []).reduce((sum, l) => sum + (l.valorAVista || 0), 0);
    }, [acquisitionLotes]);

    const getImageUrl = (lote: Lote) => {
        const file = lote.fotoLote || (lote.fotos && lote.fotos.length > 0 ? lote.fotos[0] : null);
        if (!file) return null;
        if (typeof file === 'string') return file;
        try {
            return URL.createObjectURL(file);
        } catch {
            return null;
        }
    };

    return (
        <div className="space-y-6 animate-fade-in p-2 sm:p-4">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-white hover:text-white">
                        <ArrowLeftIcon className="w-6 h-6" />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-emerald-600 rounded-lg shadow-lg shadow-emerald-900/20">
                            <BanknotesIcon className="w-8 h-8 text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white leading-tight">Controle de Aquisições</h1>
                            <p className="text-sm text-white">Controle de ativos em fase de fechamento e aquisição</p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3 bg-[#1d1f29] p-4 rounded-xl border border-[#00a878]/30 shadow-lg">
                    <div>
                        <div className="text-2xl font-bold text-[#59dda9] leading-none">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalInvestment)}
                        </div>
                        <div className="text-xs text-slate-400 font-bold mt-1 uppercase tracking-wider">Volume em Aquisição</div>
                    </div>
                </div>
            </div>

            {/* Grid of Acquisition Cards - Forced 3 columns on large screens and more compact */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(acquisitionLotes || []).map((lote) => {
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

                                {/* Logo + name centered */}
                                {logo && (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="w-16 h-16 rounded-full bg-white shadow-xl flex items-center justify-center p-1.5">
                                            <img src={logo} alt="Logo" className="w-full h-full object-contain rounded-full" />
                                        </div>
                                    </div>
                                )}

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

                {acquisitionLotes.length === 0 && (
                    <div className="col-span-full py-16 bg-slate-800/30 rounded-2xl border-2 border-dashed border-slate-700/50 flex flex-col items-center justify-center text-center">
                        <BanknotesIcon className="w-12 h-12 text-slate-700 mb-4" />
                        <h3 className="text-lg font-bold text-white">Nenhuma aquisição</h3>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AcquisitionDashboard;
