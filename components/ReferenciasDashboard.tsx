import React, { useState, useRef } from 'react';
import { View } from '../types';
import { ArrowLeftIcon, CalendarIcon, PlusIcon, DeleteIcon, EyeIcon } from './ui/Icons';
import { usePDFViewer } from './ui/PDFViewerModal';
import { uploadFile } from '../services/firebaseService';

interface Props { setView: (v: View) => void; }

type TipoRef = 'PDF' | 'Link' | 'Vídeo' | 'Artigo' | 'Norma' | 'Outro';
interface Referencia { id: string; titulo: string; descricao: string; url: string; tipo: TipoRef; tags: string; criadoEm: string; }

const TIPOS: TipoRef[] = ['PDF', 'Link', 'Vídeo', 'Artigo', 'Norma', 'Outro'];
const TIPO_STYLE: Record<TipoRef, { bg: string, text: string }> = { 
    PDF: { bg: 'rgba(239, 68, 68, 0.15)', text: '#fca5a5' },
    Link: { bg: 'rgba(59, 130, 246, 0.15)', text: '#93c5fd' },
    Vídeo: { bg: 'rgba(168, 85, 247, 0.15)', text: '#d8b4fe' },
    Artigo: { bg: 'rgba(245, 158, 11, 0.15)', text: '#fcd34d' },
    Norma: { bg: 'rgba(16, 185, 129, 0.15)', text: '#6ee7b7' },
    Outro: { bg: 'rgba(100, 116, 139, 0.2)', text: '#ffffff' }
};
const TIPO_ICON: Record<TipoRef, string> = { PDF: '📄', Link: '🔗', Vídeo: '▶️', Artigo: '📰', Norma: '📜', Outro: '📁' };

