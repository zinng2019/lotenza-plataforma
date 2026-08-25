import React, { useState, useMemo } from 'react';
import { MunicipioDir, MunicipioDirDoc, CategoriaMunicipioDoc } from '../types';
import { uploadFile } from '../services/firebaseService';
import { usePDFViewer } from './ui/PDFViewerModal';
import BuscaIAModal from './BuscaIAModal';

interface Props {
  municipios: MunicipioDir[];
  onSave: (m: MunicipioDir) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const CATEGORIAS: CategoriaMunicipioDoc[] = ['Plano Diretor', 'Zoneamento', 'Parâmetros', 'Licenças', 'Mapa', 'Lei', 'Outro'];

const CAT_COLOR: Record<CategoriaMunicipioDoc, string> = {
  'Plano Diretor': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Zoneamento':    'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Parâmetros':    'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Licenças':      'bg-green-500/20 text-green-400 border-green-500/30',
  'Mapa':          'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  'Lei':           'bg-rose-500/20 text-rose-400 border-rose-500/30',
  'Outro':         'bg-slate-500/20 text-white border-slate-500/30',
};

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

const ESTADOS_BR = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

const MunicipioDiretorio: React.FC<Props> = ({ municipios, onSave, onDelete }) => {
  const { openPDF } = usePDFViewer();
  const [search, setSearch] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingMunicipio, setEditingMunicipio] = useState<MunicipioDir | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadCat, setUploadCat] = useState<CategoriaMunicipioDoc>('Plano Diretor');
  const [addLink, setAddLink] = useState({ show: false, name: '', url: '', categoria: 'Plano Diretor' as CategoriaMunicipioDoc });
  const [buscaIAMunicipio, setBuscaIAMunicipio] = useState<MunicipioDir | null>(null);

  // Form state for new/edit municipality
  const [form, setForm] = useState({ municipio: '', estado: 'CE', observacoes: '' });
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return municipios.filter(m => {
      const matchSearch = !q || m.municipio.toLowerCase().includes(q) || m.estado.toLowerCase().includes(q);
      const matchEstado = !estadoFiltro || m.estado === estadoFiltro;
      return matchSearch && matchEstado;
    }).sort((a, b) => a.municipio.localeCompare(b.municipio));
  }, [municipios, search, estadoFiltro]);

  const openNew = () => {
    setEditingMunicipio(null);
    setForm({ municipio: '', estado: 'CE', observacoes: '' });
    setShowModal(true);
  };

  const openEdit = (m: MunicipioDir) => {
    setEditingMunicipio(m);
    setForm({ municipio: m.municipio, estado: m.estado, observacoes: m.observacoes || '' });
    setShowModal(true);
  };

  const handleSaveModal = async () => {
    if (!form.municipio.trim()) return;
    setSaving(true);
    const base: MunicipioDir = editingMunicipio
      ? { ...editingMunicipio, municipio: form.municipio.trim(), estado: form.estado, observacoes: form.observacoes }
      : { id: `temp-${Date.now()}`, municipio: form.municipio.trim(), estado: form.estado, observacoes: form.observacoes, docs: [], criadoEm: new Date().toISOString() };
    await onSave(base);
    setSaving(false);
    setShowModal(false);
  };

  const handleUploadDoc = async (municipio: MunicipioDir, files: FileList | null, categoria: CategoriaMunicipioDoc) => {
    if (!files?.length) return;
    setUploading(true);
    const newDocs = [...municipio.docs];
    for (const file of Array.from(files)) {
      try {
        const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const url = await uploadFile(file, `municipios/${municipio.municipio.replace(/\s/g, '_')}/${safeName}`);
        newDocs.push({ id: `${Date.now()}_${Math.random().toString(36).slice(2)}`, name: file.name, url, uploadedAt: new Date().toISOString(), fileType: file.type, size: file.size, categoria });
      } catch (err) { console.error(err); }
    }
    await onSave({ ...municipio, docs: newDocs });
    setUploading(false);
  };

  const handleAddLink = async (municipio: MunicipioDir) => {
    if (!addLink.url.trim()) return;
    const newDoc: MunicipioDirDoc = { id: `link_${Date.now()}`, name: addLink.name || addLink.url, url: addLink.url.trim(), uploadedAt: new Date().toISOString(), fileType: 'link', categoria: addLink.categoria };
    await onSave({ ...municipio, docs: [...municipio.docs, newDoc] });
    setAddLink({ show: false, name: '', url: '', categoria: 'Plano Diretor' });
  };

  const handleDeleteDoc = async (municipio: MunicipioDir, docId: string) => {
    await onSave({ ...municipio, docs: municipio.docs.filter(d => d.id !== docId) });
  };

  const totalDocs = municipios.reduce((s, m) => s + m.docs.length, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between bg-slate-800/80 border border-slate-700 rounded-xl p-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-500/20 rounded-xl">
            <svg className="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Diretório de Municípios</h2>
            <p className="text-sm text-white">{municipios.length} municípios · {totalDocs} documentos</p>
          </div>
        </div>
        <div className="flex gap-3 flex-wrap items-center">
          <input
            type="text" placeholder="Buscar município..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="bg-slate-700/60 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-indigo-400 w-48"
          />
          <select value={estadoFiltro} onChange={e => setEstadoFiltro(e.target.value)}
            className="bg-slate-700/60 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-400">
            <option value="">Todos os Estados</option>
            {ESTADOS_BR.map(uf => <option key={uf} value={uf}>{uf}</option>)}
          </select>
          <button onClick={openNew}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-xl transition-colors">
            + Novo Município
          </button>
        </div>
      </div>

      {/* Info box */}
      <div className="flex items-start gap-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4">
        <svg className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm text-indigo-300">
          Documentos armazenados aqui são consultados automaticamente pelo sistema ao iniciar uma busca IA para um município já cadastrado — evitando pesquisas externas repetidas.
        </p>
      </div>

      {/* Municipality list */}
      {filtered.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center text-white/30 border-2 border-dashed border-slate-700/50 rounded-xl">
          <svg className="w-12 h-12 mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
          <p className="text-base font-medium">Nenhum município cadastrado</p>
          <button onClick={openNew} className="mt-3 text-sm text-indigo-400 hover:text-indigo-300 font-semibold">+ Adicionar primeiro município</button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(m => {
            const isExpanded = expandedId === m.id;
            return (
              <div key={m.id} className="bg-slate-800/60 border border-slate-700 rounded-xl overflow-hidden">
                {/* Card header */}
                <div className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-slate-700/30 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : m.id)}>
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-black text-sm flex-shrink-0">
                    {m.estado}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-white">{m.municipio}</h3>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-sm text-white/55">{m.estado}</span>
                      <span className="text-sm text-indigo-400 font-semibold">{m.docs.length} doc{m.docs.length !== 1 ? 's' : ''}</span>
                      {m.atualizadoEm && <span className="text-xs text-white/35">Atualizado {fmtDate(m.atualizadoEm)}</span>}
                    </div>
                  </div>
                  {/* Category badges */}
                  <div className="hidden md:flex gap-1.5 flex-wrap max-w-xs">
                    {[...new Set(m.docs.map(d => d.categoria))].slice(0, 4).map(cat => (
                      <span key={cat} className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${CAT_COLOR[cat]}`}>{cat}</span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {/* Buscar com IA — sempre visível no header */}
                    <button
                      onClick={e => { e.stopPropagation(); setBuscaIAMunicipio(m); }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors"
                      title="Buscar documentos com IA"
                    >
                      🤖 Buscar com IA
                    </button>
                    <button onClick={e => { e.stopPropagation(); openEdit(m); }}
                      className="p-1.5 text-white hover:text-amber-400 rounded-lg hover:bg-amber-400/10 transition-colors" title="Editar">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                    </button>
                    <button onClick={e => { e.stopPropagation(); if (confirm(`Excluir ${m.municipio}?`)) onDelete(m.id); }}
                      className="p-1.5 text-white hover:text-red-400 rounded-lg hover:bg-red-400/10 transition-colors" title="Excluir">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                    <svg className={`w-4 h-4 text-white transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>

                {/* Expanded content */}
                {isExpanded && (
                  <div className="border-t border-slate-700 px-5 py-4 space-y-4">
                    {m.observacoes && (
                      <p className="text-sm text-white italic bg-slate-700/30 rounded-lg px-4 py-2">{m.observacoes}</p>
                    )}

                    {/* Document list */}
                    {m.docs.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {m.docs.map(doc => (
                          <div key={doc.id} className="flex items-center gap-3 bg-slate-700/40 rounded-lg border border-slate-600/50 px-3 py-2.5 group hover:border-slate-500 transition-colors">
                            <span className="text-lg flex-shrink-0">{doc.fileType === 'link' ? '🔗' : doc.fileType.includes('pdf') ? '📄' : '📁'}</span>
                            <div className="flex-1 min-w-0">
                              <button onClick={() => openPDF(doc.url, doc.name)}
                                className="text-sm font-medium text-emerald-400 hover:text-emerald-300 truncate block text-left hover:underline max-w-full">
                                {doc.name}
                              </button>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${CAT_COLOR[doc.categoria]}`}>{doc.categoria}</span>
                                <span className="text-[10px] text-white/35">{fmtDate(doc.uploadedAt)}</span>
                              </div>
                            </div>
                            <button onClick={() => handleDeleteDoc(m, doc.id)}
                              className="opacity-0 group-hover:opacity-100 p-1 text-white hover:text-red-400 rounded transition-all" title="Remover">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add documents */}
                    <div className="border-t border-slate-700/60 pt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-white uppercase tracking-wider">Adicionar documentos</p>
                        <button
                          onClick={() => setBuscaIAMunicipio(m)}
                          className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors"
                        >
                          🤖 Buscar com IA
                        </button>
                      </div>

                      {/* Category selector */}
                      <div>
                        <p className="text-xs text-white mb-2">1. Selecione a categoria:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {CATEGORIAS.map(cat => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setUploadCat(cat)}
                              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                                uploadCat === cat
                                  ? CAT_COLOR[cat] + ' scale-105 shadow-lg'
                                  : 'bg-slate-700/50 text-white border-slate-600 hover:border-slate-400 hover:text-white'
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Upload + Link buttons */}
                      <div>
                        <p className="text-xs text-white mb-2">
                          2. Envie o arquivo ou adicione um link
                          <span className={`ml-2 text-xs font-bold px-2 py-0.5 rounded border ${CAT_COLOR[uploadCat]}`}>{uploadCat}</span>
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <label className="flex items-center gap-2 px-4 py-2 bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/50 text-indigo-300 text-sm font-semibold rounded-lg cursor-pointer transition-colors">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            {uploading ? 'Enviando…' : '⬆ Upload arquivo'}
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png,.webp"
                              multiple
                              className="hidden"
                              onChange={async e => {
                                await handleUploadDoc(m, e.target.files, uploadCat);
                                e.target.value = '';
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setAddLink(prev => ({ ...prev, show: !prev.show, categoria: uploadCat }))}
                            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white text-sm font-semibold rounded-lg transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            🔗 Adicionar link
                          </button>
                        </div>
                      </div>

                      {addLink.show && (
                        <div className="bg-slate-700/60 rounded-xl border border-slate-600 p-4 space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs text-white mb-1">Título do documento</label>
                              <input value={addLink.name} onChange={e => setAddLink(p => ({ ...p, name: e.target.value }))}
                                placeholder="Ex: Plano Diretor 2023" className="w-full px-3 py-2 text-sm bg-slate-800 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400" />
                            </div>
                            <div>
                              <label className="block text-xs text-white mb-1">Categoria</label>
                              <select value={addLink.categoria} onChange={e => setAddLink(p => ({ ...p, categoria: e.target.value as CategoriaMunicipioDoc }))}
                                className="w-full px-3 py-2 text-sm bg-slate-800 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400">
                                {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
                              </select>
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs text-white mb-1">URL do documento</label>
                            <input value={addLink.url} onChange={e => setAddLink(p => ({ ...p, url: e.target.value }))}
                              placeholder="https://..." className="w-full px-3 py-2 text-sm bg-slate-800 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400" />
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => handleAddLink(m)}
                              className="flex-1 py-2 text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors">
                              ✓ Adicionar link
                            </button>
                            <button onClick={() => setAddLink({ show: false, name: '', url: '', categoria: 'Plano Diretor' })}
                              className="px-4 py-2 text-sm bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
                              Cancelar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal novo/editar município */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">{editingMunicipio ? 'Editar Município' : 'Novo Município'}</h3>
            <div>
              <label className="block text-xs text-white font-semibold mb-1 uppercase tracking-wider">Nome do Município</label>
              <input value={form.municipio} onChange={e => setForm(f => ({ ...f, municipio: e.target.value }))}
                placeholder="Ex: Paracuru" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
            </div>
            <div>
              <label className="block text-xs text-white font-semibold mb-1 uppercase tracking-wider">Estado</label>
              <select value={form.estado} onChange={e => setForm(f => ({ ...f, estado: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400">
                {ESTADOS_BR.map(uf => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-white font-semibold mb-1 uppercase tracking-wider">Observações</label>
              <textarea value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))}
                rows={3} placeholder="Notas sobre este município..."
                className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400 resize-none" />
            </div>
            <div className="flex gap-3 pt-1">
              <button onClick={handleSaveModal} disabled={!form.municipio.trim() || saving}
                className="flex-1 py-2.5 text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-colors disabled:opacity-40">
                {saving ? 'Salvando…' : editingMunicipio ? '✓ Salvar alterações' : '+ Cadastrar município'}
              </button>
              <button onClick={() => setShowModal(false)}
                className="px-5 py-2.5 text-sm font-bold bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BuscaIA para diretório */}
      {buscaIAMunicipio && (
        <BuscaIAModal
          lote={{ id: `dir_${buscaIAMunicipio.id}`, cidade: buscaIAMunicipio.municipio, estado: buscaIAMunicipio.estado } as any}
          municipioNome={buscaIAMunicipio.municipio}
          municipioEstado={buscaIAMunicipio.estado}
          onClose={() => setBuscaIAMunicipio(null)}
          onApply={() => {}}
          onSaveToDiretorio={async (novos) => {
            const newDocs: MunicipioDirDoc[] = novos.map(d => ({
              id: `ia_${Date.now()}_${Math.random().toString(36).slice(2)}`,
              name: d.name,
              url: d.url,
              uploadedAt: new Date().toISOString(),
              fileType: d.fileType,
              categoria: d.categoria,
            }));
            const existing = buscaIAMunicipio.docs || [];
            const dedup = newDocs.filter(n => !existing.some(e => e.url === n.url));
            await onSave({ ...buscaIAMunicipio, docs: [...existing, ...dedup] });
            setBuscaIAMunicipio(null);
            setExpandedId(buscaIAMunicipio.id);
          }}
        />
      )}
    </div>
  );
};

export default MunicipioDiretorio;
