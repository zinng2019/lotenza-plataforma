import React, { useState, useMemo, useRef } from 'react';
import { Lote, View, ProprietarioProfile } from '../types';
import { UsersIcon, MapPinIcon, PhoneIcon, EnvelopeIcon, BuildingOffice2Icon, WhatsAppIcon, PlusIcon, EditIcon, TrashIcon, XMarkIcon, PhotoIcon } from './ui/Icons';
import FilterDropdown from './ui/FilterDropdown';

interface ProprietarioListProps {
    lotes: Lote[];
    setView: React.Dispatch<React.SetStateAction<View>>;
    proprietarioProfiles?: ProprietarioProfile[];
    onSaveProprietarioProfile?: (profile: ProprietarioProfile) => Promise<string>;
    onDeleteProprietarioProfile?: (id: string) => Promise<void>;
    onUpdateLote?: (lote: Partial<Lote>) => Promise<void>;
}

const emptyForm = (): Omit<ProprietarioProfile, 'id'> => ({
    nome: '', cpf: '', telefone: '', email: '', whatsapp: '', observacoes: '', foto: undefined,
});

const ProprietarioList: React.FC<ProprietarioListProps> = ({ 
    lotes, setView, proprietarioProfiles, onSaveProprietarioProfile, onDeleteProprietarioProfile, onUpdateLote 
}) => {
    const [search, setSearch] = useState('');
    const [estadoFiltro, setEstadoFiltro] = useState('');
    const [cidadeFiltro, setCidadeFiltro] = useState('');

    const [showModal, setShowModal] = useState(false);
    const [modalTab, setModalTab] = useState<'dados' | 'associacoes'>('dados');
    const [editingProfile, setEditingProfile] = useState<ProprietarioProfile | null>(null);
    const [form, setForm] = useState(emptyForm());
    const [fotoPreview, setFotoPreview] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const fotoRef = useRef<HTMLInputElement>(null);

    // Associações selecionadas no modal
    const [selectedLoteIds, setSelectedLoteIds] = useState<Set<string>>(new Set());
    const [assocSearch, setAssocSearch] = useState('');
    const [assocFilter, setAssocFilter] = useState<'todos' | 'Lote' | 'Terreno'>('todos');

    const allLotes = useMemo(() => lotes || [], [lotes]);

    const uniqueEstados = useMemo(() =>
        Array.from(new Set(allLotes.map(l => l.estado).filter(Boolean))).sort() as string[]
    , [allLotes]);

    const uniqueCidades = useMemo(() => {
        if (!estadoFiltro) return [];
        return Array.from(new Set(allLotes.filter(l => l.estado === estadoFiltro).map(l => l.cidade).filter(Boolean))).sort() as string[];
    }, [allLotes, estadoFiltro]);

    // Proprietários derivados dos lotes
    const proprietarios = useMemo(() => {
        const map = new Map<string, {
            nome: string; cpf?: string; telefone?: string;
            whatsapp?: string; email?: string;
            cidade?: string; estado?: string;
            lotes: Lote[]; terrenos: Lote[];
            foto?: string | File;
        }>();

        allLotes.forEach(lote => {
            if (!lote.nomeProprietario) return;
            const key = lote.nomeProprietario;
            const isTerreno = lote.tipoAtivo === 'Terreno';
            
            // Check match filters
            const eM = !estadoFiltro || lote.estado === estadoFiltro;
            const cM = !cidadeFiltro || lote.cidade === cidadeFiltro;
            const sM = !search || key.toLowerCase().includes(search.toLowerCase());
            
            if (!(eM && cM && sM)) return;

            const existing = map.get(key);
            if (existing) {
                if (isTerreno) existing.terrenos.push(lote);
                else existing.lotes.push(lote);
                if (!existing.cpf && lote.cpfProprietario) existing.cpf = lote.cpfProprietario;
                if (!existing.telefone && lote.telefoneProprietario) existing.telefone = lote.telefoneProprietario;
                if (!existing.whatsapp && lote.whatsappProprietario) existing.whatsapp = lote.whatsappProprietario;
                if (!existing.email && lote.emailProprietario) existing.email = lote.emailProprietario;
                if (!existing.cidade && lote.cidade) existing.cidade = lote.cidade;
                if (!existing.estado && lote.estado) existing.estado = lote.estado;
            } else {
                map.set(key, {
                    nome: key,
                    cpf: lote.cpfProprietario,
                    telefone: lote.telefoneProprietario,
                    whatsapp: lote.whatsappProprietario,
                    email: lote.emailProprietario,
                    cidade: lote.cidade,
                    estado: lote.estado,
                    lotes: isTerreno ? [] : [lote],
                    terrenos: isTerreno ? [lote] : [],
                });
            }
        });

        return Array.from(map.values()).sort((a, b) => b.lotes.length + b.terrenos.length - (a.lotes.length + a.terrenos.length));
    }, [allLotes, search, estadoFiltro, cidadeFiltro]);

    // Proprietários standalone
    const standaloneProfiles = useMemo(() => {
        const namesFromLotes = new Set(proprietarios.map(p => p.nome.toLowerCase()));
        return (proprietarioProfiles || []).filter(p => 
            !namesFromLotes.has(p.nome.toLowerCase()) &&
            (!search || p.nome.toLowerCase().includes(search.toLowerCase()))
        );
    }, [proprietarioProfiles, proprietarios, search]);

    // Mesclar as infos do profile standalone caso o proprietário também esteja derivado de lote
    // Ex: Se o usuário tem lotes mas também tem um Profile, a foto/contatos do profile sobressaem
    const combinedProprietarios = useMemo(() => {
        return proprietarios.map(p => {
            const profile = (proprietarioProfiles || []).find(prof => prof.nome.toLowerCase() === p.nome.toLowerCase());
            if (profile) {
                return {
                    ...p,
                    idProfile: profile.id, // para poder editar
                    cpf: profile.cpf || p.cpf,
                    telefone: profile.telefone || p.telefone,
                    whatsapp: profile.whatsapp || p.whatsapp,
                    email: profile.email || p.email,
                    foto: profile.foto || p.foto,
                    observacoes: profile.observacoes
                };
            }
            return p;
        });
    }, [proprietarios, proprietarioProfiles]);

    const initials = (nome: string) =>
        nome.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

    const total = combinedProprietarios.length + standaloneProfiles.length;

    // --- LÓGICA DO MODAL ---
    const lotesParaAssociar = useMemo(() => {
        return allLotes.filter(l => {
            const typeMatch = assocFilter === 'todos' || l.tipoAtivo === assocFilter;
            const searchMatch = !assocSearch || (l.nomeEmpreendimento + ' ' + (l.numero || '') + ' ' + (l.bairro || '')).toLowerCase().includes(assocSearch.toLowerCase());
            return typeMatch && searchMatch;
        }).sort((a, b) => a.nomeEmpreendimento.localeCompare(b.nomeEmpreendimento));
    }, [allLotes, assocFilter, assocSearch]);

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

    const openEdit = (p: ProprietarioProfile, e: React.MouseEvent) => {
        e.stopPropagation();
        setEditingProfile(p);
        setForm({ nome: p.nome, cpf: p.cpf || '', telefone: p.telefone || '', email: p.email || '', whatsapp: p.whatsapp || '', observacoes: p.observacoes || '', foto: p.foto });
        setFotoPreview(typeof p.foto === 'string' ? p.foto : null);
        setSelectedLoteIds(new Set(allLotes.filter(l => l.nomeProprietario === p.nome).map(l => l.id)));
        setAssocSearch(''); setAssocFilter('todos'); setModalTab('dados');
        setShowModal(true);
    };

    // Helper caso queira editar um que derivou de lote mas já tem um profile
    const openEditCombined = (p: any, e: React.MouseEvent) => {
        e.stopPropagation();
        const existingProfile = (proprietarioProfiles || []).find(prof => prof.nome.toLowerCase() === p.nome.toLowerCase());
        
        if (existingProfile) {
            openEdit(existingProfile, e);
        } else {
            // Cria um perfil temporário para edição
            const tempProfile: ProprietarioProfile = {
                id: '', nome: p.nome, cpf: p.cpf || '', telefone: p.telefone || '', email: p.email || '', whatsapp: p.whatsapp || ''
            };
            openEdit(tempProfile, e);
        }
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
        if (!form.nome.trim() || !onSaveProprietarioProfile) return;
        setSaving(true);
        try {
            const profile: ProprietarioProfile = { ...(editingProfile?.id ? editingProfile : { id: 'temp-' + Date.now() }), ...form };
            const nomeProprietario = profile.nome;
            await onSaveProprietarioProfile(profile);

            if (onUpdateLote) {
                for (const lote of allLotes) {
                    const shouldLink = selectedLoteIds.has(lote.id);
                    const isLinked = lote.nomeProprietario === nomeProprietario;
                    const wasLinked = editingProfile ? lote.nomeProprietario === editingProfile.nome : false;
                    
                    if (shouldLink && !isLinked) {
                        await onUpdateLote({ ...lote, nomeProprietario });
                    } else if (!shouldLink && (wasLinked || isLinked) && lote.nomeProprietario === (editingProfile?.nome || nomeProprietario)) {
                        await onUpdateLote({ ...lote, nomeProprietario: '' });
                    }
                }
            }
            closeModal();
        } finally { setSaving(false); }
    };


    return (
        <div className="space-y-4 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl" style={{ backgroundColor: 'rgba(249, 115, 22, 0.15)' }}>
                        <UsersIcon className="w-5 h-5 text-orange-400" />
                    </div>
                    <div>
                        <h2 className="text-base font-black leading-tight" style={{ color: '#ffffff' }}>Proprietários</h2>
                        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>{total} cadastrados</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                    <input
                        type="text"
                        placeholder="Buscar proprietário..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-orange-400 w-48"
                        style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }}
                    />
                    <FilterDropdown label="Todos os Estados" options={uniqueEstados} selectedValue={estadoFiltro} onSelect={v => { setEstadoFiltro(v); setCidadeFiltro(''); }} />
                    <FilterDropdown label="Todas as Cidades" options={uniqueCidades} selectedValue={cidadeFiltro} onSelect={setCidadeFiltro} disabled={!estadoFiltro} />
                    <button
                        onClick={openNew}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-colors bg-orange-600 text-white hover:bg-orange-500"
                        style={{ fontSize: '12px' }}
                    >
                        <PlusIcon className="w-4 h-4" /> Novo Proprietário
                    </button>
                </div>
            </div>

            {/* Grid de vinculados */}
            {combinedProprietarios.length > 0 && (
                <div className="space-y-3">
                    <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#e1e1ef', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Com Lotes Vinculados</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {combinedProprietarios.map(p => (
                            <div
                                key={p.nome}
                                onClick={() => setView({ type: 'detail-proprietario', proprietarioNome: p.nome })}
                                className="text-left rounded-2xl overflow-hidden hover:shadow-lg hover:scale-[1.01] transition-all group border shadow-md relative cursor-pointer"
                                style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.07)' }}
                            >
                                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                    <button onClick={e => openEditCombined(p, e)} className="p-1.5 rounded-lg transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: '#ffffff' }} title="Editar"><EditIcon className="w-3.5 h-3.5" /></button>
                                </div>
                                
                                <div className="px-4 pt-4 pb-3 flex items-center gap-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)', backgroundColor: 'rgba(249, 115, 22, 0.05)' }}>
                                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white font-black text-sm flex-shrink-0 group-hover:shadow-lg group-hover:shadow-orange-500/30 transition-all overflow-hidden border border-orange-400/20">
                                        {p.foto && typeof p.foto === 'string' ? <img src={p.foto} alt={p.nome} className="w-full h-full object-cover" /> : initials(p.nome)}
                                    </div>
                                    <div className="flex-1 min-w-0 pr-6">
                                        <h3 className="text-sm font-bold truncate group-hover:text-orange-400 transition-colors leading-tight" style={{ color: '#ffffff' }}>{p.nome}</h3>
                                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                            {(p.cidade || p.estado) && (
                                                <span className="text-[11px] flex items-center gap-1" style={{ color: 'rgba(255,255,255,0.6)' }}>
                                                    <MapPinIcon className="w-3 h-3 text-orange-400 flex-shrink-0" />
                                                    {[p.cidade, p.estado].filter(Boolean).join(' / ')}
                                                </span>
                                            )}
                                            {p.cpf && <span className="text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.5)' }}>· {p.cpf}</span>}
                                        </div>
                                    </div>
                                </div>
                                <div className="px-4 py-3 space-y-2">
                                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                                        {p.telefone && <span className="text-[11px] flex items-center gap-1" style={{ color: 'rgba(255,255,255,0.6)' }}><PhoneIcon className="w-3 h-3 flex-shrink-0" />{p.telefone}</span>}
                                        {p.whatsapp && !p.telefone && <span className="text-[11px] flex items-center gap-1" style={{ color: 'rgba(255,255,255,0.6)' }}><WhatsAppIcon className="w-3 h-3 text-green-500 flex-shrink-0" />{p.whatsapp}</span>}
                                        {p.email && <span className="text-[11px] flex items-center gap-1 truncate" style={{ color: 'rgba(255,255,255,0.6)' }}><EnvelopeIcon className="w-3 h-3 flex-shrink-0" />{p.email}</span>}
                                        {!p.telefone && !p.whatsapp && !p.email && <span className="text-[11px] italic" style={{ color: 'rgba(255,255,255,0.4)' }}>Sem contato cadastrado</span>}
                                    </div>
                                    <div className="flex items-center gap-2 pt-1 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                                        <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(89, 221, 169, 0.1)', color: '#59dda9', border: '1px solid rgba(89, 221, 169, 0.2)' }}><BuildingOffice2Icon className="w-3 h-3" />{p.lotes.length} lote{p.lotes.length !== 1 ? 's' : ''}</span>
                                        {p.terrenos.length > 0 && <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.2)' }}><MapPinIcon className="w-3 h-3" />{p.terrenos.length} terreno{p.terrenos.length !== 1 ? 's' : ''}</span>}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Grid de Standalones */}
            {standaloneProfiles.length > 0 && (
                <div className="space-y-3 mt-6">
                    <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#e1e1ef', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Cadastrados — Sem Lotes Vinculados</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {standaloneProfiles.map(p => (
                            <div
                                key={p.id}
                                onClick={() => setView({ type: 'detail-proprietario', proprietarioNome: p.nome })}
                                className="text-left rounded-2xl overflow-hidden hover:shadow-lg hover:scale-[1.01] transition-all group border shadow-md relative cursor-pointer"
                                style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.07)' }}
                            >
                                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                    <button onClick={e => openEdit(p, e)} className="p-1.5 rounded-lg transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: '#ffffff' }} title="Editar"><EditIcon className="w-3.5 h-3.5" /></button>
                                    <button onClick={e => { e.stopPropagation(); onDeleteProprietarioProfile && onDeleteProprietarioProfile(p.id); }} className="p-1.5 rounded-lg transition-colors" style={{ backgroundColor: 'rgba(248, 113, 113, 0.1)', color: '#f87171' }} title="Excluir"><TrashIcon className="w-3.5 h-3.5" /></button>
                                </div>

                                <div className="px-4 pt-4 pb-3 flex items-center gap-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)', backgroundColor: 'rgba(249, 115, 22, 0.05)' }}>
                                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white font-black text-sm flex-shrink-0 group-hover:shadow-lg group-hover:shadow-orange-500/30 transition-all overflow-hidden border border-orange-400/20">
                                        {p.foto && typeof p.foto === 'string' ? <img src={p.foto} alt={p.nome} className="w-full h-full object-cover" /> : initials(p.nome)}
                                    </div>
                                    <div className="flex-1 min-w-0 pr-12">
                                        <h3 className="text-sm font-bold truncate group-hover:text-orange-400 transition-colors leading-tight" style={{ color: '#ffffff' }}>{p.nome}</h3>
                                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                            {p.cpf && <span className="text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.5)' }}>· {p.cpf}</span>}
                                        </div>
                                    </div>
                                </div>
                                <div className="px-4 py-3 space-y-2">
                                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                                        {p.telefone && <span className="text-[11px] flex items-center gap-1" style={{ color: 'rgba(255,255,255,0.6)' }}><PhoneIcon className="w-3 h-3 flex-shrink-0" />{p.telefone}</span>}
                                        {p.whatsapp && !p.telefone && <span className="text-[11px] flex items-center gap-1" style={{ color: 'rgba(255,255,255,0.6)' }}><WhatsAppIcon className="w-3 h-3 text-green-500 flex-shrink-0" />{p.whatsapp}</span>}
                                        {p.email && <span className="text-[11px] flex items-center gap-1 truncate" style={{ color: 'rgba(255,255,255,0.6)' }}><EnvelopeIcon className="w-3 h-3 flex-shrink-0" />{p.email}</span>}
                                        {!p.telefone && !p.whatsapp && !p.email && <span className="text-[11px] italic" style={{ color: 'rgba(255,255,255,0.4)' }}>Sem contato cadastrado</span>}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {combinedProprietarios.length === 0 && standaloneProfiles.length === 0 && (
                <div className="col-span-full py-16 flex flex-col items-center justify-center rounded-xl border-2 border-dashed" style={{ borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.4)' }}>
                    <UsersIcon className="w-12 h-12 mb-3 opacity-30 text-orange-400" />
                    <p className="text-sm font-bold text-white">Nenhum proprietário encontrado</p>
                    <button onClick={openNew} className="text-orange-400 hover:text-orange-300 text-sm mt-2 font-semibold transition-colors">Cadastrar primeiro proprietário</button>
                </div>
            )}

            {/* MODAL */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                    <div className="rounded-2xl border w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(255,255,255,0.1)' }}>
                        <div className="flex justify-between items-center px-5 pt-5 pb-0 flex-shrink-0">
                            <h3 className="text-lg font-black text-white">{editingProfile ? 'Editar Proprietário' : 'Novo Proprietário'}</h3>
                            <button onClick={closeModal} className="text-white/50 hover:text-white transition-colors"><XMarkIcon className="w-5 h-5" /></button>
                        </div>

                        <div className="flex border-b border-slate-700 px-5 mt-4 flex-shrink-0">
                            <button type="button" onClick={() => setModalTab('dados')} className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all ${modalTab === 'dados' ? 'border-orange-500 text-orange-400' : 'border-transparent text-white hover:text-white'}`}>Dados</button>
                            <button type="button" onClick={() => setModalTab('associacoes')} className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all ${modalTab === 'associacoes' ? 'border-amber-400 text-amber-400' : 'border-transparent text-white hover:text-white'}`}>
                                Associar Lotes / Terrenos
                                {selectedLoteIds.size > 0 && <span className="ml-2 px-1.5 py-0.5 text-[10px] bg-amber-500 text-black rounded-full font-black">{selectedLoteIds.size}</span>}
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
                            <div className="flex-1 overflow-y-auto p-5">
                                {modalTab === 'dados' && (
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-4">
                                            <input ref={fotoRef} type="file" accept="image/*" className="hidden" onChange={handleFoto} />
                                            <div onClick={() => fotoRef.current?.click()} className="w-16 h-16 rounded-full border-2 border-dashed cursor-pointer overflow-hidden flex items-center justify-center transition-colors flex-shrink-0" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.2)' }}>
                                                {fotoPreview ? <img src={fotoPreview} className="w-full h-full object-cover" alt="" /> : <PhotoIcon className="w-7 h-7 text-white/50" />}
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-sm font-bold text-white">Foto do Proprietário</p>
                                                <p className="text-xs text-white/50">Clique para enviar</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="col-span-2">
                                                <label className="block text-[10px] font-bold uppercase mb-1 text-white/60">Nome *</label>
                                                <input required value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50" style={{ backgroundColor: '#151720', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="Nome completo" />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold uppercase mb-1 text-white/60">CPF/CNPJ</label>
                                                <input value={form.cpf} onChange={e => setForm(f => ({ ...f, cpf: e.target.value }))} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50" style={{ backgroundColor: '#151720', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="000.000.000-00" />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold uppercase mb-1 text-white/60">Telefone</label>
                                                <input value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50" style={{ backgroundColor: '#151720', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="(00) 00000-0000" />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold uppercase mb-1 text-white/60">WhatsApp</label>
                                                <input value={form.whatsapp} onChange={e => setForm(f => ({ ...f, whatsapp: e.target.value }))} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50" style={{ backgroundColor: '#151720', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="5500000000000" />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold uppercase mb-1 text-white/60">E-mail</label>
                                                <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50" style={{ backgroundColor: '#151720', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="email@exemplo.com" />
                                            </div>
                                            <div className="col-span-2">
                                                <label className="block text-[10px] font-bold uppercase mb-1 text-white/60">Observações</label>
                                                <textarea value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} rows={2} className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 resize-none" style={{ backgroundColor: '#151720', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="Anotações opcionais..." />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'associacoes' && (
                                    <div className="space-y-3">
                                        <div className="flex gap-2">
                                            <input type="text" placeholder="Buscar empreendimento, lote..." value={assocSearch} onChange={e => setAssocSearch(e.target.value)} className="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-orange-500 outline-none" />
                                            <div className="flex rounded-lg overflow-hidden border border-slate-600">
                                                {(['todos', 'Lote', 'Terreno'] as const).map(f => (
                                                    <button key={f} type="button" onClick={() => setAssocFilter(f)} className={`px-3 py-1.5 text-xs font-bold transition-colors ${assocFilter === f ? 'bg-orange-600 text-white' : 'bg-slate-700 text-white hover:text-white'}`}>
                                                        {f === 'todos' ? 'Todos' : f}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <p className="text-xs text-white">{selectedLoteIds.size} selecionado{selectedLoteIds.size !== 1 ? 's' : ''} · Selecione por empreendimento ou individualmente</p>
                                        
                                        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                                            {empreendimentosUnicos.length > 0 ? empreendimentosUnicos.map(([empNome, empLotes]) => {
                                                const allChecked = empLotes.every(l => selectedLoteIds.has(l.id));
                                                const someChecked = empLotes.some(l => selectedLoteIds.has(l.id));
                                                return (
                                                    <div key={empNome} className="bg-slate-900/50 rounded-lg border border-slate-700 overflow-hidden">
                                                        <label className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-slate-700/50 transition-colors">
                                                            <input type="checkbox" checked={allChecked} ref={el => { if (el) el.indeterminate = someChecked && !allChecked; }} onChange={() => toggleEmpreendimento(empLotes)} className="w-4 h-4 accent-orange-500 flex-shrink-0" />
                                                            <span className="font-bold text-sm text-white flex-1 truncate">{empNome}</span>
                                                            <span className="text-[10px] text-white flex-shrink-0">{empLotes.filter(l => selectedLoteIds.has(l.id)).length}/{empLotes.length}</span>
                                                        </label>
                                                        <div className="divide-y divide-slate-700/50 border-t border-slate-700/50">
                                                            {empLotes.map(lote => (
                                                                <label key={lote.id} className="flex items-center gap-3 px-4 py-1.5 cursor-pointer hover:bg-slate-700/30 transition-colors">
                                                                    <input type="checkbox" checked={selectedLoteIds.has(lote.id)} onChange={() => toggleLote(lote.id)} className="w-3.5 h-3.5 accent-orange-500 flex-shrink-0" />
                                                                    <div className="flex-1 min-w-0">
                                                                        <span className={`text-xs font-medium ${lote.tipoAtivo === 'Terreno' ? 'text-amber-300' : 'text-white'}`}>{lote.tipoAtivo === 'Terreno' ? '🏕 ' : '🏘 '}{lote.numero ? `Lote ${lote.numero}` : `ID …${lote.id.slice(-4)}`}</span>
                                                                        {lote.metragem && <span className="text-[10px] text-white ml-2">{lote.metragem} m²</span>}
                                                                    </div>
                                                                    {lote.nomeProprietario && lote.nomeProprietario !== form.nome && <span className="text-[9px] bg-red-500/10 border border-red-500/20 text-red-400 px-1.5 py-0.5 rounded flex-shrink-0">{lote.nomeProprietario}</span>}
                                                                </label>
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            }) : <p className="text-center text-white py-8 text-sm">Nenhum lote encontrado.</p>}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-between items-center px-5 py-4 border-t border-slate-700 flex-shrink-0">
                                <p className="text-xs text-white">
                                    {modalTab === 'associacoes' && selectedLoteIds.size > 0 && `${selectedLoteIds.size} lote${selectedLoteIds.size !== 1 ? 's' : ''} selecionado${selectedLoteIds.size !== 1 ? 's' : ''}`}
                                </p>
                                <div className="flex gap-3">
                                    <button type="button" onClick={closeModal} className="px-4 py-2 text-sm text-white hover:text-white transition-colors">Cancelar</button>
                                    <button type="submit" disabled={saving} className="px-6 py-2 bg-orange-600 hover:bg-orange-500 disabled:bg-slate-600 text-white rounded-lg font-semibold text-sm transition-colors">
                                        {saving ? 'Salvando...' : editingProfile ? 'Salvar' : 'Cadastrar'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProprietarioList;
