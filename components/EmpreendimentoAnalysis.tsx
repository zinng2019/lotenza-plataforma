import React, { useMemo } from 'react';
import { Lote } from '../types';
import {
    analyzeEngineering, analyzeLegal, analyzeArchitecture, analyzeMarket
} from '../utils/scoring';
import {
    CheckBadgeIcon, ExclamationTriangleIcon, ChartBarIcon,
    LightBulbIcon, StarIcon, TrophyIcon
} from './ui/Icons';

interface EmpreendimentoAnalysisProps {
    lotes: Lote[];
    empreendimentoNome: string;
    onClose: () => void;
}

const EmpreendimentoAnalysis: React.FC<EmpreendimentoAnalysisProps> = ({ lotes, empreendimentoNome, onClose }) => {
    const analysis = useMemo(() => {
        if (lotes.length === 0) return null;

        let totalEng = 0;
        let totalLeg = 0;
        let totalArq = 0;
        let totalMkt = 0;

        const allFortes = new Set<string>();
        const allFracos = new Set<string>();

        (lotes || []).forEach(lote => {
            const eng = analyzeEngineering(lote);
            const leg = analyzeLegal(lote);
            const arq = analyzeArchitecture(lote);
            const mkt = analyzeMarket(lote);

            totalEng += eng.score;
            totalLeg += leg.score;
            totalArq += arq.score;
            totalMkt += mkt.score;

            (eng.pontosFortes || []).forEach(p => allFortes.add(p));
            (leg.pontosFortes || []).forEach(p => allFortes.add(p));
            (arq.pontosFortes || []).forEach(p => allFortes.add(p));
            (mkt.pontosFortes || []).forEach(p => allFortes.add(p));

            (eng.pontosFracos || []).forEach(p => allFracos.add(p));
            (leg.pontosFracos || []).forEach(p => allFracos.add(p));
            (arq.pontosFracos || []).forEach(p => allFracos.add(p));
            (mkt.pontosFracos || []).forEach(p => allFracos.add(p));
        });

        const count = lotes.length;
        const avgEng = Math.round(totalEng / count);
        const avgLeg = Math.round(totalLeg / count);
        const avgArq = Math.round(totalArq / count);
        const avgMkt = Math.round(totalMkt / count);
        const avgTotal = Math.round((avgEng + avgLeg + avgArq + avgMkt) / 4);

        return {
            avgEng, avgLeg, avgArq, avgMkt, avgTotal,
            pontosFortes: Array.from(allFortes),
            pontosFracos: Array.from(allFracos)
        };
    }, [lotes]);

    if (!analysis) return null;

    const getStatusColor = (score: number) => {
        if (score >= 80) return 'text-green-400';
        if (score >= 60) return 'text-yellow-400';
        return 'text-red-400';
    };

    return (
        <div className="bg-slate-900/50 backdrop-blur-md border border-slate-700 rounded-xl p-8 shadow-2xl animate-fade-in relative overflow-hidden">
            {/* Background elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-600/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/5 rounded-full blur-3xl -ml-16 -mb-16 pointer-events-none"></div>

            <div className="flex justify-between items-center mb-8 border-b border-slate-700 pb-6 relative z-10">
                <div>
                    <h2 className="text-3xl font-black text-white tracking-tight uppercase">Análise Geral do Empreendimento</h2>
                    <p className="text-white mt-1 font-medium">{empreendimentoNome} • <span className="text-emerald-400">{lotes.length} lotes analisados</span></p>
                </div>
                <button
                    onClick={onClose}
                    className="bg-slate-800 hover:bg-slate-700 text-white hover:text-white p-2 rounded-full transition-all border border-slate-700"
                >
                    <span className="text-2xl leading-none">&times;</span>
                </button>
            </div>

            {/* Scores Overview */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-10 relative z-10">
                <div className="bg-slate-800/80 p-6 rounded-2xl border border-emerald-500/20 text-center shadow-lg">
                    <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2">Score Médio Geral</p>
                    <div className={`text-5xl font-black ${getStatusColor(analysis.avgTotal)}`}>{analysis.avgTotal}</div>
                    <div className="mt-2 text-[10px] text-white font-bold">MÉDIA DE TODOS OS LOTES</div>
                </div>

                <div className="md:col-span-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                        { label: 'Engenharia', score: analysis.avgEng, color: 'text-emerald-400' },
                        { label: 'Jurídico', score: analysis.avgLeg, color: 'text-purple-400' },
                        { label: 'Arquitetura', score: analysis.avgArq, color: 'text-indigo-400' },
                        { label: 'Mercado', score: analysis.avgMkt, color: 'text-pink-400' }
                    ].map(item => (
                        <div key={item.label} className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/50 flex flex-col items-center justify-center">
                            <span className="text-[9px] font-bold text-white uppercase tracking-widest mb-1">{item.label}</span>
                            <span className={`text-2xl font-black ${getStatusColor(item.score)}`}>{item.score}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* SWOT Consolidated */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
                {/* Pontos Fortes */}
                <div className="bg-green-500/5 rounded-2xl border border-green-500/20 p-6">
                    <h3 className="text-lg font-bold text-green-400 mb-6 flex items-center gap-2 border-b border-green-500/20 pb-4">
                        <CheckBadgeIcon className="w-6 h-6" />
                        PONTOS FORTES CONSOLIDADOS
                    </h3>
                    <ul className="space-y-4">
                        {(analysis.pontosFortes || []).slice(0, 8).map((p, i) => (
                            <li key={i} className="flex items-start gap-3">
                                <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] flex-shrink-0"></div>
                                <span className="text-slate-200 text-sm font-medium leading-relaxed">{p}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Pontos Fracos */}
                <div className="bg-red-500/5 rounded-2xl border border-red-500/20 p-6">
                    <h3 className="text-lg font-bold text-red-400 mb-6 flex items-center gap-2 border-b border-red-500/20 pb-4">
                        <ExclamationTriangleIcon className="w-6 h-6" />
                        PONTOS CRÍTICOS / ATENÇÃO
                    </h3>
                    <ul className="space-y-4">
                        {(analysis.pontosFracos || []).slice(0, 8).map((p, i) => (
                            <li key={i} className="flex items-start gap-3">
                                <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)] flex-shrink-0"></div>
                                <span className="text-slate-200 text-sm font-medium leading-relaxed">{p}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* Final Message */}
            <div className="mt-10 p-6 bg-slate-800/80 rounded-2xl border border-slate-700 text-center">
                <div className="flex justify-center mb-3">
                    <TrophyIcon className={`w-12 h-12 ${getStatusColor(analysis.avgTotal)}`} />
                </div>
                <h4 className="text-xl font-bold text-white mb-2">
                    {analysis.avgTotal >= 80 ? 'Empreendimento de Alto Padrão Estratégico' :
                        analysis.avgTotal >= 60 ? 'Viabilidade Técnica e Comercial Regular' :
                            'Empreendimento com Riscos Elevados'}
                </h4>
                <p className="text-white text-sm max-w-2xl mx-auto">
                    Esta análise consolida os dados de todos os lotes cadastrados, fornecendo uma visão holística da viabilidade técnica, jurídica e comercial do ativo como um todo.
                </p>
            </div>
        </div>
    );
};

export default EmpreendimentoAnalysis;
