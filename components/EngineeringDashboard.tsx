
import React from 'react';
import { Lote } from '../types';
import { analyzeEngineering } from '../utils/scoring';
import { ConstructionWorkerIcon, ChartBarIcon, CheckBadgeIcon, HandThumbUpIcon, HandThumbDownIcon, ExclamationTriangleIcon, ArrowLeftIcon, XCircleIcon } from './ui/Icons';

interface EngineeringDashboardProps {
    lotes: Lote[];
    onBack: () => void;
    onViewDetails: (loteId: string) => void;
}

const EngineeringDashboard: React.FC<EngineeringDashboardProps> = ({ lotes, onBack, onViewDetails }) => {
    const [expandedLoteIds, setExpandedLoteIds] = React.useState<string[]>([]);

    const analyzedLotes = ([...lotes] || []).map(lote => ({
        ...lote,
        analysis: analyzeEngineering(lote)
    })).sort((a, b) => b.analysis.score - a.analysis.score);

    const toggleLote = (id: string) => {
        setExpandedLoteIds(prev =>
            prev.includes(id) ? (prev || []).filter(lId => lId !== id) : [...prev, id]
        );
    };

    const stats = {
        estrategicos: (analyzedLotes || []).filter(a => a.analysis.viabilidade === 'Estratégico').length,
        intermediarios: (analyzedLotes || []).filter(a => a.analysis.viabilidade === 'Intermediário').length,
        baixa: (analyzedLotes || []).filter(a => a.analysis.viabilidade === 'Baixa Viabilidade').length
    };

    const getScoreColor = (score: number) => {
        if (score >= 80) return 'text-green-400 border-green-500/50 bg-green-500/10';
        if (score >= 60) return 'text-yellow-400 border-yellow-500/50 bg-yellow-500/10';
        return 'text-red-400 border-red-500/50 bg-red-500/10';
    };

    const getViabilityColor = (viabilidade: string) => {
        switch (viabilidade) {
            case 'Estratégico': return 'text-green-400 bg-green-500/20 border-green-500/50 fill-green-500/10';
            case 'Intermediário': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/50 fill-yellow-500/10';
            case 'Baixa Viabilidade': return 'text-red-400 bg-red-500/20 border-red-500/50 fill-red-500/10';
            default: return 'text-white';
        }
    };

    const getRecommendation = (viabilidade: string) => {
        switch (viabilidade) {
            case 'Estratégico': return 'Prioridade para aquisição/desenvolvimento. Baixo risco técnico.';
            case 'Intermediário': return 'Viável mediante correções pontuais. Avaliar custo-benefício.';
            case 'Baixa Viabilidade': return 'Reconsiderar ou exigir descontos agressivos para custear adequações.';
            default: return '';
        }
    };

    const getProgressBarColor = (score: number) => {
        if (score >= 80) return 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]';
        if (score >= 60) return 'bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]';
        return 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]';
    };

    return (
        <div className="space-y-6 animate-fade-in p-2 sm:p-4">
            {/* Compact Header & Stats Row */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                {/* Left: Nav + Title */}
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 rounded-lg bg-[#151720] hover:bg-[#1e202d] transition-colors border" style={{ borderColor: 'rgba(255,255,255,0.07)', color: '#ffffff' }}>
                        <ArrowLeftIcon className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-emerald-600 rounded-lg shadow-lg shadow-emerald-900/20">
                            <ConstructionWorkerIcon className="w-8 h-8 text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black leading-tight" style={{ color: '#ffffff' }}>Engenharia</h1>
                            <p className="text-sm font-semibold" style={{ color: 'rgba(255,255,255,0.6)' }}>Análise Técnica</p>
                        </div>
                    </div>
                </div>

                {/* Right: Stats Compact */}
                <div className="flex items-center gap-3 p-1.5 rounded-xl border shadow-sm" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.05)' }}>
                    {/* Stat 1 */}
                    <div className="flex items-center gap-3 px-4 py-2 rounded-lg border transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.05)' }}>
                        <CheckBadgeIcon className="w-5 h-5 text-green-500" />
                        <div>
                            <div className="text-lg font-bold leading-none" style={{ color: '#ffffff' }}>{stats.estrategicos}</div>
                            <div className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.7)' }}>Estratégicos</div>
                        </div>
                    </div>

                    {/* Stat 2 */}
                    <div className="flex items-center gap-3 px-4 py-2 rounded-lg border transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.05)' }}>
                        <ExclamationTriangleIcon className="w-5 h-5 text-yellow-500" />
                        <div>
                            <div className="text-lg font-bold leading-none" style={{ color: '#ffffff' }}>{stats.intermediarios}</div>
                            <div className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.7)' }}>Intermediários</div>
                        </div>
                    </div>

                    {/* Stat 3 */}
                    <div className="flex items-center gap-3 px-4 py-2 rounded-lg border transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.05)' }}>
                        <XCircleIcon className="w-5 h-5 text-red-500" />
                        <div>
                            <div className="text-lg font-bold leading-none" style={{ color: '#ffffff' }}>{stats.baixa}</div>
                            <div className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.7)' }}>Baixo Score</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* TABELA DE RESUMO GERAL (Passo 4) */}
            <div className="rounded-xl border overflow-hidden shadow-xl" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.05)' }}>
                <div className="p-6 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                    <h3 className="text-xl font-bold flex items-center gap-2" style={{ color: '#ffffff' }}>
                        <ChartBarIcon className="w-6 h-6 text-emerald-400" />
                        Resumo Geral e Classificação Estratégica
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="text-sm uppercase tracking-wider" style={{ backgroundColor: 'rgba(255,255,255,0.02)', color: 'rgba(255,255,255,0.7)' }}>
                                <th className="p-4 border-b font-semibold" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>Lote</th>
                                <th className="p-4 border-b text-center font-semibold" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>Pontuação</th>
                                <th className="p-4 border-b text-center font-semibold" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>Classificação</th>
                                <th className="p-4 border-b font-semibold" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>Recomendação</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y" style={{ divideColor: 'rgba(255,255,255,0.05)' }}>
                            {(analyzedLotes || []).map((lote) => (
                                <React.Fragment key={lote.id}>
                                    <tr className={`transition-colors hover:bg-white/5 ${expandedLoteIds.includes(lote.id) ? 'bg-white/5' : ''}`}>
                                        <td className="p-4 font-medium" style={{ color: '#ffffff' }}>
                                            <div className="flex items-start gap-3">
                                                <button
                                                    onClick={() => toggleLote(lote.id)}
                                                    className="mt-1 p-1 rounded transition-colors hover:bg-white/10"
                                                    style={{ color: 'rgba(255,255,255,0.7)' }}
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
                                                        className="hover:text-emerald-400 hover:underline text-left font-bold transition-colors block text-lg"
                                                    >
                                                        {lote.nomeEmpreendimento}
                                                    </button>
                                                    <div className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.5)' }}>
                                                        {lote.cidade} - {lote.estado}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className={`p-4 text-center font-bold ${getScoreColor(lote.analysis.score).split(' ')[0]}`}>
                                            {lote.analysis.score}
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getViabilityColor(lote.analysis.viabilidade)}`}>
                                                {lote.analysis.viabilidade.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="p-4 text-sm font-medium" style={{ color: 'rgba(255,255,255,0.8)' }}>
                                            {getRecommendation(lote.analysis.viabilidade)}
                                        </td>
                                    </tr>
                                    {/* EXPANDED ROW Content */}
                                    {expandedLoteIds.includes(lote.id) && (
                                        <tr className="animate-fade-in group" style={{ backgroundColor: 'rgba(0,0,0,0.2)' }}>
                                            <td colSpan={4} className="p-0 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                                                <div className="p-6 border-l-4 m-4 rounded-r-lg" style={{ borderColor: '#10b981', backgroundColor: 'rgba(255,255,255,0.03)' }}>

                                                    {/* Top Bar: Basic Info & Score */}
                                                    <div className="flex flex-col sm:flex-row items-center gap-6 mb-8">
                                                        {/* Rank / Avatar */}
                                                        <div className="flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center border font-bold text-white" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(255,255,255,0.1)' }}>
                                                            <ChartBarIcon className="w-6 h-6" />
                                                        </div>

                                                        {/* Info Lote */}
                                                        <div className="flex-1 text-center sm:text-left z-10">
                                                            <h4 className="text-xl font-bold" style={{ color: '#ffffff' }}>{lote.nomeEmpreendimento}</h4>
                                                            <div className="flex items-center justify-center sm:justify-start gap-3 mt-1">
                                                                <span className="text-sm flex items-center gap-1" style={{ color: 'rgba(255,255,255,0.6)' }}>
                                                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.3)' }}></span>
                                                                    {lote.bairro || 'Bairro N/A'}
                                                                </span>
                                                                <span className={`text-xs px-2 py-0.5 rounded border ${getViabilityColor(lote.analysis.viabilidade)}`}>
                                                                    {lote.analysis.viabilidade}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Score Visualization */}
                                                        <div className="flex-1 w-full sm:max-w-xs z-10">
                                                            <div className="flex justify-between text-xs font-semibold mb-1 uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.8)' }}>
                                                                <span>Score Técnico</span>
                                                                <span className={`${getScoreColor(lote.analysis.score).split(' ')[0]}`}>{lote.analysis.score}/100</span>
                                                            </div>
                                                            <div className="h-3 w-full rounded-full overflow-hidden border" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(255,255,255,0.1)' }}>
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
                                                            <h5 className="flex items-center gap-2 text-sm font-bold border-b pb-2" style={{ color: '#4ade80', borderColor: 'rgba(74, 222, 128, 0.2)' }}>
                                                                <HandThumbUpIcon /> Principais Pontos Fortes
                                                            </h5>
                                                            {lote.analysis.pontosFortes.length > 0 ? (
                                                                <ul className="space-y-2">
                                                                    {(lote.analysis.pontosFortes || []).map((ponto, idx) => (
                                                                        <li key={idx} className="flex items-start gap-2 text-sm" style={{ color: '#ffffff' }}>
                                                                            <CheckBadgeIcon className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                                                                            <span>{ponto}</span>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            ) : (
                                                                <p className="text-sm italic" style={{ color: 'rgba(255,255,255,0.5)' }}>Nenhum ponto forte destacado.</p>
                                                            )}
                                                        </div>

                                                        {/* Pontos Fracos */}
                                                        <div className="space-y-3">
                                                            <h5 className="flex items-center gap-2 text-sm font-bold border-b pb-2" style={{ color: '#f87171', borderColor: 'rgba(248, 113, 113, 0.2)' }}>
                                                                <HandThumbDownIcon /> Pontos de Atenção (Fracos)
                                                            </h5>
                                                            {lote.analysis.pontosFracos.length > 0 ? (
                                                                <ul className="space-y-2">
                                                                    {(lote.analysis.pontosFracos || []).map((ponto, idx) => (
                                                                        <li key={idx} className="flex items-start gap-2 text-sm" style={{ color: '#ffffff' }}>
                                                                            <ExclamationTriangleIcon className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                                                                            <span>{ponto}</span>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            ) : (
                                                                <p className="text-sm italic" style={{ color: 'rgba(255,255,255,0.5)' }}>Nenhum ponto crítico identificado.</p>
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

export default EngineeringDashboard;
