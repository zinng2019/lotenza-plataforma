import React, { useState } from 'react';
import { Lote, DocUpload } from '../types';
import { DocumentTextIcon, CheckBadgeIcon, DownloadIcon, ExclamationTriangleIcon } from './ui/Icons';
import AIAnalysisModal from './AIAnalysisModal';

interface DueDiligenceTabProps {
    lote: Lote;
    isEditing?: boolean;
    onSave?: (updatedLote: Partial<Lote>) => void;
    onCancel?: () => void;
    onStartEdit?: () => void;
    showScoring?: boolean;
}

// ─── Score (mesma lógica da DocumentacaoTab) ─────────────────────────────────

interface ScoreData {
    juridico: number; urbano: number; licencas: number; condominio: number; topografia: number; total: number;
    statusLabel: string; statusColor: string; statusBg: string; statusEmoji: string; barColor: string;
}

function computeScore(lote: Lote): ScoreData {
    const j = lote.docJuridicos || [];
    const u = lote.docUrbanos || [];
    const l = lote.docLicencas || [];
    const c = lote.docCondominio || [];
    const t = lote.docTopografia || [];

    let juridico = 0;
    if (j.length >= 1) juridico += 10;
    if (lote.numeroMatricula) juridico += 5;
    if (lote.tipoDocumento) juridico += 4;
    if (lote.cartorioComarca) juridico += 3;
    if (lote.obsJuridicas) juridico += 3;

    let urbano = 0;
    if (u.length >= 1) urbano += 15;
    if (lote.tipoConstrucaoPermitida) urbano += 5;
    if (lote.regrasConstrucao) urbano += 5;
    if (lote.limitePavimentos) urbano += 3;
    if (lote.taxaOcupacao) urbano += 2;

    let licencas = 0;
    if (l.length >= 1) licencas += 15;
    if (lote.alvaraConstrucao) licencas += 4;
    if (lote.orgaoEmissorAlvara) licencas += 3;
    if (lote.dataEmissaoAlvara) licencas += 3;

    let condominio = 0;
    if (c.length >= 1) condominio += 5;
    if (lote.convencaoCondominial) condominio += 3;
    if (lote.regimentoInterno) condominio += 2;

    let topografia = 0;
    if (t.length >= 1) topografia += 5;
    if (lote.levantamentoTopografico) topografia += 3;
    if (lote.nomeTopografo) topografia += 2;

    const total = Math.min(100, juridico + urbano + licencas + condominio + topografia);

    let statusLabel = '', statusColor = '', statusBg = '', statusEmoji = '', barColor = '';
    if (total <= 30) {
        statusLabel = 'Crítico'; statusColor = 'text-red-400'; statusBg = 'bg-red-500/10 border-red-500/40';
        statusEmoji = '🔴'; barColor = 'bg-red-500';
    } else if (total <= 60) {
        statusLabel = 'Atenção'; statusColor = 'text-orange-400'; statusBg = 'bg-orange-500/10 border-orange-500/40';
        statusEmoji = '🟠'; barColor = 'bg-orange-500';
    } else if (total <= 85) {
        statusLabel = 'Parcialmente Regular'; statusColor = 'text-yellow-400'; statusBg = 'bg-yellow-500/10 border-yellow-500/40';
        statusEmoji = '🟡'; barColor = 'bg-yellow-400';
    } else {
        statusLabel = 'Completo / Seguro para Análise'; statusColor = 'text-green-400'; statusBg = 'bg-green-500/10 border-green-500/40';
        statusEmoji = '🟢'; barColor = 'bg-green-500';
    }

    return { juridico, urbano, licencas, condominio, topografia, total, statusLabel, statusColor, statusBg, statusEmoji, barColor };
}

// ─── Risco por dimensão ───────────────────────────────────────────────────────

type RiskLevel = 'Baixo' | 'Médio' | 'Alto' | 'Crítico';

