import React, { useState, useRef } from 'react';
import { Lote, DocUpload, EmpreendimentoComparavel, CidadeVizinha } from '../types';
import { calculateMarketScore } from '../utils/scoring';
import { uploadFile } from '../services/firebaseService';
import { DocumentTextIcon, CheckBadgeIcon, DownloadIcon, DeleteIcon, ExclamationTriangleIcon, PlusIcon } from './ui/Icons';

interface MercadologicaTabProps {
    lote: Lote;
    isEditing?: boolean;
    onSave?: (updatedLote: Partial<Lote>, keepEditing?: boolean) => void;
    onCancel?: () => void;
    onStartEdit?: () => void;
    showScoring?: boolean;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmtBRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const fmtNum = (v: number) => v.toLocaleString('pt-BR');

const levelColor = (v?: string, low = 'Baixo') => {
    if (!v) return 'text-white';
    if (v === low || v === 'Boa' || v === 'Alta' || v === 'Rápida' || v === 'Asfaltada') return 'text-green-400';
    if (v === 'Médio' || v === 'Média' || v === 'Regular' || v === 'Parcial') return 'text-yellow-400';
    return 'text-red-400';
};

const levelBg = (v?: string, low = 'Baixo') => {
    if (!v) return 'bg-slate-700 text-white';
    if (v === low || v === 'Boa' || v === 'Alta' || v === 'Rápida' || v === 'Asfaltada' || v === 'Crescente') return 'bg-green-500/20 text-green-300';
    if (v === 'Médio' || v === 'Média' || v === 'Regular' || v === 'Parcial' || v === 'Estável') return 'bg-yellow-500/20 text-yellow-300';
    return 'bg-red-500/20 text-red-300';
};

const BoolBadge: React.FC<{ value?: boolean }> = ({ value }) => (
    <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${value ? 'bg-green-500/20 text-green-300' : value === false ? 'bg-red-500/20 text-red-300' : 'bg-slate-700 text-white'}`}>
        {value === true ? 'Sim' : value === false ? 'Não' : '—'}
    </span>
);

const Field: React.FC<{ label: string; value?: React.ReactNode; className?: string }> = ({ label, value, className = '' }) => (
    <div className={className}>
        <p className="text-xs font-medium text-white mb-1">{label}</p>
        <div className="text-sm text-white">{value ?? <span className="text-slate-100">—</span>}</div>
    </div>
);

const EF: React.FC<{
    label: string; value: any; name: string;
    type?: 'text' | 'number' | 'select' | 'boolean' | 'textarea';
    options?: string[]; unit?: string; prefix?: string;
    isEditing: boolean; onChange: (n: string, v: any) => void;
    className?: string; display?: React.ReactNode;
}> = ({ label, value, name, type = 'text', options, unit, prefix, isEditing, onChange, className = '', display }) => {
    if (!isEditing) return (
        <Field label={label} className={className}
            value={display ?? (value !== undefined && value !== null && value !== ''
                ? (prefix ? `${prefix}${value}${unit ? ` ${unit}` : ''}` : unit ? `${value} ${unit}` : String(value))
                : undefined)} />
    );
    const cls = 'w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-pink-500';
    return (
        <div className={className}>
            <label className="block text-xs font-medium text-white mb-1">
                {label}{unit && <span className="text-white ml-1">({unit})</span>}
            </label>
            {type === 'select' ? (
                <select value={value || ''} onChange={e => onChange(name, e.target.value)} className={cls}>
                    <option value="">Selecione...</option>
                    {options?.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
            ) : type === 'boolean' ? (
                <select value={value === true ? 'true' : value === false ? 'false' : ''}
                    onChange={e => onChange(name, e.target.value === 'true' ? true : e.target.value === 'false' ? false : undefined)} className={cls}>
                    <option value="">Selecione...</option>
                    <option value="true">Sim</option>
                    <option value="false">Não</option>
                </select>
            ) : type === 'textarea' ? (
                <textarea value={value || ''} onChange={e => onChange(name, e.target.value)} rows={3} className={cls + ' resize-none'} />
            ) : (
                <input type={type} value={value ?? ''} onChange={e => onChange(name, type === 'number' ? (e.target.value === '' ? undefined : parseFloat(e.target.value)) : e.target.value)} className={cls} />
            )}
        </div>
    );
};

const Card: React.FC<{ title: string; icon?: string; accent?: string; children: React.ReactNode }> = ({ title, icon, accent = 'border-slate-700', children }) => (
    <div className={`bg-slate-800/50 rounded-xl border p-5 ${accent}`}>
        <h4 className="text-xs font-bold text-white mb-4 flex items-center gap-2 border-b border-slate-700/60 pb-3 uppercase tracking-widest">
            {icon && <span>{icon}</span>}{title}
        </h4>
        {children}
    </div>
);

const SHead: React.FC<{ n: number; title: string; sub?: string; pts: number; score: number; max: number; color?: string; onEdit?: () => void; isEditing?: boolean }> = ({ n, title, sub, pts, score, max, color = 'bg-pink-700', onEdit, isEditing }) => (
    <div className="flex items-center justify-between mb-4">
        <div className="flex items-start gap-3">
            <div className={`w-9 h-9 ${color} rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>{n}</div>
            <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    {title}
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${score >= max * 0.8 ? 'bg-green-600' : score >= max * 0.4 ? 'bg-yellow-600' : 'bg-red-600'}`}>{pts} pts</span>
                </h3>
                {sub && <p className="text-xs text-white mt-0.5">{sub}</p>}
            </div>
        </div>
        {!isEditing && onEdit && (
            <button onClick={onEdit} className="px-3 py-1.5 bg-pink-700 hover:bg-pink-600 text-white text-xs font-bold rounded-lg transition-all">✏️ Editar</button>
        )}
    </div>
);

// ─── DocUploadZone ────────────────────────────────────────────────────────────

const DocUploadZone: React.FC<{
    title: string; labels: string[]; docs: DocUpload[];
    onUpload: (f: File[]) => Promise<void>; onDelete: (id: string) => void; uploading: boolean;
}> = ({ title, labels, docs, onUpload, onDelete, uploading }) => {
    const [drag, setDrag] = useState(false);
    const ref = useRef<HTMLInputElement>(null);
    const icon = (ft: string) => ft.includes('pdf') ? '📄' : ft.includes('image') ? '🖼️' : ft.includes('sheet') || ft.includes('excel') || ft.includes('xlsx') ? '📊' : '📁';
    const fmtSize = (b?: number) => !b ? '' : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`;
    return (
        <div className="mt-4 bg-slate-900/40 rounded-xl border border-slate-700/50 p-4">
            <div className="flex items-center justify-between mb-2">
                <h5 className="text-xs font-bold text-pink-400 uppercase tracking-wider">{title}</h5>
                <span className="text-xs text-white">{docs.length} arquivo{docs.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
                {labels.map(l => <span key={l} className="px-1.5 py-0.5 text-xs bg-slate-700/70 text-white rounded border border-slate-600/40">{l}</span>)}
            </div>
            <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                onDrop={async e => { e.preventDefault(); setDrag(false); const f = Array.from(e.dataTransfer.files); if (f.length) await onUpload(f); }}
                onClick={() => ref.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${drag ? 'border-pink-400 bg-pink-400/10' : 'border-slate-600 hover:border-pink-700/60 hover:bg-slate-700/20'}`}>
                <input ref={ref} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.csv,.zip" className="hidden"
                    onChange={async e => { const f = Array.from(e.target.files || []); if (f.length) await onUpload(f); e.target.value = ''; }} />
                <svg className="w-7 h-7 mx-auto mb-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-xs text-white">Arraste ou <span className="text-pink-400">clique para selecionar</span></p>
                <p className="text-xs text-slate-100 mt-0.5">PDF, Excel, JPG, ZIP</p>
            </div>
            {uploading && (
                <div className="mt-2 flex items-center gap-2 text-xs text-pink-400">
                    <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    Enviando...
                </div>
            )}
            {docs.length > 0 && (
                <div className="mt-3 space-y-1.5">
                    {docs.map(d => (
                        <div key={d.id} className="flex items-center justify-between px-3 py-2 bg-slate-800/60 rounded-lg border border-slate-700/40">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-base flex-shrink-0">{icon(d.fileType)}</span>
                                <div className="min-w-0">
                                    <p className="text-xs text-white truncate max-w-xs">{d.name}</p>
                                    <p className="text-xs text-white">{new Date(d.uploadedAt).toLocaleDateString('pt-BR')}{d.size ? ` · ${fmtSize(d.size)}` : ''}</p>
                                </div>
                            </div>
                            <div className="flex gap-1 flex-shrink-0">
                                {d.url && <a href={d.url} target="_blank" rel="noopener noreferrer" className="p-1.5 text-white hover:text-pink-400 transition-colors rounded"><DownloadIcon /></a>}
                                <button onClick={() => onDelete(d.id)} className="p-1.5 text-white hover:text-red-400 transition-colors rounded"><DeleteIcon /></button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const EMPR_BLANK = (): EmpreendimentoComparavel => ({ id: `${Date.now()}`, nome: '', padrao: 'Médio', areaM2: 0, valorVenda: 0, valorM2: 0, absorcao: 'Média' });
const CID_BLANK = (): CidadeVizinha => ({ id: `${Date.now()}`, nome: '', distanciaKm: 0, tempoMin: 0, acesso: 'Rodovia', importancia: 'Regional' });

const MercadologicaTab: React.FC<MercadologicaTabProps> = ({ lote, isEditing = false, onSave, onCancel, onStartEdit, showScoring = false }) => {
    const [ed, setEd] = useState<Partial<Lote>>(lote);
    const [docs, setDocs] = useState<DocUpload[]>(lote.docMercadologica || []);
    const [emprs, setEmprs] = useState<EmpreendimentoComparavel[]>(lote.empreendimentosComparaveis || []);
    const [cids, setCids] = useState<CidadeVizinha[]>(lote.cidadesVizinhasMercado || []);
    const [uploading, setUploading] = useState(false);
    const [addingEmpr, setAddingEmpr] = useState(false);
    const [addingCid, setAddingCid] = useState(false);
    const [newEmpr, setNewEmpr] = useState<EmpreendimentoComparavel>(EMPR_BLANK());
    const [newCid, setNewCid] = useState<CidadeVizinha>(CID_BLANK());

    React.useEffect(() => {
        if (isEditing) {
            setEd(p => ({
                ...p,
                docMercadologica: lote.docMercadologica,
                empreendimentosComparaveis: lote.empreendimentosComparaveis,
                cidadesVizinhasMercado: lote.cidadesVizinhasMercado,
            }));
        } else {
            setEd(lote);
        }
        setDocs(lote.docMercadologica || []);
        setEmprs(lote.empreendimentosComparaveis || []);
        setCids(lote.cidadesVizinhasMercado || []);
    }, [lote, isEditing]);

    const set = (n: string, v: any) => setEd(p => ({ ...p, [n]: v }));
    const save = () => onSave && onSave(ed);

    const uploadDoc = async (files: File[]) => {
        setUploading(true);
        const updated = [...docs];
        for (const file of files) {
            try {
                const safe = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                const url = await uploadFile(file, `docs/${lote.id}/mercado/${safe}`);
                updated.push({ id: `${Date.now()}_${Math.random().toString(36).slice(2)}`, name: file.name, url, uploadedAt: new Date().toISOString(), fileType: file.type, size: file.size });
            } catch (e) { console.error(e); }
        }
        setDocs(updated);
        onSave?.({ docMercadologica: updated }, true);
        setUploading(false);
    };

    const delDoc = (id: string) => { const u = docs.filter(d => d.id !== id); setDocs(u); onSave?.({ docMercadologica: u }, true); };

    const addEmpr = () => {
        const item = { ...newEmpr, id: `${Date.now()}`, valorM2: newEmpr.areaM2 > 0 ? Math.round(newEmpr.valorVenda / newEmpr.areaM2) : newEmpr.valorM2 };
        const u = [...emprs, item];
        setEmprs(u); onSave?.({ empreendimentosComparaveis: u }, true);
        setNewEmpr(EMPR_BLANK()); setAddingEmpr(false);
    };
    const delEmpr = (id: string) => { const u = emprs.filter(e => e.id !== id); setEmprs(u); onSave?.({ empreendimentosComparaveis: u }, true); };

    const addCid = () => {
        const u = [...cids, { ...newCid, id: `${Date.now()}` }];
        setCids(u); onSave?.({ cidadesVizinhasMercado: u }, true);
        setNewCid(CID_BLANK()); setAddingCid(false);
    };
    const delCid = (id: string) => { const u = cids.filter(c => c.id !== id); setCids(u); onSave?.({ cidadesVizinhasMercado: u }, true); };

    // ── Sub-scores reais ──
    const sLoc = (ed.localizacaoEstrategica === 'Alta' ? 8 : ed.localizacaoEstrategica === 'Média' ? 5 : 0)
        + (ed.acessibilidadeGeral === 'Boa' ? 5 : ed.acessibilidadeGeral === 'Regular' ? 3 : 0)
        + (ed.crescimentoRegional ? 4 : 0) + (ed.viasDuplicadas ? 3 : 0);
    const sDem = (ed.demandaImobiliaria === 'Alta' ? 7 : ed.demandaImobiliaria === 'Média' ? 4 : 0)
        + (ed.velocidadeAbsorcao === 'Rápida' ? 6 : ed.velocidadeAbsorcao === 'Média' ? 3 : 0)
        + (ed.demandaRevenda === 'Alta' ? 4 : ed.demandaRevenda === 'Média' ? 2 : 0)
        + (ed.demandaLocacao === 'Alta' ? 3 : 0);
    const sSoc = (ed.crescimentoPopulacional === 'Crescente' ? 5 : ed.crescimentoPopulacional === 'Estável' ? 3 : 0)
        + (ed.diversificacaoEconomica === 'Alta' ? 5 : ed.diversificacaoEconomica === 'Média' ? 3 : 0)
        + (ed.poderCompra === 'Alto' ? 4 : ed.poderCompra === 'Médio' ? 2 : 0)
        + (ed.riscoInadimplencia === 'Baixo' ? 4 : ed.riscoInadimplencia === 'Médio' ? 2 : 0)
        + (ed.carenciaHabitacional ? 2 : 0);
    const sPrc = (ed.valorM2Mercado ? 5 : 0) + (ed.valorM2Sugerido ? 5 : 0)
        + (ed.margemLucroEsperada ? 4 : 0) + (ed.vgvEstimado ? 3 : 0) + (ed.prazoRetornoMeses ? 3 : 0);
    const sRis = (ed.riscoLiquidez === 'Baixo' ? 3 : ed.riscoLiquidez === 'Médio' ? 1 : 0)
        + (ed.riscoConcorrencia === 'Baixo' ? 3 : ed.riscoConcorrencia === 'Médio' ? 1 : 0)
        + (ed.sensibilidadePreco === 'Baixa' ? 2 : ed.sensibilidadePreco === 'Média' ? 1 : 0)
        + (ed.riscoInadimplencia === 'Baixo' ? 2 : 0);
    const sDcs = (docs.length >= 1 ? 5 : 0) + (docs.length >= 3 ? 3 : 0) + (emprs.length >= 1 ? 2 : 0);
    const total = Math.min(100, sLoc + sDem + sSoc + sPrc + sRis + sDcs);

    const tColor = total >= 80 ? '#4ade80' : total >= 60 ? '#fb923c' : '#f87171';
    const tLabel = total >= 80 ? '🟢 Mercado Forte' : total >= 60 ? '🟠 Mercado Consistente' : total >= 40 ? '🟡 Mercado Sensível' : '🔴 Mercado Fraco';
    const tBg = total >= 80 ? 'bg-green-500/10 border-green-500/40' : total >= 60 ? 'bg-orange-500/10 border-orange-500/40' : 'bg-red-500/10 border-red-500/40';
    const barC = total >= 80 ? 'bg-green-500' : total >= 60 ? 'bg-orange-500' : 'bg-red-500';

    // ── Precificação do lote atual ──
    const areaLote = lote.metragem || 0;
    const valorAtual = lote.valorAVista || 0;
    const m2Atual = areaLote > 0 && valorAtual > 0 ? Math.round(valorAtual / areaLote) : 0;
    const m2Mercado = ed.valorM2Mercado || 0;
    const m2Sugerido = ed.valorM2Sugerido || 0;
    const margNeg = m2Mercado > 0 && m2Atual > 0 ? (((m2Mercado - m2Atual) / m2Atual) * 100) : 0;
    const diffSugerido = m2Mercado > 0 && m2Sugerido > 0 ? (((m2Sugerido - m2Mercado) / m2Mercado) * 100) : 0;

    // ── Benchmark médias ──
    const mediaM2 = emprs.length > 0 ? Math.round(emprs.reduce((s, e) => s + e.valorM2, 0) / emprs.length) : 0;
    const minM2 = emprs.length > 0 ? Math.min(...emprs.map(e => e.valorM2)) : 0;
    const maxM2 = emprs.length > 0 ? Math.max(...emprs.map(e => e.valorM2)) : 0;

    const inputCls = 'px-2 py-1.5 bg-slate-700 text-white border border-slate-600 rounded text-xs focus:outline-none focus:ring-1 focus:ring-pink-500';

    return (
        <div className="space-y-8">

            {/* ═══ SCORE BANNER ════════════════════════════════════════════════ */}
            {showScoring && (
              <div className={`rounded-2xl border-2 p-5 ${tBg}`}>
                  <div className="flex flex-col md:flex-row md:items-center gap-5">
                      <div className="flex items-center gap-4 flex-shrink-0">
                          <div className="relative w-20 h-20">
                              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                                  <circle cx="40" cy="40" r="32" fill="none" stroke="#1e293b" strokeWidth="7" />
                                  <circle cx="40" cy="40" r="32" fill="none" stroke={tColor} strokeWidth="7" strokeLinecap="round"
                                      strokeDasharray={`${2 * Math.PI * 32}`} strokeDashoffset={`${2 * Math.PI * 32 * (1 - total / 100)}`} />
                              </svg>
                              <div className="absolute inset-0 flex flex-col items-center justify-center">
                                  <span className="text-xl font-black" style={{ color: tColor }}>{total}</span>
                                  <span className="text-white text-xs">/100</span>
                              </div>
                          </div>
                          <div>
                              <div className="text-xs text-white uppercase tracking-widest mb-0.5">Score de Mercado</div>
                              <div className="text-lg font-bold" style={{ color: tColor }}>{tLabel}</div>
                              <div className="text-xs text-white mt-1">
                                  {emprs.length} comp. · {docs.length} doc{docs.length !== 1 ? 's' : ''}
                              </div>
                          </div>
                      </div>

                      <div className="flex-1 grid grid-cols-6 gap-2">
                          {[
                              { label: 'Localização', pts: sLoc, max: 20, c: 'text-blue-400' },
                              { label: 'Demanda', pts: sDem, max: 20, c: 'text-green-400' },
                              { label: 'Socioecon.', pts: sSoc, max: 20, c: 'text-yellow-400' },
                              { label: 'Precific.', pts: sPrc, max: 20, c: 'text-pink-400' },
                              { label: 'Riscos', pts: sRis, max: 10, c: 'text-orange-400' },
                              { label: 'Documentos', pts: sDcs, max: 10, c: 'text-purple-400' },
                          ].map(item => (
                              <div key={item.label} className="bg-slate-900/50 rounded-xl p-2.5 text-center">
                                  <div className={`text-base font-black ${item.c}`}>{item.pts}<span className="text-slate-100 text-xs font-normal">/{item.max}</span></div>
                                  <div className="text-white text-xs mt-0.5 leading-tight">{item.label}</div>
                                  <div className="mt-1.5 h-1 bg-slate-700 rounded-full">
                                      <div className={`h-1 rounded-full ${item.pts >= item.max ? 'bg-green-400' : item.pts > item.max * 0.5 ? 'bg-yellow-400' : 'bg-red-400'}`}
                                          style={{ width: `${Math.min(100, (item.pts / item.max) * 100)}%` }} />
                                  </div>
                              </div>
                          ))}
                      </div>

                      {isEditing && (
                          <div className="flex gap-2 flex-shrink-0">
                              <button onClick={onCancel} className="px-3 py-2 bg-slate-700 text-white rounded-lg text-xs hover:bg-slate-600">Cancelar</button>
                              <button onClick={save} className="px-3 py-2 bg-pink-700 text-white rounded-lg text-xs hover:bg-pink-600">Salvar</button>
                          </div>
                      )}
                  </div>
                  <div className="mt-4 w-full bg-slate-800 rounded-full h-2">
                      <div className={`h-2 rounded-full transition-all duration-700 ${barC}`} style={{ width: `${total}%` }} />
                  </div>
              </div>
            )}

            {/* ═══ SEÇÃO 1 – LOCALIZAÇÃO, ENTORNO E ACESSO ════════════════════ */}
            <div>
                <SHead n={1} title="Localização, Entorno e Acesso" sub="Análise estratégica da região"
                    pts={20} score={sLoc} max={20} onEdit={onStartEdit} isEditing={isEditing} />

                <Card title="Localização Estratégica" icon="📍" accent="border-blue-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-5">
                        <EF label="Localização Estratégica" value={ed.localizacaoEstrategica} name="localizacaoEstrategica"
                            type="select" options={['Alta', 'Média', 'Baixa']} isEditing={isEditing} onChange={set}
                            display={<span className={`px-2 py-0.5 rounded text-xs font-bold ${levelBg(ed.localizacaoEstrategica)}`}>{ed.localizacaoEstrategica}</span>} />
                        <EF label="Infraestrutura Consolidada?" value={ed.infraestruturaConsolidada} name="infraestruturaConsolidada"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.infraestruturaConsolidada} />} />
                        <EF label="Crescimento Urbano/Regional?" value={ed.crescimentoRegional} name="crescimentoRegional"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.crescimentoRegional} />} />
                        <EF label="Acessibilidade Viária" value={ed.acessibilidadeGeral} name="acessibilidadeGeral"
                            type="select" options={['Boa', 'Regular', 'Ruim']} isEditing={isEditing} onChange={set}
                            display={<span className={`px-2 py-0.5 rounded text-xs font-bold ${levelBg(ed.acessibilidadeGeral)}`}>{ed.acessibilidadeGeral}</span>} />
                        <EF label="Qualidade das Vias" value={ed.qualidadeVias} name="qualidadeVias"
                            type="select" options={['Asfaltada', 'Parcial', 'Não asfaltada']} isEditing={isEditing} onChange={set}
                            display={<span className={`px-2 py-0.5 rounded text-xs font-bold ${levelBg(ed.qualidadeVias)}`}>{ed.qualidadeVias}</span>} />
                        <EF label="Vias em Duplicação/Expansão?" value={ed.viasDuplicadas} name="viasDuplicadas"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.viasDuplicadas} />} />
                    </div>

                    {/* Cidades vizinhas editável */}
                    <div className="border-t border-slate-700/60 pt-4 mt-2">
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-xs font-bold text-white uppercase tracking-wide">Cidades Vizinhas / Entorno Regional</p>
                            <button onClick={() => setAddingCid(true)}
                                className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600/80 hover:bg-blue-600 text-white text-xs rounded-lg transition-all">
                                <PlusIcon className="w-3 h-3" /> Adicionar
                            </button>
                        </div>

                        {addingCid && (
                            <div className="mb-3 p-4 bg-slate-900/60 rounded-xl border border-blue-500/30 grid grid-cols-2 md:grid-cols-3 gap-3">
                                <input placeholder="Nome da cidade" value={newCid.nome} onChange={e => setNewCid(p => ({ ...p, nome: e.target.value }))} className={inputCls} />
                                <input placeholder="Distância (km)" type="number" value={newCid.distanciaKm || ''} onChange={e => setNewCid(p => ({ ...p, distanciaKm: +e.target.value }))} className={inputCls} />
                                <input placeholder="Tempo (min)" type="number" value={newCid.tempoMin || ''} onChange={e => setNewCid(p => ({ ...p, tempoMin: +e.target.value }))} className={inputCls} />
                                <select value={newCid.acesso} onChange={e => setNewCid(p => ({ ...p, acesso: e.target.value }))} className={inputCls}>
                                    {['Rodovia', 'Estadual', 'Municipal', 'Mista'].map(o => <option key={o}>{o}</option>)}
                                </select>
                                <select value={newCid.importancia} onChange={e => setNewCid(p => ({ ...p, importancia: e.target.value }))} className={inputCls}>
                                    {['Comercial', 'Industrial', 'Turística', 'Regional', 'Polo Saúde', 'Polo Educação'].map(o => <option key={o}>{o}</option>)}
                                </select>
                                <div className="flex gap-2">
                                    <button onClick={addCid} className="flex-1 px-3 py-1.5 bg-blue-600 text-white text-xs rounded-lg">✓ Adicionar</button>
                                    <button onClick={() => setAddingCid(false)} className="px-3 py-1.5 bg-slate-700 text-white text-xs rounded-lg">✗</button>
                                </div>
                            </div>
                        )}

                        {cids.length > 0 ? (
                            <div className="overflow-x-auto rounded-xl border border-slate-700">
                                <table className="w-full text-xs">
                                    <thead className="bg-slate-800 text-white uppercase tracking-wide">
                                        <tr>
                                            {['Cidade', 'Distância', 'Tempo', 'Acesso', 'Importância', ''].map(h => <th key={h} className="px-3 py-2 text-left">{h}</th>)}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-700/50">
                                        {cids.map(c => (
                                            <tr key={c.id} className="hover:bg-slate-700/20">
                                                <td className="px-3 py-2.5 font-medium text-white">{c.nome}</td>
                                                <td className="px-3 py-2.5 text-white">{c.distanciaKm} km</td>
                                                <td className="px-3 py-2.5 text-white">{c.tempoMin} min</td>
                                                <td className="px-3 py-2.5 text-white">{c.acesso}</td>
                                                <td className="px-3 py-2.5"><span className="px-1.5 py-0.5 bg-blue-500/20 text-blue-300 rounded text-xs">{c.importancia}</span></td>
                                                <td className="px-3 py-2.5"><button onClick={() => delCid(c.id)} className="text-white hover:text-red-400 transition-colors">✕</button></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-100 italic text-center py-3">Nenhuma cidade cadastrada. Clique em "+ Adicionar".</p>
                        )}
                    </div>
                </Card>
            </div>

            {/* ═══ SEÇÃO 2 – DEMANDA E DINÂMICA ═══════════════════════════════ */}
            <div>
                <SHead n={2} title="Demanda e Dinâmica de Mercado" sub="Fluxo, absorção e liquidez imobiliária"
                    pts={20} score={sDem} max={20} onEdit={onStartEdit} isEditing={isEditing} color="bg-green-700" />

                <Card title="Análise de Demanda" icon="📈" accent="border-green-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        {[
                            { label: 'Demanda Imobiliária Ativa', name: 'demandaImobiliaria', val: ed.demandaImobiliaria },
                            { label: 'Demanda por Locação', name: 'demandaLocacao', val: ed.demandaLocacao },
                            { label: 'Demanda por Revenda', name: 'demandaRevenda', val: ed.demandaRevenda },
                            { label: 'Velocidade de Absorção', name: 'velocidadeAbsorcao', val: ed.velocidadeAbsorcao },
                        ].map(item => (
                            <EF key={item.name} label={item.label} value={item.val} name={item.name}
                                type="select" options={item.name === 'velocidadeAbsorcao' ? ['Rápida', 'Média', 'Lenta'] : ['Alta', 'Média', 'Baixa']}
                                isEditing={isEditing} onChange={set}
                                display={<span className={`px-2 py-0.5 rounded text-xs font-bold ${levelBg(item.val as string)}`}>{item.val}</span>} />
                        ))}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <EF label="Tipo de Financiamento Predominante" value={ed.tipoFinanciamentoPredominante} name="tipoFinanciamentoPredominante"
                            type="select" options={['MCMV (Habitação Popular)', 'SFH (Financiamento Habitacional)', 'SFI (Mercado Livre)', 'À Vista', 'Permuta', 'Misto']}
                            isEditing={isEditing} onChange={set} />
                        <EF label="Sazonalidade do Mercado Local" value={ed.sazonalidadeMercado} name="sazonalidadeMercado"
                            type="select" options={['Baixa', 'Média', 'Alta']} isEditing={isEditing} onChange={set}
                            display={ed.sazonalidadeMercado ? <span className={`px-2 py-0.5 rounded text-xs font-bold ${levelBg(ed.sazonalidadeMercado === 'Baixa' ? 'Alta' : ed.sazonalidadeMercado === 'Alta' ? 'Baixo' : 'Médio')}`}>{ed.sazonalidadeMercado} variação</span> : undefined} />
                    </div>

                    {/* Semáforo visual de demanda */}
                    {!isEditing && (ed.demandaImobiliaria || ed.velocidadeAbsorcao) && (
                        <div className="mt-4 grid grid-cols-4 gap-2">
                            {[
                                { label: 'Compra', val: ed.demandaImobiliaria, hi: 'Alta' },
                                { label: 'Locação', val: ed.demandaLocacao, hi: 'Alta' },
                                { label: 'Revenda', val: ed.demandaRevenda, hi: 'Alta' },
                                { label: 'Absorção', val: ed.velocidadeAbsorcao, hi: 'Rápida' },
                            ].map(item => (
                                <div key={item.label} className={`rounded-xl p-3 text-center border ${item.val === item.hi ? 'bg-green-500/10 border-green-500/30' : item.val === 'Baixa' || item.val === 'Lenta' ? 'bg-red-500/10 border-red-500/30' : 'bg-yellow-500/10 border-yellow-500/30'}`}>
                                    <div className={`text-sm font-black ${levelColor(item.val, item.hi)}`}>{item.val || '—'}</div>
                                    <div className="text-xs text-white mt-0.5">{item.label}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            </div>

            {/* ═══ SEÇÃO 3 – INDICADORES SOCIOECONÔMICOS ══════════════════════ */}
            <div>
                <SHead n={3} title="Indicadores Socioeconômicos" sub="Dados reais do município e região"
                    pts={20} score={sSoc} max={20} onEdit={onStartEdit} isEditing={isEditing} color="bg-yellow-700" />

                <Card title="Demografia e Economia" icon="🏙️" accent="border-yellow-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <EF label="População Municipal" value={ed.populacaoMunicipal} name="populacaoMunicipal" type="number"
                            isEditing={isEditing} onChange={set}
                            display={ed.populacaoMunicipal ? <span className="font-semibold">{fmtNum(ed.populacaoMunicipal)} hab.</span> : undefined} />
                        <EF label="Crescimento Populacional" value={ed.crescimentoPopulacional} name="crescimentoPopulacional"
                            type="select" options={['Crescente', 'Estável', 'Decrescente']} isEditing={isEditing} onChange={set}
                            display={<span className={`px-2 py-0.5 rounded text-xs font-bold ${levelBg(ed.crescimentoPopulacional, 'Crescente')}`}>{ed.crescimentoPopulacional}</span>} />
                        <EF label="Perfil Etário Predominante" value={ed.perfilEtarioMercado} name="perfilEtarioMercado"
                            isEditing={isEditing} onChange={set} />
                        <EF label="PIB Municipal" value={ed.pibMunicipal} name="pibMunicipal"
                            isEditing={isEditing} onChange={set} />
                        <EF label="Diversificação Econômica" value={ed.diversificacaoEconomica} name="diversificacaoEconomica"
                            type="select" options={['Alta', 'Média', 'Baixa']} isEditing={isEditing} onChange={set}
                            display={<span className={`px-2 py-0.5 rounded text-xs font-bold ${levelBg(ed.diversificacaoEconomica)}`}>{ed.diversificacaoEconomica}</span>} />
                        <EF label="Principais Atividades Econômicas" value={ed.atividadesEconomicas} name="atividadesEconomicas"
                            isEditing={isEditing} onChange={set} />
                        <EF label="Renda Média Mensal" value={ed.rendaMediaMensal} name="rendaMediaMensal"
                            isEditing={isEditing} onChange={set} />
                        <EF label="Poder de Compra Real" value={ed.poderCompra} name="poderCompra"
                            type="select" options={['Alto', 'Médio', 'Baixo']} isEditing={isEditing} onChange={set}
                            display={<span className={`px-2 py-0.5 rounded text-xs font-bold ${levelBg(ed.poderCompra)}`}>{ed.poderCompra}</span>} />
                        <EF label="Índice de Inadimplência" value={ed.riscoInadimplencia} name="riscoInadimplencia"
                            type="select" options={['Baixo', 'Médio', 'Alto']} isEditing={isEditing} onChange={set}
                            display={<span className={`px-2 py-0.5 rounded text-xs font-bold ${levelBg(ed.riscoInadimplencia)}`}>{ed.riscoInadimplencia}</span>} />
                        <EF label="Carência Habitacional na região?" value={ed.carenciaHabitacional} name="carenciaHabitacional"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.carenciaHabitacional} />} />
                        <EF label="Demanda Reprimida identificada?" value={ed.demandaReprimida} name="demandaReprimida"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.demandaReprimida} />} />
                    </div>
                </Card>
            </div>

            {/* ═══ SEÇÃO 4 – BENCHMARK DE MERCADO ════════════════════════════ */}
            <div>
                <SHead n={4} title="Empreendimentos Comparáveis" sub="Benchmark de mercado — dados reais da região"
                    pts={0} score={emprs.length} max={1} onEdit={undefined} isEditing={isEditing} color="bg-purple-700" />

                <Card title="Mapeamento Competitivo" icon="🏘️" accent="border-purple-500/20">
                    <div className="flex items-center justify-between mb-3">
                        <p className="text-xs text-white">{emprs.length} empreendimento{emprs.length !== 1 ? 's' : ''} cadastrado{emprs.length !== 1 ? 's' : ''}</p>
                        <button onClick={() => setAddingEmpr(true)}
                            className="flex items-center gap-1 px-2.5 py-1.5 bg-purple-600/80 hover:bg-purple-600 text-white text-xs rounded-lg transition-all">
                            <PlusIcon className="w-3 h-3" /> Adicionar Comparável
                        </button>
                    </div>

                    {addingEmpr && (
                        <div className="mb-4 p-4 bg-slate-900/60 rounded-xl border border-purple-500/30">
                            <p className="text-xs font-bold text-purple-400 mb-3 uppercase">Novo Empreendimento Comparável</p>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-3">
                                <input placeholder="Nome do empreendimento" value={newEmpr.nome} onChange={e => setNewEmpr(p => ({ ...p, nome: e.target.value }))} className={inputCls + ' col-span-2 md:col-span-1'} />
                                <select value={newEmpr.padrao} onChange={e => setNewEmpr(p => ({ ...p, padrao: e.target.value }))} className={inputCls}>
                                    {['Econômico', 'Simples', 'Médio', 'Alto', 'Luxo'].map(o => <option key={o}>{o}</option>)}
                                </select>
                                <input placeholder="Área (m²)" type="number" value={newEmpr.areaM2 || ''} onChange={e => setNewEmpr(p => ({ ...p, areaM2: +e.target.value, valorM2: p.valorVenda > 0 ? Math.round(p.valorVenda / +e.target.value) : 0 }))} className={inputCls} />
                                <input placeholder="Valor de venda (R$)" type="number" value={newEmpr.valorVenda || ''} onChange={e => setNewEmpr(p => ({ ...p, valorVenda: +e.target.value, valorM2: p.areaM2 > 0 ? Math.round(+e.target.value / p.areaM2) : 0 }))} className={inputCls} />
                                <input placeholder="R$/m² (auto)" type="number" value={newEmpr.valorM2 || ''} onChange={e => setNewEmpr(p => ({ ...p, valorM2: +e.target.value }))} className={inputCls} />
                                <select value={newEmpr.absorcao} onChange={e => setNewEmpr(p => ({ ...p, absorcao: e.target.value as any }))} className={inputCls}>
                                    {['Rápida', 'Média', 'Lenta'].map(o => <option key={o}>{o}</option>)}
                                </select>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={addEmpr} className="px-4 py-1.5 bg-purple-600 text-white text-xs rounded-lg">✓ Salvar</button>
                                <button onClick={() => setAddingEmpr(false)} className="px-4 py-1.5 bg-slate-700 text-white text-xs rounded-lg">✗ Cancelar</button>
                            </div>
                        </div>
                    )}

                    {emprs.length > 0 ? (
                        <>
                            <div className="overflow-x-auto rounded-xl border border-slate-700 mb-4">
                                <table className="w-full text-xs">
                                    <thead className="bg-slate-800 text-white uppercase tracking-wide">
                                        <tr>
                                            {['Empreendimento', 'Padrão', 'Área', 'Valor Venda', 'R$/m²', 'Absorção', ''].map(h => <th key={h} className="px-3 py-2 text-left">{h}</th>)}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-700/50">
                                        {emprs.map(e => (
                                            <tr key={e.id} className="hover:bg-slate-700/20">
                                                <td className="px-3 py-2.5 font-medium text-white">{e.nome}</td>
                                                <td className="px-3 py-2.5 text-white">{e.padrao}</td>
                                                <td className="px-3 py-2.5 text-white">{fmtNum(e.areaM2)} m²</td>
                                                <td className="px-3 py-2.5 text-white">{fmtBRL(e.valorVenda)}</td>
                                                <td className="px-3 py-2.5 font-bold text-purple-300">{fmtBRL(e.valorM2)}/m²</td>
                                                <td className="px-3 py-2.5"><span className={`px-1.5 py-0.5 rounded text-xs ${e.absorcao === 'Rápida' ? 'bg-green-500/20 text-green-300' : e.absorcao === 'Lenta' ? 'bg-red-500/20 text-red-300' : 'bg-yellow-500/20 text-yellow-300'}`}>{e.absorcao}</span></td>
                                                <td className="px-3 py-2.5"><button onClick={() => delEmpr(e.id)} className="text-white hover:text-red-400">✕</button></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Consolidação automática */}
                            {mediaM2 > 0 && (
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="bg-slate-900/50 rounded-xl p-3 text-center">
                                        <p className="text-xl font-black text-purple-400">{fmtBRL(mediaM2)}/m²</p>
                                        <p className="text-xs text-white mt-0.5">Média R$/m²</p>
                                    </div>
                                    <div className="bg-slate-900/50 rounded-xl p-3 text-center">
                                        <p className="text-xl font-black text-purple-300">{fmtBRL(minM2)} – {fmtBRL(maxM2)}</p>
                                        <p className="text-xs text-white mt-0.5">Faixa de Preço / m²</p>
                                    </div>
                                    <div className="bg-slate-900/50 rounded-xl p-3 text-center">
                                        <p className="text-xl font-black text-white">{emprs.length}</p>
                                        <p className="text-xs text-white mt-0.5">Comparáveis mapeados</p>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="py-8 text-center">
                            <p className="text-white text-sm">Nenhum empreendimento comparável cadastrado.</p>
                            <p className="text-slate-100 text-xs mt-1">Adicione dados reais da concorrência para calcular o benchmark.</p>
                        </div>
                    )}
                </Card>
            </div>

            {/* ═══ SEÇÃO 5 – PRECIFICAÇÃO E VGV ══════════════════════════════ */}
            <div>
                <SHead n={5} title="Precificação e VGV" sub="Análise de valor, margem e retorno"
                    pts={20} score={sPrc} max={20} onEdit={onStartEdit} isEditing={isEditing} color="bg-pink-700" />

                <Card title="Análise de Valor" icon="💰" accent="border-pink-500/20">
                    {/* Banner com dados atuais do lote */}
                    {areaLote > 0 && (
                        <div className="mb-5 p-4 bg-slate-900/50 rounded-xl border border-slate-700">
                            <p className="text-xs text-white font-bold uppercase tracking-wide mb-3">📋 Dados Atuais do Lote (referência)</p>
                            <div className="grid grid-cols-3 gap-4">
                                <div className="text-center"><p className="text-xl font-black text-white">{fmtNum(areaLote)} m²</p><p className="text-xs text-white">Área do Lote</p></div>
                                <div className="text-center"><p className="text-xl font-black text-white">{valorAtual > 0 ? fmtBRL(valorAtual) : '—'}</p><p className="text-xs text-white">Valor à Vista Pedido</p></div>
                                <div className="text-center">
                                    <p className={`text-xl font-black ${m2Atual > 0 && mediaM2 > 0 ? (m2Atual <= mediaM2 ? 'text-green-400' : 'text-red-400') : 'text-white'}`}>{m2Atual > 0 ? `${fmtBRL(m2Atual)}/m²` : '—'}</p>
                                    <p className="text-xs text-white">R$/m² Atual Pedido</p>
                                </div>
                            </div>
                            {m2Atual > 0 && mediaM2 > 0 && (
                                <div className={`mt-3 p-2 rounded-lg text-center text-xs font-semibold ${m2Atual <= mediaM2 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                                    {m2Atual <= mediaM2
                                        ? `✓ Preço pedido ${((1 - m2Atual / mediaM2) * 100).toFixed(1)}% abaixo da média do benchmark (${fmtBRL(mediaM2)}/m²)`
                                        : `⚠ Preço pedido ${((m2Atual / mediaM2 - 1) * 100).toFixed(1)}% acima da média do benchmark (${fmtBRL(mediaM2)}/m²)`}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <EF label="Preço Médio de Mercado (R$/m²)" value={ed.valorM2Mercado} name="valorM2Mercado" type="number"
                            isEditing={isEditing} onChange={set}
                            display={ed.valorM2Mercado ? <span className="font-bold text-pink-400">{fmtBRL(ed.valorM2Mercado)}/m²</span> : undefined} />
                        <EF label="Preço Sugerido para Este Lote (R$/m²)" value={ed.valorM2Sugerido} name="valorM2Sugerido" type="number"
                            isEditing={isEditing} onChange={set}
                            display={ed.valorM2Sugerido ? <span className="font-bold text-green-400">{fmtBRL(ed.valorM2Sugerido)}/m²</span> : undefined} />

                        {/* Margem de negociação calculada */}
                        {m2Atual > 0 && m2Mercado > 0 && (
                            <Field label="Margem de Negociação Estimada"
                                value={<span className={`font-bold ${margNeg >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    {margNeg >= 0 ? `+${margNeg.toFixed(1)}%` : `${margNeg.toFixed(1)}%`} {margNeg >= 0 ? '↑ acima do pedido' : '↓ abaixo do pedido'}
                                </span>} />
                        )}

                        <EF label="VGV Estimado (Valor Geral de Vendas)" value={ed.vgvEstimado} name="vgvEstimado" type="number"
                            isEditing={isEditing} onChange={set}
                            display={ed.vgvEstimado ? <span className="font-bold text-green-400">{fmtBRL(ed.vgvEstimado)}</span> : undefined} />
                        <EF label="Margem de Lucro Esperada" value={ed.margemLucroEsperada} name="margemLucroEsperada" type="number" unit="%"
                            isEditing={isEditing} onChange={set}
                            display={ed.margemLucroEsperada ? <span className={`font-bold ${(ed.margemLucroEsperada || 0) >= 20 ? 'text-green-400' : (ed.margemLucroEsperada || 0) >= 10 ? 'text-yellow-400' : 'text-red-400'}`}>{ed.margemLucroEsperada}%</span> : undefined} />
                        <EF label="Prazo de Retorno Estimado" value={ed.prazoRetornoMeses} name="prazoRetornoMeses" type="number" unit="meses"
                            isEditing={isEditing} onChange={set}
                            display={ed.prazoRetornoMeses ? <span className="font-semibold">{ed.prazoRetornoMeses} meses ({(ed.prazoRetornoMeses / 12).toFixed(1)} anos)</span> : undefined} />
                        <EF label="Valorização Anual Estimada" value={ed.valorizacaoAnualEstimada} name="valorizacaoAnualEstimada" type="number" unit="% a.a."
                            isEditing={isEditing} onChange={set}
                            display={ed.valorizacaoAnualEstimada ? <span className={`font-bold ${(ed.valorizacaoAnualEstimada || 0) >= 10 ? 'text-green-400' : 'text-yellow-400'}`}>{ed.valorizacaoAnualEstimada}% a.a.</span> : undefined} />

                        {/* Comparativo com benchmark */}
                        {m2Sugerido > 0 && mediaM2 > 0 && (
                            <Field label="Posicionamento vs. Benchmark"
                                value={<span className={`font-bold text-sm ${diffSugerido <= 0 ? 'text-green-400' : diffSugerido <= 10 ? 'text-yellow-400' : 'text-red-400'}`}>
                                    {diffSugerido <= 0 ? `${Math.abs(diffSugerido).toFixed(1)}% abaixo` : `${diffSugerido.toFixed(1)}% acima`} da média ({fmtBRL(mediaM2)}/m²)
                                </span>} />
                        )}
                    </div>
                </Card>
            </div>

            {/* ═══ SEÇÃO 6 – RISCOS DE MERCADO ════════════════════════════════ */}
            <div>
                <SHead n={6} title="Riscos de Mercado" sub="Fatores de risco e sensibilidade"
                    pts={10} score={sRis} max={10} onEdit={onStartEdit} isEditing={isEditing} color="bg-orange-700" />

                <Card title="Matriz de Riscos" icon="⚠️" accent="border-orange-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                            { label: 'Risco de Liquidez', name: 'riscoLiquidez', val: ed.riscoLiquidez, opts: ['Baixo', 'Médio', 'Alto'] },
                            { label: 'Risco de Inadimplência', name: 'riscoInadimplencia', val: ed.riscoInadimplencia, opts: ['Baixo', 'Médio', 'Alto'] },
                            { label: 'Risco de Concorrência', name: 'riscoConcorrencia', val: ed.riscoConcorrencia, opts: ['Baixo', 'Médio', 'Alto'] },
                            { label: 'Sensibilidade a Preço', name: 'sensibilidadePreco', val: ed.sensibilidadePreco, opts: ['Baixa', 'Média', 'Alta'] },
                        ].map(item => (
                            <EF key={item.name} label={item.label} value={item.val} name={item.name}
                                type="select" options={item.opts} isEditing={isEditing} onChange={set}
                                display={item.val ? (
                                    <div className={`rounded-xl p-3 text-center border ${item.val === 'Baixo' || item.val === 'Baixa' ? 'bg-green-500/10 border-green-500/30' : item.val === 'Alto' || item.val === 'Alta' ? 'bg-red-500/10 border-red-500/30' : 'bg-yellow-500/10 border-yellow-500/30'}`}>
                                        <div className={`text-lg font-black ${item.val === 'Baixo' || item.val === 'Baixa' ? 'text-green-400' : item.val === 'Alto' || item.val === 'Alta' ? 'text-red-400' : 'text-yellow-400'}`}>{item.val}</div>
                                    </div>
                                ) : undefined} />
                        ))}
                    </div>
                </Card>
            </div>

            {/* ═══ SEÇÃO 7 – DOCUMENTOS ════════════════════════════════════════ */}
            <div>
                <SHead n={7} title="Estudos e Relatórios de Mercado" sub={`${docs.length} documento${docs.length !== 1 ? 's' : ''} — 5 pts ≥1 · 8 pts ≥3`}
                    pts={10} score={sDcs} max={10} color="bg-purple-800" />

                <Card title="Upload de Documentos Mercadológicos" icon="📁" accent="border-purple-500/20">
                    <DocUploadZone title="Relatórios e Pesquisas de Mercado"
                        labels={['Pesquisa de Mercado', 'PTAM / Laudo de Avaliação (NBR 14653)', 'Relatório de Demanda', 'Planilha de Benchmark', 'Estudo de Viabilidade', 'Relatório VGV', 'Fotos de Concorrentes']}
                        docs={docs} onUpload={uploadDoc} onDelete={delDoc} uploading={uploading} />
                </Card>
            </div>

            {/* ═══ PARECER MERCADOLÓGICO ═══════════════════════════════════════ */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-9 h-9 bg-slate-600 rounded-full flex items-center justify-center text-white font-bold text-sm">8</div>
                    <h3 className="text-lg font-bold text-white">Parecer Mercadológico</h3>
                </div>
                <div className="space-y-4">
                    {/* Pendências automáticas */}
                    {(() => {
                        const criticos: string[] = [];
                        const atencao: string[] = [];
                        if (!ed.demandaImobiliaria) criticos.push('Demanda imobiliária não avaliada');
                        if (!ed.velocidadeAbsorcao) criticos.push('Velocidade de absorção não informada');
                        if (!ed.valorM2Mercado) atencao.push('Preço médio de mercado (R$/m²) não informado — impede análise de precificação');
                        if (emprs.length === 0) atencao.push('Nenhum empreendimento comparável cadastrado — benchmark ausente');
                        if (!ed.margemLucroEsperada) atencao.push('Margem de lucro não estimada');
                        if (docs.length === 0) atencao.push('Nenhum relatório ou estudo de mercado anexado');
                        if (!ed.crescimentoPopulacional) atencao.push('Crescimento populacional não informado');
                        return (
                            <div className="space-y-2">
                                {criticos.map((c, i) => (
                                    <div key={i} className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                                        <ExclamationTriangleIcon className="w-4 h-4 text-red-400 flex-shrink-0" />
                                        <p className="text-xs text-red-300">{c}</p>
                                    </div>
                                ))}
                                {atencao.map((a, i) => (
                                    <div key={i} className="flex items-center gap-2 p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                                        <ExclamationTriangleIcon className="w-4 h-4 text-orange-400 flex-shrink-0" />
                                        <p className="text-xs text-orange-300">{a}</p>
                                    </div>
                                ))}
                                {criticos.length === 0 && atencao.length === 0 && (
                                    <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-center">
                                        <p className="text-xs text-green-400 font-bold">✅ Análise mercadológica completa — sem pendências críticas</p>
                                    </div>
                                )}
                            </div>
                        );
                    })()}

                    {/* Parecer automático */}
                    <div className={`p-5 rounded-xl border-l-4 ${total >= 80 ? 'bg-green-900/20 border-green-500' : total >= 60 ? 'bg-orange-900/20 border-orange-500' : 'bg-red-900/20 border-red-500'}`}>
                        <p className="text-xs font-bold text-white uppercase tracking-wide mb-2">📊 Parecer Automático — Score {total}/100</p>
                        <p className="text-sm text-slate-200 leading-relaxed">
                            {total >= 80 && `Mercado forte e atrativo. ${ed.localizacaoEstrategica === 'Alta' ? 'Localização estratégica confirmada. ' : ''}${ed.demandaImobiliaria === 'Alta' ? 'Alta demanda imobiliária ativa. ' : ''}${ed.velocidadeAbsorcao === 'Rápida' ? 'Absorção rápida esperada. ' : ''}${ed.margemLucroEsperada ? `Margem estimada de ${ed.margemLucroEsperada}%. ` : ''}${emprs.length > 0 ? `Benchmark com ${emprs.length} comparável${emprs.length > 1 ? 'is' : ''} mapeado${emprs.length > 1 ? 's' : ''}. ` : ''}Operação indicada para aquisição prioritária.`}
                            {total >= 60 && total < 80 && `Mercado consistente com boa viabilidade. ${!ed.valorM2Mercado ? 'Precificação ainda sem referencial de mercado. ' : ''}${emprs.length === 0 ? 'Benchmark sem comparáveis cadastrados. ' : ''}${ed.riscoLiquidez === 'Alto' ? 'Atenção ao risco de liquidez. ' : ''}Recomenda-se aprofundar análise de demanda e precificação antes de avançar.`}
                            {total >= 40 && total < 60 && `Mercado sensível com pontos de atenção. ${!ed.demandaImobiliaria ? 'Demanda não avaliada. ' : ed.demandaImobiliaria === 'Baixa' ? 'Baixa demanda imobiliária identificada. ' : ''}${!ed.valorM2Mercado ? 'Sem referencial de preço de mercado. ' : ''}${emprs.length === 0 ? 'Nenhum comparável mapeado. ' : ''}Necessário estudo aprofundado antes de qualquer decisão de aquisição.`}
                            {total < 40 && 'Análise mercadológica incompleta. Preencha os indicadores de demanda, precificação e benchmark para obter um parecer confiável.'}
                        </p>
                    </div>

                    {/* Notas do analista */}
                    <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-5">
                        <label className="block text-xs font-semibold text-white mb-2 uppercase tracking-wide">Notas do Analista de Mercado</label>
                        <textarea value={ed.obsMercado || ''} onChange={e => { set('obsMercado', e.target.value); onSave?.({ obsMercado: e.target.value }, true); }}
                            placeholder="Contexto local, tendências identificadas, oportunidades, sazonalidade, comentários sobre concorrência, condições de negociação..."
                            rows={4} className="w-full px-4 py-3 bg-slate-700/50 text-white border border-slate-600 rounded-xl text-sm resize-none focus:outline-none focus:ring-1 focus:ring-pink-500 placeholder-slate-500" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MercadologicaTab;
