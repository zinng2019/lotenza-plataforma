import React, { useState, useRef } from 'react';
import { Lote, View } from '../types';
import { ArrowLeftIcon, LightBulbIcon, PlusIcon, DeleteIcon, PencilIcon, EyeIcon } from './ui/Icons';
import { uploadFile } from '../services/firebaseService';
import { usePDFViewer } from './ui/PDFViewerModal';
import OrcamentoHipotesePage, { OrcamentoItem, OrcamentoConfig } from './OrcamentoHipotesePage';
import CronogramaHipotesePage, { CronogramaTask } from './CronogramaHipotesePage';

interface Props { lotes: Lote[]; setView: (v: View) => void; onViewDetails: (id: string) => void; }

interface Anexo { id: string; categoria: CatAnexo; nome: string; url: string; tipo: string; tamanho?: number; uploadedAt: string; }
type CatAnexo = 'renders' | 'planta' | 'documentos';

interface Hipotese {
    id: string; loteId: string; titulo: string; tipologia: string;
    unidades: number; areaMedia: number; descricao: string;
    criadoEm: string; anexos: Anexo[];
    orcamento?: OrcamentoItem[]; orcamentoConfig?: OrcamentoConfig;
    cronograma?: CronogramaTask[];
}

const fmtBRL = (v: number) => v >= 1_000_000 ? `R$ ${(v / 1_000_000).toFixed(2)}M` : `R$ ${v.toLocaleString('pt-BR')}`;
const TIPOLOGIAS = ['Residencial Horizontal', 'Residencial Vertical', 'Misto', 'Comercial', 'Galpão/Industrial', 'Loteamento', 'Outro'];

const CATS: { key: CatAnexo; label: string; icon: string; accept: string; bgColor: string; textColor: string; borderColor: string }[] = [
    { key: 'renders',    label: 'Renders / Fotos', icon: '📸', accept: '.jpg,.jpeg,.png,.webp,.gif,.svg', bgColor: 'rgba(236, 72, 153, 0.2)', textColor: '#f9a8d4', borderColor: 'rgba(236, 72, 153, 0.3)' },
    { key: 'planta',     label: 'Planta',           icon: '📐', accept: '.pdf,.jpg,.jpeg,.png,.webp,.dwg', bgColor: 'rgba(59, 130, 246, 0.2)', textColor: '#93c5fd', borderColor: 'rgba(59, 130, 246, 0.3)' },
    { key: 'documentos', label: 'Documentos',       icon: '📄', accept: '.pdf,.doc,.docx,.xlsx,.xls,.ppt,.pptx', bgColor: 'rgba(245, 158, 11, 0.2)', textColor: '#fcd34d', borderColor: 'rgba(245, 158, 11, 0.3)' },
];

const isImage = (tipo: string) => tipo.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(tipo);
const isPDF = (tipo: string) => tipo.includes('pdf') || tipo.endsWith('.pdf');
const fmtSize = (b?: number) => !b ? '' : b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;