function getRiskColor(level: RiskLevel) {
    if (level === 'Baixo') return { text: 'text-green-400', bg: 'bg-green-500/10 border-green-500/30', dot: 'bg-green-400' };
    if (level === 'Médio') return { text: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/30', dot: 'bg-yellow-400' };
    if (level === 'Alto') return { text: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/30', dot: 'bg-orange-400' };
    return { text: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30', dot: 'bg-red-400' };
}

function computeRisks(lote: Lote): { juridico: RiskLevel; urbano: RiskLevel; ambiental: RiskLevel; tecnico: RiskLevel } {
    const j = lote.docJuridicos || [];
    const u = lote.docUrbanos || [];
    const l = lote.docLicencas || [];
    const t = lote.docTopografia || [];

    // Jurídico
    const juridicoPts = (j.length >= 1 ? 2 : 0) + (lote.numeroMatricula ? 1 : 0) + (lote.cadeiaDominialRegular ? 2 : 0)
        + (lote.onusOuGravames ? -2 : 1) + (lote.existePenhoraOuRestricaoJudicial ? -2 : 1) + (lote.certidoesNegativasOk ? 1 : 0);
    const juridico: RiskLevel = juridicoPts >= 6 ? 'Baixo' : juridicoPts >= 3 ? 'Médio' : juridicoPts >= 0 ? 'Alto' : 'Crítico';

    // Urbano
    const urbanoPts = (u.length >= 1 ? 2 : 0) + (lote.tipoConstrucaoPermitida ? 2 : 0) + (lote.regrasConstrucao ? 1 : 0)
        + (lote.restricoesMunicipais ? -1 : 1);
    const urbano: RiskLevel = urbanoPts >= 5 ? 'Baixo' : urbanoPts >= 3 ? 'Médio' : urbanoPts >= 1 ? 'Alto' : 'Crítico';

    // Ambiental
    const ambientalPts = (l.length >= 1 ? 3 : 0) + (lote.licenciamentoRegular ? 2 : 0) + (lote.loteEmAreaProtecao ? -2 : 1)
        + (!lote.necessitaLicencaAmbiental ? 1 : 0);
    const ambiental: RiskLevel = ambientalPts >= 5 ? 'Baixo' : ambientalPts >= 3 ? 'Médio' : ambientalPts >= 1 ? 'Alto' : 'Crítico';

    // Técnico
    const tecnicoPts = (t.length >= 1 ? 2 : 0) + (lote.levantamentoTopografico ? 2 : 0) + (lote.curvasNivel ? 1 : 0)
        + (lote.analiseSolo ? 1 : 0) + (lote.drenagemAdequada ? 1 : 0);
    const tecnico: RiskLevel = tecnicoPts >= 5 ? 'Baixo' : tecnicoPts >= 3 ? 'Médio' : tecnicoPts >= 1 ? 'Alto' : 'Crítico';

    return { juridico, urbano, ambiental, tecnico };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const CheckItem: React.FC<{ label: string; ok: boolean; warn?: boolean; sublabel?: string }> = ({ label, ok, warn, sublabel }) => (
    <div className="flex items-start gap-3 p-3 bg-slate-800/40 rounded-lg border border-slate-700/50">
        <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold mt-0.5
            ${ok ? 'bg-green-500/20 text-green-400' : warn ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'}`}>
            {ok ? '✓' : warn ? '!' : '✗'}
        </span>
        <div>
            <p className={`text-sm font-medium ${ok ? 'text-white' : warn ? 'text-yellow-200' : 'text-white'}`}>{label}</p>
            {sublabel && <p className="text-xs text-white mt-0.5">{sublabel}</p>}
        </div>
    </div>
);

const DocCategoryRow: React.FC<{ label: string; emoji: string; docs: DocUpload[]; color: string }> = ({ label, emoji, docs, color }) => (
    <div className="border border-slate-700 rounded-xl overflow-hidden">
        <div className={`flex items-center justify-between px-4 py-3 bg-slate-800/70`}>
            <div className="flex items-center gap-2">
                <span>{emoji}</span>
                <span className="text-sm font-semibold text-white">{label}</span>
            </div>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${docs.length > 0 ? `${color} bg-slate-700` : 'text-white bg-slate-700/50'}`}>
                {docs.length} doc{docs.length !== 1 ? 's' : ''}
            </span>
        </div>
        {docs.length > 0 && (
            <div className="divide-y divide-slate-700/50">
                {docs.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between px-4 py-2.5 bg-slate-900/30 hover:bg-slate-700/20 transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                            <span className="text-base flex-shrink-0">
                                {doc.fileType?.includes('pdf') ? '📄' : doc.fileType?.includes('image') ? '🖼️' : doc.fileType?.includes('zip') ? '🗜️' : '📁'}
                            </span>
                            <div className="min-w-0">
                                <p className="text-sm text-slate-200 truncate">{doc.name}</p>
                                <p className="text-xs text-white">{new Date(doc.uploadedAt).toLocaleDateString('pt-BR')}</p>
                            </div>
                        </div>
                        {doc.url && (
                            <a href={doc.url} target="_blank" rel="noopener noreferrer"
                                className="flex-shrink-0 p-1.5 text-white hover:text-emerald-400 transition-colors rounded-lg hover:bg-emerald-400/10" title="Baixar">
                                <DownloadIcon />
                            </a>
                        )}
                    </div>
                ))}
            </div>
        )}
        {docs.length === 0 && (
            <div className="px-4 py-3 bg-slate-900/20">
                <p className="text-xs text-slate-100 italic">Nenhum documento anexado — acesse a tab Documentação para fazer upload</p>
            </div>
        )}
    </div>
);

const BooleanBadge: React.FC<{ value?: boolean }> = ({ value }) => (
    <span className={`px-3 py-1 inline-flex text-sm font-semibold rounded-full ${value ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
        {value ? 'Sim' : 'Não'}
    </span>
);

// ─── Main component ───────────────────────────────────────────────────────────

const DueDiligenceTab: React.FC<DueDiligenceTabProps> = ({ lote, isEditing = false, onSave, onCancel, onStartEdit, showScoring = false }) => {
    const [editData, setEditData] = useState<Partial<Lote>>(lote);
    const [isAIModalOpen, setIsAIModalOpen] = useState(false);

    React.useEffect(() => { setEditData(lote); }, [lote]);

    const handleChange = (name: string, value: any) => setEditData(prev => ({ ...prev, [name]: value }));
    const handleSave = () => onSave && onSave(editData);

    const score = computeScore(lote);
    const risks = computeRisks(lote);
    const tipoTerreno = lote.tipoTerreno || 'Urbano';

    const docsJ = lote.docJuridicos || [];
    const docsU = lote.docUrbanos || [];
    const docsL = lote.docLicencas || [];
    const docsC = lote.docCondominio || [];
    const docsT = lote.docTopografia || [];
    const totalDocs = docsJ.length + docsU.length + docsL.length + docsC.length + docsT.length;

    const lastUpdate = [...docsJ, ...docsU, ...docsL, ...docsC, ...docsT]
        .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0];

    const decisaoColors: Record<string, string> = {
        'GO': 'bg-green-600 hover:bg-green-500 border-green-500',
        'GO CONDICIONAL': 'bg-yellow-600 hover:bg-yellow-500 border-yellow-500',
        'NO GO': 'bg-red-700 hover:bg-red-600 border-red-500',
    };

    return (
        <>
            <div className="space-y-8">

                {/* ═══ CABEÇALHO EXECUTIVO ════════════════════════════════════ */}
                {showScoring && (
                  <div className={`rounded-2xl border-2 p-6 ${score.statusBg}`}>
                      <div className="flex flex-col md:flex-row md:items-center gap-6">

                          {/* Score circle */}
                          <div className="flex items-center gap-5 flex-shrink-0">
                              <div className="relative w-24 h-24">
                                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                                      <circle cx="48" cy="48" r="40" fill="none" stroke="#1e293b" strokeWidth="8" />
                                      <circle cx="48" cy="48" r="40" fill="none"
                                          stroke={score.total > 85 ? '#4ade80' : score.total > 60 ? '#facc15' : score.total > 30 ? '#fb923c' : '#f87171'}
                                          strokeWidth="8" strokeLinecap="round"
                                          strokeDasharray={`${2 * Math.PI * 40}`}
                                          strokeDashoffset={`${2 * Math.PI * 40 * (1 - score.total / 100)}`} />
                                  </svg>
                                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                                      <span className={`text-2xl font-black ${score.statusColor}`}>{score.total}</span>
                                      <span className="text-white text-xs">/100</span>
                                  </div>
                              </div>
                              <div>
                                  <div className="text-xs text-white uppercase tracking-widest mb-1">Score Due Diligence</div>
                                  <div className={`text-xl font-bold ${score.statusColor}`}>{score.statusEmoji} {score.statusLabel}</div>
                                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-white">
                                      <span>📁 {totalDocs} documento{totalDocs !== 1 ? 's' : ''}</span>
                                      <span>🏠 {tipoTerreno}</span>
                                      {lastUpdate && <span>🕐 Última atualização: {new Date(lastUpdate.uploadedAt).toLocaleDateString('pt-BR')}</span>}
                                  </div>
                              </div>
                          </div>

                          {/* Mini scores */}
                          <div className="flex-1 grid grid-cols-5 gap-2">
                              {[
                                  { label: 'Jurídica', pts: score.juridico, max: 25, docs: docsJ.length, c: 'text-emerald-400' },
                                  { label: 'Urbana', pts: score.urbano, max: 30, docs: docsU.length, c: 'text-blue-400' },
                                  { label: 'Licenças', pts: score.licencas, max: 25, docs: docsL.length, c: 'text-purple-400' },
                                  { label: 'Condomínio', pts: score.condominio, max: 10, docs: docsC.length, c: 'text-amber-400' },
                                  { label: 'Topografia', pts: score.topografia, max: 10, docs: docsT.length, c: 'text-cyan-400' },
                              ].map(item => (
                                  <div key={item.label} className="bg-slate-900/50 rounded-xl p-3 text-center">
                                      <div className={`text-lg font-black ${item.c}`}>{item.pts}<span className="text-slate-100 text-xs font-normal">/{item.max}</span></div>
                                      <div className="text-white text-xs mt-0.5 leading-tight">{item.label}</div>
                                      <div className="mt-2 h-1 bg-slate-700 rounded-full">
                                          <div className={`h-1 rounded-full ${item.pts === item.max ? 'bg-green-400' : item.pts > item.max / 2 ? 'bg-yellow-400' : 'bg-red-400'}`}
                                              style={{ width: `${(item.pts / item.max) * 100}%` }} />
                                      </div>
                                      <div className="text-slate-100 text-xs mt-1">{item.docs} doc{item.docs !== 1 ? 's' : ''}</div>
                                  </div>
                              ))}
                          </div>

                          {/* Save/cancel */}
                          {isEditing && (
                              <div className="flex gap-2 flex-shrink-0">
                                  <button onClick={onCancel} className="px-3 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 text-xs">Cancelar</button>
                                  <button onClick={handleSave} className="px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 text-xs">Salvar</button>
                              </div>
                          )}
                      </div>

                      {/* Progress bar */}
                      <div className="mt-4 w-full bg-slate-800 rounded-full h-2">
                          <div className={`h-2 rounded-full transition-all duration-700 ${score.barColor}`} style={{ width: `${score.total}%` }} />
                      </div>
                  </div>
                )}

                {/* ═══ CHECKLIST RÁPIDO ═══════════════════════════════════════ */}
                <div>
                    <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
                        <CheckBadgeIcon className="w-5 h-5 text-emerald-400" />
                        Checklist de Due Diligence
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        <CheckItem label="Matrícula cadastrada" ok={!!lote.numeroMatricula} sublabel={lote.numeroMatricula || 'Número não informado'} />
                        <CheckItem label="Documentos jurídicos anexados" ok={docsJ.length > 0} sublabel={`${docsJ.length} arquivo${docsJ.length !== 1 ? 's' : ''} na Documentação`} />
                        <CheckItem label="Cadeia dominial regular" ok={!!lote.cadeiaDominialRegular} warn={lote.cadeiaDominialRegular === undefined} sublabel={lote.cadeiaDominialRegular ? 'Confirmado' : 'Não verificado'} />
                        <CheckItem label="Sem ônus ou gravames" ok={lote.onusOuGravames === false} warn={lote.onusOuGravames === undefined} sublabel={lote.onusOuGravames ? 'ATENÇÃO: ônus identificado' : lote.onusOuGravames === false ? 'Sem ônus' : 'Não verificado'} />
                        <CheckItem label="Sem penhora ou restrição judicial" ok={lote.existePenhoraOuRestricaoJudicial === false} warn={lote.existePenhoraOuRestricaoJudicial === undefined} />
                        <CheckItem label="Certidões negativas" ok={!!lote.certidoesNegativasOk} warn={lote.certidoesNegativasOk === undefined} />
                        <CheckItem label="Documentação urbana anexada" ok={docsU.length > 0} sublabel={`${docsU.length} arquivo${docsU.length !== 1 ? 's' : ''} anexado${docsU.length !== 1 ? 's' : ''}`} />
                        <CheckItem label="Uso do solo informado" ok={!!lote.tipoConstrucaoPermitida} sublabel={lote.tipoConstrucaoPermitida || 'Não informado'} />
                        <CheckItem label="Licenças e alvarás anexados" ok={docsL.length > 0} sublabel={`${docsL.length} arquivo${docsL.length !== 1 ? 's' : ''} anexado${docsL.length !== 1 ? 's' : ''}`} />
                        <CheckItem label="Licenciamento regular" ok={!!lote.licenciamentoRegular} warn={lote.licenciamentoRegular === undefined} />
                        <CheckItem label="Levantamento topográfico" ok={!!lote.levantamentoTopografico || docsT.length > 0} sublabel={docsT.length > 0 ? `${docsT.length} arquivo técnico` : lote.levantamentoTopografico ? 'Realizado' : 'Não realizado'} />
                        <CheckItem label="Arquivos técnicos anexados" ok={docsT.length > 0} sublabel={`${docsT.length} arquivo${docsT.length !== 1 ? 's' : ''} técnico${docsT.length !== 1 ? 's' : ''}`} />
                    </div>
                </div>

                {/* ═══ MATRIZ DE RISCOS ═══════════════════════════════════════ */}
                <div>
                    <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
                        <ExclamationTriangleIcon className="w-5 h-5 text-orange-400" />
                        Matriz de Riscos
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {([
                            { label: 'Risco Jurídico', level: risks.juridico, icon: '⚖️', desc: 'Matrícula, dominial, certidões, ônus' },
                            { label: 'Risco Urbano', level: risks.urbano, icon: '🏙️', desc: 'Zoneamento, uso do solo, restrições municipais' },
                            { label: 'Risco Ambiental', level: risks.ambiental, icon: '🌿', desc: 'Licenças, área de proteção, regularidade' },
                            { label: 'Risco Técnico', level: risks.tecnico, icon: '📐', desc: 'Topografia, sondagem, drenagem' },
                        ] as Array<{ label: string; level: RiskLevel; icon: string; desc: string }>).map(item => {
                            const colors = getRiskColor(item.level);
                            return (
                                <div key={item.label} className={`rounded-xl border p-4 ${colors.bg}`}>
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-xl">{item.icon}</span>
                                        <div className={`w-2 h-2 rounded-full ${colors.dot}`} />
                                    </div>
                                    <div className="text-xs text-white mb-1">{item.label}</div>
                                    <div className={`text-lg font-bold ${colors.text}`}>{item.level}</div>
                                    <p className="text-xs text-slate-100 mt-2 leading-relaxed">{item.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* ═══ INVENTÁRIO DE DOCUMENTOS ═══════════════════════════════ */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                            <DocumentTextIcon className="w-5 h-5 text-blue-400" />
                            Inventário de Documentos
                            <span className="text-xs font-normal text-white ml-1">({totalDocs} total)</span>
                        </h3>
                        <span className="text-xs text-white">Para adicionar documentos, acesse a tab <span className="text-emerald-400">Documentação</span></span>
                    </div>
                    <div className="space-y-3">
                        <DocCategoryRow label="Documentação Jurídica" emoji="📋" docs={docsJ} color="text-emerald-400" />
                        <DocCategoryRow label="Documentação Urbana" emoji="🏙️" docs={docsU} color="text-blue-400" />
                        <DocCategoryRow label="Licenças e Alvarás" emoji="📜" docs={docsL} color="text-purple-400" />
                        <DocCategoryRow label="Condomínio" emoji="🏢" docs={docsC} color="text-amber-400" />
                        <DocCategoryRow label="Topografia e Base Técnica" emoji="📐" docs={docsT} color="text-cyan-400" />
                    </div>
                </div>

                {/* ═══ ANÁLISE JURÍDICA (editável) ════════════════════════════ */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                            <CheckBadgeIcon className="w-5 h-5 text-emerald-400" />
                            Análise Jurídica
                        </h3>
                        {!isEditing && onStartEdit && (
                            <button onClick={onStartEdit} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all">
                                ✏️ Editar Análise
                            </button>
                        )}
                    </div>
                    <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Cadeia dominial */}
                        <div>
                            <p className="text-xs text-white mb-1.5 font-medium">Cadeia dominial regular?</p>
                            {isEditing ? (
                                <select value={editData.cadeiaDominialRegular === true ? 'true' : editData.cadeiaDominialRegular === false ? 'false' : ''}
                                    onChange={(e) => handleChange('cadeiaDominialRegular', e.target.value === 'true' ? true : e.target.value === 'false' ? false : undefined)}
                                    className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm">
                                    <option value="">Selecione...</option>
                                    <option value="true">Sim</option>
                                    <option value="false">Não</option>
                                </select>
                            ) : <BooleanBadge value={editData.cadeiaDominialRegular} />}
                        </div>

                        {/* Ônus ou gravames */}
                        <div>
                            <p className="text-xs text-white mb-1.5 font-medium">Ônus ou gravames?</p>
                            {isEditing ? (
                                <select value={editData.onusOuGravames === true ? 'true' : editData.onusOuGravames === false ? 'false' : ''}
                                    onChange={(e) => handleChange('onusOuGravames', e.target.value === 'true' ? true : e.target.value === 'false' ? false : undefined)}
                                    className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm">
                                    <option value="">Selecione...</option>
                                    <option value="true">Sim</option>
                                    <option value="false">Não</option>
                                </select>
                            ) : <BooleanBadge value={editData.onusOuGravames} />}
                        </div>

                        {/* Descrição ônus (condicional) */}
                        {(editData.onusOuGravames || isEditing) && editData.onusOuGravames && (
                            <div className="md:col-span-2">
                                <p className="text-xs text-white mb-1.5 font-medium">Descrição dos ônus/gravames</p>
                                {isEditing ? (
                                    <textarea value={editData.onusOuGravamesDesc || ''} onChange={(e) => handleChange('onusOuGravamesDesc', e.target.value)}
                                        rows={2} className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm resize-none" />
                                ) : <p className="text-sm text-orange-300 bg-orange-500/10 border border-orange-500/20 rounded-lg px-3 py-2">{editData.onusOuGravamesDesc || <span className="text-white">Não detalhado</span>}</p>}
                            </div>
                        )}

                        {/* Penhora */}
                        <div>
                            <p className="text-xs text-white mb-1.5 font-medium">Penhora ou restrição judicial?</p>
                            {isEditing ? (
                                <select value={editData.existePenhoraOuRestricaoJudicial === true ? 'true' : editData.existePenhoraOuRestricaoJudicial === false ? 'false' : ''}
                                    onChange={(e) => handleChange('existePenhoraOuRestricaoJudicial', e.target.value === 'true' ? true : e.target.value === 'false' ? false : undefined)}
                                    className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm">
                                    <option value="">Selecione...</option>
                                    <option value="true">Sim</option>
                                    <option value="false">Não</option>
                                </select>
                            ) : <BooleanBadge value={editData.existePenhoraOuRestricaoJudicial} />}
                        </div>

                        {/* Certidões negativas */}
                        <div>
                            <p className="text-xs text-white mb-1.5 font-medium">Certidões negativas ok?</p>
                            {isEditing ? (
                                <select value={editData.certidoesNegativasOk === true ? 'true' : editData.certidoesNegativasOk === false ? 'false' : ''}
                                    onChange={(e) => handleChange('certidoesNegativasOk', e.target.value === 'true' ? true : e.target.value === 'false' ? false : undefined)}
                                    className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm">
                                    <option value="">Selecione...</option>
                                    <option value="true">Sim</option>
                                    <option value="false">Não</option>
                                </select>
                            ) : <BooleanBadge value={editData.certidoesNegativasOk} />}
                        </div>

                        {/* Restrições municipais */}
                        <div>
                            <p className="text-xs text-white mb-1.5 font-medium">Restrições municipais?</p>
                            {isEditing ? (
                                <select value={editData.restricoesMunicipais === true ? 'true' : editData.restricoesMunicipais === false ? 'false' : ''}
                                    onChange={(e) => handleChange('restricoesMunicipais', e.target.value === 'true' ? true : e.target.value === 'false' ? false : undefined)}
                                    className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm">
                                    <option value="">Selecione...</option>
                                    <option value="true">Sim</option>
                                    <option value="false">Não</option>
                                </select>
                            ) : <BooleanBadge value={editData.restricoesMunicipais} />}
                        </div>

                        {/* Licenciamento regular */}
                        <div>
                            <p className="text-xs text-white mb-1.5 font-medium">Licenciamento regular?</p>
                            {isEditing ? (
                                <select value={editData.licenciamentoRegular === true ? 'true' : editData.licenciamentoRegular === false ? 'false' : ''}
                                    onChange={(e) => handleChange('licenciamentoRegular', e.target.value === 'true' ? true : e.target.value === 'false' ? false : undefined)}
                                    className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm">
                                    <option value="">Selecione...</option>
                                    <option value="true">Sim</option>
                                    <option value="false">Não</option>
                                </select>
                            ) : <BooleanBadge value={editData.licenciamentoRegular} />}
                        </div>

                        {/* Data atualização matrícula */}
                        <div className="md:col-span-2">
                            <p className="text-xs text-white mb-1.5 font-medium">Data da última atualização da matrícula</p>
                            {isEditing ? (
                                <input type="date" value={editData.dataUltimaAtualizacaoMatricula || ''}
                                    onChange={(e) => handleChange('dataUltimaAtualizacaoMatricula', e.target.value)}
                                    className="px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm" />
                            ) : (
                                <p className="text-sm text-white">
                                    {editData.dataUltimaAtualizacaoMatricula
                                        ? new Date(editData.dataUltimaAtualizacaoMatricula).toLocaleDateString('pt-BR')
                                        : <span className="text-white">Não informado</span>}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* ═══ DECISÃO FINAL ══════════════════════════════════════════ */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-base font-bold text-white">Decisão Final</h3>
                        {!isEditing && onStartEdit && (
                            <button onClick={onStartEdit} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all">
                                ✏️ Registrar Decisão
                            </button>
                        )}
                    </div>

                    <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-5 space-y-5">
                        {/* Botões GO / NO GO */}
                        <div>
                            <p className="text-xs text-white mb-3 font-medium uppercase tracking-wide">Status da operação</p>
                            <div className="flex flex-wrap gap-3">
                                {(['GO', 'GO CONDICIONAL', 'NO GO'] as const).map(opcao => {
                                    const isSelected = editData.decisaoFinal === opcao;
                                    const base = decisaoColors[opcao];
                                    return (
                                        <button
                                            key={opcao}
                                            onClick={() => { if (isEditing) handleChange('decisaoFinal', opcao); }}
                                            className={`px-6 py-3 rounded-xl font-bold text-sm border-2 transition-all ${isSelected
                                                ? `${base} text-white shadow-lg scale-105`
                                                : 'bg-slate-800 border-slate-600 text-white hover:border-slate-500'
                                                } ${!isEditing ? 'cursor-default' : 'cursor-pointer'}`}
                                        >
                                            {opcao === 'GO' && '✅ '}
                                            {opcao === 'GO CONDICIONAL' && '⚠️ '}
                                            {opcao === 'NO GO' && '❌ '}
                                            {opcao}
                                        </button>
                                    );
                                })}
                            </div>
                            {!editData.decisaoFinal && !isEditing && (
                                <p className="text-xs text-slate-100 mt-2 italic">Nenhuma decisão registrada. Clique em "Registrar Decisão" para definir.</p>
                            )}
                        </div>

                        {/* Justificativa */}
                        <div>
                            <p className="text-xs text-white mb-1.5 font-medium">Justificativa / Condicionantes</p>
                            {isEditing ? (
                                <textarea
                                    value={editData.justificativaDecisao || ''}
                                    onChange={(e) => handleChange('justificativaDecisao', e.target.value)}
                                    placeholder="Descreva os condicionantes, riscos identificados, ações necessárias antes da aquisição..."
                                    rows={4}
                                    className="w-full px-4 py-3 bg-slate-700/50 text-white border border-slate-600 rounded-xl text-sm resize-none focus:outline-none focus:ring-1 focus:ring-emerald-500 placeholder-slate-500"
                                />
                            ) : (
                                <div className={`p-4 rounded-xl border text-sm ${editData.decisaoFinal === 'GO' ? 'bg-green-500/10 border-green-500/20 text-green-200' : editData.decisaoFinal === 'NO GO' ? 'bg-red-500/10 border-red-500/20 text-red-200' : editData.decisaoFinal === 'GO CONDICIONAL' ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-200' : 'bg-slate-700/30 border-slate-600 text-white'}`}>
                                    {editData.justificativaDecisao || <span className="italic text-white">Nenhuma justificativa registrada.</span>}
                                </div>
                            )}
                        </div>

                        {/* Horizonte */}
                        <div>
                            <p className="text-xs text-white mb-1.5 font-medium">Horizonte estratégico</p>
                            {isEditing ? (
                                <input type="text" value={editData.horizonteEstrategico || ''}
                                    onChange={(e) => handleChange('horizonteEstrategico', e.target.value)}
                                    placeholder="Ex: Curto prazo (6–12 meses), Médio prazo (1–3 anos)..."
                                    className="w-full px-3 py-2 bg-slate-700/50 text-white border border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                            ) : (
                                <p className="text-sm text-white">{editData.horizonteEstrategico || <span className="text-white">Não definido</span>}</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* ═══ PONTOS ESTRATÉGICOS ════════════════════════════════════ */}
                {((lote.pontosFortes?.length ?? 0) > 0 || (lote.pontosCriticos?.length ?? 0) > 0) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {(lote.pontosFortes?.length ?? 0) > 0 && (
                            <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-5">
                                <h4 className="text-sm font-bold text-green-400 mb-3">✅ Pontos Fortes</h4>
                                <ul className="space-y-1.5">
                                    {lote.pontosFortes!.map((p, i) => (
                                        <li key={i} className="text-sm text-green-200 flex items-start gap-2">
                                            <span className="text-green-500 mt-0.5">·</span>{p}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {(lote.pontosCriticos?.length ?? 0) > 0 && (
                            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-5">
                                <h4 className="text-sm font-bold text-red-400 mb-3">⚠️ Pontos Críticos</h4>
                                <ul className="space-y-1.5">
                                    {lote.pontosCriticos!.map((p, i) => (
                                        <li key={i} className="text-sm text-red-200 flex items-start gap-2">
                                            <span className="text-red-500 mt-0.5">·</span>{p}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}

                {/* ═══ BOTÃO IA ════════════════════════════════════════════════ */}
                <div className="flex justify-center pt-2 pb-4">
                    <button
                        onClick={() => setIsAIModalOpen(true)}
                        className="group relative flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-purple-700 to-emerald-700 hover:from-purple-600 hover:to-emerald-600 text-white font-bold rounded-2xl shadow-xl shadow-purple-900/30 transition-all active:scale-95"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                        Análise IA — Due Diligence Completa
                        <span className="text-xs font-normal opacity-70 ml-1">powered by Gemini</span>
                    </button>
                </div>
            </div>

            <AIAnalysisModal lote={lote} isOpen={isAIModalOpen} onClose={() => setIsAIModalOpen(false)} />
        </>
    );
};

export default DueDiligenceTab;
