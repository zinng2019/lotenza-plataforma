
import React from 'react';
import { Lote } from '../types';
import { analyzeMarket } from '../utils/scoring';
import { ChartPieIcon, ChartBarIcon, CheckBadgeIcon, HandThumbUpIcon, HandThumbDownIcon, ExclamationTriangleIcon, ArrowLeftIcon, XCircleIcon } from './ui/Icons';

interface MarketDashboardProps {
    lotes: Lote[];
    onBack: () => void;
    onViewDetails: (loteId: string) => void;
}

const MarketDashboard: React.FC<MarketDashboardProps> = ({ lotes, onBack, onViewDetails }) => {
    const [expandedLoteIds, setExpandedLoteIds] = React.useState<string[]>([]);

    const analyzedLotes = ([...lotes] || []).map(lote => ({
        ...lote,
        analysis: analyzeMarket(lote)
    })).sort((a, b) => b.analysis.score - a.analysis.score);

    const toggleLote = (id: string) => {
        setExpandedLoteIds(prev =>
            prev.includes(id) ? (prev || []).filter(lId => lId !== id) : [...prev, id]
        );
    };

    const getScoreColor = (score: number) => {
        if (score >= 80) return 'text-green-400 border-green-500/50 bg-green-500/10';
        if (score >= 60) return 'text-yellow-400 border-yellow-500/50 bg-yellow-500/10';
        return 'text-red-400 border-red-500/50 bg-red-500/10';
    };

    const getViabilityColor = (atratividade: string) => {
        switch (atratividade) {
            case 'Estratégico': return 'text-green-400 bg-green-500/20 border-green-500/50 fill-green-500/10';
            case 'Moderada': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/50 fill-yellow-500/10';
            case 'Baixa': return 'text-red-400 bg-red-500/20 border-red-500/50 fill-red-500/10';
            default: return 'text-white';
        }
    };

    const getRecommendation = (atratividade: string) => {
        switch (atratividade) {
            case 'Estratégico': return 'Alta liquidez e demanda. Compra prioritária.';
            case 'Moderada': return 'Bom para médio prazo ou nicho específico.';
            case 'Baixa': return 'Baixa liquidez. Risco de "encalhe" ou desvalorização.';
            default: return '';
        }
    };

    const getProgressBarColor = (score: number) => {
        if (score >= 80) return 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]';
        if (score >= 60) return 'bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]';
        return 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]';
    };

    const stats = {
        estrategicos: (analyzedLotes || []).filter(a => a.analysis.atratividade === 'Estratégico').length,
        moderados: (analyzedLotes || []).filter(a => a.analysis.atratividade === 'Moderada').length,
        baixa: (analyzedLotes || []).filter(a => a.analysis.atratividade === 'Baixa').length
    };

    return (
        <div className="space-y-6 animate-fade-in p-2 sm:p-4">
            {/* Compact Header & Stats Row */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                {/* Left: Nav + Title */}
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-white hover:text-white">
                        <ArrowLeftIcon className="w-6 h-6" />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-pink-600 rounded-lg shadow-lg shadow-pink-900/20">
                            <ChartPieIcon className="w-8 h-8 text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white leading-tight">Mercado</h1>
                            <p className="text-sm text-white">Análise Mercadológica</p>
                        </div>
                    </div>
                </div>

                {/* Right: Stats Compact */}
                <div className="flex items-center gap-3 bg-slate-800/50 p-1.5 rounded-xl border border-slate-700/50">
                    {/* Stat 1 */}
                    <div className="flex items-center gap-3 px-4 py-2 bg-slate-800 rounded-lg border border-slate-700 hover:border-green-500/30 transition-colors">
                        <CheckBadgeIcon className="w-5 h-5 text-green-500" />
                        <div>
                            <div className="text-lg font-bold text-white leading-none">{stats.estrategicos}</div>
                            <div className="text-xs text-white font-medium">Estratégicos</div>
                        </div>
                    </div>

                    {/* Stat 2 */}
                    <div className="flex items-center gap-3 px-4 py-2 bg-slate-800 rounded-lg border border-slate-700 hover:border-yellow-500/30 transition-colors">
                        <ExclamationTriangleIcon className="w-5 h-5 text-yellow-500" />
                        <div>
                            <div className="text-lg font-bold text-white leading-none">{stats.moderados}</div>
                            <div className="text-xs text-white font-medium">Moderados</div>
                        </div>
                    </div>

                    {/* Stat 3 */}
                    <div className="flex items-center gap-3 px-4 py-2 bg-slate-800 rounded-lg border border-slate-700 hover:border-red-500/30 transition-colors">
                        <XCircleIcon className="w-5 h-5 text-red-500" />
                        <div>
                            <div className="text-lg font-bold text-white leading-none">{stats.baixa}</div>
                            <div className="text-xs text-white font-medium">Baixa</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* TABELA DE RESUMO GERAL */}
            <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden shadow-lg">
                <div className="p-6 border-b border-slate-700 bg-slate-800/80">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <ChartBarIcon className="w-6 h-6 text-pink-400" />
                        Classificação Mercadológica
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-900/50 text-white text-sm uppercase tracking-wider">
                                <th className="p-4 border-b border-slate-700">Lote</th>
                                <th className="p-4 border-b border-slate-700 text-center">Pontuação</th>
                                <th className="p-4 border-b border-slate-700 text-center">Classificação</th>
                                <th className="p-4 border-b border-slate-700">Recomendação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700">
                            {(analyzedLotes || []).map((lote) => (
                                <React.Fragment key={lote.id}>
                                    <tr className={`hover:bg-slate-700/30 transition-colors ${expandedLoteIds.includes(lote.id) ? 'bg-slate-700/20' : ''}`}>
                                        <td className="p-4 font-medium text-white">
                                            <div className="flex items-start gap-3">
                                                <button
                                                    onClick={() => toggleLote(lote.id)}
                                                    className="mt-1 p-1 hover:bg-slate-700 rounded transition-colors text-white hover:text-white"
                                                    title={expandedLoteIds.includes(lote.id) ? "Colapsar" : "Expandir"}
                                                >
                                                    {expandedLoteIds.includes(lote.id) ? (
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                                        </svg>
                                                    ) : (
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                                                        </svg>
                                                    )}
                                                </button>
                                                <div>
                                                    <button
                                                        onClick={() => onViewDetails(lote.id)}
                                                        className="hover:text-pink-400 hover:underline text-left font-medium transition-colors block text-lg"
                                                    >
                                                        {lote.nomeEmpreendimento}
                                                    </button>
                                                    <div className="text-xs text-white mt-0.5">
                                                        {lote.cidade} - {lote.estado}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className={`p-4 text-center font-bold ${getScoreColor(lote.analysis.score).split(' ')[0]}`}>
                                            {lote.analysis.score}
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getViabilityColor(lote.analysis.atratividade)}`}>
                                                {lote.analysis.atratividade.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="p-4 text-sm text-white">
                                            {getRecommendation(lote.analysis.atratividade)}
                                        </td>
                                    </tr>
                                    {/* EXPANDED ROW Content */}
                                    {expandedLoteIds.includes(lote.id) && (
                                        <tr className="animate-fade-in group bg-slate-800/50">
                                            <td colSpan={4} className="p-0 border-b border-slate-700">
                                                <div className="p-6 border-l-4 border-pink-500 bg-slate-900/30 m-4 rounded-r-lg">

                                                    {/* Top Bar: Basic Info & Score */}
                                                    <div className="flex flex-col sm:flex-row items-center gap-6 mb-8">
                                                        {/* Rank / Avatar */}
                                                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center border border-slate-600 font-bold text-white">
                                                            <ChartPieIcon className="w-6 h-6" />
                                                        </div>

                                                        {/* Info Lote */}
                                                        <div className="flex-1 text-center sm:text-left z-10">
                                                            <h4 className="text-xl font-bold text-white">{lote.nomeEmpreendimento}</h4>
                                                            <div className="flex items-center justify-center sm:justify-start gap-3 mt-1">
                                                                <span className="text-sm text-white flex items-center gap-1">
                                                                    <span className="w-2 h-2 rounded-full bg-slate-500"></span>
                                                                    {lote.bairro || 'Bairro N/A'}
                                                                </span>
                                                                <span className={`text-xs px-2 py-0.5 rounded border ${getViabilityColor(lote.analysis.atratividade)}`}>
                                                                    {lote.analysis.atratividade}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Score Visualization */}
                                                        <div className="flex-1 w-full sm:max-w-xs z-10">
                                                            <div className="flex justify-between text-xs font-semibold text-white mb-1 uppercase tracking-wider">
                                                                <span>Score de Mercado</span>
                                                                <span className={`${getScoreColor(lote.analysis.score).split(' ')[0]}`}>{lote.analysis.score}/100</span>
                                                            </div>
                                                            <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-700/50">
                                                                <div
                                                                    className={`h-full rounded-full transition-all duration-1000 ease-out ${getProgressBarColor(lote.analysis.score)}`}
                                                                    style={{ width: `${lote.analysis.score}%` }}
                                                                ></div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Bottom Section: Strengths & Weaknesses */}
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                        {/* Pontos Fortes */}
                                                        <div className="space-y-3">
                                                            <h5 className="flex items-center gap-2 text-sm font-bold text-green-400 border-b border-green-500/20 pb-2">
                                                                <HandThumbUpIcon /> Principais Pontos Fortes
                                                            </h5>
                                                            {lote.analysis.pontosFortes.length > 0 ? (
                                                                <ul className="space-y-2">
                                                                    {(lote.analysis.pontosFortes || []).map((ponto, idx) => (
                                                                        <li key={idx} className="flex items-start gap-2 text-sm text-white">
                                                                            <CheckBadgeIcon className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                                                                            <span>{ponto}</span>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            ) : (
                                                                <p className="text-sm text-white italic">Nenhum ponto forte destacado.</p>
                                                            )}
                                                        </div>

                                                        {/* Pontos Fracos */}
                                                        <div className="space-y-3">
                                                            <h5 className="flex items-center gap-2 text-sm font-bold text-red-400 border-b border-red-500/20 pb-2">
                                                                <HandThumbDownIcon /> Pontos de Atenção (Fracos)
                                                            </h5>
                                                            {lote.analysis.pontosFracos.length > 0 ? (
                                                                <ul className="space-y-2">
                                                                    {(lote.analysis.pontosFracos || []).map((ponto, idx) => (
                                                                        <li key={idx} className="flex items-start gap-2 text-sm text-white">
                                                                            <ExclamationTriangleIcon className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                                                                            <span>{ponto}</span>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            ) : (
                                                                <p className="text-sm text-white italic">Nenhum ponto crítico identificado.</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))}
                            {analyzedLotes.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="p-8 text-center text-white italic">
                                        Nenhum dado disponível para a tabela.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default MarketDashboard;