const ReferenciasDashboard: React.FC<Props> = ({ setView }) => {
    const { openPDF } = usePDFViewer();
    const [refs, setRefs] = useState<Referencia[]>(() => { try { return JSON.parse(localStorage.getItem('lotenza_referencias') || '[]'); } catch { return []; } });
    const [form, setForm] = useState({ titulo: '', descricao: '', url: '', tipo: 'Link' as TipoRef, tags: '' });
    const [showForm, setShowForm] = useState(false);
    const [busca, setBusca] = useState('');
    const [tipoFiltro, setTipoFiltro] = useState<TipoRef | ''>('');
    
    // Upload state
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const save = (list: Referencia[]) => { setRefs(list); localStorage.setItem('lotenza_referencias', JSON.stringify(list)); };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
            let url = '';
            try {
                const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                url = await uploadFile(file, `referencias/${safeName}`);
            } catch (fbErr) {
                console.warn("Firebase upload falhou, tentando base64 fallback:", fbErr);
                url = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.readAsDataURL(file);
                    reader.onload = () => resolve(reader.result as string);
                    reader.onerror = err => reject(err);
                });
            }
            
            // Infer type based on file
            let tipo: TipoRef = form.tipo;
            if (file.type === 'application/pdf') tipo = 'PDF';
            else if (file.type.startsWith('video/')) tipo = 'Vídeo';
            else if (file.name.endsWith('.docx') || file.name.endsWith('.xlsx')) tipo = 'Outro';
            
            setForm(f => ({ ...f, url, tipo, titulo: f.titulo || file.name.replace(/\.[^/.]+$/, "") }));
        } catch (err) {
            console.error("Erro ao fazer upload:", err);
            alert("Erro no upload do arquivo. Verifique o tamanho do arquivo.");
        } finally {
            setUploading(false);
        }
    };

    const add = () => {
        if (!form.titulo || !form.url) return;
        save([...refs, { id: Date.now().toString(), ...form, criadoEm: new Date().toISOString() }]);
        setForm({ titulo: '', descricao: '', url: '', tipo: 'Link', tags: '' }); setShowForm(false);
    };

    const del = (id: string) => save(refs.filter(r => r.id !== id));

    const openRef = (r: Referencia) => {
        if (r.tipo === 'PDF' || r.url.toLowerCase().includes('.pdf')) openPDF(r.url, r.titulo);
        else window.open(r.url, '_blank', 'noopener noreferrer');
    };

    const filtrados = refs.filter(r => {
        const q = busca.toLowerCase();
        const matchBusca = !q || r.titulo.toLowerCase().includes(q) || r.descricao.toLowerCase().includes(q) || r.tags.toLowerCase().includes(q);
        const matchTipo = !tipoFiltro || r.tipo === tipoFiltro;
        return matchBusca && matchTipo;
    });

    return (
        <div className="space-y-6 p-6 dark-surface" style={{ backgroundColor: 'transparent' }}>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={() => setView({ type: 'painel' })} className="p-2 rounded-lg bg-[#151720] border hover:bg-[#1e202d] transition-colors" style={{ borderColor: 'rgba(255,255,255,0.07)', color: '#ffffff' }}>
                        <ArrowLeftIcon className="w-5 h-5" />
                    </button>
                    <div>
                        <h2 className="text-2xl font-black flex items-center gap-3" style={{ color: '#0f172a' }}>
                            Referências
                        </h2>
                        <p className="text-sm mt-0.5" style={{ color: '#475569' }}>Materiais de consulta, normas, artigos e documentos de referência</p>
                    </div>
                </div>
                <button onClick={() => setShowForm(s => !s)} className="flex items-center gap-2 px-4 py-2.5 font-bold rounded-xl transition-colors text-sm" style={{ backgroundColor: '#0891b2', color: '#ffffff' }}>
                    <PlusIcon className="w-4 h-4" /> Adicionar Referência
                </button>
            </div>

            {/* Form */}
            {showForm && (
                <div className="rounded-2xl border p-5 space-y-4 shadow-xl" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(8, 145, 178, 0.3)' }}>
                    <p className="text-sm font-bold uppercase tracking-wider" style={{ color: '#67e8f9' }}>Nova Referência</p>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="text-xs mb-1 block" style={{ color: '#ffffff' }}>Título da Referência</label>
                            <input value={form.titulo} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} placeholder="Ex: Manual de Obra, Recorte Territorial MCMV..." className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }} />
                        </div>
                        
                        {/* URL vs Upload area */}
                        <div className="col-span-2 rounded-xl p-4 border" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.07)' }}>
                            <label className="text-xs font-bold mb-3 block" style={{ color: '#ffffff' }}>Conteúdo (Faça upload do arquivo ou cole o link)</label>
                            
                            <div className="flex gap-3 mb-3">
                                <button 
                                    onClick={() => fileInputRef.current?.click()} 
                                    disabled={uploading}
                                    className="px-4 py-2 text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2" 
                                    style={{ backgroundColor: 'rgba(8, 145, 178, 0.2)', color: '#67e8f9', border: '1px solid rgba(8, 145, 178, 0.5)' }}
                                >
                                    {uploading ? '⏳ Fazendo upload...' : '📁 Selecionar Arquivo (Upload)'}
                                </button>
                                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
                            </div>
                            
                            <div className="flex items-center gap-2">
                                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Ou cole a URL:</span>
                                <input value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} placeholder="https://..." className="flex-1 px-3 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }} />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs mb-1 block" style={{ color: '#ffffff' }}>Tipo de Material</label>
                            <select value={form.tipo} onChange={e => setForm(f => ({ ...f, tipo: e.target.value as TipoRef }))} className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }}>
                                {TIPOS.map(t => <option key={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs mb-1 block" style={{ color: '#ffffff' }}>Tags</label>
                            <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="Ex: iptu, ambiental, lote" className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }} />
                        </div>
                        <div className="col-span-2">
                            <label className="text-xs mb-1 block" style={{ color: '#ffffff' }}>Descrição Opcional</label>
                            <textarea value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} placeholder="Anotações sobre este material..." rows={2} className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }} />
                        </div>
                    </div>
                    <div className="flex gap-2 pt-2 border-t mt-4" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                        <button onClick={add} disabled={uploading} className="flex-1 py-2.5 font-bold rounded-xl text-sm transition-colors mt-2" style={{ backgroundColor: uploading ? 'rgba(8, 145, 178, 0.5)' : '#0891b2', color: '#ffffff' }}>{uploading ? 'Aguarde o upload...' : '+ Salvar Referência'}</button>
                        <button onClick={() => setShowForm(false)} className="px-6 py-2.5 font-bold rounded-xl text-sm transition-colors mt-2" style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }}>Cancelar</button>
                    </div>
                </div>
            )}

            {/* Filtros */}
            <div className="flex flex-wrap md:flex-nowrap items-center gap-3">
                <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar referências..." className="flex-1 px-4 py-3 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.07)', color: '#ffffff' }} />
                <div className="flex flex-wrap gap-1.5 shrink-0">
                    <button onClick={() => setTipoFiltro('')} className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors`} style={{ backgroundColor: !tipoFiltro ? '#0891b2' : 'rgba(255,255,255,0.05)', color: '#ffffff' }}>Todos</button>
                    {TIPOS.map(t => (
                        <button key={t} onClick={() => setTipoFiltro(tipoFiltro === t ? '' : t)} className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors`} style={{ backgroundColor: tipoFiltro === t ? '#0891b2' : 'rgba(255,255,255,0.05)', color: '#ffffff' }}>{t}</button>
                    ))}
                </div>
            </div>

            {/* Lista */}
            {filtrados.length === 0 ? (
                <div className="text-center py-16 rounded-2xl border" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.07)' }}>
                    <p style={{ color: 'rgba(255,255,255,0.6)' }}>{refs.length === 0 ? 'Nenhuma referência cadastrada.' : 'Nenhum resultado para a busca.'}</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtrados.map(r => (
                        <div key={r.id} className="rounded-2xl border transition-colors hover:border-cyan-500/50 shadow-lg group" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.07)' }}>
                            <div className="p-5">
                                <div className="flex items-start justify-between gap-2 mb-3">
                                    <div className="flex items-center gap-2 flex-1 min-w-0">
                                        <span className="text-2xl flex-shrink-0">{TIPO_ICON[r.tipo]}</span>
                                        <p className="font-bold text-base truncate" style={{ color: '#ffffff' }} title={r.titulo}>{r.titulo}</p>
                                    </div>
                                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold flex-shrink-0`} style={{ backgroundColor: TIPO_STYLE[r.tipo].bg, color: TIPO_STYLE[r.tipo].text }}>{r.tipo}</span>
                                </div>
                                {r.descricao && <p className="text-xs line-clamp-2 mb-3" style={{ color: 'rgba(255,255,255,0.7)' }}>{r.descricao}</p>}
                                {r.tags && (
                                    <div className="flex flex-wrap gap-1 mb-4">
                                        {r.tags.split(',').map(t => t.trim()).filter(Boolean).map(t => (
                                            <span key={t} className="text-[10px] px-2 py-0.5 rounded-md font-semibold" style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }}>{t}</span>
                                        ))}
                                    </div>
                                )}
                                <div className="flex items-center gap-2 pt-3 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                                    <button onClick={() => openRef(r)} className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-colors" style={{ backgroundColor: 'rgba(8, 145, 178, 0.2)', color: '#67e8f9' }}>
                                        <EyeIcon className="w-3.5 h-3.5" /> Abrir Documento
                                    </button>
                                    <button onClick={() => del(r.id)} className="p-2 rounded-lg transition-colors" style={{ color: '#f87171', backgroundColor: 'rgba(248, 113, 113, 0.1)' }} title="Deletar">
                                        <DeleteIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ReferenciasDashboard;
