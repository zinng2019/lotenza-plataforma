import React, { useState, useRef } from 'react';
import { Lote, DocUpload } from '../types';
import { calculateArchitectureScore } from '../utils/scoring';
import { uploadFile } from '../services/firebaseService';
import { DocumentTextIcon, CheckBadgeIcon, DownloadIcon, DeleteIcon, ExclamationTriangleIcon } from './ui/Icons';

interface ArquiteturaTabProps {
    lote: Lote;
    isEditing?: boolean;
    onSave?: (updatedLote: Partial<Lote>, keepEditing?: boolean) => void;
    onStartEdit?: () => void;
    showScoring?: boolean;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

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
    options?: string[]; unit?: string;
    isEditing: boolean; onChange: (n: string, v: any) => void;
    className?: string; display?: React.ReactNode;
}> = ({ label, value, name, type = 'text', options, unit, isEditing, onChange, className = '', display }) => {
    if (!isEditing) return (
        <Field label={label} className={className}
            value={display ?? (value !== undefined && value !== null && value !== ''
                ? (unit ? `${value} ${unit}` : String(value))
                : undefined)} />
    );
    const cls = 'w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500';
    return (
        <div className={className}>
            <label className="block text-xs font-medium text-white mb-1">{label}{unit && <span className="text-white ml-1">({unit})</span>}</label>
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

const SectionHead: React.FC<{ n: number; title: string; sub?: string; pts: number; score: number; max: number; onEdit?: () => void; isEditing?: boolean; color?: string }> = ({ n, title, sub, pts, score, max, onEdit, isEditing, color = 'bg-indigo-600' }) => (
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
            <button onClick={onEdit} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-all">✏️ Editar</button>
        )}
    </div>
);

// ─── DocUploadZone ────────────────────────────────────────────────────────────

