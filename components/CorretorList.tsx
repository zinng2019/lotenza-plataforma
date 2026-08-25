import React, { useState, useMemo, useRef } from 'react';
import { Lote, View, CorretorProfile } from '../types';
import { UserCircleIcon, PlusIcon, TrashIcon, EditIcon, PhotoIcon, XMarkIcon } from './ui/Icons';
import FilterDropdown from './ui/FilterDropdown';

interface CorretorListProps {
  lotes: Lote[];
  setView: React.Dispatch<React.SetStateAction<View>>;
  onUpdateCorretor?: (oldName: string, newData: Partial<Lote>) => Promise<void>;
  onUpdateLote?: (lote: Partial<Lote>) => Promise<void>;
  corretorProfiles: CorretorProfile[];
  onSaveCorretorProfile: (corretor: CorretorProfile) => Promise<string>;
  onDeleteCorretorProfile: (id: string) => Promise<void>;
}

const emptyForm = (): Omit<CorretorProfile, 'id'> => ({
  nome: '', creci: '', telefone: '', email: '', whatsapp: '', instagram: '', linkWhatsapp: '', observacoes: '', foto: undefined,
});

const CorretorList: React.FC<CorretorListProps> = ({
  lotes, setView, corretorProfiles, onSaveCorretorProfile, onDeleteCorretorProfile, onUpdateLote,
}) => {
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [cidadeFiltro, setCidadeFiltro] = useState('');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalTab, setModalTab] = useState<'dados' | 'associacoes'>('dados');
  const [editingProfile, setEditingProfile] = useState<CorretorProfile | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fotoRef = useRef<HTMLInputElement>(null);

  // Associações selecionadas no modal
  const [selectedLoteIds, setSelectedLoteIds] = useState<Set<string>>(new Set());
  const [assocSearch, setAssocSearch] = useState('');
  const [assocFilter, setAssocFilter] = useState<'todos' | 'Lote' | 'Terreno'>('todos');

  const uniqueEstados = useMemo(() => Array.from(new Set((lotes || []).map(l => l.estado))).sort(), [lotes]);
  const uniqueCidades = useMemo(() => {
    if (!estadoFiltro) return [];
    return Array.from(new Set((lotes || []).filter(l => l.estado === estadoFiltro).map(l => l.cidade))).sort();
  }, [lotes, estadoFiltro]);

  // Corretores derivados dos lotes
  const fromLotes = useMemo(() => {
    const filteredLotes = (lotes || []).filter(l => {
      if (!l.nomeCorretor) return false;
      const eM = !estadoFiltro || l.estado === estadoFiltro;
      const cM = !cidadeFiltro || l.cidade === cidadeFiltro;
      const sM = !search || l.nomeCorretor.toLowerCase().includes(search.toLowerCase());
      return eM && cM && sM;
    });
    const map = new Map<string, { data: Lote; loteCount: number; empreendimentos: Set<string>; incorporadoras: Set<string> }>();
    filteredLotes.forEach(lote => {
      const ex = map.get(lote.nomeCorretor);
      if (ex) {
        ex.loteCount++;
        ex.empreendimentos.add(lote.nomeEmpreendimento);
        if (lote.nomeIncorporadora) ex.incorporadoras.add(lote.nomeIncorporadora);
      } else {
        map.set(lote.nomeCorretor, { data: lote, loteCount: 1, empreendimentos: new Set([lote.nomeEmpreendimento]), incorporadoras: new Set(lote.nomeIncorporadora ? [lote.nomeIncorporadora] : []) });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.loteCount - a.loteCount);
  }, [lotes, estadoFiltro, cidadeFiltro, search]);

  // Corretores standalone (sem lotes vinculados)
  const standaloneProfiles = useMemo(() => {
    const namesFromLotes = new Set(fromLotes.map(c => c.data.nomeCorretor.toLowerCase()));
    return (corretorProfiles || []).filter(p =>
      !namesFromLotes.has(p.nome.toLowerCase()) &&
      (!search || p.nome.toLowerCase().includes(search.toLowerCase()))
    );
  }, [corretorProfiles, fromLotes, search]);

  // Lotes filtrados para a aba de associações
  const lotesParaAssociar = useMemo(() => {
    return (lotes || []).filter(l => {
      const typeMatch = assocFilter === 'todos' || l.tipoAtivo === assocFilter;
      const searchMatch = !assocSearch || (l.nomeEmpreendimento + ' ' + (l.numero || '') + ' ' + (l.bairro || '')).toLowerCase().includes(assocSearch.toLowerCase());
      return typeMatch && searchMatch;
    }).sort((a, b) => a.nomeEmpreendimento.localeCompare(b.nomeEmpreendimento));
  }, [lotes, assocFilter, assocSearch]);

  // Empreendimentos únicos para seleção em grupo
  const empreendimentosUnicos = useMemo(() => {
    const map = new Map<string, Lote[]>();
    lotesParaAssociar.forEach(l => {
      const arr = map.get(l.nomeEmpreendimento) || [];
      arr.push(l);
      map.set(l.nomeEmpreendimento, arr);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [lotesParaAssociar]);

  const toggleLote = (id: string) => setSelectedLoteIds(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const toggleEmpreendimento = (empLotes: Lote[]) => {
    const ids = empLotes.map(l => l.id);
    const allSelected = ids.every(id => selectedLoteIds.has(id));
    setSelectedLoteIds(prev => {
      const next = new Set(prev);
      ids.forEach(id => allSelected ? next.delete(id) : next.add(id));
      return next;
    });
  };

  const openNew = () => {
    setEditingProfile(null); setForm(emptyForm()); setFotoPreview(null);
    setSelectedLoteIds(new Set()); setAssocSearch(''); setAssocFilter('todos'); setModalTab('dados');
    setShowModal(true);
  };
  const openEdit = (p: CorretorProfile, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProfile(p);
    setForm({ nome: p.nome, creci: p.creci || '', telefone: p.telefone || '', email: p.email || '', whatsapp: p.whatsapp || '', instagram: p.instagram || '', linkWhatsapp: p.linkWhatsapp || '', observacoes: p.observacoes || '', foto: p.foto });
    setFotoPreview(typeof p.foto === 'string' ? p.foto : null);
    // pré-seleciona lotes já vinculados a este corretor
    setSelectedLoteIds(new Set((lotes || []).filter(l => l.nomeCorretor === p.nome).map(l => l.id)));
    setAssocSearch(''); setAssocFilter('todos'); setModalTab('dados');
    setShowModal(true);
  };
  const closeModal = () => {
    setShowModal(false); setEditingProfile(null); setForm(emptyForm()); setFotoPreview(null);
    setSelectedLoteIds(new Set()); setAssocSearch(''); setAssocFilter('todos'); setModalTab('dados');
  };

  const handleFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setForm(f => ({ ...f, foto: file })); setFotoPreview(URL.createObjectURL(file)); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nome.trim()) return;
    setSaving(true);
    try {
      const profile: CorretorProfile = { ...(editingProfile || { id: 'temp-' + Date.now() }), ...form };
      const nomeCorretor = profile.nome;
      await onSaveCorretorProfile(profile);

      // Atualiza associações: lotes selecionados recebem nomeCorretor, desmarcados perdem
      if (onUpdateLote) {
        for (const lote of (lotes || [])) {
          const shouldLink = selectedLoteIds.has(lote.id);
          const isLinked = lote.nomeCorretor === nomeCorretor;
          // Também verifica se era vinculado ao nome antigo (ao editar)
          const wasLinked = editingProfile ? lote.nomeCorretor === editingProfile.nome : false;
          if (shouldLink && !isLinked) {
            await onUpdateLote({ ...lote, nomeCorretor });
          } else if (!shouldLink && (wasLinked || isLinked) && lote.nomeCorretor === (editingProfile?.nome || nomeCorretor)) {
            await onUpdateLote({ ...lote, nomeCorretor: '' });
          }
        }
      }
      closeModal();
    } catch (err: any) {
      console.error("Erro ao salvar corretor:", err);
      alert("Erro ao salvar: " + (err.message || JSON.stringify(err)));
    } finally { 
      setSaving(false); 
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', overflow: 'hidden', background: 'transparent', borderRadius: '16px', padding: '24px', minHeight: '100%' }}>
      {/* Modal de Cadastro */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="rounded-2xl border w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(255,255,255,0.1)' }}>
            {/* Header */}
            <div className="flex justify-between items-center px-5 pt-5 pb-0 flex-shrink-0">
              <h3 className="text-lg font-black" style={{ color: '#ffffff' }}>{editingProfile ? 'Editar Corretor' : 'Novo Corretor'}</h3>
              <button onClick={closeModal} className="transition-colors" style={{ color: 'rgba(255,255,255,0.5)' }}><XMarkIcon className="w-5 h-5" /></button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-700 px-5 mt-4 flex-shrink-0">
              <button
                type="button"
                onClick={() => setModalTab('dados')}
                className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all ${modalTab === 'dados' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-white hover:text-white'}`}
              >
                Dados
              </button>
              <button
                type="button"
                onClick={() => setModalTab('associacoes')}
                className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all ${modalTab === 'associacoes' ? 'border-amber-400 text-amber-400' : 'border-transparent text-white hover:text-white'}`}
              >
                Associar Lotes / Terrenos
                {selectedLoteIds.size > 0 && (
                  <span className="ml-2 px-1.5 py-0.5 text-[10px] bg-amber-500 text-black rounded-full font-black">{selectedLoteIds.size}</span>
                )}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto p-5">

                {/* ABA DADOS */}
                {modalTab === 'dados' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <input ref={fotoRef} type="file" accept="image/*" className="hidden" onChange={handleFoto} />
                      <div
                        onClick={() => fotoRef.current?.click()}
                        className="w-16 h-16 rounded-full border-2 border-dashed cursor-pointer overflow-hidden flex items-center justify-center transition-colors flex-shrink-0"
                        style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.2)' }}
                      >
                        {fotoPreview ? <img src={fotoPreview} className="w-full h-full object-cover" alt="" /> : <PhotoIcon className="w-7 h-7" style={{ color: 'rgba(255,255,255,0.5)' }} />}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold" style={{ color: '#ffffff' }}>Foto do Corretor</p>
                        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.5)' }}>Clique para enviar</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>Nome *</label>
                        <input required value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="Nome completo" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>CRECI</label>
                        <input value={form.creci} onChange={e => setForm(f => ({ ...f, creci: e.target.value }))} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="Ex: 12345-F" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>Telefone</label>
                        <input value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="(00) 00000-0000" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>WhatsApp</label>
                        <input value={form.whatsapp} onChange={e => setForm(f => ({ ...f, whatsapp: e.target.value }))} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="5500000000000" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>E-mail</label>
                        <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="email@exemplo.com" />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>Observações</label>
                        <textarea value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} rows={2} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="Anotações opcionais..." />
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA ASSOCIAÇÕES */}
                {modalTab === 'associacoes' && (
                  <div className="space-y-3">
                    {/* Filtros */}
                    <div className="flex gap-2">
                      <input
                        type="text" placeholder="Buscar empreendimento, lote..." value={assocSearch}
                        onChange={e => setAssocSearch(e.target.value)}
                        className="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                      <div className="flex rounded-lg overflow-hidden border border-slate-600">
                        {(['todos', 'Lote', 'Terreno'] as const).map(f => (
                          <button key={f} type="button" onClick={() => setAssocFilter(f)}
                            className={`px-3 py-1.5 text-xs font-bold transition-colors ${assocFilter === f ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-white hover:text-white'}`}>
                            {f === 'todos' ? 'Todos' : f}
                          </button>
                        ))}
                      </div>
                    </div>

                    <p className="text-xs text-white">{selectedLoteIds.size} selecionado{selectedLoteIds.size !== 1 ? 's' : ''} · Selecione por empreendimento ou individualmente</p>

                    {/* Lista agrupada por empreendimento */}
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {empreendimentosUnicos.length > 0 ? empreendimentosUnicos.map(([empNome, empLotes]) => {
                        const allChecked = empLotes.every(l => selectedLoteIds.has(l.id));
                        const someChecked = empLotes.some(l => selectedLoteIds.has(l.id));
                        return (
                          <div key={empNome} className="bg-slate-900/50 rounded-lg border border-slate-700 overflow-hidden">
                            {/* Header do empreendimento */}
                            <label className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-slate-700/50 transition-colors">
                              <input
                                type="checkbox"
                                checked={allChecked}
                                ref={el => { if (el) el.indeterminate = someChecked && !allChecked; }}
                                onChange={() => toggleEmpreendimento(empLotes)}
                                className="w-4 h-4 accent-emerald-500 flex-shrink-0"
                              />
                              <span className="font-bold text-sm text-white flex-1 truncate">{empNome}</span>
                              <span className="text-[10px] text-white flex-shrink-0">
                                {empLotes.filter(l => selectedLoteIds.has(l.id)).length}/{empLotes.length}
                              </span>
                            </label>
                            {/* Lotes individuais */}
                            <div className="divide-y divide-slate-700/50 border-t border-slate-700/50">
                              {empLotes.map(lote => (
                                <label key={lote.id} className="flex items-center gap-3 px-4 py-1.5 cursor-pointer hover:bg-slate-700/30 transition-colors">
                                  <input
                                    type="checkbox"
                                    checked={selectedLoteIds.has(lote.id)}
                                    onChange={() => toggleLote(lote.id)}
                                    className="w-3.5 h-3.5 accent-emerald-500 flex-shrink-0"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <span className={`text-xs font-medium ${lote.tipoAtivo === 'Terreno' ? 'text-amber-300' : 'text-white'}`}>
                                      {lote.tipoAtivo === 'Terreno' ? '🏕 ' : '🏘 '}
                                      {lote.numero ? `Lote ${lote.numero}` : `ID …${lote.id.slice(-4)}`}
                                    </span>
                                    {lote.metragem && <span className="text-[10px] text-white ml-2">{lote.metragem} m²</span>}
                                  </div>
                                  {lote.nomeCorretor && lote.nomeCorretor !== form.nome && (
                                    <span className="text-[9px] bg-red-500/10 border border-red-500/20 text-red-400 px-1.5 py-0.5 rounded flex-shrink-0">{lote.nomeCorretor}</span>
                                  )}
                                </label>
                              ))}
                            </div>
                          </div>
                        );
                      }) : (
                        <p className="text-center text-white py-8 text-sm">Nenhum lote encontrado.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex justify-between items-center px-5 py-4 border-t border-slate-700 flex-shrink-0">
                <p className="text-xs text-white">
                  {modalTab === 'associacoes' && selectedLoteIds.size > 0 && `${selectedLoteIds.size} lote${selectedLoteIds.size !== 1 ? 's' : ''} selecionado${selectedLoteIds.size !== 1 ? 's' : ''}`}
                </p>
                <div className="flex gap-3">
                  <button type="button" onClick={closeModal} className="px-4 py-2 text-sm text-white hover:text-white transition-colors">Cancelar</button>
                  <button type="submit" disabled={saving} className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-600 text-white rounded-lg font-semibold text-sm transition-colors">
                    {saving ? 'Salvando...' : editingProfile ? 'Salvar' : 'Cadastrar'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#000000', margin: 0, letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <UserCircleIcon className="w-6 h-6" style={{ color: '#59dda9' }} />
            Corretores
          </h2>
          <p style={{ fontSize: '12px', color: '#64748b', margin: '3px 0 0 0' }}>{fromLotes.length + standaloneProfiles.length} corretor{(fromLotes.length + standaloneProfiles.length) !== 1 ? 'es' : ''}</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text" placeholder="Buscar corretor..." value={search} onChange={e => setSearch(e.target.value)}
              style={{
                padding: '8px 12px 8px 36px', background: '#151720', border: '1px solid rgba(255,255,255,0.1)', color: '#e1e1ef', fontSize: '12px', borderRadius: '8px', width: '200px', outline: 'none',
              }}
              onFocus={e => (e.currentTarget.style.border = '1px solid #59dda9')}
              onBlur={e => (e.currentTarget.style.border = '1px solid rgba(255,255,255,0.1)')}
            />
          </div>
          <FilterDropdown label="Todos os Estados" options={uniqueEstados} selectedValue={estadoFiltro} onSelect={v => { setEstadoFiltro(v); setCidadeFiltro(''); }} />
          <FilterDropdown label="Todas as Cidades" options={uniqueCidades} selectedValue={cidadeFiltro} onSelect={setCidadeFiltro} disabled={!estadoFiltro} />
          <button
            onClick={openNew}
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-colors bg-emerald-800 text-white hover:bg-emerald-700"
            style={{ fontSize: '12px' }}
          >
            <PlusIcon className="w-4 h-4" /> Novo Corretor
          </button>
        </div>
      </div>

      {/* Corretores com lotes vinculados */}
      {fromLotes.length > 0 && (
        <div className="space-y-3">
          <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#e1e1ef', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Com Lotes Vinculados</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {fromLotes.map(({ data, loteCount, empreendimentos, incorporadoras }) => (
              <div key={data.creci || data.nomeCorretor}
                className="group p-5 cursor-pointer transition-all"
                style={{ backgroundColor: '#151720', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.07)' }}
                onClick={() => setView({ type: 'detail-corretor', corretorNome: data.nomeCorretor })}
                onMouseEnter={e => { e.currentTarget.style.border = '1px solid rgba(89,221,169,0.3)'; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.4)' }}
                onMouseLeave={e => { e.currentTarget.style.border = '1px solid rgba(255,255,255,0.07)'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex-shrink-0 h-12 w-12">
                    {data.fotoCorretor ? (
                      <img src={typeof data.fotoCorretor === 'string' ? data.fotoCorretor : URL.createObjectURL(data.fotoCorretor as any)} alt={data.nomeCorretor} className="h-full w-full rounded-full object-cover border-2" style={{ borderColor: 'rgba(255,255,255,0.1)' }} />
                    ) : (
                      <div className="h-full w-full rounded-full border-2 flex items-center justify-center" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }}><UserCircleIcon /></div>
                    )}
                  </div>
                  <div className="flex-grow min-w-0">
                    <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#e1e1ef', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{data.nomeCorretor}</h3>
                    <p style={{ fontSize: '11px', color: '#ffffff' }}>CRECI: {data.creci || '-'}</p>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '8px', textAlign: 'center', border: '1px solid rgba(89,221,169,0.3)' }}>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#e1e1ef' }}>{loteCount}</div>
                    <div style={{ fontSize: '10px', color: '#ffffff' }}>Lotes</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '8px', textAlign: 'center', border: '1px solid rgba(89,221,169,0.3)' }}>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#59dda9' }}>{empreendimentos.size}</div>
                    <div style={{ fontSize: '10px', color: '#ffffff' }}>Empreend.</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '8px', textAlign: 'center', border: '1px solid rgba(89,221,169,0.3)' }}>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#e1e1ef' }}>{incorporadoras.size}</div>
                    <div style={{ fontSize: '10px', color: '#ffffff' }}>Incorp.</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Corretores standalone (sem lotes ainda) */}
      {standaloneProfiles.length > 0 && (
        <div className="space-y-3">
          <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#e1e1ef', letterSpacing: '0.05em', textTransform: 'uppercase', marginTop: '24px' }}>Cadastrados — Sem Lotes Vinculados</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {standaloneProfiles.map(profile => (
              <div key={profile.id}
                className="group p-5 cursor-pointer relative transition-all"
                style={{ backgroundColor: '#151720', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.07)' }}
                onClick={() => setView({ type: 'detail-corretor', corretorNome: profile.nome })}
                onMouseEnter={e => { e.currentTarget.style.border = '1px solid rgba(89,221,169,0.3)'; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.4)' }}
                onMouseLeave={e => { e.currentTarget.style.border = '1px solid rgba(255,255,255,0.07)'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}
              >
                {/* Ações do profile */}
                <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={e => openEdit(profile, e)} className="p-1.5 rounded-lg transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }} title="Editar"><EditIcon className="w-3.5 h-3.5" /></button>
                  <button onClick={e => { e.stopPropagation(); onDeleteCorretorProfile(profile.id); }} className="p-1.5 rounded-lg transition-colors" style={{ backgroundColor: 'rgba(248, 113, 113, 0.1)', color: '#f87171' }} title="Excluir"><TrashIcon className="w-3.5 h-3.5" /></button>
                </div>

                <div className="flex items-center gap-4 mb-4">
                  <div className="flex-shrink-0 h-12 w-12">
                    {profile.foto && typeof profile.foto === 'string' ? (
                      <img src={profile.foto} alt={profile.nome} className="h-full w-full rounded-full object-cover border-2" style={{ borderColor: 'rgba(255,255,255,0.1)' }} />
                    ) : (
                      <div className="h-full w-full rounded-full border-2 flex items-center justify-center" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }}><UserCircleIcon /></div>
                    )}
                  </div>
                  <div className="flex-grow min-w-0 pr-8">
                    <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#e1e1ef', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.nome}</h3>
                    <p style={{ fontSize: '11px', color: '#ffffff' }}>CRECI: {profile.creci || '-'}</p>
                  </div>
                </div>

                <div className="pt-3 border-t flex flex-wrap gap-2" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                  {profile.whatsapp && <span className="text-[10px] px-2 py-0.5 rounded font-bold" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#34d399' }}>WhatsApp</span>}
                  {profile.email && <span className="text-[10px] px-2 py-0.5 rounded font-bold" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa' }}>E-mail</span>}
                  {profile.instagram && <span className="text-[10px] px-2 py-0.5 rounded font-bold" style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', color: '#c084fc' }}>Instagram</span>}
                  {!profile.whatsapp && !profile.email && !profile.instagram && <span className="text-[10px] italic" style={{ color: '#ffffff' }}>Sem contatos</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {fromLotes.length === 0 && standaloneProfiles.length === 0 && (
        <div style={{ gridColumn: '1 / -1', padding: '60px 20px', textAlign: 'center' }}>
          <UserCircleIcon className="w-12 h-12 mx-auto mb-3" style={{ color: '#2a3040' }} />
          <p style={{ color: '#5a6a64', fontSize: '14px', fontWeight: 600, marginBottom: '16px' }}>Nenhum corretor encontrado.</p>
          <button onClick={openNew} className="text-emerald-400 hover:text-emerald-300 text-sm underline font-semibold">Cadastrar primeiro corretor</button>
        </div>
      )}
    </div>
  );
};

export default CorretorList;