// ─── Subcomponent: upload zone per category ───────────────────────────────────
const AnexoZone: React.FC<{
    cat: typeof CATS[number];
    hipId: string;
    anexos: Anexo[];
    onAdd: (a: Anexo) => void;
    onDelete: (id: string) => void;
}> = ({ cat, hipId, anexos, onAdd, onDelete }) => {
    const { openPDF } = usePDFViewer();
    const inputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [isDrag, setIsDrag] = useState(false);

    const handleFiles = async (files: File[]) => {
        if (!files.length) return;
        setUploading(true);
        for (const file of files) {
            try {
                let url = '';
                try {
                    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                    url = await uploadFile(file, `hipoteses/${hipId}/${cat.key}/${safeName}`);
                } catch (fbErr) {
                    console.warn("Firebase upload falhou, tentando base64 fallback:", fbErr);
                    url = await new Promise<string>((resolve, reject) => {
                        const reader = new FileReader();
                        reader.readAsDataURL(file);
                        reader.onload = () => resolve(reader.result as string);
                        reader.onerror = err => reject(err);
                    });
                }
                onAdd({ id: `${Date.now()}_${Math.random().toString(36).slice(2)}`, categoria: cat.key, nome: file.name, url, tipo: file.type, tamanho: file.size, uploadedAt: new Date().toISOString() });
            } catch (err) { console.error('Upload error', err); }
        }
        setUploading(false);
    };

    const openAnexo = (a: Anexo) => {
        if (isPDF(a.tipo)) openPDF(a.url, a.nome);
        else if (isImage(a.tipo)) window.open(a.url, '_blank');
        else window.open(a.url, '_blank');
    };

    return (
        <div className={`rounded-xl border p-4 ${cat.color}`}>
            <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-bold flex items-center gap-2">{cat.icon} {cat.label}</p>
                <span className="text-xs opacity-70">{anexos.length} arquivo{anexos.length !== 1 ? 's' : ''}</span>
            </div>

            {/* Drop zone */}
            <div
                onDragOver={e => { e.preventDefault(); setIsDrag(true); }}
                onDragLeave={() => setIsDrag(false)}
                onDrop={e => { e.preventDefault(); setIsDrag(false); handleFiles(Array.from(e.dataTransfer.files)); }}
                onClick={() => inputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all text-xs ${isDrag ? 'border-white/60 bg-white/10 scale-[1.01]' : 'border-white/20 hover:border-white/40 hover:bg-white/5'}`}
            >
                <input ref={inputRef} type="file" multiple accept={cat.accept} className="hidden"
                    onChange={e => { handleFiles(Array.from(e.target.files || [])); e.target.value = ''; }} />
                {uploading
                    ? <p className="opacity-70 animate-pulse">Enviando…</p>
                    : <p className="opacity-60">Arraste ou clique para adicionar</p>}
            </div>

            {/* Files list */}
            {anexos.length > 0 && (
                <div className="mt-3 space-y-1.5">
                    {/* Image thumbnails */}
                    {cat.key === 'renders' && (
                        <div className="flex flex-wrap gap-2 mb-2">
                            {anexos.filter(a => isImage(a.tipo)).map(a => (
                                <div key={a.id} className="relative group w-16 h-16 rounded-lg overflow-hidden border border-white/20 flex-shrink-0">
                                    <img src={a.url} alt={a.nome} className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                                        <button onClick={e => { e.stopPropagation(); openAnexo(a); }} className="p-1 text-white hover:text-blue-300"><EyeIcon className="w-3.5 h-3.5" /></button>
                                        <button onClick={e => { e.stopPropagation(); onDelete(a.id); }} className="p-1 text-white hover:text-red-300"><DeleteIcon className="w-3 h-3" /></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {/* Non-image or all files as rows */}
                    {(cat.key !== 'renders' ? anexos : anexos.filter(a => !isImage(a.tipo))).map(a => (
                        <div key={a.id} className="flex items-center gap-2 bg-black/20 rounded-lg px-3 py-1.5 group">
                            <span className="text-xs flex-shrink-0">{isPDF(a.tipo) ? '📄' : isImage(a.tipo) ? '🖼️' : '📎'}</span>
                            <span className="text-xs text-white/80 truncate flex-1 min-w-0">{a.nome}</span>
                            {a.tamanho && <span className="text-[10px] text-white flex-shrink-0">{fmtSize(a.tamanho)}</span>}
                            <button onClick={() => openAnexo(a)} className="p-1 text-white hover:text-white opacity-0 group-hover:opacity-100 transition-all flex-shrink-0"><EyeIcon className="w-3.5 h-3.5" /></button>
                            <button onClick={() => onDelete(a.id)} className="p-1 text-white hover:text-red-300 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0"><DeleteIcon className="w-3 h-3" /></button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// ─── Main component ───────────────────────────────────────────────────────────
const HipotesesDashboard: React.FC<Props> = ({ lotes, setView, onViewDetails }) => {
    const aqLotes = lotes.filter(l => l.status === 'Aquisição' || l.status === 'Negociando' || l.status === 'Em análise' || l.status === 'analisado');

    const [hipoteses, setHipoteses] = useState<Hipotese[]>(() => {
        try { return JSON.parse(localStorage.getItem('lotenza_hipoteses') || '[]'); } catch { return []; }
    });
    const [loteId, setLoteId] = useState('');
    const [form, setForm] = useState({ titulo: '', tipologia: 'Residencial Horizontal', unidades: '', areaMedia: '', descricao: '' });
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [activeAnexoTab, setActiveAnexoTab] = useState<CatAnexo>('renders');
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [viewOrcamento, setViewOrcamento] = useState<string | null>(null);
    const [viewCronograma, setViewCronograma] = useState<string | null>(null);

    const persist = (list: Hipotese[]) => { setHipoteses(list); localStorage.setItem('lotenza_hipoteses', JSON.stringify(list)); };

    const updateHipotese = (id: string, patch: Partial<Hipotese>) => {
        persist(hipoteses.map(h => h.id === id ? { ...h, ...patch } : h));
    };

    // Create/update a hypothesis (basic fields only; anexos managed inline after creation)
    const saveForm = () => {
        if (!loteId || !form.titulo) return;
        const existente = editingId ? hipoteses.find(h => h.id === editingId) : null;
        const item: Hipotese = {
            id: editingId || Date.now().toString(),
            loteId, titulo: form.titulo, tipologia: form.tipologia,
            unidades: Number(form.unidades) || 0, areaMedia: Number(form.areaMedia) || 0,
            descricao: form.descricao,
            criadoEm: existente?.criadoEm || new Date().toISOString(),
            anexos: existente?.anexos || [],
        };
        persist(editingId ? hipoteses.map(h => h.id === editingId ? item : h) : [...hipoteses, item]);
        if (!editingId) setExpandedId(item.id); // auto-expand new hypothesis to show upload zones
        setForm({ titulo: '', tipologia: 'Residencial Horizontal', unidades: '', areaMedia: '', descricao: '' });
        setLoteId(''); setShowForm(false); setEditingId(null);
    };

    const startEdit = (h: Hipotese) => {
        setEditingId(h.id); setLoteId(h.loteId);
        setForm({ titulo: h.titulo, tipologia: h.tipologia, unidades: String(h.unidades), areaMedia: String(h.areaMedia), descricao: h.descricao });
        setShowForm(true);
    };

    const deletar = (id: string) => { persist(hipoteses.filter(h => h.id !== id)); if (expandedId === id) setExpandedId(null); };

    const addAnexo = (hipId: string, anexo: Anexo) => {
        persist(hipoteses.map(h => h.id === hipId ? { ...h, anexos: [...(h.anexos || []), anexo] } : h));
    };

    const deleteAnexo = (hipId: string, anexoId: string) => {
        persist(hipoteses.map(h => h.id === hipId ? { ...h, anexos: (h.anexos || []).filter(a => a.id !== anexoId) } : h));
    };

    // ── Sub-page routing ────────────────────────────────────────────────────────
    if (viewOrcamento) {
        const h = hipoteses.find(x => x.id === viewOrcamento);
        const lote = lotes.find(l => l.id === h?.loteId);
        if (h) return (
            <OrcamentoHipotesePage
                hipoteseTitulo={h.titulo}
                loteNome={lote?.nomeEmpreendimento || '—'}
                orcamento={h.orcamento || []}
                config={h.orcamentoConfig || { vgv: 0, impostosPct: 6, comissaoPct: 6 }}
                onUpdate={(items, cfg) => updateHipotese(h.id, { orcamento: items, orcamentoConfig: cfg })}
                onBack={() => setViewOrcamento(null)}
            />
        );
    }

    if (viewCronograma) {
        const h = hipoteses.find(x => x.id === viewCronograma);
        const lote = lotes.find(l => l.id === h?.loteId);
        if (h) return (
            <CronogramaHipotesePage
                hipoteseTitulo={h.titulo}
                loteNome={lote?.nomeEmpreendimento || '—'}
                cronograma={h.cronograma || []}
                onUpdate={tasks => updateHipotese(h.id, { cronograma: tasks })}
                onBack={() => setViewCronograma(null)}
            />
        );
    }

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={() => setView({ type: 'painel' })} className="p-2 rounded-lg bg-[#151720] hover:bg-[#1e202d] transition-colors border" style={{ borderColor: 'rgba(255,255,255,0.07)', color: '#ffffff' }}>
                        <ArrowLeftIcon className="w-5 h-5" />
                    </button>
                    <div>
                        <h2 className="text-2xl font-black flex items-center gap-3" style={{ color: '#0f172a' }}>
                            Hipóteses de Empreendimento
                        </h2>
                        <p className="text-sm font-semibold mt-0.5" style={{ color: '#334155' }}>Estudo prévio do que pode ser desenvolvido em cada lote</p>
                    </div>
                </div>
                <button onClick={() => { setShowForm(s => !s); setEditingId(null); }} className="flex items-center gap-2 px-4 py-2.5 bg-[#0369a1] hover:bg-[#0369a1]/80 font-bold rounded-xl transition-colors text-sm" style={{ color: '#ffffff' }}>
                    <PlusIcon className="w-4 h-4" /> Nova Hipótese
                </button>
            </div>

            {/* Form */}
            {showForm && (
                <div style={{ background: '#151720', borderColor: 'rgba(255,255,255,0.1)' }} className="dark-surface rounded-2xl border p-5 space-y-4 shadow-xl">
                    <p className="text-sm font-bold text-blue-300 uppercase tracking-wider">{editingId ? 'Editar Hipótese' : 'Nova Hipótese'}</p>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                            <label className="text-xs text-white mb-1 block">Lote / Terreno</label>
                            <select value={loteId} onChange={e => setLoteId(e.target.value)} style={{ background: '#0e1018', borderColor: 'rgba(255,255,255,0.1)' }} className="w-full px-3 py-2 text-sm text-white border rounded-xl focus:outline-none focus:border-[#59dda9]">
                                <option value="">Selecione o lote…</option>
                                {aqLotes.map(l => <option key={l.id} value={l.id}>{l.nomeEmpreendimento} — {l.cidade}/{l.estado}</option>)}
                            </select>
                        </div>
                        <div className="col-span-2">
                            <input value={form.titulo} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} placeholder="Título da hipótese (ex: Residencial 3 quartos médio padrão)" style={{ background: '#0e1018', borderColor: 'rgba(255,255,255,0.1)' }} className="w-full px-3 py-2 text-sm text-white border rounded-xl focus:outline-none focus:border-[#59dda9]" />
                        </div>
                        <select value={form.tipologia} onChange={e => setForm(f => ({ ...f, tipologia: e.target.value }))} style={{ background: '#0e1018', borderColor: 'rgba(255,255,255,0.1)' }} className="px-3 py-2 text-sm text-white border rounded-xl focus:outline-none focus:border-[#59dda9]">
                            {TIPOLOGIAS.map(t => <option key={t}>{t}</option>)}
                        </select>
                        <input value={form.unidades} onChange={e => setForm(f => ({ ...f, unidades: e.target.value }))} placeholder="Nº de unidades" type="number" style={{ background: '#0e1018', borderColor: 'rgba(255,255,255,0.1)' }} className="px-3 py-2 text-sm text-white border rounded-xl focus:outline-none focus:border-[#59dda9]" />
                        <input value={form.areaMedia} onChange={e => setForm(f => ({ ...f, areaMedia: e.target.value }))} placeholder="Área média (m²)" type="number" style={{ background: '#0e1018', borderColor: 'rgba(255,255,255,0.1)' }} className="px-3 py-2 text-sm text-white border rounded-xl focus:outline-none focus:border-[#59dda9]" />
                        <div className="col-span-2">
                            <textarea value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} placeholder="Descrição do estudo prévio, observações, premissas…" rows={3} style={{ background: '#0e1018', borderColor: 'rgba(255,255,255,0.1)' }} className="w-full px-3 py-2 text-sm text-white border rounded-xl focus:outline-none focus:border-[#59dda9] resize-none" />
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={saveForm} className="flex-1 py-2 bg-[#0369a1] hover:bg-[#0369a1]/80 font-bold rounded-xl text-sm transition-colors" style={{ color: '#ffffff' }}>
                            {editingId ? '✓ Salvar' : '+ Criar e adicionar arquivos →'}
                        </button>
                        <button onClick={() => { setShowForm(false); setEditingId(null); }} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-xl text-sm transition-colors">Cancelar</button>
                    </div>
                </div>
            )}

            {/* List by lote */}
            {aqLotes.length === 0 ? (
                <div className="text-center py-16 text-white dark-surface bg-[#151720] rounded-2xl border border-white/10">
                    
                    <p>Nenhum lote em aquisição cadastrado.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {aqLotes.map(l => {
                        const loteHip = hipoteses.filter(h => h.loteId === l.id);
                        return (
                            <div key={l.id} style={{ background: '#151720', borderColor: 'rgba(255,255,255,0.07)' }} className="dark-surface rounded-2xl border overflow-hidden shadow-xl mb-4">
                                {/* Lote header */}
                                <div style={{ background: '#0e1018', borderBottom: '1px solid rgba(255,255,255,0.06)' }} className="flex items-center justify-between px-5 py-4">
                                    <button onClick={() => onViewDetails(l.id)} className="flex items-center gap-3 hover:text-[#59dda9] transition-colors">
                                        <div className="w-2 h-2 rounded-full bg-blue-400 flex-shrink-0" />
                                        <div className="text-left">
                                            <p className="font-bold text-white text-sm">{l.nomeEmpreendimento}</p>
                                            <p className="text-xs text-white">{l.cidade}/{l.estado}{l.metragem ? ` · ${l.metragem.toLocaleString('pt-BR')} m²` : ''}{l.valorAVista ? ` · ${fmtBRL(l.valorAVista)}` : ''}</p>
                                        </div>
                                    </button>
                                    <span className="px-2 py-0.5 text-xs font-bold rounded-full" style={{ backgroundColor: loteHip.length > 0 ? 'rgba(59, 130, 246, 0.2)' : 'rgba(51, 65, 85, 1)', color: loteHip.length > 0 ? '#93c5fd' : '#ffffff' }}>
                                        {loteHip.length} hipótese{loteHip.length !== 1 ? 's' : ''}
                                    </span>
                                </div>

                                {loteHip.length === 0 ? (
                                    <p className="text-sm text-white text-center py-4">Nenhuma hipótese. Clique em "Nova Hipótese" para começar.</p>
                                ) : (
                                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                                        {loteHip.map(h => {
                                            const isExpanded = expandedId === h.id;
                                            const totalAnexos = (h.anexos || []).length;
                                            const catCounts = CATS.map(c => ({ cat: c, count: (h.anexos || []).filter(a => a.categoria === c.key).length }));

                                            // Orçamento summary
                                            const orcItems = h.orcamento || [];
                                            const orcCfg = h.orcamentoConfig || { vgv: 0, impostosPct: 6, comissaoPct: 6 };
                                            const capex = orcItems.reduce((s, i) => s + i.quantidade * i.custoUnitario, 0);
                                            const vgv = orcCfg.vgv || 0;
                                            const impostos = vgv * (orcCfg.impostosPct / 100);
                                            const comissao = vgv * (orcCfg.comissaoPct / 100);
                                            const lucroLiq = vgv - capex - impostos - comissao;
                                            const margemBruta = vgv > 0 ? ((vgv - capex) / vgv) * 100 : 0;
                                            const roi = capex > 0 ? (lucroLiq / capex) * 100 : 0;
                                            const hasOrc = capex > 0 || vgv > 0;

                                            const fmtK = (v: number) => v >= 1_000_000 ? `R$ ${(v / 1_000_000).toFixed(2)}M` : v >= 1_000 ? `R$ ${(v / 1_000).toFixed(0)}K` : `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

                                            return (
                                                <div key={h.id}>
                                                    {/* Hypothesis row */}
                                                    <div className="flex items-start gap-4 px-5 py-4 transition-colors group dark-table-row" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <p className="font-bold text-white text-sm">{h.titulo}</p>
                                                                <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#93c5fd' }}>{h.tipologia}</span>
                                                                {h.unidades > 0 && <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ backgroundColor: '#334155', color: '#ffffff' }}>{h.unidades} un.</span>}
                                                                {h.areaMedia > 0 && <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ backgroundColor: '#334155', color: '#ffffff' }}>{h.areaMedia} m²</span>}
                                                            </div>
                                                            {h.descricao && <p className="text-xs text-white mt-1 line-clamp-1">{h.descricao}</p>}

                                                            {/* Financial summary cards */}
                                                            {hasOrc && (
                                                                <div className="flex flex-wrap gap-2 mt-3">
                                                                    {[
                                                                        { l: 'CAPEX Total',   v: fmtK(capex),    c: 'text-white', b: 'bg-[#93000a] border-[#93000a]' },
                                                                        { l: 'VGV',           v: fmtK(vgv),      c: 'text-white', b: 'bg-[#00a878] border-[#00a878]' },
                                                                        { l: 'Margem Bruta',  v: `${margemBruta.toFixed(1)}%`, c: 'text-white', b: 'bg-[#0369a1] border-[#0369a1]' },
                                                                        { l: 'Lucro Líquido', v: fmtK(lucroLiq), c: 'text-white', b: 'bg-[#5203d5] border-[#5203d5]' },
                                                                        { l: 'ROI',           v: `${roi.toFixed(1)}%`, c: 'text-white', b: 'bg-[#c38800] border-[#c38800]' },
                                                                    ].map(k => (
                                                                        <div key={k.l} className={`rounded-xl border px-3 py-2 text-center min-w-[80px] shadow-sm ${k.b}`}>
                                                                            <div className={`text-sm font-black`} style={{ color: '#ffffff' }}>{k.v}</div>
                                                                            <div className="text-[10px] mt-0.5 font-bold uppercase" style={{ color: 'rgba(255,255,255,0.9)' }}>{k.l}</div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}

                                                            {/* Attachment badges */}
                                                            <div className="flex flex-wrap gap-1.5 mt-2">
                                                                {catCounts.map(({ cat, count }) => (
                                                                    <span key={cat.key} className="text-[10px] px-2 py-0.5 rounded-full border font-semibold" style={{ backgroundColor: count > 0 ? cat.bgColor : '#1e293b', color: count > 0 ? cat.textColor : '#f1f5f9', borderColor: count > 0 ? cat.borderColor : '#334155' }}>
                                                                        {cat.icon} {cat.label} {count > 0 ? `(${count})` : ''}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <div className="flex gap-1 flex-shrink-0 items-center flex-wrap justify-end">
                                                            <button
                                                                onClick={() => setViewOrcamento(h.id)}
                                                                className="px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 bg-[#00a878] hover:bg-[#00a878]/80 border-transparent"
                                                                style={{ color: '#ffffff' }}
                                                                title="Abrir Orçamento"
                                                            >
                                                                💰 {(h.orcamento?.length || 0) > 0 ? `${h.orcamento!.length} itens` : 'Orçamento'}
                                                            </button>
                                                            <button
                                                                onClick={() => setViewCronograma(h.id)}
                                                                className="px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 bg-[#5203d5] hover:bg-[#5203d5]/80 border-transparent"
                                                                style={{ color: '#ffffff' }}
                                                                title="Abrir Cronograma"
                                                            >
                                                                📅 {(h.cronograma?.length || 0) > 0 ? `${h.cronograma!.length} tarefas` : 'Cronograma'}
                                                            </button>
                                                            <button
                                                                onClick={() => setExpandedId(isExpanded ? null : h.id)}
                                                                className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 ${isExpanded ? 'bg-[#0369a1] hover:bg-[#0369a1]/80 border-transparent' : 'bg-[#1d1f29] hover:bg-[#2d2f39] border border-white/10'}`}
                                                                style={{ color: '#ffffff' }}
                                                            >
                                                                📎 {totalAnexos > 0 ? totalAnexos : ''} {isExpanded ? 'Fechar' : 'Arquivos'}
                                                            </button>
                                                            <button onClick={() => startEdit(h)} className="p-1.5 text-white hover:text-blue-400 rounded-lg hover:bg-blue-400/10 transition-colors opacity-0 group-hover:opacity-100"><PencilIcon className="w-3.5 h-3.5" /></button>
                                                            <button onClick={() => deletar(h.id)} className="p-1.5 text-white hover:text-red-400 rounded-lg hover:bg-red-400/10 transition-colors opacity-0 group-hover:opacity-100"><DeleteIcon className="w-3.5 h-3.5" /></button>
                                                        </div>
                                                    </div>

                                                    {/* Expanded: file sections */}
                                                    {isExpanded && (
                                                        <div className="px-5 pb-5 border-t" style={{ background: '#0e1018', borderColor: 'rgba(255,255,255,0.06)' }}>
                                                            {/* Category tabs */}
                                                            <div className="flex gap-1.5 pt-4 pb-3 overflow-x-auto">
                                                                {CATS.map(cat => {
                                                                    const count = (h.anexos || []).filter(a => a.categoria === cat.key).length;
                                                                    return (
                                                                        <button
                                                                            key={cat.key}
                                                                            onClick={() => setActiveAnexoTab(cat.key)}
                                                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors border ${activeAnexoTab === cat.key ? cat.color : 'bg-slate-800 text-white border-slate-700 hover:border-slate-500'}`}
                                                                        >
                                                                            {cat.icon} {cat.label}
                                                                            {count > 0 && <span className="ml-1 bg-white/20 px-1.5 py-0.5 rounded-full text-[10px]">{count}</span>}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>

                                                            {/* Active category upload zone */}
                                                            {CATS.filter(c => c.key === activeAnexoTab).map(cat => (
                                                                <AnexoZone
                                                                    key={cat.key}
                                                                    cat={cat}
                                                                    hipId={h.id}
                                                                    anexos={(h.anexos || []).filter(a => a.categoria === cat.key)}
                                                                    onAdd={a => addAnexo(h.id, a)}
                                                                    onDelete={id => deleteAnexo(h.id, id)}
                                                                />
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default HipotesesDashboard;