const DocUploadZone: React.FC<{
    title: string; labels: string[]; docs: DocUpload[];
    onUpload: (f: File[]) => Promise<void>; onDelete: (id: string) => void;
    uploading: boolean; accept?: string;
}> = ({ title, labels, docs, onUpload, onDelete, uploading, accept = '.pdf,.jpg,.jpeg,.png,.webp,.dwg,.dxf,.zip' }) => {
    const [drag, setDrag] = useState(false);
    const ref = useRef<HTMLInputElement>(null);
    const icon = (ft: string) => ft.includes('pdf') ? '📄' : ft.includes('image') ? '🖼️' : ft.includes('dwg') || ft.includes('dxf') ? '📐' : ft.includes('zip') ? '🗜️' : '📁';
    const fmtSize = (b?: number) => !b ? '' : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`;
    return (
        <div className="mt-4 bg-slate-900/40 rounded-xl border border-slate-700/50 p-4">
            <div className="flex items-center justify-between mb-2">
                <h5 className="text-xs font-bold text-indigo-400 uppercase tracking-wider">{title}</h5>
                <span className="text-xs text-white">{docs.length} arquivo{docs.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
                {labels.map(l => <span key={l} className="px-1.5 py-0.5 text-xs bg-slate-700/70 text-white rounded border border-slate-600/40">{l}</span>)}
            </div>
            <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                onDrop={async e => { e.preventDefault(); setDrag(false); const f = Array.from(e.dataTransfer.files); if (f.length) await onUpload(f); }}
                onClick={() => ref.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${drag ? 'border-indigo-400 bg-indigo-400/10' : 'border-slate-600 hover:border-indigo-700/60 hover:bg-slate-700/20'}`}>
                <input ref={ref} type="file" multiple accept={accept} className="hidden"
                    onChange={async e => { const f = Array.from(e.target.files || []); if (f.length) await onUpload(f); e.target.value = ''; }} />
                <svg className="w-7 h-7 mx-auto mb-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-xs text-white">Arraste ou <span className="text-indigo-400">clique para selecionar</span></p>
                <p className="text-xs text-slate-100 mt-0.5">PDF, JPG, DWG, ZIP • múltiplos arquivos</p>
            </div>
            {uploading && (
                <div className="mt-2 flex items-center gap-2 text-xs text-indigo-400">
                    <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    Enviando arquivos...
                </div>
            )}
            {docs.length > 0 && (
                <div className="mt-3 space-y-1.5">
                    {docs.map(d => (
                        <div key={d.id} className="flex items-center justify-between px-3 py-2 bg-slate-800/60 rounded-lg border border-slate-700/40 hover:border-slate-600 transition-colors">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-base flex-shrink-0">{icon(d.fileType)}</span>
                                <div className="min-w-0">
                                    <p className="text-xs text-white truncate max-w-xs">{d.name}</p>
                                    <p className="text-xs text-white">{new Date(d.uploadedAt).toLocaleDateString('pt-BR')}{d.size ? ` · ${fmtSize(d.size)}` : ''}</p>
                                </div>
                            </div>
                            <div className="flex gap-1 flex-shrink-0">
                                {d.url && openPDF ? (
                                    <button onClick={() => openPDF(d.url!, d.name)} className="p-1.5 text-white hover:text-indigo-400 transition-colors rounded" title="Visualizar"><EyeIcon className="w-4 h-4" /></button>
                                ) : d.url && (
                                    <a href={d.url} target="_blank" rel="noopener noreferrer" className="p-1.5 text-white hover:text-indigo-400 transition-colors rounded"><DownloadIcon /></a>
                                )}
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

const ArquiteturaTab: React.FC<ArquiteturaTabProps> = ({ lote, isEditing = false, onSave, onCancel, onStartEdit, showScoring = false }) => {
    const [ed, setEd] = useState<Partial<Lote>>(lote);
    const [docs, setDocs] = useState<DocUpload[]>(lote.docArquitetura || []);
    const [uploading, setUploading] = useState<string | null>(null);
    const { openPDF } = usePDFViewer();

    React.useEffect(() => {
        if (isEditing) {
            setEd(prev => ({
                ...prev,
                docArquitetura: lote.docArquitetura,
            }));
        } else {
            setEd(lote);
        }
        setDocs(lote.docArquitetura || []);
    }, [lote, isEditing]);

    const set = (n: string, v: any) => setEd(p => ({ ...p, [n]: v }));
    const save = () => onSave && onSave(ed);

    const upload = async (subcat: string, files: File[]) => {
        setUploading(subcat);
        const updated = [...docs];
        for (const file of files) {
            try {
                const safe = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                const url = await uploadFile(file, `docs/${lote.id}/arquitetura/${subcat}/${safe}`);
                updated.push({ id: `${Date.now()}_${Math.random().toString(36).slice(2)}`, name: file.name, url, uploadedAt: new Date().toISOString(), fileType: file.type, size: file.size });
            } catch (e) { console.error(e); }
        }
        setDocs(updated);
        onSave?.({ docArquitetura: updated }, true);
        setUploading(null);
    };

    const del = (id: string) => {
        const updated = docs.filter(d => d.id !== id);
        setDocs(updated);
        onSave?.({ docArquitetura: updated }, true);
    };

    // Sub-scores
    const sImpl = (ed.estudoImplantacao ? 8 : 0) + (ed.orientacaoCardinalLote ? 5 : 0) + (ed.aproveitamentoTopografia ? 5 : 0) + (ed.posicionamentoOtimizado ? 4 : 0) + (ed.respeitoAfastamentos ? 3 : 0);
    const sConf = (ed.orientacaoSolar ? 5 : 0) + (ed.ventilacaoCruzada ? 5 : 0) + (ed.controleInsolacao ? 4 : 0) + (ed.iluminacaoNatural ? 3 : 0) + (ed.confortoTermico ? 3 : 0);
    const sProg = (ed.programaDefinido ? 5 : 0) + (ed.setorizacaoAdequada ? 4 : 0) + (ed.fluxosBemResolvidos ? 3 : 0) + (ed.flexibilidadeEspacos ? 2 : 0) + (ed.adaptacaoFutura ? 1 : 0);
    const sSust = (ed.materiaisSustentaveis ? 3 : 0) + (ed.sistemaSustentavel ? 3 : 0) + (ed.energiaSolar ? 3 : 0) + (ed.captacaoChuva ? 3 : 0) + (ed.reusoAguas ? 3 : 0);
    const sEst = (ed.identidadeClara ? 3 : 0) + (ed.diferencialCompetitivo ? 3 : 0) + (ed.adequacaoPublico ? 2 : 0) + (ed.valorPercebido === 'Alto' ? 2 : 0);
    const sDocs = docs.length >= 5 ? 15 : docs.length >= 3 ? 10 : docs.length >= 1 ? 5 : 0;
    const total = Math.min(100, sImpl + sConf + sProg + sSust + sEst + sDocs);

    const tColor = total >= 80 ? '#4ade80' : total >= 60 ? '#a78bfa' : total >= 40 ? '#fb923c' : '#f87171';
    const tLabel = total >= 80 ? '🟢 Estratégico' : total >= 60 ? '🟣 Moderada' : total >= 40 ? '🟠 Frágil' : '🔴 Crítico';
    const tBg = total >= 80 ? 'bg-green-500/10 border-green-500/40' : total >= 60 ? 'bg-indigo-500/10 border-indigo-500/40' : total >= 40 ? 'bg-orange-500/10 border-orange-500/40' : 'bg-red-500/10 border-red-500/40';
    const barC = total >= 80 ? 'bg-green-500' : total >= 60 ? 'bg-indigo-400' : total >= 40 ? 'bg-orange-500' : 'bg-red-500';

    // Dados de Engenharia (lidos, não editados aqui)
    const ca = lote.coeficienteAproveitamento;
    const area = lote.metragem || 0;
    const areaMax = ca && area ? area * ca : null;
    const fmtM2 = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} m²`;

    // Orientação solar helpers
    const oriMap: Record<string, string> = { Norte: '↑', Sul: '↓', Leste: '→', Oeste: '←', Nordeste: '↗', Noroeste: '↖', Sudeste: '↘', Sudoeste: '↙' };
    const oriColor: Record<string, string> = { Norte: 'text-yellow-400', Sul: 'text-blue-400', Leste: 'text-orange-400', Oeste: 'text-purple-400', Nordeste: 'text-green-400', Noroeste: 'text-cyan-400', Sudeste: 'text-amber-400', Sudoeste: 'text-rose-400' };

    const sustCount = [ed.energiaSolar, ed.captacaoChuva, ed.reusoAguas, ed.materiaisSustentaveis, ed.sistemaSustentavel].filter(Boolean).length;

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
                              <div className="text-xs text-white uppercase tracking-widest mb-0.5">Score Arquitetônico</div>
                              <div className="text-lg font-bold" style={{ color: tColor }}>{tLabel}</div>
                              <div className="text-xs text-white mt-1">{docs.length} projeto{docs.length !== 1 ? 's' : ''} anexado{docs.length !== 1 ? 's' : ''}</div>
                          </div>
                      </div>

                      <div className="flex-1 grid grid-cols-6 gap-2">
                          {[
                              { label: 'Implantação', pts: sImpl, max: 25, c: 'text-indigo-400' },
                              { label: 'Conforto', pts: sConf, max: 20, c: 'text-yellow-400' },
                              { label: 'Programa', pts: sProg, max: 15, c: 'text-blue-400' },
                              { label: 'Sustent.', pts: sSust, max: 15, c: 'text-green-400' },
                              { label: 'Estética', pts: sEst, max: 10, c: 'text-pink-400' },
                              { label: 'Projetos', pts: sDocs, max: 15, c: 'text-purple-400' },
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
                              <button onClick={save} className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs hover:bg-indigo-500">Salvar</button>
                          </div>
                      )}
                  </div>
                  <div className="mt-4 w-full bg-slate-800 rounded-full h-2">
                      <div className={`h-2 rounded-full transition-all duration-700 ${barC}`} style={{ width: `${total}%` }} />
                  </div>
              </div>
            )}

            {/* ═══ CONTEXTO DO PROJETO ════════════════════════════════════════ */}
            <div>
                <SectionHead n={0} title="Contexto do Projeto" sub="Definição da tipologia e do público-alvo"
                    pts={0} score={0} max={1} onEdit={onStartEdit} isEditing={isEditing} color="bg-slate-600" />
                <Card title="Identidade do Projeto" icon="🏗️">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <EF label="Tipo de Terreno" value={ed.tipoTerreno} name="tipoTerreno" type="select"
                            options={['Urbano', 'Rural']} isEditing={isEditing} onChange={set}
                            display={ed.tipoTerreno ? <span className="px-2 py-0.5 bg-slate-700 text-white rounded text-xs font-semibold">{ed.tipoTerreno}</span> : undefined} />
                        <EF label="Tipologia do Projeto" value={ed.tipologiaProjeto} name="tipologiaProjeto" type="select"
                            options={['Residencial Unifamiliar', 'Residencial Multifamiliar', 'Comercial', 'Misto Res./Com.', 'Industrial', 'Institucional', 'Hotel/Pousada', 'Outro']}
                            isEditing={isEditing} onChange={set} />
                        <EF label="Objetivo / Vocação" value={ed.objetivoProjeto} name="objetivoProjeto"
                            isEditing={isEditing} onChange={set} />
                        <EF label="Perfil Construtivo" value={ed.perfilConstrucao} name="perfilConstrucao" type="select"
                            options={['Econômico', 'Padrão Baixo', 'Padrão Médio', 'Padrão Alto', 'Luxo', 'Super Luxo']}
                            isEditing={isEditing} onChange={set} />
                        <EF label="Público-Alvo" value={ed.publicoAlvo} name="publicoAlvo"
                            isEditing={isEditing} onChange={set} />
                        <EF label="Nº de Unidades Previstas" value={ed.numeroUnidadesPrevistas} name="numeroUnidadesPrevistas"
                            type="number" isEditing={isEditing} onChange={set} />
                        <EF label="Área Média por Unidade" value={ed.areaMediaUnidade} name="areaMediaUnidade"
                            type="number" unit="m²" isEditing={isEditing} onChange={set} />
                        <EF label="Nº de Pavimentos Projetados" value={ed.numeroPavimentosProjeto} name="numeroPavimentosProjeto"
                            type="number" unit="pav." isEditing={isEditing} onChange={set} />
                    </div>
                </Card>
            </div>

            {/* ═══ SEÇÃO 1 – IMPLANTAÇÃO ══════════════════════════════════════ */}
            <div>
                <SectionHead n={1} title="Implantação e Aproveitamento" sub="Ocupação, orientação e relação com o terreno"
                    pts={25} score={sImpl} max={25} onEdit={onStartEdit} isEditing={isEditing} />

                {/* Banner: dados de Engenharia */}
                {(ca || lote.recuoFrente !== undefined || lote.limitePavimentos) && (
                    <div className="mb-4 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                        <p className="text-xs text-indigo-400 font-bold uppercase tracking-wide mb-2">📐 Parâmetros da Engenharia (referência)</p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {ca && <div className="text-center"><p className="text-xl font-black text-amber-400">{ca}×</p><p className="text-xs text-white">CA</p></div>}
                            {areaMax && <div className="text-center"><p className="text-xl font-black text-amber-300">{fmtM2(areaMax)}</p><p className="text-xs text-white">Área Máx.</p></div>}
                            {lote.limitePavimentos && <div className="text-center"><p className="text-xl font-black text-blue-400">{lote.limitePavimentos}</p><p className="text-xs text-white">Gabarito</p></div>}
                            {lote.recuoFrente !== undefined && <div className="text-center"><p className="text-xl font-black text-purple-400">{lote.recuoFrente}m</p><p className="text-xs text-white">Recuo Frente</p></div>}
                        </div>
                    </div>
                )}

                <Card title="Análise de Implantação" icon="🗺️" accent="border-indigo-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <EF label="Estudo de implantação realizado?" value={ed.estudoImplantacao} name="estudoImplantacao"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.estudoImplantacao} />} />
                        <EF label="Aproveitamento da topografia?" value={ed.aproveitamentoTopografia} name="aproveitamentoTopografia"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.aproveitamentoTopografia} />} />
                        <EF label="Posicionamento otimizado?" value={ed.posicionamentoOtimizado} name="posicionamentoOtimizado"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.posicionamentoOtimizado} />} />
                        <EF label="Respeito aos afastamentos?" value={ed.respeitoAfastamentos} name="respeitoAfastamentos"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.respeitoAfastamentos} />} />
                        <EF label="Implantação compatível com zoneamento?" value={ed.implantacaoCompativel} name="implantacaoCompativel"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.implantacaoCompativel} />} />
                        <EF label="Área construída compatível com lote?" value={ed.areaConstruidaCompativel} name="areaConstruidaCompativel"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.areaConstruidaCompativel} />} />

                        {/* Orientação cardinal — campo essencial */}
                        <EF label="Orientação Cardinal do Lote" value={ed.orientacaoCardinalLote} name="orientacaoCardinalLote" type="select"
                            options={['Norte', 'Sul', 'Leste', 'Oeste', 'Nordeste', 'Noroeste', 'Sudeste', 'Sudoeste']}
                            isEditing={isEditing} onChange={set}
                            display={ed.orientacaoCardinalLote ? (
                                <span className={`text-base font-bold ${oriColor[ed.orientacaoCardinalLote] || 'text-white'}`}>
                                    {oriMap[ed.orientacaoCardinalLote]} {ed.orientacaoCardinalLote}
                                </span>
                            ) : undefined} />
                        <EF label="Fachada Principal" value={ed.fachadaPrincipal} name="fachadaPrincipal"
                            isEditing={isEditing} onChange={set} />
                    </div>
                    <EF label="Observações de Implantação" value={ed.obsImplantacao} name="obsImplantacao"
                        type="textarea" isEditing={isEditing} onChange={set} className="mt-4" />

                    <DocUploadZone title="Uploads de Implantação"
                        labels={['Planta de Situação', 'Planta de Implantação', 'Croqui', 'DWG/CAD', 'Estudo Preliminar', 'KML']}
                        docs={docs.filter(d => ['situacao', 'implantacao', 'croqui'].some(k => d.name.toLowerCase().includes(k)))}
                        onUpload={f => upload('implantacao', f)} onDelete={del}
                        uploading={uploading === 'implantacao'} />
                </Card>
            </div>

            {/* ═══ SEÇÃO 2 – CONFORTO AMBIENTAL ═══════════════════════════════ */}
            <div>
                <SectionHead n={2} title="Conforto Ambiental Passivo" sub="Estratégias bioclimáticas do projeto"
                    pts={20} score={sConf} max={20} onEdit={onStartEdit} isEditing={isEditing} color="bg-yellow-700" />

                <Card title="Estratégias Bioclimáticas" icon="☀️" accent="border-yellow-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                        <EF label="Orientação solar considerada?" value={ed.orientacaoSolar} name="orientacaoSolar"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.orientacaoSolar} />} />
                        <EF label="Análise de Insolação" value={ed.analiseInsolacao} name="analiseInsolacao" type="select"
                            options={['Adequada', 'Parcial', 'Desfavorável']} isEditing={isEditing} onChange={set}
                            display={ed.analiseInsolacao ? (
                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${ed.analiseInsolacao === 'Adequada' ? 'bg-green-500/20 text-green-300' : ed.analiseInsolacao === 'Parcial' ? 'bg-yellow-500/20 text-yellow-300' : 'bg-red-500/20 text-red-300'}`}>{ed.analiseInsolacao}</span>
                            ) : undefined} />
                        <EF label="Ventilação cruzada prevista?" value={ed.ventilacaoCruzada} name="ventilacaoCruzada"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.ventilacaoCruzada} />} />
                        <EF label="Ventilação predominante" value={ed.ventilacaoPredominante} name="ventilacaoPredominante"
                            isEditing={isEditing} onChange={set} />
                        <EF label="Controle de insolação excessiva?" value={ed.controleInsolacao} name="controleInsolacao"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.controleInsolacao} />} />
                        <EF label="Iluminação natural aproveitada?" value={ed.iluminacaoNatural} name="iluminacaoNatural"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.iluminacaoNatural} />} />
                        <EF label="Estratégias de conforto térmico?" value={ed.confortoTermico} name="confortoTermico"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.confortoTermico} />} />
                    </div>

                    {/* Visual da rosa dos ventos / orientação */}
                    {!isEditing && ed.orientacaoCardinalLote && (
                        <div className="flex items-center gap-4 p-3 bg-slate-900/40 rounded-xl border border-slate-700/50 mb-4">
                            <div className="text-4xl">{oriMap[ed.orientacaoCardinalLote] || '?'}</div>
                            <div>
                                <p className={`text-sm font-bold ${oriColor[ed.orientacaoCardinalLote] || 'text-white'}`}>Orientação: {ed.orientacaoCardinalLote}</p>
                                <p className="text-xs text-white mt-0.5">
                                    {ed.orientacaoCardinalLote === 'Norte' && 'Fachada Norte — ideal para captação solar no inverno (hemisfério sul)'}
                                    {ed.orientacaoCardinalLote === 'Sul' && 'Fachada Sul — sombreada o ano todo, boa para climas quentes'}
                                    {ed.orientacaoCardinalLote === 'Leste' && 'Fachada Leste — sol da manhã, mais ameno'}
                                    {ed.orientacaoCardinalLote === 'Oeste' && 'Fachada Oeste — sol da tarde, insolação intensa — exige proteção'}
                                    {ed.orientacaoCardinalLote === 'Nordeste' && 'Nordeste — boa captação solar e ventilação em grande parte do Brasil'}
                                    {ed.orientacaoCardinalLote === 'Noroeste' && 'Noroeste — sol da tarde quente, exige brises e proteções'}
                                    {ed.orientacaoCardinalLote === 'Sudeste' && 'Sudeste — sol da manhã suave, boa ventilação'}
                                    {ed.orientacaoCardinalLote === 'Sudoeste' && 'Sudoeste — boa sombra no verão, frio no inverno'}
                                </p>
                            </div>
                        </div>
                    )}

                    {!isEditing && sConf < 10 && (
                        <div className="flex items-start gap-2 p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                            <ExclamationTriangleIcon className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-orange-300">Estratégias de conforto ambiental incompletas. Projetos sem análise bioclimática tendem a ter maior consumo energético e menor valorização.</p>
                        </div>
                    )}

                    <DocUploadZone title="Uploads de Conforto"
                        labels={['Estudo Bioclimático', 'Análise Solar', 'Rosa dos Ventos', 'Carta Solar', 'Simulação Térmica']}
                        docs={docs.filter(d => ['bioclimat', 'solar', 'vento', 'termic'].some(k => d.name.toLowerCase().includes(k)))}
                        onUpload={f => upload('conforto', f)} onDelete={del}
                        uploading={uploading === 'conforto'} />
                </Card>
            </div>

            {/* ═══ SEÇÃO 3 – PROGRAMA E FUNCIONALIDADE ════════════════════════ */}
            <div>
                <SectionHead n={3} title="Programa e Funcionalidade" sub="Definição funcional e espacial do projeto"
                    pts={15} score={sProg} max={15} onEdit={onStartEdit} isEditing={isEditing} color="bg-blue-700" />

                <Card title="Programa de Necessidades" icon="📋" accent="border-blue-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <EF label="Programa de necessidades definido?" value={ed.programaDefinido} name="programaDefinido"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.programaDefinido} />} />
                        <EF label="Setorização funcional adequada?" value={ed.setorizacaoAdequada} name="setorizacaoAdequada"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.setorizacaoAdequada} />} />
                        <EF label="Fluxos internos bem resolvidos?" value={ed.fluxosBemResolvidos} name="fluxosBemResolvidos"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.fluxosBemResolvidos} />} />
                        <EF label="Flexibilidade dos espaços?" value={ed.flexibilidadeEspacos} name="flexibilidadeEspacos"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.flexibilidadeEspacos} />} />
                        <EF label="Possibilidade de adaptação futura?" value={ed.adaptacaoFutura} name="adaptacaoFutura"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.adaptacaoFutura} />} />
                    </div>

                    {/* Resumo do programa quando definido */}
                    {(ed.numeroUnidadesPrevistas || ed.areaMediaUnidade || ed.numeroPavimentosProjeto) && !isEditing && (
                        <div className="mt-4 grid grid-cols-3 gap-3">
                            {ed.numeroUnidadesPrevistas && <div className="bg-slate-900/50 rounded-lg p-3 text-center"><p className="text-xl font-black text-blue-400">{ed.numeroUnidadesPrevistas}</p><p className="text-xs text-white">Unidades</p></div>}
                            {ed.areaMediaUnidade && <div className="bg-slate-900/50 rounded-lg p-3 text-center"><p className="text-xl font-black text-blue-400">{ed.areaMediaUnidade}m²</p><p className="text-xs text-white">Área Média</p></div>}
                            {ed.numeroPavimentosProjeto && <div className="bg-slate-900/50 rounded-lg p-3 text-center"><p className="text-xl font-black text-blue-400">{ed.numeroPavimentosProjeto}</p><p className="text-xs text-white">Pavimentos</p></div>}
                        </div>
                    )}
                </Card>
            </div>

            {/* ═══ SEÇÃO 4 – LINGUAGEM E VOLUMETRIA ══════════════════════════ */}
            <div>
                <SectionHead n={4} title="Linguagem, Volumetria e Identidade" sub="Conceito arquitetônico e expressão formal"
                    pts={10} score={sEst} max={10} onEdit={onStartEdit} isEditing={isEditing} color="bg-pink-700" />

                <Card title="Conceito e Estética" icon="🎨" accent="border-pink-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <EF label="Planta baixa desenvolvida?" value={ed.plantaBaixaDesenvolvida} name="plantaBaixaDesenvolvida"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.plantaBaixaDesenvolvida} />} />
                        <EF label="Planta de cobertura desenvolvida?" value={ed.plantaCoberturaDesenvolvida} name="plantaCoberturaDesenvolvida"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.plantaCoberturaDesenvolvida} />} />
                        <EF label="Volumetria coerente com contexto?" value={ed.volumetriaCoerente} name="volumetriaCoerente"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.volumetriaCoerente} />} />
                        <EF label="Linguagem arquitetônica definida?" value={ed.linguagemDefinida} name="linguagemDefinida"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.linguagemDefinida} />} />
                        <EF label="Harmonia com o entorno?" value={ed.harmoniaEntorno} name="harmoniaEntorno"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.harmoniaEntorno} />} />
                        <EF label="Identidade arquitetônica clara?" value={ed.identidadeClara} name="identidadeClara"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.identidadeClara} />} />
                        <EF label="Diferencial estético competitivo?" value={ed.diferencialCompetitivo} name="diferencialCompetitivo"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.diferencialCompetitivo} />} />
                        <EF label="Adequação ao público-alvo?" value={ed.adequacaoPublico} name="adequacaoPublico"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.adequacaoPublico} />} />
                        <EF label="Valor percebido do projeto" value={ed.valorPercebido} name="valorPercebido"
                            type="select" options={['Baixo', 'Médio', 'Alto']} isEditing={isEditing} onChange={set}
                            display={ed.valorPercebido ? (
                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${ed.valorPercebido === 'Alto' ? 'bg-green-500/20 text-green-300' : ed.valorPercebido === 'Médio' ? 'bg-yellow-500/20 text-yellow-300' : 'bg-red-500/20 text-red-300'}`}>{ed.valorPercebido}</span>
                            ) : undefined} />
                        <EF label="Estilo Arquitetônico" value={ed.estiloArquitetonico} name="estiloArquitetonico"
                            type="select" options={['Contemporâneo', 'Minimalista', 'Moderno', 'Colonial', 'Neoclássico', 'Industrial', 'Rústico', 'Tropical', 'Outro']}
                            isEditing={isEditing} onChange={set} />
                        <EF label="Materiais Predominantes" value={ed.materiaisPredominantes} name="materiaisPredominantes"
                            isEditing={isEditing} onChange={set} />
                        <EF label="Potencial de Valorização" value={ed.potencialValorizacao} name="potencialValorizacao"
                            isEditing={isEditing} onChange={set} />
                    </div>

                    <DocUploadZone title="Plantas, Renders e Fachadas"
                        labels={['Planta Baixa', 'Planta Cobertura', 'Cortes', 'Fachadas/Elevações', 'Render/Perspectiva', 'Maquete']}
                        docs={docs.filter(d => ['planta', 'render', 'facha', 'corte', 'eleva', 'maquete', 'perspect'].some(k => d.name.toLowerCase().includes(k)))}
                        onUpload={f => upload('linguagem', f)} onDelete={del}
                        uploading={uploading === 'linguagem'} />
                </Card>
            </div>

            {/* ═══ SEÇÃO 5 – SUSTENTABILIDADE ═════════════════════════════════ */}
            <div>
                <SectionHead n={5} title="Sustentabilidade Aplicada" sub="Práticas e tecnologias de baixo impacto"
                    pts={15} score={sSust} max={15} onEdit={onStartEdit} isEditing={isEditing} color="bg-green-700" />

                <Card title="Práticas Sustentáveis" icon="🌿" accent="border-green-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                        {/* Booleans */}
                        <EF label="Materiais sustentáveis?" value={ed.materiaisSustentaveis} name="materiaisSustentaveis"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.materiaisSustentaveis} />} />
                        <EF label="Sistema construtivo sustentável?" value={ed.sistemaSustentavel} name="sistemaSustentavel"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.sistemaSustentavel} />} />
                        <EF label="Energia solar fotovoltaica?" value={ed.energiaSolar} name="energiaSolar"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.energiaSolar} />} />
                        <EF label="Captação de água da chuva?" value={ed.captacaoChuva} name="captacaoChuva"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.captacaoChuva} />} />
                        <EF label="Reuso de águas cinzas?" value={ed.reusoAguas} name="reusoAguas"
                            type="boolean" isEditing={isEditing} onChange={set} display={<BoolBadge value={ed.reusoAguas} />} />
                        {/* Dados quantitativos */}
                        <EF label="Área de painéis solares" value={ed.areaPlacasSolares} name="areaPlacasSolares"
                            type="number" unit="m²" isEditing={isEditing} onChange={set} />
                        <EF label="Reservatório de chuva" value={ed.reservatorioChuva} name="reservatorioChuva"
                            type="number" unit="litros" isEditing={isEditing} onChange={set} />
                        <EF label="Índice de permeabilidade do projeto" value={ed.indicePermeabilidadeProjeto} name="indicePermeabilidadeProjeto"
                            type="number" unit="%" isEditing={isEditing} onChange={set}
                            display={ed.indicePermeabilidadeProjeto ? <span className={`font-semibold ${(ed.indicePermeabilidadeProjeto || 0) >= 20 ? 'text-green-400' : 'text-orange-400'}`}>{ed.indicePermeabilidadeProjeto}%</span> : undefined} />
                        <EF label="Certificação pretendida" value={ed.certificacaoSustentabilidade} name="certificacaoSustentabilidade"
                            type="select" options={['LEED', 'AQUA-HQE', 'Selo Casa Azul (CEF)', 'Procel Edifica', 'GBC Brasil Casa', 'EDGE', 'Outra']}
                            isEditing={isEditing} onChange={set}
                            display={ed.certificacaoSustentabilidade ? <span className="px-2 py-0.5 bg-green-500/20 text-green-300 rounded text-xs font-bold">{ed.certificacaoSustentabilidade}</span> : undefined} />
                    </div>

                    {/* Barra de sustentabilidade */}
                    <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-700/50">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs text-white">{sustCount}/5 práticas sustentáveis</span>
                            <span className={`text-xs font-bold ${sustCount >= 4 ? 'text-green-400' : sustCount >= 2 ? 'text-yellow-400' : 'text-red-400'}`}>
                                {sustCount >= 4 ? '🌿 Alta Sustentabilidade' : sustCount >= 2 ? '♻️ Sustentabilidade Parcial' : '⚠️ Baixa Sustentabilidade'}
                            </span>
                        </div>
                        <div className="flex gap-1.5">
                            {[ed.materiaisSustentaveis, ed.sistemaSustentavel, ed.energiaSolar, ed.captacaoChuva, ed.reusoAguas].map((v, i) => (
                                <div key={i} className={`flex-1 h-2 rounded-full ${v ? 'bg-green-400' : 'bg-slate-700'}`} />
                            ))}
                        </div>
                    </div>
                </Card>
            </div>

            {/* ═══ SEÇÃO 6 – UPLOAD CENTRAL ════════════════════════════════════ */}
            <div>
                <SectionHead n={6} title="Projetos e Documentos Arquitetônicos" sub={`${docs.length} arquivo${docs.length !== 1 ? 's' : ''} — 5 pts ≥1 · 10 pts ≥3 · 15 pts ≥5`}
                    pts={15} score={sDocs} max={15} color="bg-purple-700" />

                <Card title="Central de Upload" icon="📁" accent="border-purple-500/20">
                    <DocUploadZone title="Todos os Projetos e Documentos"
                        labels={['Estudo Preliminar', 'Anteprojeto', 'Projeto Arquitetônico', 'Memorial Descritivo', 'Paisagismo', 'Interiores', 'Perspectivas', 'Maquete Virtual', 'ART/RRT', 'Aprovação Municipal']}
                        docs={docs} onUpload={f => upload('central', f)} onDelete={del}
                        uploading={uploading === 'central'} accept=".pdf,.jpg,.jpeg,.png,.webp,.dwg,.dxf,.rvt,.skp,.zip,.rar" />
                </Card>
            </div>

            {/* ═══ PARECER ARQUITETÔNICO ══════════════════════════════════════ */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-9 h-9 bg-slate-600 rounded-full flex items-center justify-center text-white font-bold text-sm">7</div>
                    <h3 className="text-lg font-bold text-white">Parecer Arquitetônico</h3>
                </div>
                <div className="space-y-4">
                    {/* Pendências automáticas */}
                    {(() => {
                        const criticos = [];
                        const atencao = [];
                        if (!ed.estudoImplantacao) criticos.push('Estudo de implantação não realizado');
                        if (!ed.orientacaoCardinalLote) criticos.push('Orientação cardinal do lote não mapeada — essencial para conforto');
                        if (!ed.programaDefinido) criticos.push('Programa de necessidades não definido');
                        if (docs.length === 0) atencao.push('Nenhum projeto ou desenho técnico anexado');
                        if (!ed.orientacaoSolar) atencao.push('Orientação solar não avaliada');
                        if (!ed.identidadeClara) atencao.push('Identidade arquitetônica não definida');
                        if (sustCount === 0) atencao.push('Nenhuma prática sustentável prevista');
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
                                        <p className="text-xs text-green-400 font-bold">✅ Concepção arquitetônica sólida — sem pendências críticas</p>
                                    </div>
                                )}
                            </div>
                        );
                    })()}

                    {/* Parecer automático */}
                    <div className={`p-5 rounded-xl border-l-4 ${total >= 80 ? 'bg-green-900/20 border-green-500' : total >= 60 ? 'bg-indigo-900/20 border-indigo-500' : total >= 40 ? 'bg-orange-900/20 border-orange-500' : 'bg-red-900/20 border-red-500'}`}>
                        <p className="text-xs font-bold text-white uppercase tracking-wide mb-2">📐 Parecer Automático — Score {total}/100</p>
                        <p className="text-sm text-slate-200 leading-relaxed">
                            {total >= 80 && `Excelente potencial arquitetônico. ${ed.orientacaoCardinalLote ? `Lote com orientação ${ed.orientacaoCardinalLote}, ` : ''}${ed.tipologiaProjeto ? `tipologia ${ed.tipologiaProjeto}, ` : ''}${sustCount >= 3 ? `${sustCount} práticas sustentáveis previstas. ` : ''}${docs.length >= 3 ? `${docs.length} projetos anexados. ` : ''}Projeto apto para avançar para licenciamento e aprovação.`}
                            {total >= 60 && total < 80 && `Bom potencial arquitetônico com pontos de refinamento. ${!ed.estudoImplantacao ? 'Implantação ainda não formalizada. ' : ''}${sConf < 10 ? 'Estratégias de conforto bioclimático incompletas. ' : ''}${docs.length < 3 ? 'Poucos documentos técnicos anexados. ' : ''}Recomendável avançar as etapas de projeto antes de licenciar.`}
                            {total >= 40 && total < 60 && `Concepção arquitetônica frágil. Vários itens fundamentais pendentes: ${!ed.programaDefinido ? 'programa não definido, ' : ''}${!ed.estudoImplantacao ? 'implantação não estudada, ' : ''}${docs.length === 0 ? 'nenhum projeto anexado. ' : ''}Recomenda-se retornar à fase de estudo preliminar.`}
                            {total < 40 && 'Projeto em estágio muito inicial ou sem dados suficientes para análise. Preencha os campos e anexe documentos para obter um parecer mais preciso.'}
                        </p>
                    </div>

                    {/* Notas do arquiteto */}
                    <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-5">
                        <label className="block text-xs font-semibold text-white mb-2 uppercase tracking-wide">Notas do Arquiteto Responsável</label>
                        <textarea value={ed.obsEngenharia || ''} onChange={e => { set('obsEngenharia', e.target.value); onSave?.({ obsEngenharia: e.target.value }, true); }}
                            placeholder="Conceito do projeto, diretrizes de design, restrições identificadas, referências arquitetônicas, condicionantes do entorno..."
                            rows={4} className="w-full px-4 py-3 bg-slate-700/50 text-white border border-slate-600 rounded-xl text-sm resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder-slate-500" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ArquiteturaTab;
