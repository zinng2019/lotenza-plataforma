import React, { useState, useRef } from 'react';
import { Lote, DocUpload } from '../types';
import { calculateEngineeringScore } from '../utils/scoring';
import { uploadFile } from '../services/firebaseService';
import { DocumentTextIcon, CheckBadgeIcon, DownloadIcon, DeleteIcon, ExclamationTriangleIcon, PlusIcon, EyeIcon } from './ui/Icons';
import { usePDFViewer } from './ui/PDFViewerModal';

interface EngenhariaTabProps {
    lote: Lote;
    isEditing?: boolean;
    onSave?: (updatedLote: Partial<Lote>, keepEditing?: boolean) => void;
    onCancel?: () => void;
    onStartEdit?: () => void;
    showScoring?: boolean;
}

// ─── CUB sugerido por padrão ─────────────────────────────────────────────────
const CUB_SUGERIDO: Record<string, number> = {
    'Baixo': 1800,
    'Médio': 2800,
    'Alto': 4500,
    'Luxo': 8000,
};

// ─── Helpers visuais ────────────────────────────────────────────────────────

const BooleanBadge: React.FC<{ value?: boolean }> = ({ value }) => (
    <span className={`px-2.5 py-1 inline-flex text-xs font-semibold rounded-full ${value ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
        {value ? 'Sim' : 'Não'}
    </span>
);

const Field: React.FC<{ label: string; value?: React.ReactNode; className?: string }> = ({ label, value, className = '' }) => (
    <div className={className}>
        <p className="text-xs font-medium text-white mb-1">{label}</p>
        <div className="text-sm text-white">{value ?? <span className="text-white">—</span>}</div>
    </div>
);

const EditField: React.FC<{
    label: string; value: any; name: string;
    type?: 'text' | 'number' | 'select' | 'boolean' | 'textarea';
    options?: string[]; unit?: string;
    isEditing: boolean; onChange: (n: string, v: any) => void;
    className?: string; displayValue?: React.ReactNode;
}> = ({ label, value, name, type = 'text', options, unit, isEditing, onChange, className = '', displayValue }) => {
    if (!isEditing) return <Field label={label} value={displayValue ?? (value !== undefined && value !== null && value !== '' ? (unit ? `${value} ${unit}` : String(value)) : undefined)} className={className} />;
    const cls = "w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500";
    return (
        <div className={className}>
            <label className="block text-xs font-medium text-white mb-1">{label}{unit && <span className="text-white ml-1">({unit})</span>}</label>
            {type === 'select' ? (
                <select value={value || ''} onChange={e => onChange(name, e.target.value)} className={cls}>
                    <option value="">Selecione...</option>
                    {options?.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
            ) : type === 'boolean' ? (
                <select value={value === true ? 'true' : value === false ? 'false' : ''} onChange={e => onChange(name, e.target.value === 'true' ? true : e.target.value === 'false' ? false : undefined)} className={cls}>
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

const SectionCard: React.FC<{ title: string; children: React.ReactNode; icon?: React.ReactNode; accent?: string }> = ({ title, children, icon, accent = 'border-slate-700' }) => (
    <div className={`bg-slate-800/50 rounded-xl border p-5 ${accent}`}>
        <h4 className="text-sm font-bold text-white mb-4 flex items-center gap-2 border-b border-slate-700 pb-3 uppercase tracking-wide">
            {icon}{title}
        </h4>
        {children}
    </div>
);

const MiniStat: React.FC<{ label: string; value: React.ReactNode; color?: string }> = ({ label, value, color = 'text-emerald-400' }) => (
    <div className="bg-slate-900/50 rounded-xl p-4 text-center">
        <div className={`text-2xl font-black ${color}`}>{value}</div>
        <div className="text-xs text-white mt-1 leading-tight">{label}</div>
    </div>
);

// ─── DocUploadZone ────────────────────────────────────────────────────────────

const DocUploadZone: React.FC<{
    title: string; acceptedLabels: string[]; currentDocs: DocUpload[];
    onUpload: (files: File[]) => Promise<void>; onDelete: (id: string) => void; uploading: boolean; accept?: string;
    openPDF?: (url: string, title?: string) => void;
}> = ({ title, acceptedLabels, currentDocs, onUpload, onDelete, uploading, accept = '.pdf,.jpg,.jpeg,.png,.dwg,.kml,.zip', openPDF }) => {
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault(); setIsDragging(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length) await onUpload(files);
    };

    const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length) await onUpload(files);
        e.target.value = '';
    };

    const icon = (ft: string) => ft.includes('pdf') ? '📄' : ft.includes('image') ? '🖼️' : ft.includes('zip') || ft.includes('rar') ? '🗜️' : ft.includes('dwg') ? '📐' : '📁';

    const fmtSize = (b?: number) => !b ? '' : b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / (1024 * 1024)).toFixed(1)} MB`;

    return (
        <div className="mt-5 bg-slate-900/40 rounded-xl border border-slate-700/60 p-4">
            <div className="flex items-center justify-between mb-3">
                <h5 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">{title}</h5>
                <span className="text-xs text-white">{currentDocs.length} arquivo{currentDocs.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
                {acceptedLabels.map(l => <span key={l} className="px-1.5 py-0.5 text-xs bg-slate-700/70 text-white rounded border border-slate-600/50">{l}</span>)}
            </div>
            <div onDragOver={e => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${isDragging ? 'border-emerald-400 bg-emerald-400/10' : 'border-slate-600 hover:border-emerald-700/60 hover:bg-slate-700/20'}`}>
                <input ref={inputRef} type="file" multiple accept={accept} onChange={handleChange} className="hidden" />
                <svg className="w-7 h-7 mx-auto mb-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-xs text-white">Arraste ou <span className="text-emerald-400">clique para selecionar</span></p>
                <p className="text-xs text-slate-100 mt-0.5">PDF, JPG, PNG, DWG, KML, ZIP • múltiplos arquivos</p>
            </div>
            {uploading && (
                <div className="mt-2 flex items-center gap-2 text-xs text-emerald-400">
                    <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    Enviando...
                </div>
            )}
            {currentDocs.length > 0 && (
                <div className="mt-3 space-y-1.5">
                    {currentDocs.map(d => (
                        <div key={d.id} className="flex items-center justify-between px-3 py-2 bg-slate-800/60 rounded-lg border border-slate-700/50 hover:border-slate-600 transition-colors">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-base flex-shrink-0">{icon(d.fileType)}</span>
                                <div className="min-w-0">
                                    <p className="text-xs text-white truncate max-w-xs">{d.name}</p>
                                    <p className="text-xs text-white">{new Date(d.uploadedAt).toLocaleDateString('pt-BR')}{d.size ? ` · ${fmtSize(d.size)}` : ''}</p>
                                </div>
                            </div>
                            <div className="flex gap-1 flex-shrink-0">
                                {d.url && openPDF ? (
                                    <button onClick={() => openPDF(d.url!, d.name)} className="p-1.5 text-white hover:text-emerald-400 transition-colors rounded" title="Visualizar"><EyeIcon className="w-4 h-4" /></button>
                                ) : d.url && (
                                    <a href={d.url} target="_blank" rel="noopener noreferrer" className="p-1.5 text-white hover:text-emerald-400 transition-colors rounded"><DownloadIcon /></a>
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

const EngenhariaTab: React.FC<EngenhariaTabProps> = ({ lote, isEditing = false, onSave, onCancel, onStartEdit, showScoring = false }) => {
    const [editData, setEditData] = useState<Partial<Lote>>(lote);
    const [docsEng, setDocsEng] = useState<DocUpload[]>(lote.docEngenharia || []);
    const [docsTop, setDocsTop] = useState<DocUpload[]>(lote.docTopografia || []);
    const [uploadingSection, setUploadingSection] = useState<string | null>(null);
    const { openPDF } = usePDFViewer();

    React.useEffect(() => {
        if (isEditing) {
            setEditData(prev => ({
                ...prev,
                docEngenharia: lote.docEngenharia,
                docTopografia: lote.docTopografia,
            }));
        } else {
            setEditData(lote);
        }
        setDocsEng(lote.docEngenharia || []);
        setDocsTop(lote.docTopografia || []);
    }, [lote, isEditing]);

    const handleChange = (name: string, value: any) => {
        setEditData(prev => ({ ...prev, [name]: value }));
        if (name === 'tipoPadraoConstrutivo' && value && CUB_SUGERIDO[value]) {
            setEditData(prev => ({ ...prev, [name]: value, cubM2: CUB_SUGERIDO[value] }));
        }
    };

    const handleSave = () => onSave && onSave(editData);

    const makeUploader = (
        section: string,
        setter: React.Dispatch<React.SetStateAction<DocUpload[]>>,
        current: DocUpload[],
        field: keyof Lote
    ) => async (files: File[]) => {
        setUploadingSection(section);
        const updated = [...current];
        for (const file of files) {
            try {
                const safe = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                const url = await uploadFile(file, `docs/${lote.id}/engenharia/${section}/${safe}`);
                updated.push({ id: `${Date.now()}_${Math.random().toString(36).slice(2)}`, name: file.name, url, uploadedAt: new Date().toISOString(), fileType: file.type, size: file.size });
            } catch (e) { console.error(e); }
        }
        setter(updated);
        onSave?.({ [field]: updated }, true);
        setUploadingSection(null);
    };

    const makeDeleter = (
        setter: React.Dispatch<React.SetStateAction<DocUpload[]>>,
        current: DocUpload[],
        field: keyof Lote
    ) => (id: string) => {
        const updated = current.filter(d => d.id !== id);
        setter(updated);
        onSave?.({ [field]: updated }, true);
    };

    const area = lote.metragem || 0;
    const ca = editData.coeficienteAproveitamento || 0;
    const taxaOcup = editData.taxaOcupacaoMaxima || editData.taxaOcupacao || 0;
    const permeavelMin = editData.areaPermeavelMinima || 0;

    const areaMaxConstruida = area * ca;
    const projecaoMax = area * (taxaOcup / 100);
    const areaPermeavel = area * (permeavelMin / 100);

    const loteWithEdits = { ...lote, ...editData, docEngenharia: docsEng, docTopografia: docsTop } as Lote;
    const scoreTotal = calculateEngineeringScore(loteWithEdits);

    const sTop = (editData.levantamentoTopografico ? 8 : 0) + (editData.curvasNivel ? 4 : 0) + (editData.mapaContorno ? 4 : 0) + ((editData.topografia || editData.declividade !== undefined) ? 4 : 0);
    const sSolo = (editData.analiseSolo ? 10 : 0) + (editData.capacidadeSuporte ? 5 : 0) + (editData.drenagemAdequada ? 5 : 0) + (editData.nivelAgua !== undefined ? 3 : 0) + (editData.recomendacaoFundacao && editData.recomendacaoFundacao !== 'A definir' ? 2 : 0);
    const sInfra = (editData.acessoAgua ? 7 : 0) + (editData.acessoEsgoto ? 7 : 0) + (editData.acessoEnergia ? 6 : 0) + (editData.statusInfraestrutura === 'Pronta' ? 5 : editData.statusInfraestrutura === 'Em andamento' ? 2 : 0);
    const sPot = (editData.coeficienteAproveitamento ? 8 : 0) + (editData.recuoFrente !== undefined ? 3 : 0) + (taxaOcup ? 4 : 0) + (editData.limitePavimentos ? 3 : 0) + (editData.areaPermeavelMinima !== undefined ? 2 : 0);
    const totalDocs = docsEng.length + docsTop.length;
    const sDocs = totalDocs >= 5 ? 10 : totalDocs >= 3 ? 8 : totalDocs >= 1 ? 5 : 0;

    const scoreColor = scoreTotal >= 80 ? 'text-green-400' : scoreTotal >= 60 ? 'text-yellow-400' : 'text-red-400';
    const scoreBg = scoreTotal >= 80 ? 'bg-green-500/10 border-green-500/40' : scoreTotal >= 60 ? 'bg-yellow-500/10 border-yellow-500/40' : 'bg-red-500/10 border-red-500/40';
    const scoreLabel = scoreTotal >= 80 ? '🟢 Estratégico' : scoreTotal >= 60 ? '🟡 Intermediário' : '🔴 Baixa Viabilidade';
    const barColor = scoreTotal >= 80 ? 'bg-green-500' : scoreTotal >= 60 ? 'bg-yellow-400' : 'bg-red-500';

    const cub = editData.cubM2 || 0;
    const custoBase = areaMaxConstruida * cub;
    const custoTotalEst = custoBase + (editData.custoTerraplenagem || 0) + (editData.custoFundacaoEstimado || 0) + (editData.custoInfraestruturaEstimado || 0);

    const fmtBRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    const fmtM2 = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m²`;

    return (
        <div className="space-y-8">
            {showScoring && (
              <div className={`rounded-2xl border-2 p-5 ${scoreBg}`}>
                  <div className="flex flex-col md:flex-row md:items-center gap-5">
                      <div className="flex items-center gap-4 flex-shrink-0">
                          <div className="relative w-20 h-20">
                              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                                  <circle cx="40" cy="40" r="32" fill="none" stroke="#1e293b" strokeWidth="7" />
                                  <circle cx="40" cy="40" r="32" fill="none"
                                      stroke={scoreTotal >= 80 ? '#4ade80' : scoreTotal >= 60 ? '#facc15' : '#f87171'}
                                      strokeWidth="7" strokeLinecap="round"
                                      strokeDasharray={`${2 * Math.PI * 32}`}
                                      strokeDashoffset={`${2 * Math.PI * 32 * (1 - scoreTotal / 100)}`} />
                              </svg>
                              <div className="absolute inset-0 flex flex-col items-center justify-center">
                                  <span className={`text-xl font-black ${scoreColor}`}>{scoreTotal}</span>
                                  <span className="text-white text-xs">/100</span>
                              </div>
                          </div>
                          <div>
                              <div className="text-xs text-white uppercase tracking-widest mb-0.5">Score Técnico</div>
                              <div className={`text-lg font-bold ${scoreColor}`}>{scoreLabel}</div>
                              <div className="text-xs text-white mt-1">{totalDocs} doc{totalDocs !== 1 ? 's' : ''} técnico{totalDocs !== 1 ? 's' : ''}</div>
                          </div>
                      </div>
                      <div className="flex-1 grid grid-cols-5 gap-2">
                          {[
                              { label: 'Topografia', pts: sTop, max: 20, c: 'text-emerald-400' },
                              { label: 'Geotecnia', pts: sSolo, max: 25, c: 'text-blue-400' },
                              { label: 'Infraestrutura', pts: sInfra, max: 25, c: 'text-purple-400' },
                              { label: 'Pot. Construtivo', pts: sPot, max: 20, c: 'text-amber-400' },
                              { label: 'Documentos', pts: sDocs, max: 10, c: 'text-cyan-400' },
                          ].map(item => (
                              <div key={item.label} className="bg-slate-900/50 rounded-xl p-3 text-center">
                                  <div className={`text-lg font-black ${item.c}`}>{item.pts}<span className="text-slate-100 text-xs font-normal">/{item.max}</span></div>
                                  <div className="text-white text-xs mt-0.5 leading-tight">{item.label}</div>
                                  <div className="mt-1.5 h-1 bg-slate-700 rounded-full">
                                      <div className={`h-1 rounded-full ${item.pts === item.max ? 'bg-green-400' : item.pts > item.max * 0.5 ? 'bg-yellow-400' : 'bg-red-400'}`}
                                          style={{ width: `${Math.min(100, (item.pts / item.max) * 100)}%` }} />
                                  </div>
                              </div>
                          ))}
                      </div>
                      {isEditing && (
                          <div className="flex gap-2 flex-shrink-0">
                              <button onClick={onCancel} className="px-3 py-2 bg-slate-700 text-white rounded-lg text-xs hover:bg-slate-600">Cancelar</button>
                              <button onClick={handleSave} className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs hover:bg-emerald-500">Salvar</button>
                          </div>
                      )}
                  </div>
                  <div className="mt-4 w-full bg-slate-800 rounded-full h-2">
                      <div className={`h-2 rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${scoreTotal}%` }} />
                  </div>
              </div>
            )}

            <div>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 bg-amber-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">1</div>
                        <div>
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                Potencial Construtivo
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${sPot >= 16 ? 'bg-green-600' : sPot >= 8 ? 'bg-yellow-600' : 'bg-slate-600'} text-white`}>20 pts</span>
                            </h3>
                            <p className="text-xs text-white mt-0.5">Capacidade máxima de aproveitamento do terreno</p>
                        </div>
                    </div>
                    {!isEditing && onStartEdit && (
                        <button onClick={onStartEdit} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg">✏️ Editar</button>
                    )}
                </div>

                {area > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        <MiniStat label="Área do Lote" value={fmtM2(area)} color="text-white" />
                        <MiniStat label={`Área Máx. Construída${ca ? ` (CA ${ca})` : ''}`} value={ca > 0 ? fmtM2(areaMaxConstruida) : '—'} color="text-amber-400" />
                        <MiniStat label={`Projeção Máx.${taxaOcup ? ` (${taxaOcup}%)` : ''}`} value={taxaOcup > 0 ? fmtM2(projecaoMax) : '—'} color="text-blue-400" />
                        <MiniStat label={`Área Permeável Mín.${permeavelMin ? ` (${permeavelMin}%)` : ''}`} value={permeavelMin > 0 ? fmtM2(areaPermeavel) : '—'} color="text-green-400" />
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <SectionCard title="Parâmetros de Aproveitamento" icon={<span className="text-amber-400">📐</span>} accent="border-amber-500/20">
                        <div className="grid grid-cols-2 gap-4">
                            <EditField label="Coeficiente de Aproveitamento (CA)" value={editData.coeficienteAproveitamento} name="coeficienteAproveitamento" type="number" isEditing={isEditing} onChange={handleChange}
                                displayValue={editData.coeficienteAproveitamento ? <span className="text-amber-400 font-bold text-base">{editData.coeficienteAproveitamento}×</span> : undefined} />
                            <EditField label="Taxa de Ocupação Máx." value={editData.taxaOcupacaoMaxima || editData.taxaOcupacao} name="taxaOcupacaoMaxima" type="number" unit="%" isEditing={isEditing} onChange={handleChange}
                                displayValue={(editData.taxaOcupacaoMaxima || editData.taxaOcupacao) ? <span className="text-blue-400 font-bold text-base">{editData.taxaOcupacaoMaxima || editData.taxaOcupacao}%</span> : undefined} />
                            <EditField label="Gabarito Máximo" value={editData.limitePavimentos} name="limitePavimentos" type="number" unit="pav." isEditing={isEditing} onChange={handleChange}
                                displayValue={editData.limitePavimentos ? <span className="font-semibold">{editData.limitePavimentos} pavimentos</span> : undefined} />
                            <EditField label="Área Permeável Mínima" value={editData.areaPermeavelMinima} name="areaPermeavelMinima" type="number" unit="%" isEditing={isEditing} onChange={handleChange}
                                displayValue={editData.areaPermeavelMinima ? <span className="text-green-400 font-semibold">{editData.areaPermeavelMinima}%</span> : undefined} />
                        </div>
                        {areaMaxConstruida > 0 && (
                            <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                                <p className="text-xs text-amber-400 font-semibold mb-1">Área Máxima Construída (calculado)</p>
                                <p className="text-2xl font-black text-amber-300">{fmtM2(areaMaxConstruida)}</p>
                                <p className="text-xs text-white mt-0.5">{area.toLocaleString('pt-BR')} m² × CA {ca} = {fmtM2(areaMaxConstruida)}</p>
                            </div>
                        )}
                    </SectionCard>

                    <SectionCard title="Recuos Obrigatórios" icon={<span className="text-blue-400">📏</span>} accent="border-blue-500/20">
                        <div className="grid grid-cols-2 gap-4">
                            <EditField label="Recuo Frente" value={editData.recuoFrente} name="recuoFrente" type="number" unit="m" isEditing={isEditing} onChange={handleChange} />
                            <EditField label="Recuo Fundos" value={editData.recuoFundos} name="recuoFundos" type="number" unit="m" isEditing={isEditing} onChange={handleChange} />
                            <EditField label="Recuo Lateral Esq." value={editData.recuoLateralEsquerdo} name="recuoLateralEsquerdo" type="number" unit="m" isEditing={isEditing} onChange={handleChange} />
                            <EditField label="Recuo Lateral Dir." value={editData.recuoLateralDireito} name="recuoLateralDireito" type="number" unit="m" isEditing={isEditing} onChange={handleChange} />
                        </div>
                    </SectionCard>
                </div>
            </div>

            <div>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 bg-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">2</div>
                        <div>
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                Topografia e Relevo
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${sTop >= 16 ? 'bg-green-600' : sTop >= 8 ? 'bg-yellow-600' : 'bg-slate-600'} text-white`}>20 pts</span>
                            </h3>
                            <p className="text-xs text-white mt-0.5">Características físicas do terreno</p>
                        </div>
                    </div>
                    {!isEditing && onStartEdit && (
                        <button onClick={onStartEdit} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg">✏️ Editar</button>
                    )}
                </div>

                <SectionCard title="Dados Topográficos" icon={<span className="text-emerald-400">🗺️</span>} accent="border-emerald-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <EditField label="Levantamento Topográfico" value={editData.levantamentoTopografico} name="levantamentoTopografico" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.levantamentoTopografico} />} />
                        <EditField label="Curvas de Nível" value={editData.curvasNivel} name="curvasNivel" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.curvasNivel} />} />
                        <EditField label="Mapa de Contorno" value={editData.mapaContorno} name="mapaContorno" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.mapaContorno} />} />
                        <EditField label="Declividade/Relevo" value={editData.topografia} name="topografia" type="select" options={['Plano', 'Aclive', 'Declive']} isEditing={isEditing} onChange={handleChange}
                            displayValue={editData.topografia ? (
                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${editData.topografia === 'Plano' ? 'bg-green-500/20 text-green-300' : 'bg-orange-500/20 text-orange-300'}`}>{editData.topografia}</span>
                            ) : undefined} />
                        <EditField label="Declividade Estimada" value={editData.declividade} name="declividade" type="number" unit="%" isEditing={isEditing} onChange={handleChange}
                            displayValue={editData.declividade !== undefined ? (
                                <span className={`font-semibold ${(editData.declividade || 0) <= 5 ? 'text-green-400' : (editData.declividade || 0) <= 15 ? 'text-yellow-400' : 'text-red-400'}`}>
                                    {editData.declividade}% {(editData.declividade || 0) <= 5 ? '(Plano)' : (editData.declividade || 0) <= 15 ? '(Suave)' : (editData.declividade || 0) <= 30 ? '(Ondulado)' : '(Íngreme)'}
                                </span>
                            ) : undefined} />
                        <EditField label="Responsável Técnico" value={editData.nomeTopografo} name="nomeTopografo" isEditing={isEditing} onChange={handleChange} />
                    </div>

                    <DocUploadZone title="Uploads de Topografia"
                        acceptedLabels={['Levantamento Topográfico', 'Curvas de Nível', 'DWG/CAD', 'KML/KMZ', 'Ortofoto', 'Drone', 'Memorial Descritivo', 'Mapa']}
                        currentDocs={docsTop}
                        onUpload={makeUploader('topografia', setDocsTop, docsTop, 'docTopografia')}
                        onDelete={makeDeleter(setDocsTop, docsTop, 'docTopografia')}
                        uploading={uploadingSection === 'topografia'}
                        openPDF={openPDF} />
                </SectionCard>
            </div>

            <div>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">3</div>
                        <div>
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                Solo e Geotecnia
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${sSolo >= 20 ? 'bg-green-600' : sSolo >= 10 ? 'bg-yellow-600' : 'bg-red-600'} text-white`}>25 pts</span>
                            </h3>
                            <p className="text-xs text-white mt-0.5">Características do subsolo e recomendações de fundação</p>
                        </div>
                    </div>
                    {!isEditing && onStartEdit && (
                        <button onClick={onStartEdit} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg">✏️ Editar</button>
                    )}
                </div>

                <SectionCard title="Investigação Geotécnica" icon={<span className="text-blue-400">🔬</span>} accent="border-blue-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                        <EditField label="Análise de Solo realizada?" value={editData.analiseSolo} name="analiseSolo" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.analiseSolo} />} />
                        <EditField label="Capacidade de Suporte confirmada?" value={editData.capacidadeSuporte} name="capacidadeSuporte" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.capacidadeSuporte} />} />
                        <EditField label="Drenagem Adequada?" value={editData.drenagemAdequada} name="drenagemAdequada" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.drenagemAdequada} />} />
                        <EditField label="Tipo de Sondagem" value={editData.tipoSondagem} name="tipoSondagem" type="select" options={['SPT', 'CPT', 'Rotativa', 'Não realizada']} isEditing={isEditing} onChange={handleChange}
                            displayValue={editData.tipoSondagem ? <span className={`px-2 py-0.5 rounded text-xs font-bold ${editData.tipoSondagem === 'Não realizada' ? 'bg-red-500/20 text-red-300' : 'bg-blue-500/20 text-blue-300'}`}>{editData.tipoSondagem}</span> : undefined} />
                        <EditField label="Nº de Furos de Sondagem" value={editData.numeroFurosSondagem} name="numeroFurosSondagem" type="number" isEditing={isEditing} onChange={handleChange} />
                        <EditField label="Nível d'Água (NA)" value={editData.nivelAgua} name="nivelAgua" type="number" unit="m" isEditing={isEditing} onChange={handleChange}
                            displayValue={editData.nivelAgua !== undefined && editData.nivelAgua !== null ? (
                                <span className={`font-semibold ${(editData.nivelAgua || 0) < 1.5 ? 'text-red-400' : 'text-green-400'}`}>
                                    {editData.nivelAgua} m {(editData.nivelAgua || 0) < 1.5 ? '⚠️ Raso' : '✓ Adequado'}
                                </span>
                            ) : undefined} />
                        <EditField label="Tipo de Solo" value={editData.tipoSolo} name="tipoSolo" isEditing={isEditing} onChange={handleChange} />
                        <EditField label="Recomendação de Fundação" value={editData.recomendacaoFundacao} name="recomendacaoFundacao" type="select"
                            options={['Sapata', 'Estaca', 'Radier', 'Tubulão', 'A definir']} isEditing={isEditing} onChange={handleChange}
                            displayValue={editData.recomendacaoFundacao ? (
                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${editData.recomendacaoFundacao === 'A definir' ? 'bg-slate-600 text-white' : 'bg-blue-500/20 text-blue-300'}`}>{editData.recomendacaoFundacao}</span>
                            ) : undefined} />
                        <EditField label="Cota de Fundação Estimada" value={editData.cotaFundacaoEstimada} name="cotaFundacaoEstimada" type="number" unit="m" isEditing={isEditing} onChange={handleChange} />
                    </div>

                    <DocUploadZone title="Uploads Geotécnicos"
                        acceptedLabels={['Laudo SPT', 'Relatório Geotécnico', 'Ensaio CPT', 'Análise de Solo', 'Sondagem Rotativa', 'Relatório de Fundação']}
                        currentDocs={docsEng.filter(d => d.name.toLowerCase().includes('spt') || d.name.toLowerCase().includes('sond') || d.name.toLowerCase().includes('geo') || d.name.toLowerCase().includes('solo') || d.name.toLowerCase().includes('fund'))}
                        onUpload={makeUploader('geotecnia', setDocsEng, docsEng, 'docEngenharia')}
                        onDelete={makeDeleter(setDocsEng, docsEng, 'docEngenharia')}
                        uploading={uploadingSection === 'geotecnia'}
                        openPDF={openPDF}
                        accept=".pdf,.jpg,.jpeg,.png" />
                </SectionCard>
            </div>

            <div>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 bg-purple-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">4</div>
                        <div>
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                Infraestrutura
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${sInfra >= 20 ? 'bg-green-600' : sInfra >= 12 ? 'bg-yellow-600' : 'bg-red-600'} text-white`}>25 pts</span>
                            </h3>
                            <p className="text-xs text-white mt-0.5">Disponibilidade de redes e serviços públicos</p>
                        </div>
                    </div>
                    {!isEditing && onStartEdit && (
                        <button onClick={onStartEdit} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg">✏️ Editar</button>
                    )}
                </div>

                <SectionCard title="Redes e Serviços" icon={<span className="text-purple-400">⚡</span>} accent="border-purple-500/20">
                    <div className="grid grid-cols-3 gap-3 mb-5">
                        {[
                            { field: 'acessoAgua' as keyof Lote, label: 'Água Potável', icon: '💧' },
                            { field: 'acessoEsgoto' as keyof Lote, label: 'Esgoto Sanitário', icon: '🏭' },
                            { field: 'acessoEnergia' as keyof Lote, label: 'Energia Elétrica', icon: '⚡' },
                        ].map(item => {
                            const val = editData[item.field] as boolean | undefined;
                            return (
                                <div key={item.field} className={`p-4 rounded-xl border transition-colors ${val ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                                    <div className="text-2xl mb-2">{item.icon}</div>
                                    <div className={`text-sm font-bold mb-2 ${val ? 'text-green-400' : 'text-red-400'}`}>{item.label}</div>
                                    {isEditing ? (
                                        <select value={val === true ? 'true' : val === false ? 'false' : ''} onChange={e => handleChange(item.field, e.target.value === 'true' ? true : false)}
                                            className="w-full text-xs px-2 py-1 bg-slate-700 text-white border border-slate-600 rounded">
                                            <option value="true">Disponível</option>
                                            <option value="false">Indisponível</option>
                                        </select>
                                    ) : (
                                        <span className={`text-xs font-semibold ${val ? 'text-green-300' : 'text-red-300'}`}>{val ? '✓ Disponível' : '✗ Indisponível'}</span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </SectionCard>
            </div>

            <div>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 bg-green-700 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">5</div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Estimativa de Custo Construtivo</h3>
                            <p className="text-xs text-white mt-0.5">Projeção baseada na área máxima construída e padrão escolhido</p>
                        </div>
                    </div>
                    {!isEditing && onStartEdit && (
                        <button onClick={onStartEdit} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg">✏️ Editar</button>
                    )}
                </div>

                <SectionCard title="Custo Estimado" icon={<span className="text-green-400">💰</span>} accent="border-green-500/20">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
                        <div className="md:col-span-2">
                            <EditField label="Padrão Construtivo" value={editData.tipoPadraoConstrutivo} name="tipoPadraoConstrutivo" type="select"
                                options={['Baixo', 'Médio', 'Alto', 'Luxo']} isEditing={isEditing} onChange={handleChange}
                                displayValue={editData.tipoPadraoConstrutivo ? (
                                    <span className={`px-3 py-1 rounded-lg text-sm font-bold ${editData.tipoPadraoConstrutivo === 'Luxo' ? 'bg-purple-500/20 text-purple-300' : editData.tipoPadraoConstrutivo === 'Alto' ? 'bg-blue-500/20 text-blue-300' : editData.tipoPadraoConstrutivo === 'Médio' ? 'bg-yellow-500/20 text-yellow-300' : 'bg-slate-600 text-white'}`}>
                                        {editData.tipoPadraoConstrutivo}
                                    </span>
                                ) : undefined} />
                        </div>
                        <EditField label="CUB (R$/m²)" value={editData.cubM2} name="cubM2" type="number" isEditing={isEditing} onChange={handleChange}
                            displayValue={editData.cubM2 ? <span className="font-semibold">R$ {editData.cubM2.toLocaleString('pt-BR')}/m²</span> : undefined} />
                        <Field label="Área Máx. Construída" value={ca > 0 && area > 0 ? <span className="text-amber-400 font-bold">{fmtM2(areaMaxConstruida)}</span> : <span className="text-white">Defina CA</span>} />
                    </div>
                </SectionCard>
            </div>

            <div>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 bg-cyan-700 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">6</div>
                        <div>
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                Documentos Técnicos
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${sDocs >= 8 ? 'bg-green-600' : sDocs >= 5 ? 'bg-yellow-600' : 'bg-slate-600'} text-white`}>10 pts</span>
                            </h3>
                            <p className="text-xs text-white mt-0.5">{totalDocs} arquivo{totalDocs !== 1 ? 's' : ''} técnico{totalDocs !== 1 ? 's' : ''} — 5 pts para ≥1 · 8 pts para ≥3 · 10 pts para ≥5</p>
                        </div>
                    </div>
                </div>

                <SectionCard title="Upload de Plantas, Laudos e Projetos" icon={<DocumentTextIcon className="w-4 h-4 text-cyan-400" />} accent="border-cyan-500/20">
                    <DocUploadZone title="Todos os Documentos Técnicos de Engenharia"
                        acceptedLabels={['Levantamento Topográfico', 'Laudo SPT', 'Relatório Geotécnico', 'Planta de Situação', 'Planta de Implantação', 'Projeto de Terraplenagem', 'Projeto de Infraestrutura', 'DWG/CAD', 'Ortofoto/Drone', 'Memorial Descritivo', 'ART/RRT']}
                        currentDocs={docsEng}
                        onUpload={makeUploader('geral', setDocsEng, docsEng, 'docEngenharia')}
                        onDelete={makeDeleter(setDocsEng, docsEng, 'docEngenharia')}
                        uploading={uploadingSection === 'geral'}
                        openPDF={openPDF}
                        accept=".pdf,.jpg,.jpeg,.png,.webp,.dwg,.dxf,.kml,.kmz,.zip,.rar,.7z" />
                </SectionCard>
            </div>

            {/* ═══ PARECER TÉCNICO ═════════════════════════════════════════════ */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-9 h-9 bg-slate-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">7</div>
                    <h3 className="text-lg font-bold text-white">Parecer Técnico</h3>
                </div>

                <div className="space-y-4">
                    {/* Parecer automático */}
                    <div className={`p-5 rounded-xl border-l-4 ${scoreTotal >= 80 ? 'bg-green-900/20 border-green-500' : scoreTotal >= 60 ? 'bg-yellow-900/20 border-yellow-500' : 'bg-red-900/20 border-red-500'}`}>
                        <p className="text-xs font-bold text-white uppercase tracking-wide mb-2">📋 Parecer Automático — Score {scoreTotal}/100</p>
                        <p className="text-sm text-slate-200 leading-relaxed">
                            {scoreTotal >= 80 && `O lote apresenta excelente viabilidade técnica. ${editData.levantamentoTopografico ? 'Topografia documentada. ' : ''}${editData.analiseSolo && editData.capacidadeSuporte ? 'Solo com capacidade de suporte confirmada. ' : ''}${editData.acessoAgua && editData.acessoEsgoto && editData.acessoEnergia ? 'Infraestrutura básica completa. ' : ''}${editData.coeficienteAproveitamento ? `Potencial construtivo de ${fmtM2(areaMaxConstruida)}. ` : ''}Lote apto para desenvolvimento imediato com baixo risco técnico.`}
                            {scoreTotal >= 60 && scoreTotal < 80 && `O lote apresenta viabilidade técnica intermediária. Existem pontos de atenção que podem gerar custos adicionais: ${!editData.analiseSolo ? 'sondagem de solo pendente, ' : ''}${!editData.coeficienteAproveitamento ? 'potencial construtivo não mapeado, ' : ''}${!editData.acessoEsgoto || !editData.acessoAgua ? 'infraestrutura incompleta. ' : ''}Recomenda-se levantamento aprofundado antes da aquisição.`}
                            {scoreTotal < 60 && `O lote apresenta baixa viabilidade técnica no estágio atual. Itens críticos pendentes: ${!editData.levantamentoTopografico ? 'levantamento topográfico, ' : ''}${!editData.analiseSolo ? 'sondagem de solo (SPT), ' : ''}${!editData.acessoAgua || !editData.acessoEsgoto || !editData.acessoEnergia ? 'infraestrutura básica incompleta, ' : ''}${!editData.coeficienteAproveitamento ? 'potencial construtivo não definido. ' : ''}Recomenda-se cautela e negociação agressiva de preço para cobrir as adequações.`}
                        </p>
                    </div>

                    {/* Observações manuais do responsável */}
                    <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-5">
                        <label className="block text-xs font-semibold text-white mb-2 uppercase tracking-wide">Observações do Responsável Técnico</label>
                        <textarea
                            value={editData.obsEngenharia || ''}
                            onChange={e => {
                                handleChange('obsEngenharia', e.target.value);
                                onSave?.({ obsEngenharia: e.target.value }, true);
                            }}
                            placeholder="Insira aqui observações técnicas, ressalvas, condicionantes de projeto, restrições identificadas em campo, etc..."
                            rows={4}
                            className="w-full px-4 py-3 bg-slate-700/50 text-white border border-slate-600 rounded-xl text-sm resize-none focus:outline-none focus:ring-1 focus:ring-emerald-500 placeholder-slate-500"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EngenhariaTab;
