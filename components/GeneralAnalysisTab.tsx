import React, { useState } from 'react';
import { Lote } from '../types';
import {
    calculateEngineeringScore, calculateArchitectureScore,
    calculateMarketScore, calculateLegalScore
} from '../utils/scoring';
import {
    CheckBadgeIcon, DocumentTextIcon, ChartBarIcon,
    ExclamationTriangleIcon, StarIcon, LightBulbIcon,
    HandThumbUpIcon, HandThumbDownIcon, PencilIcon
} from './ui/Icons';

interface GeneralAnalysisTabProps {
    lote: Lote;
    isEditing?: boolean;
    onSave?: (updatedLote: Partial<Lote>) => void;
    onCancel?: () => void;
    onStartEdit?: () => void;
}

// ─── Score de Documentação (mesma lógica do DocumentacaoTab) ─────────────────
function computeDocScore(lote: Lote): number {
    const j = lote.docJuridicos || [], u = lote.docUrbanos || [], l = lote.docLicencas || [],
        c = lote.docCondominio || [], t = lote.docTopografia || [];
    let s = 0;
    if (j.length >= 1) s += 10; if (lote.numeroMatricula) s += 5; if (lote.tipoDocumento) s += 4; if (lote.cartorioComarca) s += 3; if (lote.obsJuridicas) s += 3;
    if (u.length >= 1) s += 15; if (lote.tipoConstrucaoPermitida) s += 5; if (lote.regrasConstrucao) s += 5; if (lote.limitePavimentos) s += 3; if (lote.taxaOcupacao) s += 2;
    if (l.length >= 1) s += 15; if (lote.alvaraConstrucao) s += 4; if (lote.orgaoEmissorAlvara) s += 3; if (lote.dataEmissaoAlvara) s += 3;
    if (c.length >= 1) s += 5; if (lote.convencaoCondominial) s += 3; if (lote.regimentoInterno) s += 2;
    if (t.length >= 1) s += 5; if (lote.levantamentoTopografico) s += 3; if (lote.nomeTopografo) s += 2;
    return Math.min(100, s);
}

// ─── Radar Chart SVG ─────────────────────────────────────────────────────────
const RadarChart: React.FC<{ scores: number[]; labels: string[]; colors: string[] }> = ({ scores, labels, colors }) => {
    const cx = 120, cy = 120, r = 90;
    const n = scores.length;
    const angle = (i: number) => ((i * 2 * Math.PI) / n) - Math.PI / 2;
    const pt = (i: number, val: number) => {
        const a = angle(i), scale = val / 100;
        return [cx + r * scale * Math.cos(a), cy + r * scale * Math.sin(a)];
    };
    const gridPt = (i: number, scale: number) => {
        const a = angle(i);
        return [cx + r * scale * Math.cos(a), cy + r * scale * Math.sin(a)];
    };
    const labelPt = (i: number) => {
        const a = angle(i);
        return [cx + (r + 22) * Math.cos(a), cy + (r + 22) * Math.sin(a)];
    };
    const dataPoints = scores.map((s, i) => pt(i, s));
    const polyData = dataPoints.map(p => p.join(',')).join(' ');
    const grids = [0.25, 0.5, 0.75, 1.0];

    return (
        <svg viewBox="0 0 240 240" className="w-full max-w-[280px]">
            {/* Grid polygons */}
            {grids.map(g => (
                <polygon key={g} points={Array.from({ length: n }, (_, i) => gridPt(i, g).join(',')).join(' ')}
                    fill="none" stroke="#334155" strokeWidth="1" />
            ))}
            {/* Axis lines */}
            {Array.from({ length: n }, (_, i) => {
                const [x, y] = gridPt(i, 1);
                return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#334155" strokeWidth="1" />;
            })}
            {/* Data polygon */}
            <polygon points={polyData} fill="rgba(139,92,246,0.2)" stroke="#8b5cf6" strokeWidth="2" />
            {/* Data points */}
            {dataPoints.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="4" fill={colors[i]} stroke="#1e293b" strokeWidth="1.5" />
            ))}
            {/* Labels */}
            {labels.map((label, i) => {
                const [lx, ly] = labelPt(i);
                return (
                    <text key={i} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
                        fill="#94a3b8" fontSize="8" fontWeight="600">
                        {label.split('\n').map((line, li) => (
                            <tspan key={li} x={lx} dy={li === 0 ? 0 : 10}>{line}</tspan>
                        ))}
                    </text>
                );
            })}
            {/* Score values */}
            {dataPoints.map(([x, y], i) => (
                <text key={`v${i}`} x={x} y={y - 8} textAnchor="middle" fill={colors[i]} fontSize="7" fontWeight="700">
                    {scores[i]}
                </text>
            ))}
        </svg>
    );
};

// ─── ProgressBar ─────────────────────────────────────────────────────────────
const Bar: React.FC<{ score: number; color: string }> = ({ score, color }) => (
    <div className="flex items-center gap-2">
        <div className="flex-1 bg-slate-700 rounded-full h-2">
            <div className={`h-2 rounded-full transition-all duration-700 ${color}`} style={{ width: `${score}%` }} />
        </div>
        <span className="text-xs font-bold text-white w-6 text-right">{score}</span>
    </div>
);

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmtBRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

// ─── Main Component ───────────────────────────────────────────────────────────
const GeneralAnalysisTab: React.FC<GeneralAnalysisTabProps> = ({ lote, isEditing = false, onSave, onCancel, onStartEdit }) => {
    const [editData, setEditData] = useState<Partial<Lote>>(lote);
    React.useEffect(() => { setEditData(lote); }, [lote]);
    const set = (n: string, v: any) => setEditData(p => ({ ...p, [n]: v }));
    const save = () => onSave && onSave(editData);

    const listChange = (name: 'pontosFortes' | 'pontosCriticos' | 'pontosEstrategicos', i: number, v: string) => {
        const l = [...(editData[name] || [])]; l[i] = v; setEditData(p => ({ ...p, [name]: l }));
    };
    const addItem = (name: 'pontosFortes' | 'pontosCriticos' | 'pontosEstrategicos') =>
        setEditData(p => ({ ...p, [name]: [...(p[name] || []), ''] }));
    const removeItem = (name: 'pontosFortes' | 'pontosCriticos' | 'pontosEstrategicos', i: number) =>
        setEditData(p => ({ ...p, [name]: (p[name] || []).filter((_, idx) => idx !== i) }));

    // ── Scores REAIS ──
    const scoreDoc = computeDocScore(lote);
    const scoreJur = calculateLegalScore(lote);
    const scoreEng = calculateEngineeringScore(lote);
    const scoreArq = calculateArchitectureScore(lote);
    const scoreMkt = calculateMarketScore(lote);

    const PESOS = [0.2, 0.2, 0.2, 0.2, 0.2]; // equal weight
    const scoreMaster = Math.round(
        scoreDoc * PESOS[0] + scoreJur * PESOS[1] + scoreEng * PESOS[2] + scoreArq * PESOS[3] + scoreMkt * PESOS[4]
    );

    const areas = [
        { label: 'Documentação', score: scoreDoc, color: 'bg-emerald-500', textColor: 'text-emerald-400', icon: '📋', accent: 'border-emerald-500/30' },
        { label: 'Due Diligence', score: scoreJur, color: 'bg-purple-500', textColor: 'text-purple-400', icon: '⚖️', accent: 'border-purple-500/30' },
        { label: 'Engenharia', score: scoreEng, color: 'bg-blue-500', textColor: 'text-blue-400', icon: '🏗️', accent: 'border-blue-500/30' },
        { label: 'Arquitetura', score: scoreArq, color: 'bg-indigo-400', textColor: 'text-indigo-400', icon: '🎨', accent: 'border-indigo-500/30' },
        { label: 'Mercado', score: scoreMkt, color: 'bg-pink-500', textColor: 'text-pink-400', icon: '📈', accent: 'border-pink-500/30' },
    ];

    const masterColor = scoreMaster >= 80 ? '#4ade80' : scoreMaster >= 60 ? '#fb923c' : '#f87171';
    const masterBg = scoreMaster >= 80 ? 'bg-green-500/10 border-green-500/40' : scoreMaster >= 60 ? 'bg-orange-500/10 border-orange-500/40' : 'bg-red-500/10 border-red-500/40';
    const masterLabel = scoreMaster >= 80 ? '🟢 Ativo Estratégico' : scoreMaster >= 60 ? '🟠 Potencial Moderado' : scoreMaster >= 40 ? '🟡 Atenção Necessária' : '🔴 Alto Risco';
    const masterBar = scoreMaster >= 80 ? 'bg-green-500' : scoreMaster >= 60 ? 'bg-orange-400' : 'bg-red-500';

    // ── KPIs do lote ──
    const area = lote.metragem || 0;
    const valorAVista = lote.valorAVista || 0;
    const m2Pedido = area > 0 && valorAVista > 0 ? Math.round(valorAVista / area) : 0;
    const areaMax = (lote.coeficienteAproveitamento || 0) * area;
    const totalDocs = [lote.docJuridicos, lote.docUrbanos, lote.docLicencas, lote.docCondominio, lote.docTopografia, lote.docEngenharia, lote.docArquitetura, lote.docMercadologica]
        .reduce((s, arr) => s + (arr?.length || 0), 0);

    // ── Pendências consolidadas (automáticas) ──
    const pendencias: Array<{ area: string; texto: string; nivel: 'critico' | 'atencao' | 'info' }> = [];

    // Documentação
    if ((lote.docJuridicos?.length || 0) === 0) pendencias.push({ area: 'Documentação', texto: 'Nenhum documento jurídico anexado', nivel: 'critico' });
    if (!lote.numeroMatricula) pendencias.push({ area: 'Documentação', texto: 'Número da matrícula não informado', nivel: 'critico' });
    if ((lote.docLicencas?.length || 0) === 0) pendencias.push({ area: 'Documentação', texto: 'Licenças e alvarás não anexados', nivel: 'atencao' });
    if ((lote.docUrbanos?.length || 0) === 0 && lote.tipoTerreno !== 'Rural') pendencias.push({ area: 'Documentação', texto: 'Documentação urbana não anexada', nivel: 'atencao' });

    // Due Diligence
    if (lote.cadeiaDominialRegular === false) pendencias.push({ area: 'Due Diligence', texto: 'Cadeia dominial irregular identificada', nivel: 'critico' });
    if (lote.onusOuGravames) pendencias.push({ area: 'Due Diligence', texto: 'Ônus ou gravames na matrícula', nivel: 'critico' });
    if (lote.existePenhoraOuRestricaoJudicial) pendencias.push({ area: 'Due Diligence', texto: 'Penhora ou restrição judicial existente', nivel: 'critico' });
    if (!lote.certidoesNegativasOk) pendencias.push({ area: 'Due Diligence', texto: 'Certidões negativas não confirmadas', nivel: 'atencao' });

    // Engenharia
    if (!lote.analiseSolo) pendencias.push({ area: 'Engenharia', texto: 'Sondagem de solo não realizada', nivel: 'atencao' });
    if (!lote.levantamentoTopografico) pendencias.push({ area: 'Engenharia', texto: 'Levantamento topográfico ausente', nivel: 'atencao' });
    if (!lote.acessoAgua || !lote.acessoEsgoto || !lote.acessoEnergia) pendencias.push({ area: 'Engenharia', texto: 'Infraestrutura básica incompleta', nivel: 'atencao' });
    if (!lote.coeficienteAproveitamento) pendencias.push({ area: 'Engenharia', texto: 'Coeficiente de aproveitamento (CA) não informado', nivel: 'info' });

    // Arquitetura
    if (!lote.estudoImplantacao) pendencias.push({ area: 'Arquitetura', texto: 'Estudo de implantação não realizado', nivel: 'atencao' });
    if (!lote.orientacaoCardinalLote) pendencias.push({ area: 'Arquitetura', texto: 'Orientação cardinal do lote não mapeada', nivel: 'info' });
    if (!lote.programaDefinido) pendencias.push({ area: 'Arquitetura', texto: 'Programa de necessidades não definido', nivel: 'info' });

    // Mercado
    if (!lote.demandaImobiliaria) pendencias.push({ area: 'Mercado', texto: 'Demanda imobiliária não avaliada', nivel: 'atencao' });
    if (!lote.valorM2Mercado) pendencias.push({ area: 'Mercado', texto: 'Preço de mercado (R$/m²) não informado', nivel: 'atencao' });
    if ((lote.empreendimentosComparaveis?.length || 0) === 0) pendencias.push({ area: 'Mercado', texto: 'Nenhum empreendimento comparável mapeado', nivel: 'info' });

    const criticos = pendencias.filter(p => p.nivel === 'critico');
    const atencao = pendencias.filter(p => p.nivel === 'atencao');
    const info = pendencias.filter(p => p.nivel === 'info');

    // ── SWOT automático por área ──
    const swotFortes: string[] = [...(lote.pontosFortes || [])];
    const swotFracos: string[] = [...(lote.pontosCriticos || [])];

    if (scoreDoc >= 70) swotFortes.push('Documentação bem estruturada');
    if (scoreJur >= 80) swotFortes.push('Alta segurança jurídica');
    if (scoreEng >= 70) swotFortes.push('Viabilidade técnica confirmada');
    if (lote.coeficienteAproveitamento && area > 0) swotFortes.push(`Potencial construtivo de ${(lote.coeficienteAproveitamento * area).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} m²`);
    if (lote.demandaImobiliaria === 'Alta') swotFortes.push('Alta demanda imobiliária na região');
    if (lote.localizacaoEstrategica === 'Alta') swotFortes.push('Localização estratégica de destaque');
    if (lote.crescimentoRegional) swotFortes.push('Região em crescimento urbano');
    if (lote.valorM2Mercado && m2Pedido > 0 && m2Pedido < lote.valorM2Mercado) swotFortes.push(`Preço pedido abaixo do mercado (${fmtBRL(m2Pedido)} vs ${fmtBRL(lote.valorM2Mercado)}/m²)`);

    if (scoreDoc < 40) swotFracos.push('Documentação insuficiente para análise completa');
    if (scoreJur < 60) swotFracos.push('Riscos jurídicos identificados — verificação necessária');
    if (!lote.analiseSolo) swotFracos.push('Geotecnia não investigada — risco de custo extra');
    if (lote.topografia !== 'Plano') swotFracos.push('Topografia acidentada eleva custo de implantação');
    if (lote.demandaImobiliaria === 'Baixa') swotFracos.push('Baixa demanda imobiliária na região');
    if (lote.riscoLiquidez === 'Alto') swotFracos.push('Alto risco de liquidez identificado');

    // Deduplicate
    const uniqueFortes = [...new Set(swotFortes)].slice(0, 8);
    const uniqueFracos = [...new Set(swotFracos)].slice(0, 8);

    // ── Decisão Final ──
    const decisao = editData.decisaoFinal;
    const decisaoConfig = {
        'GO': { color: 'text-green-400', bg: 'bg-green-500/10 border-green-500', glow: 'shadow-green-500/30', emoji: '✅', label: 'GO — AVANÇAR' },
        'GO CONDICIONAL': { color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500', glow: 'shadow-yellow-500/30', emoji: '⚠️', label: 'GO CONDICIONAL' },
        'NO GO': { color: 'text-red-400', bg: 'bg-red-500/10 border-red-500', glow: 'shadow-red-500/30', emoji: '❌', label: 'NO GO — ABORTAR' },
    };
    const autoDecisao = scoreMaster >= 75 ? 'GO' : scoreMaster >= 50 ? 'GO CONDICIONAL' : 'NO GO';
    const decConfig = decisaoConfig[decisao || autoDecisao];

    const inputCls = 'px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-purple-500 w-full';

    return (
        <div className="space-y-8">

            {/* ═══ HERO: SCORE MASTER ═══════════════════════════════════════════ */}
            <div className={`rounded-2xl border-2 p-6 relative overflow-hidden ${masterBg}`}>
                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />

                <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center relative z-10">
                    {/* Score circle */}
                    <div className="flex items-center gap-5 flex-shrink-0">
                        <div className="relative w-28 h-28">
                            <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112">
                                <circle cx="56" cy="56" r="46" fill="none" stroke="#1e293b" strokeWidth="9" />
                                <circle cx="56" cy="56" r="46" fill="none" stroke={masterColor} strokeWidth="9" strokeLinecap="round"
                                    strokeDasharray={`${2 * Math.PI * 46}`}
                                    strokeDashoffset={`${2 * Math.PI * 46 * (1 - scoreMaster / 100)}`} />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-3xl font-black" style={{ color: masterColor }}>{scoreMaster}</span>
                                <span className="text-white text-xs">/100</span>
                            </div>
                        </div>
                        <div>
                            <p className="text-xs text-white uppercase tracking-widest mb-1">Score Master</p>
                            <h2 className="text-2xl font-black" style={{ color: masterColor }}>{masterLabel}</h2>
                            <p className="text-white text-sm mt-1 max-w-xs">
                                Análise consolidada de {areas.length} dimensões · {totalDocs} documentos
                            </p>
                        </div>
                    </div>

                    {/* Mini scores */}
                    <div className="flex-1 grid grid-cols-5 gap-2">
                        {areas.map(a => (
                            <div key={a.label} className={`bg-slate-900/60 rounded-xl p-3 text-center border ${a.accent}`}>
                                <div className="text-xl mb-1">{a.icon}</div>
                                <div className={`text-xl font-black ${a.textColor}`}>{a.score}</div>
                                <div className="text-white text-xs mt-0.5 leading-tight">{a.label}</div>
                                <div className="mt-2 h-1 bg-slate-700 rounded-full">
                                    <div className={`h-1 rounded-full ${a.color}`} style={{ width: `${a.score}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Decisão pill */}
                    <div className={`flex-shrink-0 px-5 py-3 rounded-2xl border-2 text-center shadow-lg ${decConfig.bg} ${decConfig.glow}`}>
                        <p className="text-xs text-white mb-1">Decisão</p>
                        <p className={`text-lg font-black ${decConfig.color}`}>{decConfig.emoji}</p>
                        <p className={`text-sm font-bold ${decConfig.color}`}>{decisao || autoDecisao}</p>
                    </div>

                    {isEditing && (
                        <div className="flex gap-2 flex-shrink-0">
                            <button onClick={onCancel} className="px-3 py-2 bg-slate-700 text-white rounded-lg text-xs hover:bg-slate-600">Cancelar</button>
                            <button onClick={save} className="px-3 py-2 bg-purple-600 text-white rounded-lg text-xs hover:bg-purple-500">Salvar</button>
                        </div>
                    )}
                </div>

                {/* Progress bar */}
                <div className="mt-5 w-full bg-slate-800 rounded-full h-2.5">
                    <div className={`h-2.5 rounded-full transition-all duration-700 ${masterBar}`} style={{ width: `${scoreMaster}%` }} />
                </div>
            </div>

            {/* ═══ KPIs DO LOTE ════════════════════════════════════════════════ */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {[
                    { label: 'Área do Lote', value: area > 0 ? `${area.toLocaleString('pt-BR')} m²` : '—', color: 'text-white' },
                    { label: 'Valor à Vista', value: valorAVista > 0 ? fmtBRL(valorAVista) : '—', color: 'text-emerald-400' },
                    { label: 'R$/m² Pedido', value: m2Pedido > 0 ? fmtBRL(m2Pedido) : '—', color: 'text-blue-400' },
                    { label: 'Área Máx. Construída', value: areaMax > 0 ? `${areaMax.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} m²` : '—', color: 'text-amber-400' },
                    { label: 'Documentos', value: totalDocs > 0 ? `${totalDocs} docs` : '—', color: 'text-purple-400' },
                    { label: 'Status', value: lote.status || '—', color: 'text-white' },
                ].map(item => (
                    <div key={item.label} className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60 text-center">
                        <p className={`text-lg font-black ${item.color}`}>{item.value}</p>
                        <p className="text-xs text-white mt-0.5">{item.label}</p>
                    </div>
                ))}
            </div>

            {/* ═══ RADAR + SCORES DETALHADOS ══════════════════════════════════ */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Radar */}
                <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-5 flex flex-col items-center">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wide mb-4 self-start">Análise Radar</h3>
                    <RadarChart
                        scores={areas.map(a => a.score)}
                        labels={['Doc.\n', 'Jurídico\n', 'Eng.\n', 'Arq.\n', 'Mercado\n']}
                        colors={['#10b981', '#8b5cf6', '#3b82f6', '#6366f1', '#ec4899']}
                    />
                    <div className="mt-3 flex flex-wrap gap-2 justify-center">
                        {areas.map(a => (
                            <span key={a.label} className={`text-xs px-2 py-0.5 rounded-full border ${a.accent} ${a.textColor} bg-slate-900/50`}>
                                {a.icon} {a.label}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Scores detalhados */}
                <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-5">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wide mb-5">Desempenho por Dimensão</h3>
                    <div className="space-y-4">
                        {areas.map(a => {
                            const status = a.score >= 80 ? 'Excelente' : a.score >= 60 ? 'Adequado' : a.score >= 40 ? 'Atenção' : 'Crítico';
                            const statusColor = a.score >= 80 ? 'text-green-400' : a.score >= 60 ? 'text-yellow-400' : a.score >= 40 ? 'text-orange-400' : 'text-red-400';
                            return (
                                <div key={a.label}>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <div className="flex items-center gap-2">
                                            <span className="text-base">{a.icon}</span>
                                            <span className="text-sm font-semibold text-white">{a.label}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={`text-xs font-bold ${statusColor}`}>{status}</span>
                                            <span className={`text-sm font-black ${a.textColor}`}>{a.score}/100</span>
                                        </div>
                                    </div>
                                    <Bar score={a.score} color={a.color} />
                                </div>
                            );
                        })}
                        <div className="pt-3 border-t border-slate-700">
                            <div className="flex items-center justify-between mb-1.5">
                                <span className="text-sm font-black text-white">SCORE MASTER</span>
                                <span className="text-sm font-black" style={{ color: masterColor }}>{scoreMaster}/100</span>
                            </div>
                            <Bar score={scoreMaster} color={masterBar} />
                        </div>
                    </div>
                </div>
            </div>

            {/* ═══ PENDÊNCIAS CONSOLIDADAS ═════════════════════════════════════ */}
            <div>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <ExclamationTriangleIcon className="w-5 h-5 text-orange-400" />
                    Pendências Consolidadas
                    <span className="text-xs font-normal text-white ml-1">({pendencias.length} total)</span>
                </h3>

                <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-center">
                        <p className="text-2xl font-black text-red-400">{criticos.length}</p>
                        <p className="text-xs text-red-300 mt-0.5 font-medium">Críticos</p>
                    </div>
                    <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-3 text-center">
                        <p className="text-2xl font-black text-orange-400">{atencao.length}</p>
                        <p className="text-xs text-orange-300 mt-0.5 font-medium">Atenção</p>
                    </div>
                    <div className="bg-slate-700/50 border border-slate-600 rounded-xl p-3 text-center">
                        <p className="text-2xl font-black text-white">{info.length}</p>
                        <p className="text-xs text-white mt-0.5 font-medium">Informativos</p>
                    </div>
                </div>

                {pendencias.length > 0 ? (
                    <div className="space-y-2">
                        {[...criticos, ...atencao, ...info].map((p, i) => {
                            const area = areas.find(a => a.label.includes(p.area) || p.area.includes(a.label));
                            return (
                                <div key={i} className={`flex items-start gap-3 p-3 rounded-xl border ${p.nivel === 'critico' ? 'bg-red-500/10 border-red-500/20' : p.nivel === 'atencao' ? 'bg-orange-500/10 border-orange-500/20' : 'bg-slate-700/30 border-slate-600'}`}>
                                    <span className={`flex-shrink-0 text-sm font-black mt-0.5 ${p.nivel === 'critico' ? 'text-red-400' : p.nivel === 'atencao' ? 'text-orange-400' : 'text-white'}`}>
                                        {p.nivel === 'critico' ? '✗' : p.nivel === 'atencao' ? '!' : '·'}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                        <p className={`text-sm ${p.nivel === 'critico' ? 'text-red-300' : p.nivel === 'atencao' ? 'text-orange-300' : 'text-white'}`}>{p.texto}</p>
                                    </div>
                                    <span className={`flex-shrink-0 text-xs px-2 py-0.5 rounded-full border ${area?.accent || 'border-slate-600'} ${area?.textColor || 'text-white'} bg-slate-900/50`}>
                                        {area?.icon} {p.area}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="p-5 bg-green-500/10 border border-green-500/20 rounded-xl text-center">
                        <p className="text-green-400 font-bold">✅ Nenhuma pendência crítica identificada</p>
                    </div>
                )}
            </div>

            {/* ═══ SWOT CONSOLIDADO ════════════════════════════════════════════ */}
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <StarIcon className="w-5 h-5 text-yellow-400" />
                        SWOT Consolidado
                    </h3>
                    {!isEditing && onStartEdit && (
                        <button onClick={onStartEdit} className="flex items-center gap-1 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-lg transition-all">
                            <PencilIcon className="w-3 h-3" /> Editar
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Pontos Fortes */}
                    <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-5">
                        <h4 className="text-sm font-bold text-green-400 mb-3 flex items-center gap-2">
                            <CheckBadgeIcon className="w-4 h-4" /> Pontos Fortes
                        </h4>
                        <ul className="space-y-1.5">
                            {uniqueFortes.map((item, i) => (
                                <li key={i} className="flex items-start gap-2">
                                    {isEditing && (lote.pontosFortes || []).includes(item) ? (
                                        <div className="flex-1 flex gap-1">
                                            <input value={item} onChange={e => listChange('pontosFortes', i, e.target.value)} className="flex-1 bg-slate-700 border border-slate-600 rounded px-2 py-1 text-xs text-white" />
                                            <button onClick={() => removeItem('pontosFortes', i)} className="text-red-400 hover:text-red-300 px-1">×</button>
                                        </div>
                                    ) : (
                                        <>
                                            <span className="text-green-500 mt-0.5 flex-shrink-0">·</span>
                                            <span className="text-sm text-green-200">{item}</span>
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                        {isEditing && <button onClick={() => addItem('pontosFortes')} className="mt-3 text-xs text-green-400 hover:text-green-300">+ Adicionar</button>}
                    </div>

                    {/* Pontos Fracos */}
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-5">
                        <h4 className="text-sm font-bold text-red-400 mb-3 flex items-center gap-2">
                            <ExclamationTriangleIcon className="w-4 h-4" /> Pontos Críticos
                        </h4>
                        <ul className="space-y-1.5">
                            {uniqueFracos.map((item, i) => (
                                <li key={i} className="flex items-start gap-2">
                                    {isEditing && (lote.pontosCriticos || []).includes(item) ? (
                                        <div className="flex-1 flex gap-1">
                                            <input value={item} onChange={e => listChange('pontosCriticos', i, e.target.value)} className="flex-1 bg-slate-700 border border-slate-600 rounded px-2 py-1 text-xs text-white" />
                                            <button onClick={() => removeItem('pontosCriticos', i)} className="text-red-400 hover:text-red-300 px-1">×</button>
                                        </div>
                                    ) : (
                                        <>
                                            <span className="text-red-500 mt-0.5 flex-shrink-0">·</span>
                                            <span className="text-sm text-red-200">{item}</span>
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                        {isEditing && <button onClick={() => addItem('pontosCriticos')} className="mt-3 text-xs text-red-400 hover:text-red-300">+ Adicionar</button>}
                    </div>

                    {/* Pontos Estratégicos */}
                    <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-5 md:col-span-2">
                        <h4 className="text-sm font-bold text-yellow-400 mb-3 flex items-center gap-2">
                            <StarIcon className="w-4 h-4" /> Pontos Estratégicos / Oportunidades
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                            {(editData.pontosEstrategicos || []).map((item, i) => (
                                <div key={i} className="flex items-start gap-2">
                                    {isEditing ? (
                                        <div className="flex-1 flex gap-1">
                                            <input value={item} onChange={e => listChange('pontosEstrategicos', i, e.target.value)} className="flex-1 bg-slate-700 border border-slate-600 rounded px-2 py-1 text-xs text-white" />
                                            <button onClick={() => removeItem('pontosEstrategicos', i)} className="text-red-400 hover:text-red-300 px-1">×</button>
                                        </div>
                                    ) : (
                                        <>
                                            <span className="text-yellow-500 mt-0.5 flex-shrink-0">★</span>
                                            <span className="text-sm text-yellow-200">{item}</span>
                                        </>
                                    )}
                                </div>
                            ))}
                            {(editData.pontosEstrategicos || []).length === 0 && !isEditing && (
                                <p className="text-white text-sm italic col-span-2">Nenhum ponto estratégico registrado. Clique em "Editar" para adicionar.</p>
                            )}
                        </div>
                        {isEditing && <button onClick={() => addItem('pontosEstrategicos')} className="mt-3 text-xs text-yellow-400 hover:text-yellow-300">+ Adicionar ponto estratégico</button>}
                    </div>
                </div>
            </div>

            {/* ═══ HORIZONTE ESTRATÉGICO ══════════════════════════════════════ */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-5">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wide mb-3 flex items-center gap-2">
                        <LightBulbIcon className="w-4 h-4 text-yellow-400" /> Horizonte Estratégico
                    </h3>
                    {isEditing ? (
                        <textarea value={editData.horizonteEstrategico || ''} onChange={e => set('horizonteEstrategico', e.target.value)}
                            placeholder="Expectativa de ciclo, prazo de desenvolvimento, estratégia de saída..."
                            rows={4} className={inputCls + ' resize-none'} />
                    ) : (
                        <p className="text-sm text-white leading-relaxed">{editData.horizonteEstrategico || <span className="text-slate-100 italic">Não definido. Clique em Editar para preencher.</span>}</p>
                    )}
                </div>

                <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-5">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wide mb-3">Indicadores-Chave</h3>
                    <div className="space-y-2">
                        {[
                            { label: 'Tipo de Terreno', value: lote.tipoTerreno || '—' },
                            { label: 'Tipologia Projetada', value: lote.tipologiaProjeto || '—' },
                            { label: 'CA', value: lote.coeficienteAproveitamento ? `${lote.coeficienteAproveitamento}×` : '—' },
                            { label: 'Gabarito', value: lote.limitePavimentos ? `${lote.limitePavimentos} pav.` : '—' },
                            { label: 'Financiamento', value: lote.tipoFinanciamentoPredominante || '—' },
                            { label: 'VGV Estimado', value: lote.vgvEstimado ? fmtBRL(lote.vgvEstimado) : '—' },
                        ].map(item => (
                            <div key={item.label} className="flex justify-between items-center py-1 border-b border-slate-700/50">
                                <span className="text-xs text-white">{item.label}</span>
                                <span className="text-xs font-semibold text-white">{item.value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ═══ DECISÃO FINAL ════════════════════════════════════════════════ */}
            <div className={`rounded-2xl border-4 p-8 text-center ${decConfig.bg} shadow-xl ${decConfig.glow}`}>
                <p className="text-xs text-white uppercase tracking-widest mb-3">Decisão Final Estratégica</p>

                {isEditing ? (
                    <div className="max-w-xs mx-auto mb-5">
                        <select value={editData.decisaoFinal || ''} onChange={e => set('decisaoFinal', e.target.value as any)} className={inputCls + ' text-center text-lg font-bold'}>
                            <option value="">Auto (baseado no score)</option>
                            <option value="GO">✅ GO — AVANÇAR</option>
                            <option value="GO CONDICIONAL">⚠️ GO CONDICIONAL</option>
                            <option value="NO GO">❌ NO GO — ABORTAR</option>
                        </select>
                    </div>
                ) : (
                    <div className="mb-4">
                        <div className={`text-5xl font-black mb-1 ${decConfig.color}`}>{decConfig.emoji} {decConfig.label}</div>
                        <p className="text-xs text-white">{decisao ? 'Decisão registrada manualmente' : `Auto-gerado · Score Master ${scoreMaster}/100`}</p>
                    </div>
                )}

                {isEditing ? (
                    <textarea value={editData.justificativaDecisao || ''} onChange={e => set('justificativaDecisao', e.target.value)}
                        placeholder="Justificativa da decisão, condicionantes, próximos passos..."
                        rows={3} className={inputCls + ' resize-none max-w-2xl mx-auto'} />
                ) : (
                    <p className={`text-lg max-w-2xl mx-auto leading-relaxed ${decConfig.color} opacity-90`}>
                        {editData.justificativaDecisao || (
                            scoreMaster >= 75 ? 'Score consolidado indica viabilidade. Documentação, jurídico e mercado alinhados para aquisição.'
                                : scoreMaster >= 50 ? 'Viabilidade condicional. Resolver pendências críticas antes de avançar na negociação.'
                                    : 'Score abaixo do mínimo operacional. Revisar premissas ou negociar forte redução de preço.'
                        )}
                    </p>
                )}

                <div className="mt-6 flex gap-3 justify-center flex-wrap">
                    <button onClick={() => window.print()}
                        className="px-6 py-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold transition-colors text-sm flex items-center gap-2">
                        <DocumentTextIcon className="w-4 h-4" /> Imprimir / PDF
                    </button>
                    {!isEditing && onStartEdit && (
                        <button onClick={onStartEdit}
                            className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition-colors text-sm flex items-center gap-2">
                            <PencilIcon className="w-4 h-4" /> Editar Análise
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default GeneralAnalysisTab;
