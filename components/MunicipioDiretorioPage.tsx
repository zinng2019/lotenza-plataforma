import React, { useState, useMemo, useRef } from 'react';
import { MunicipioDir, MunicipioDirDoc, MunicipioVizinho, PrefeituraData, PessoaGoverno, SecretariaMunicipal, CategoriaMunicipioDoc, ContatoNetworking, CategoriaNetworking, View, Lote } from '../types';
import { uploadFile } from '../services/firebaseService';
import { usePDFViewer } from './ui/PDFViewerModal';
import BuscaIAModal from './BuscaIAModal';
import { ArrowLeftIcon, PlusIcon, DeleteIcon, EyeIcon, PencilIcon, MapIcon } from './ui/Icons';
import { NetCard } from './NetworkingPage';

interface Props {
  municipios: MunicipioDir[];
  lotes?: Lote[];
  onSave: (m: MunicipioDir) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  setView: (v: View) => void;
  detailMunicipioId?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIAS_DOC: CategoriaMunicipioDoc[] = ['Plano Diretor', 'Zoneamento', 'Parâmetros', 'Licenças', 'Mapa', 'Lei', 'Outro'];

const CAT_DOC_COLOR: Record<CategoriaMunicipioDoc, string> = {
  'Plano Diretor': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Zoneamento':    'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Parâmetros':    'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Licenças':      'bg-green-500/20 text-green-400 border-green-500/30',
  'Mapa':          'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  'Lei':           'bg-rose-500/20 text-rose-400 border-rose-500/30',
  'Outro':         'bg-slate-500/20 text-white border-slate-500/30',
};

const CATEGORIAS_NET: { key: CategoriaNetworking; icon: string; color: string; bg: string }[] = [
  { key: 'Prefeitura',             icon: '🏛️', color: 'text-blue-300',    bg: 'bg-blue-500/20 border-blue-500/30' },
  { key: 'Cartório',               icon: '📜', color: 'text-amber-300',   bg: 'bg-amber-500/20 border-amber-500/30' },
  { key: 'Parceiro',               icon: '🤝', color: 'text-emerald-300', bg: 'bg-emerald-500/20 border-emerald-500/30' },
  { key: 'Serviço',                icon: '🛠️', color: 'text-violet-300',  bg: 'bg-violet-500/20 border-violet-500/30' },
  { key: 'Produto',                icon: '📦', color: 'text-orange-300',  bg: 'bg-orange-500/20 border-orange-500/30' },
  { key: 'Associação Comunitária', icon: '🏘️', color: 'text-pink-300',   bg: 'bg-pink-500/20 border-pink-500/30' },
  { key: 'Outro',                  icon: '👤', color: 'text-white',   bg: 'bg-slate-500/20 border-slate-500/30' },
];

const ESTADOS_BR = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];


// ─── Empty net form ────────────────────────────────────────────────────────────

const emptyNetForm = {
  show: false, editId: null as string | null, municipioId: null as string | null,
  catFilter: '' as CategoriaNetworking | '',
  categoria: 'Prefeitura' as CategoriaNetworking,
  nome: '', cargo: '', telefone: '', whatsapp: '', email: '',
  foto: '', site: '', instagram: '', linkedin: '', observacoes: '',
};


const getEmbedUrl = (input: string): string => {
  if (!input) return '';
  const trimmed = input.trim();
  if (trimmed.startsWith('<iframe') || trimmed.includes('src=')) {
    const match = trimmed.match(/src=["']([^"']+)["']/);
    if (match && match[1]) {
      return match[1];
    }
  }
  return trimmed;
};

// ─── Main component ───────────────────────────────────────────────────────────

const MunicipioDiretorioPage: React.FC<Props> = ({ municipios, lotes = [], onSave, onDelete, setView, detailMunicipioId }) => {
  const { openPDF } = usePDFViewer();
  const [search, setSearch] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [activeTab, setActiveTab] = useState<Record<string, 'sobre' | 'prefeitura' | 'docs' | 'networking' | 'mapa' | 'aquisicoes'>>({});
  const [buscaIAMunicipio, setBuscaIAMunicipio] = useState<MunicipioDir | null>(null);

  // Sub-page: full contacts view for a municipality
  const [networkingView, setNetworkingView] = useState<{ municipioId: string } | null>(null);

  // New municipality form
  const [showForm, setShowForm] = useState(false);
  const [editingMunicipio, setEditingMunicipio] = useState<MunicipioDir | null>(null);
  const [form, setForm] = useState({ municipio: '', estado: 'CE', observacoes: '' });
  const [saving, setSaving] = useState(false);

  // Doc upload
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadCat, setUploadCat] = useState<CategoriaMunicipioDoc>('Plano Diretor');
  const [addLink, setAddLink] = useState({ show: false, name: '', url: '', categoria: 'Plano Diretor' as CategoriaMunicipioDoc });

  // Networking form
  const [netForm, setNetForm] = useState(emptyNetForm);
  const photoRef = useRef<HTMLInputElement>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Cover upload
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [uploadingCover, setUploadingCover] = useState(false);

  // PessoaCard tab state (keyed by 'prefeito' | 'vicePrefeito')
  const [pessoaTabs, setPessoaTabs] = useState<Record<string, 'contatos' | 'sobre'>>({});

  // Quick-add secretaria (view mode, no full edit needed)
  const [quickSec, setQuickSec] = useState({ show: false, nome: '', secretario: '', telefone: '', email: '', site: '', observacoes: '' });

  const saveQuickSecretaria = async (municipio: MunicipioDir) => {
    if (!quickSec.nome.trim()) return;
    const s: SecretariaMunicipal = {
      id: `sec_${Date.now()}`,
      nome: quickSec.nome.trim(),
      ...(quickSec.secretario && { secretario: quickSec.secretario }),
      ...(quickSec.telefone   && { telefone: quickSec.telefone }),
      ...(quickSec.email      && { email: quickSec.email }),
      ...(quickSec.site       && { site: quickSec.site }),
      ...(quickSec.observacoes && { observacoes: quickSec.observacoes }),
    };
    const existing = municipio.prefeitura?.secretarias || [];
    await onSave({ ...municipio, prefeitura: { ...municipio.prefeitura, secretarias: [...existing, s] }, atualizadoEm: new Date().toISOString() });
    setQuickSec({ show: false, nome: '', secretario: '', telefone: '', email: '', site: '', observacoes: '' });
  };

  const deleteSecretariaDirectly = async (municipio: MunicipioDir, secId: string) => {
    const existing = municipio.prefeitura?.secretarias || [];
    await onSave({ ...municipio, prefeitura: { ...municipio.prefeitura, secretarias: existing.filter(s => s.id !== secId) }, atualizadoEm: new Date().toISOString() });
  };

  // Prefeitura photo uploads
  const logoRef = useRef<HTMLInputElement>(null);
  const prefeitoFotoRef = useRef<HTMLInputElement>(null);
  const viceFotoRef = useRef<HTMLInputElement>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingPrefeitoFoto, setUploadingPrefeitoFoto] = useState(false);
  const [uploadingViceFoto, setUploadingViceFoto] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [showAIVizinhosModal, setShowAIVizinhosModal] = useState(false);
  const [editingMap, setEditingMap] = useState(false);
  const [mapInput, setMapInput] = useState('');
  const [showAIPrefModal, setShowAIPrefModal] = useState(false);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return municipios.filter(m => {
      const matchSearch = !q || m.municipio.toLowerCase().includes(q) || m.estado.toLowerCase().includes(q);
      const matchEstado = !estadoFiltro || m.estado === estadoFiltro;
      return matchSearch && matchEstado;
    });
  }, [municipios, search, estadoFiltro]);

  const getTab = (id: string) => activeTab[id] || 'sobre';

  // Sobre o Município edit state
  const emptySobre = {
    editing: false,
    populacao: '', pibTotal: '', pibPerCapita: '', areaKm2: '', idh: '',
    altitudeM: '', clima: '', distanciaCapitalKm: '', regiao: '', fuso: '', gentilico: '',
    vizinhos: [] as MunicipioVizinho[],
    newVizinho: { nome: '', estado: 'CE', distanciaKm: '', populacao: '', pibTotal: '', distanciaCapitalKm: '' },
  };
  const [sobre, setSobre] = useState(emptySobre);

  // Prefeitura edit state
  const emptyPessoaForm = (): PessoaGoverno & { editing: boolean } => ({
    editing: false, nome: '', partido: '', mandato: '', telefone: '', whatsapp: '', email: '', foto: '', instagram: '', site: '', observacoes: '',
  });
  const emptyPrefeituraEdit = {
    editing: false,
    logo: '',
    cnpj: '', telefoneGeral: '', whatsappGeral: '', emailGeral: '', endereco: '',
    site: '', instagram: '', facebook: '', linkedin: '', horarioAtendimento: '',
    prefeito: emptyPessoaForm(),
    vicePrefeito: emptyPessoaForm(),
    secretarias: [] as SecretariaMunicipal[],
    newSecretaria: { nome: '', secretario: '', telefone: '', email: '', site: '', observacoes: '' },
  };
  const [pref, setPref] = useState(emptyPrefeituraEdit);

  // ── Prefeitura photo upload handlers ──────────────────────────────────────

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>, municipioId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const url = await uploadFile(file, `municipios/${municipioId}/prefeitura/logo_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
      setPref(p => ({ ...p, logo: url }));
    } catch { /* skip */ }
    setUploadingLogo(false);
    e.target.value = '';
  };

  const handlePessoaFotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'prefeito' | 'vicePrefeito', municipioId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (field === 'prefeito') setUploadingPrefeitoFoto(true);
    else setUploadingViceFoto(true);
    try {
      const url = await uploadFile(file, `municipios/${municipioId}/prefeitura/${field}_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
      setPref(p => ({ ...p, [field]: { ...p[field], foto: url } }));
    } catch { /* skip */ }
    if (field === 'prefeito') setUploadingPrefeitoFoto(false);
    else setUploadingViceFoto(false);
    e.target.value = '';
  };

  // ── Municipality CRUD ──────────────────────────────────────────────────────

  const openNewForm = () => {
    setEditingMunicipio(null);
    setForm({ municipio: '', estado: 'CE', observacoes: '' });
    setShowForm(true);
  };

  const openEditForm = (m: MunicipioDir) => {
    setEditingMunicipio(m);
    setForm({ municipio: m.municipio, estado: m.estado, observacoes: m.observacoes || '' });
    setShowForm(true);
  };

  const saveMunicipio = async () => {
    if (!form.municipio.trim()) return;
    setSaving(true);
    const now = new Date().toISOString();
    const latestM = editingMunicipio ? municipios.find(x => x.id === editingMunicipio.id) : null;
    const m: MunicipioDir = latestM
      ? { ...latestM, municipio: form.municipio, estado: form.estado, observacoes: form.observacoes, atualizadoEm: now }
      : { id: `temp-${Date.now()}`, municipio: form.municipio, estado: form.estado, observacoes: form.observacoes, docs: [], networking: [], criadoEm: now };
    await onSave(m);
    setSaving(false);
    setShowForm(false);
    setEditingMunicipio(null);
  };

  // ── Doc management ─────────────────────────────────────────────────────────

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, municipio: MunicipioDir) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    const newDocs = [...municipio.docs];
    for (const file of files) {
      try {
        const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const url = await uploadFile(file, `municipios/${municipio.id}/${safeName}`);
        newDocs.push({ id: `doc_${Date.now()}`, name: file.name, url, categoria: uploadCat, fileType: file.type, uploadedAt: new Date().toISOString() });
      } catch { /* skip */ }
    }
    await onSave({ ...municipio, docs: newDocs, atualizadoEm: new Date().toISOString() });
    setUploading(false);
    e.target.value = '';
  };

  const addLinkDoc = async (municipio: MunicipioDir) => {
    if (!addLink.name || !addLink.url) return;
    const newDoc: MunicipioDirDoc = { id: `doc_${Date.now()}`, name: addLink.name, url: addLink.url, categoria: addLink.categoria, fileType: 'link', uploadedAt: new Date().toISOString() };
    await onSave({ ...municipio, docs: [...municipio.docs, newDoc], atualizadoEm: new Date().toISOString() });
    setAddLink({ show: false, name: '', url: '', categoria: 'Plano Diretor' });
  };

  const deleteDoc = async (municipio: MunicipioDir, docId: string) => {
    await onSave({ ...municipio, docs: municipio.docs.filter(d => d.id !== docId), atualizadoEm: new Date().toISOString() });
  };

  const saveToDiretorio = async (municipioId: string, newDocs: MunicipioDirDoc[]) => {
    const m = municipios.find(x => x.id === municipioId);
    if (!m) return;
    const existing = m.docs.map(d => d.url);
    const toAdd = newDocs.filter(d => !existing.includes(d.url));
    await onSave({ ...m, docs: [...m.docs, ...toAdd], atualizadoEm: new Date().toISOString() });
  };

  // ── Networking CRUD ────────────────────────────────────────────────────────

  const openNetForm = (municipioId: string, contato?: ContatoNetworking) => {
    setNetForm({
      show: true, editId: contato?.id || null, municipioId,
      catFilter: netForm.catFilter,
      categoria: contato?.categoria || 'Prefeitura',
      nome: contato?.nome || '', cargo: contato?.cargo || '',
      telefone: contato?.telefone || '', whatsapp: contato?.whatsapp || '',
      email: contato?.email || '', foto: contato?.foto || '',
      site: contato?.site || '', instagram: contato?.instagram || '',
      linkedin: contato?.linkedin || '', observacoes: contato?.observacoes || '',
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !netForm.municipioId) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadFile(file, `municipios/${netForm.municipioId}/contatos/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
      setNetForm(f => ({ ...f, foto: url }));
    } catch { /* skip */ }
    setUploadingPhoto(false);
    e.target.value = '';
  };

  const saveContato = async () => {
    if (!netForm.nome || !netForm.municipioId) return;
    const m = municipios.find(x => x.id === netForm.municipioId);
    if (!m) return;
    const now = new Date().toISOString();
    // Build contact without undefined values — Firestore updateDoc rejects undefined
    const contato: ContatoNetworking = {
      id: netForm.editId || `net_${Date.now()}`,
      categoria: netForm.categoria,
      nome: netForm.nome,
      criadoEm: netForm.editId ? (m.networking?.find(c => c.id === netForm.editId)?.criadoEm || now) : now,
      ...(netForm.cargo       && { cargo: netForm.cargo }),
      ...(netForm.telefone    && { telefone: netForm.telefone }),
      ...(netForm.whatsapp    && { whatsapp: netForm.whatsapp }),
      ...(netForm.email       && { email: netForm.email }),
      ...(netForm.foto        && { foto: netForm.foto }),
      ...(netForm.site        && { site: netForm.site }),
      ...(netForm.instagram   && { instagram: netForm.instagram }),
      ...(netForm.linkedin    && { linkedin: netForm.linkedin }),
      ...(netForm.observacoes && { observacoes: netForm.observacoes }),
    };
    const networking = netForm.editId
      ? (m.networking || []).map(c => c.id === netForm.editId ? contato : c)
      : [...(m.networking || []), contato];
    try {
      await onSave({ ...m, networking, atualizadoEm: now });
      setNetForm(f => ({ ...f, show: false, editId: null, nome: '', cargo: '', telefone: '', whatsapp: '', email: '', foto: '', site: '', instagram: '', linkedin: '', observacoes: '' }));
    } catch (err) {
      console.error('Erro ao salvar contato:', err);
      alert('Erro ao salvar. Verifique o console.');
    }
  };

  const deleteContato = async (municipioId: string, contatoId: string) => {
    const m = municipios.find(x => x.id === municipioId);
    if (!m) return;
    await onSave({ ...m, networking: (m.networking || []).filter(c => c.id !== contatoId), atualizadoEm: new Date().toISOString() });
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>, municipio: MunicipioDir) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const safeName = `cover_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const url = await uploadFile(file, `municipios/${municipio.id}/${safeName}`);
      const otherDocs = municipio.docs.filter(d => !(d.categoria === 'Mapa' && d.fileType?.match(/image|jpg|jpeg|png|webp/i)));
      const newDoc: MunicipioDirDoc = {
        id: `doc_${Date.now()}`,
        name: `Capa - ${file.name}`,
        url,
        categoria: 'Mapa',
        fileType: file.type,
        uploadedAt: new Date().toISOString()
      };
      await onSave({
        ...municipio,
        docs: [newDoc, ...otherDocs],
        atualizadoEm: new Date().toISOString()
      });
    } catch (err) {
      console.error("Erro ao fazer upload da capa:", err);
      alert("Erro ao fazer upload da imagem de capa.");
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  // ── Networking sub-page ────────────────────────────────────────────────────

  if (networkingView) {
    const m = municipios.find(x => x.id === networkingView.municipioId);
    if (!m) { setNetworkingView(null); return null; }

    const contatos = (m.networking || []).filter(c => !netForm.catFilter || c.categoria === netForm.catFilter);

    return (
      <div className="space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => { setNetworkingView(null); setNetForm(f => ({ ...f, show: false, catFilter: '' })); }}
              className="p-2 rounded-lg btn-dark-solid transition-colors"
            >
              <ArrowLeftIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-black text-indigo-300">{m.estado}</span>
              </div>
              <div>
                <h2 className="text-2xl font-black text-white flex items-center gap-2">🤝 Contatos — {m.municipio}</h2>
                <p className="text-white text-sm mt-0.5">{(m.networking || []).length} contato{(m.networking || []).length !== 1 ? 's' : ''} cadastrado{(m.networking || []).length !== 1 ? 's' : ''}</p>
              </div>
            </div>
          </div>
          <button onClick={() => openNetForm(m.id)} className="flex items-center gap-2 px-4 py-2.5 btn-indigo-solid text-sm font-bold rounded-xl transition-colors">
            <PlusIcon className="w-4 h-4" /> Novo Contato
          </button>
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setNetForm(f => ({ ...f, catFilter: '' }))}
            className={`text-xs px-3 py-1.5 rounded-full font-bold border transition-colors ${!netForm.catFilter ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-800 text-white border-slate-700 hover:border-slate-500 hover:text-white'}`}>
            Todos ({(m.networking || []).length})
          </button>
          {CATEGORIAS_NET.map(c => {
            const cnt = (m.networking || []).filter(x => x.categoria === c.key).length;
            if (cnt === 0) return null;
            return (
              <button key={c.key}
                onClick={() => setNetForm(f => ({ ...f, catFilter: f.catFilter === c.key ? '' : c.key }))}
                className={`text-xs px-3 py-1.5 rounded-full font-bold border transition-colors ${netForm.catFilter === c.key ? `${c.bg} ${c.color}` : 'bg-slate-800 text-white border-slate-700 hover:border-slate-500 hover:text-white'}`}>
                {c.icon} {c.key} ({cnt})
              </button>
            );
          })}
        </div>

        {/* Inline form */}
        {netForm.show && netForm.municipioId === m.id && (
          <div className="bg-slate-900/70 rounded-2xl border border-indigo-500/30 p-5 space-y-4">
            <p className="text-sm font-bold text-indigo-300 uppercase tracking-wider">{netForm.editId ? 'Editar Contato' : 'Novo Contato'}</p>

            {/* Photo + category row */}
            <div className="flex items-start gap-4">
              {/* Photo upload */}
              <div className="flex flex-col items-center gap-2 flex-shrink-0">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-slate-600 bg-slate-700 flex items-center justify-center">
                  {uploadingPhoto ? (
                    <div className="animate-spin w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full" />
                  ) : netForm.foto ? (
                    <img src={netForm.foto} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white text-xs">Foto</span>
                  )}
                </div>
                <button onClick={() => photoRef.current?.click()} disabled={uploadingPhoto} className="text-[10px] px-2 py-1 btn-dark-solid rounded-lg transition-colors disabled:opacity-50">
                  {uploadingPhoto ? '…' : '⬆ Upload'}
                </button>
                <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </div>

              {/* Category + Name + Cargo */}
              <div className="flex-1 grid grid-cols-2 gap-2">
                <div className="col-span-2">
                  <select value={netForm.categoria} onChange={e => setNetForm(f => ({ ...f, categoria: e.target.value as CategoriaNetworking }))} className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400">
                    {CATEGORIAS_NET.map(c => <option key={c.key} value={c.key}>{c.icon} {c.key}</option>)}
                  </select>
                </div>
                <input value={netForm.nome} onChange={e => setNetForm(f => ({ ...f, nome: e.target.value }))} placeholder="Nome *" className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                <input value={netForm.cargo} onChange={e => setNetForm(f => ({ ...f, cargo: e.target.value }))} placeholder="Cargo / Função" className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
              </div>
            </div>

            {/* Contact fields */}
            <div className="grid grid-cols-2 gap-2">
              <input value={netForm.telefone} onChange={e => setNetForm(f => ({ ...f, telefone: e.target.value }))} placeholder="📞 Telefone" className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
              <input value={netForm.whatsapp} onChange={e => setNetForm(f => ({ ...f, whatsapp: e.target.value }))} placeholder="💬 WhatsApp" className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
              <input value={netForm.email} onChange={e => setNetForm(f => ({ ...f, email: e.target.value }))} placeholder="✉️ E-mail" className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
              <input value={netForm.site} onChange={e => setNetForm(f => ({ ...f, site: e.target.value }))} placeholder="🌐 Site (ex: www.prefeitura.gov.br)" className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
              <input value={netForm.instagram} onChange={e => setNetForm(f => ({ ...f, instagram: e.target.value }))} placeholder="📸 Instagram (@usuario)" className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
              <input value={netForm.linkedin} onChange={e => setNetForm(f => ({ ...f, linkedin: e.target.value }))} placeholder="💼 LinkedIn (URL ou /in/usuario)" className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
              <textarea value={netForm.observacoes} onChange={e => setNetForm(f => ({ ...f, observacoes: e.target.value }))} placeholder="Observações" rows={2} className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400 resize-none" />
            </div>

            <div className="flex gap-2">
              <button onClick={saveContato} className="flex-1 py-2.5 btn-indigo-solid text-sm font-bold rounded-xl transition-colors">{netForm.editId ? '✓ Salvar alterações' : '+ Adicionar contato'}</button>
              <button onClick={() => setNetForm(f => ({ ...f, show: false, editId: null }))} className="px-5 py-2.5 btn-dark-solid rounded-xl text-sm transition-colors">Cancelar</button>
            </div>
          </div>
        )}

        {/* Contacts grid */}
        {contatos.length === 0 ? (
          <div className="text-center py-16 text-white bg-slate-800/40 rounded-2xl border border-dashed border-slate-700">
            <p className="text-3xl mb-2">🤝</p>
            <p className="font-bold text-white mb-1">Nenhum contato{netForm.catFilter ? ` em ${netForm.catFilter}` : ''}</p>
            <p className="text-sm">Clique em "Novo Contato" para adicionar.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {contatos.map(c => (
              <NetCard
                key={c.id}
                c={c}
                onEdit={() => openNetForm(m.id, c)}
                onDelete={() => { if (confirm(`Excluir ${c.nome}?`)) deleteContato(m.id, c.id); }}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── Municipality detail view ───────────────────────────────────────────────

  if (detailMunicipioId) {
    const m = municipios.find(x => x.id === detailMunicipioId);
    if (!m) { setView({ type: 'municipios-diretorio' }); return null; }

    const tab = getTab(m.id);
    const docCount = m.docs.length;

    // Build synthetic contacts from prefeitura data
    const pd2 = m.prefeitura || {} as PrefeituraData;
    const prefContatos: ContatoNetworking[] = [];

    // Prefeitura institution
    const hasPfData = pd2.telefoneGeral || pd2.emailGeral || pd2.whatsappGeral || pd2.site || pd2.instagram || pd2.logo;
    if (hasPfData) prefContatos.push({
      id: `__pref_inst_${m.id}`,
      categoria: 'Prefeitura',
      nome: `Prefeitura Municipal de ${m.municipio}`,
      cargo: pd2.endereco || undefined,
      foto: pd2.logo,
      telefone: pd2.telefoneGeral, whatsapp: pd2.whatsappGeral,
      email: pd2.emailGeral, site: pd2.site, instagram: pd2.instagram,
      criadoEm: '',
    });

    if (pd2.prefeito?.nome) prefContatos.push({
      id: `__pref_prefeito_${m.id}`,
      categoria: 'Prefeitura',
      nome: pd2.prefeito.nome,
      cargo: `Prefeito${pd2.prefeito.partido ? ` · ${pd2.prefeito.partido}` : ''}${pd2.prefeito.mandato ? ` · ${pd2.prefeito.mandato}` : ''}`,
      foto: pd2.prefeito.foto, telefone: pd2.prefeito.telefone, whatsapp: pd2.prefeito.whatsapp,
      email: pd2.prefeito.email, instagram: pd2.prefeito.instagram, site: pd2.prefeito.site,
      observacoes: pd2.prefeito.observacoes, criadoEm: '',
    });
    if (pd2.vicePrefeito?.nome) prefContatos.push({
      id: `__pref_vice_${m.id}`,
      categoria: 'Prefeitura',
      nome: pd2.vicePrefeito.nome,
      cargo: `Vice-Prefeito${pd2.vicePrefeito.partido ? ` · ${pd2.vicePrefeito.partido}` : ''}`,
      foto: pd2.vicePrefeito.foto, telefone: pd2.vicePrefeito.telefone, whatsapp: pd2.vicePrefeito.whatsapp,
      email: pd2.vicePrefeito.email, instagram: pd2.vicePrefeito.instagram, site: pd2.vicePrefeito.site,
      observacoes: pd2.vicePrefeito.observacoes, criadoEm: '',
    });
    (pd2.secretarias || []).forEach(s => {
      if (!s.secretario && !s.nome) return;
      prefContatos.push({
        id: `__pref_sec_${s.id}`,
        categoria: 'Prefeitura',
        nome: s.secretario || s.nome,
        cargo: s.secretario ? s.nome : undefined,
        telefone: s.telefone, email: s.email, site: s.site,
        observacoes: s.observacoes, criadoEm: '',
      });
    });

    const netCount = (m.networking || []).length + prefContatos.length;

    const palettes = [
      'from-indigo-800 to-blue-900', 'from-emerald-800 to-teal-900',
      'from-violet-800 to-purple-900', 'from-amber-800 to-orange-900',
      'from-rose-800 to-pink-900', 'from-cyan-800 to-sky-900', 'from-slate-700 to-slate-900',
    ];
    const gradient = palettes[(m.municipio.charCodeAt(0) + m.estado.charCodeAt(0)) % palettes.length];
    const mapDoc = m.docs.find(d => d.categoria === 'Mapa' && d.fileType?.match(/image|jpg|jpeg|png|webp/i));
    const coverImg = mapDoc?.url || null;

    return (
      <div className="space-y-0">
        {/* Hero cover */}
        <div
          onClick={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest('button')) return;
            coverInputRef.current?.click();
          }}
          className="relative h-52 overflow-hidden rounded-b-2xl cursor-pointer group"
        >
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleCoverUpload(e, m)}
          />
          {uploadingCover && (
            <div className="absolute inset-0 bg-slate-900/85 backdrop-blur-sm flex flex-col items-center justify-center z-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mb-2"></div>
              <span className="text-white text-xs font-bold">Enviando imagem de capa...</span>
            </div>
          )}
          {coverImg ? (
            <img src={coverImg} alt={m.municipio} className="w-full h-full object-cover" />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
              <span className="text-8xl font-black text-white/10 select-none">{m.estado}</span>
              <span className="absolute text-5xl opacity-20">🗺️</span>
            </div>
          )}
          
          {/* Hover overlay indicator */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-200 z-10 pointer-events-none">
            <div className="bg-black/60 backdrop-blur-sm text-white px-4 py-2 rounded-xl border border-white/10 text-xs font-bold flex items-center gap-2">
              📸 Alterar imagem de capa
            </div>
          </div>

          {/* Back button & Municipality Name in button format */}
          <div className="absolute top-4 left-4 flex items-center gap-2 z-20">
            <button
              onClick={() => setView({ type: 'municipios-diretorio' })}
              className="flex items-center gap-1.5 px-3 py-1.5 btn-dark-solid text-xs font-bold rounded-xl transition-colors"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" /> Voltar
            </button>
            <div className="flex items-center gap-1.5 px-3 py-1.5 btn-dark-solid text-xs font-black rounded-xl cursor-default select-all">
              <span>{m.municipio}-{m.estado}</span>
            </div>
          </div>
          {/* Action buttons */}
          <div className="absolute top-4 right-4 flex gap-2 z-20">
            <button onClick={() => setBuscaIAMunicipio(m)} className="p-2 rounded-xl btn-blue-solid transition-colors text-sm" title="Buscar IA">🤖</button>
            <button onClick={() => openEditForm(m)} className="p-2 rounded-xl btn-dark-solid transition-colors"><PencilIcon className="w-4 h-4" /></button>
            <button onClick={() => { if (confirm(`Excluir ${m.municipio}?`)) { onDelete(m.id); setView({ type: 'municipios-diretorio' }); } }} className="p-2 rounded-xl btn-red-solid transition-colors"><DeleteIcon className="w-4 h-4" /></button>
          </div>
          {/* Title over image */}
          <div className="absolute bottom-0 left-0 right-0 px-6 pb-5 pointer-events-none z-10">
            <span className="inline-block px-2 py-0.5 rounded-full bg-indigo-600/80 text-[11px] font-mono font-bold cover-text-white border border-indigo-400/30 mb-2">{m.estado}</span>
            {m.observacoes && <p className="text-sm cover-text-white opacity-85 line-clamp-2">{m.observacoes}</p>}
          </div>
        </div>

        {/* Edit form inline */}
        {showForm && editingMunicipio?.id === m.id && (
          <div className="mx-6 mt-4 bg-slate-800/80 rounded-2xl border border-indigo-500/30 p-5 space-y-3">
            <p className="text-sm font-bold text-indigo-300 uppercase tracking-wider">Editar Município</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <input value={form.municipio} onChange={e => setForm(f => ({ ...f, municipio: e.target.value }))} placeholder="Nome do município" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
              </div>
              <select value={form.estado} onChange={e => setForm(f => ({ ...f, estado: e.target.value }))} className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400">
                {ESTADOS_BR.map(e => <option key={e}>{e}</option>)}
              </select>
              <div className="col-span-3">
                <textarea value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} placeholder="Observações" rows={2} className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400 resize-none" />
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={saveMunicipio} disabled={saving} className="flex-1 py-2 btn-indigo-solid text-sm font-bold rounded-xl disabled:opacity-50">{saving ? 'Salvando…' : '✓ Salvar'}</button>
              <button onClick={() => setShowForm(false)} className="px-4 py-2 btn-dark-solid rounded-xl text-sm">Cancelar</button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div style={{ background: 'rgba(15,23,42,0.95)', borderBottom: '1px solid rgba(255,255,255,0.08)' }} className="dark-surface flex px-6 gap-1 mt-4">
          {[
            { key: 'sobre', label: 'Sobre o Município' },
            { key: 'prefeitura', label: 'Prefeitura' },
            { key: 'mapa', label: 'Mapa' },
            { key: 'docs', label: `Documentos (${docCount})` },
            { key: 'networking', label: `Contatos (${netCount})` },
            { key: 'aquisicoes', label: `Aquisições (${lotes.filter(l => l.cidade?.toLowerCase() === m.municipio?.toLowerCase()).length})` },
          ].map(t => (
            <button key={t.key} onClick={() => {
              setActiveTab(at => ({ ...at, [m.id]: t.key as any }));
              if (t.key === 'mapa') {
                setEditingMap(false);
                setMapInput(m.linkMapa || '');
              }
            }}
              style={{ color: tab === t.key ? '#818cf8' : 'rgba(255,255,255,0.45)', borderBottom: tab === t.key ? '2px solid #818cf8' : '2px solid transparent' }}
              className="px-5 py-3 text-sm font-bold transition-colors whitespace-nowrap">
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* ── TAB: SOBRE O MUNICÍPIO ── */}
          {tab === 'sobre' && (() => {
            const isEditingSobre = sobre.editing;

            const openSobreEdit = () => setSobre({
              editing: true,
              populacao: m.populacao?.toString() || '',
              pibTotal: m.pibTotal?.toString() || '',
              pibPerCapita: m.pibPerCapita?.toString() || '',
              areaKm2: m.areaKm2?.toString() || '',
              idh: m.idh?.toString() || '',
              altitudeM: m.altitudeM?.toString() || '',
              clima: m.clima || '',
              distanciaCapitalKm: m.distanciaCapitalKm?.toString() || '',
              regiao: m.regiao || '',
              fuso: m.fuso || '',
              gentilico: m.gentilico || '',
              vizinhos: [...(m.vizinhos || [])],
              newVizinho: { nome: '', estado: 'CE', distanciaKm: '', populacao: '', pibTotal: '', distanciaCapitalKm: '' },
            });

            const parseInputVal = (val: string): number | undefined => {
              if (val === undefined || val === null || val === '') return undefined;
              let clean = val.replace(/[^\d.,-]/g, '').trim();
              if (!clean) return undefined;
              
              if (clean.includes('.') && clean.includes(',')) {
                clean = clean.replace(/\./g, '').replace(',', '.');
              } else if (clean.includes(',')) {
                clean = clean.replace(',', '.');
              } else if (clean.includes('.')) {
                // If it has a dot and is not a small decimal like 0.xx, let's see.
                if (!clean.includes('.') || clean.startsWith('0.') || (clean.split('.')[1] || '').length > 3) {
                  // keep decimal dot
                } else {
                  clean = clean.replace(/\./g, '');
                }
              }
              const num = parseFloat(clean);
              return isNaN(num) ? undefined : num;
            };

            const saveSobre = async () => {
              const updated: MunicipioDir = {
                ...m,
                populacao: parseInputVal(sobre.populacao) ?? null,
                pibTotal: parseInputVal(sobre.pibTotal) ?? null,
                pibPerCapita: parseInputVal(sobre.pibPerCapita) ?? null,
                areaKm2: parseInputVal(sobre.areaKm2) ?? null,
                idh: parseInputVal(sobre.idh) ?? null,
                altitudeM: parseInputVal(sobre.altitudeM) ?? null,
                clima: sobre.clima || null,
                distanciaCapitalKm: parseInputVal(sobre.distanciaCapitalKm) ?? null,
                regiao: sobre.regiao || null,
                fuso: sobre.fuso || null,
                gentilico: sobre.gentilico || null,
                vizinhos: sobre.vizinhos.length > 0 ? sobre.vizinhos : [],
                atualizadoEm: new Date().toISOString(),
              } as any;
              await onSave(updated);
              setSobre(s => ({ ...s, editing: false }));
            };

            const addVizinho = () => {
              const inputNome = sobre.newVizinho.nome.trim();
              if (!inputNome) return;

              const partsList = inputNome.split(/[,;]|\s+e\s+/);
              const newVizinhos: MunicipioVizinho[] = [];

              for (const part of partsList) {
                let trimmedPart = part.trim();
                if (!trimmedPart) continue;

                trimmedPart = trimmedPart.replace(/^(?:com|os|as|municípios|municipios|cidades|de|do|da|ao|em|\s)+/i, '');

                const stateMatch = trimmedPart.match(/\b([A-Za-zÀ-ÿ\s'-]+?)\s*(?:-|–|\()?\s*([A-Z]{2})\b/);
                let nome = '';
                let estado = sobre.newVizinho.estado || m.estado || 'CE';
                let distanciaKm = 0;

                if (stateMatch) {
                  nome = stateMatch[1].trim();
                  estado = stateMatch[2].toUpperCase();
                } else {
                  const nameMatch = trimmedPart.match(/\b([A-Za-zÀ-ÿ\s'-]+)\b/);
                  if (nameMatch) {
                    nome = nameMatch[1].trim();
                  }
                }

                const distMatch = trimmedPart.match(/([\d.,]+)\s*km/i);
                if (distMatch) {
                  const cleanedDist = distMatch[1].replace(/\./g, '').replace(',', '.');
                  distanciaKm = Math.round(parseFloat(cleanedDist) || 0);
                } else if (sobre.newVizinho.distanciaKm) {
                  distanciaKm = Number(sobre.newVizinho.distanciaKm) || 0;
                }

                nome = nome.replace(/\be\s+$/i, '').trim();

                if (nome && nome.toLowerCase() !== 'e' && nome.length > 2) {
                  newVizinhos.push({
                    nome,
                    estado,
                    distanciaKm
                  });
                }
              }

              if (newVizinhos.length > 0) {
                setSobre(s => {
                  const updatedVizinhos = [...s.vizinhos];
                  for (const nv of newVizinhos) {
                    if (!updatedVizinhos.some(v => v.nome.toLowerCase() === nv.nome.toLowerCase())) {
                      updatedVizinhos.push(nv);
                    }
                  }
                  return {
                    ...s,
                    vizinhos: updatedVizinhos,
                    newVizinho: { nome: '', estado: 'CE', distanciaKm: '' }
                  };
                });
              }
            };

            const fmtPop = (v?: number) => v ? new Intl.NumberFormat('pt-BR').format(v) + ' hab.' : '—';
            const fmtCurrency = (v?: number) => v ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 }).format(v) : '—';
            const fmtNum = (v?: number, suffix = '') => v != null ? new Intl.NumberFormat('pt-BR').format(v) + suffix : '—';

            return (
              <div className="space-y-6">
                {/* Header row */}
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">Dados do Município</h3>
                  {!isEditingSobre ? (
                    <div className="flex gap-2">
                      <button onClick={() => setShowAIModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 btn-blue-solid text-sm font-bold rounded-xl transition-colors">
                        🤖 Inserir Dados
                      </button>
                      <button onClick={openSobreEdit} className="flex items-center gap-1.5 px-3 py-1.5 btn-indigo-solid text-sm font-bold rounded-xl transition-colors">
                        <PencilIcon className="w-3.5 h-3.5" /> Editar
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <button onClick={saveSobre} className="px-4 py-1.5 btn-indigo-solid text-sm font-bold rounded-xl transition-colors">✓ Salvar</button>
                      <button onClick={() => setSobre(s => ({ ...s, editing: false }))} className="px-3 py-1.5 btn-dark-solid text-sm rounded-xl transition-colors">Cancelar</button>
                    </div>
                  )}
                </div>

                {!isEditingSobre ? (
                  /* ── VIEW MODE ── */
                  <>
                    {/* Stats grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                      {[
                        { label: 'População', value: fmtPop(m.populacao) },
                        { label: 'PIB Total', value: fmtCurrency(m.pibTotal) },
                        { label: 'PIB per Capita', value: fmtCurrency(m.pibPerCapita) },
                        { label: 'Área', value: fmtNum(m.areaKm2, ' km²') },
                        { label: 'IDH', value: m.idh != null ? m.idh.toFixed(3) : '—' },
                        { label: 'Altitude', value: fmtNum(m.altitudeM, ' m') },
                        { label: 'Clima', value: m.clima || '—' },
                        { label: 'Dist. à Capital', value: fmtNum(m.distanciaCapitalKm, ' km') },
                        { label: 'Região', value: m.regiao || '—' },
                        { label: 'Gentílico', value: m.gentilico || '—' },
                      ].map(s => (
                        <div key={s.label} className="bg-[#191b24] border border-slate-700/80 rounded-xl px-4 py-3 shadow-md flex items-center justify-between gap-2 min-w-0">
                          <span className="text-[11px] text-[#bccac0] truncate font-medium">{s.label}</span>
                          <span className={`text-xs font-bold shrink-0 ${s.value === '—' ? 'text-slate-500' : 'text-white'}`}>{s.value}</span>
                        </div>
                      ))}
                    </div>

                    {/* Municípios Vizinhos */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <span>📍</span> Municípios Vizinhos
                          {m.vizinhos?.length ? <span className="text-xs text-slate-400 font-normal">({m.vizinhos.length})</span> : null}
                        </h4>
                        <button onClick={() => { openSobreEdit(); setShowAIVizinhosModal(true); }} className="flex items-center gap-1.5 px-3 py-1.5 btn-blue-solid text-xs font-bold rounded-xl transition-colors">
                          🤖 Inserir Dados
                        </button>
                      </div>
                      {m.vizinhos?.length ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                          {m.vizinhos.map((v, i) => (
                            <div key={i} className="flex flex-col gap-1.5 p-3 glass-card border border-white/5 rounded-xl min-w-0">
                              <div className="flex items-center gap-1.5 justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                                <p className="text-sm font-extrabold text-black dark:text-white truncate flex-1 leading-tight">{v.nome}</p>
                                <span className="text-[9px] font-mono font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300 flex-shrink-0">{v.estado}</span>
                              </div>
                              <div className="text-[10px] text-black dark:text-white space-y-0.5 font-sans">
                                {v.populacao ? <p className="font-normal opacity-90">População: <span className="font-bold">{fmtPop(v.populacao)}</span></p> : null}
                                {v.pibTotal ? <p className="font-normal opacity-90">PIB: <span className="font-bold">{fmtCurrency(v.pibTotal)}</span></p> : null}
                                <p className="font-normal opacity-90">Km de {m.municipio}: <span className="font-bold">{v.distanciaKm} km</span></p>
                                {v.distanciaCapitalKm ? <p className="font-normal opacity-90">Km de Fortaleza: <span className="font-bold">{v.distanciaCapitalKm} km</span></p> : null}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500 text-center py-6 glass-card border border-white/5 rounded-xl">
                          Nenhum município vizinho cadastrado. Clique em Editar para adicionar.
                        </p>
                      )}
                    </div>

                    {/* Observações */}
                    {m.observacoes && (
                      <div className="glass-card border border-white/5 rounded-xl px-4 py-3">
                        <p className="text-[11px] text-slate-400 mb-1">📝 Observações</p>
                        <p className="text-sm text-white whitespace-pre-line">{m.observacoes}</p>
                      </div>
                    )}
                  </>
                ) : (
                  /* ── EDIT MODE ── */
                  <div className="space-y-6">
                    {/* Stats form */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {[
                        { key: 'populacao', label: '👥 População (hab.)', type: 'number', placeholder: 'ex: 50000' },
                        { key: 'pibTotal', label: '💰 PIB Total (R$)', type: 'number', placeholder: 'ex: 800000000' },
                        { key: 'pibPerCapita', label: '💵 PIB per Capita (R$)', type: 'number', placeholder: 'ex: 16000' },
                        { key: 'areaKm2', label: '📐 Área (km²)', type: 'number', placeholder: 'ex: 302' },
                        { key: 'idh', label: '📊 IDH (0–1)', type: 'number', placeholder: 'ex: 0.712' },
                        { key: 'altitudeM', label: '⛰️ Altitude (m)', type: 'number', placeholder: 'ex: 30' },
                        { key: 'distanciaCapitalKm', label: '🛣️ Dist. à Capital (km)', type: 'number', placeholder: 'ex: 105' },
                      ].map(f => (
                        <div key={f.key}>
                          <label className="block text-[11px] text-slate-400 mb-1">{f.label}</label>
                          <input
                            type={f.type}
                            value={(sobre as any)[f.key]}
                            onChange={e => setSobre(s => ({ ...s, [f.key]: e.target.value }))}
                            placeholder={f.placeholder}
                            className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400"
                          />
                        </div>
                      ))}
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">🌤️ Clima</label>
                        <input value={sobre.clima} onChange={e => setSobre(s => ({ ...s, clima: e.target.value }))} placeholder="ex: Tropical" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">🗺️ Região</label>
                        <input value={sobre.regiao} onChange={e => setSobre(s => ({ ...s, regiao: e.target.value }))} placeholder="ex: Litoral Oeste" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">🏘️ Gentílico</label>
                        <input value={sobre.gentilico} onChange={e => setSobre(s => ({ ...s, gentilico: e.target.value }))} placeholder="ex: paracuruense" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                      </div>
                    </div>

                    {/* Municípios Vizinhos editor */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-white">📍 Municípios Vizinhos</h4>
                        <button onClick={() => setShowAIVizinhosModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 btn-blue-solid text-xs font-bold rounded-xl transition-colors">
                          🤖 Inserir Dados
                        </button>
                      </div>

                      {/* Existing list */}
                      {sobre.vizinhos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 mb-4">
                          {sobre.vizinhos.map((v, i) => (
                            <div key={i} className="flex flex-col gap-1.5 p-2.5 bg-slate-800/60 border border-slate-700 rounded-xl min-w-0 relative">
                              <div className="flex items-center gap-1.5 justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                                <p className="text-sm font-extrabold text-black dark:text-white truncate flex-1 leading-tight">{v.nome}</p>
                                <span className="text-[9px] font-mono font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300 flex-shrink-0">{v.estado}</span>
                                <button onClick={() => setSobre(s => ({ ...s, vizinhos: s.vizinhos.filter((_, j) => j !== i) }))}
                                    className="p-0.5 text-slate-500 hover:text-red-400 transition-colors flex-shrink-0">
                                  <DeleteIcon className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="text-[9px] text-black dark:text-white space-y-0.5 font-sans leading-tight">
                                {v.populacao ? <p className="font-normal opacity-90">Pop: <span className="font-bold">{fmtPop(v.populacao)}</span></p> : null}
                                {v.pibTotal ? <p className="font-normal opacity-90">PIB: <span className="font-bold">{fmtCurrency(v.pibTotal)}</span></p> : null}
                                <p className="font-normal opacity-90">Km de {m.municipio}: <span className="font-bold">{v.distanciaKm} km</span></p>
                                {v.distanciaCapitalKm ? <p className="font-normal opacity-90">Km de Fortaleza: <span className="font-bold">{v.distanciaCapitalKm} km</span></p> : null}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add new vizinho */}
                      <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700 space-y-3">
                        <p className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                          <span>➕</span> Adicionar Município Vizinho
                          <span className="text-[10px] text-slate-400 font-normal">(Você também pode colar a lista completa com dados no campo Nome)</span>
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                          <div className="col-span-2 sm:col-span-1">
                            <label className="block text-[10px] text-slate-400 mb-1">Nome</label>
                            <input value={sobre.newVizinho.nome} onChange={e => setSobre(s => ({ ...s, newVizinho: { ...s.newVizinho, nome: e.target.value } }))} placeholder="ex: Caucaia" className="w-full px-2.5 py-1.5 text-xs bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400" />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1">Estado</label>
                            <select value={sobre.newVizinho.estado} onChange={e => setSobre(s => ({ ...s, newVizinho: { ...s.newVizinho, estado: e.target.value } }))} className="w-full px-1.5 py-1.5 text-xs bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400">
                              {ESTADOS_BR.map(e => <option key={e}>{e}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1">População</label>
                            <input value={sobre.newVizinho.populacao} onChange={e => setSobre(s => ({ ...s, newVizinho: { ...s.newVizinho, populacao: e.target.value } }))} placeholder="ex: 360000" className="w-full px-2.5 py-1.5 text-xs bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400" />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1">PIB</label>
                            <input value={sobre.newVizinho.pibTotal} onChange={e => setSobre(s => ({ ...s, newVizinho: { ...s.newVizinho, pibTotal: e.target.value } }))} placeholder="ex: 1.5 Bilhões" className="w-full px-2.5 py-1.5 text-xs bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400" />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1">Km de {m.municipio}</label>
                            <input value={sobre.newVizinho.distanciaKm} onChange={e => setSobre(s => ({ ...s, newVizinho: { ...s.newVizinho, distanciaKm: e.target.value } }))} placeholder="km" className="w-full px-2.5 py-1.5 text-xs bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400" />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1">Km de Fortaleza</label>
                            <input value={sobre.newVizinho.distanciaCapitalKm} onChange={e => setSobre(s => ({ ...s, newVizinho: { ...s.newVizinho, distanciaCapitalKm: e.target.value } }))} placeholder="km" className="w-full px-2.5 py-1.5 text-xs bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400" />
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <button onClick={addVizinho} className="px-4 py-1.5 btn-indigo-solid text-xs font-bold rounded-lg transition-colors flex items-center gap-1">✓ Adicionar à lista</button>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-slate-700">
                      <button onClick={saveSobre} className="flex-1 py-2.5 btn-indigo-solid text-sm font-bold rounded-xl">✓ Salvar dados</button>
                      <button onClick={() => setSobre(s => ({ ...s, editing: false }))} className="px-5 py-2.5 btn-dark-solid rounded-xl text-sm">Cancelar</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* ── TAB: PREFEITURA MUNICIPAL ── */}
          {tab === 'prefeitura' && (() => {
            const pd = m.prefeitura || {};

            const openPrefEdit = () => setPref({
              editing: true,
              logo: pd.logo || '',
              cnpj: pd.cnpj || '',
              telefoneGeral: pd.telefoneGeral || '',
              whatsappGeral: pd.whatsappGeral || '',
              emailGeral: pd.emailGeral || '',
              endereco: pd.endereco || '',
              site: pd.site || '',
              instagram: pd.instagram || '',
              facebook: pd.facebook || '',
              linkedin: pd.linkedin || '',
              horarioAtendimento: pd.horarioAtendimento || '',
              prefeito: { editing: false, ...pd.prefeito },
              vicePrefeito: { editing: false, ...pd.vicePrefeito },
              secretarias: [...(pd.secretarias || [])],
              newSecretaria: { nome: '', secretario: '', telefone: '', email: '', site: '', observacoes: '' },
            });

            const savePref = async () => {
              const prefData: PrefeituraData = {
                ...(pref.logo && { logo: pref.logo }),
                ...(pref.cnpj && { cnpj: pref.cnpj }),
                ...(pref.telefoneGeral && { telefoneGeral: pref.telefoneGeral }),
                ...(pref.whatsappGeral && { whatsappGeral: pref.whatsappGeral }),
                ...(pref.emailGeral && { emailGeral: pref.emailGeral }),
                ...(pref.endereco && { endereco: pref.endereco }),
                ...(pref.site && { site: pref.site }),
                ...(pref.instagram && { instagram: pref.instagram }),
                ...(pref.facebook && { facebook: pref.facebook }),
                ...(pref.linkedin && { linkedin: pref.linkedin }),
                ...(pref.horarioAtendimento && { horarioAtendimento: pref.horarioAtendimento }),
                prefeito: Object.fromEntries(Object.entries(pref.prefeito).filter(([k, v]) => k !== 'editing' && v)),
                vicePrefeito: Object.fromEntries(Object.entries(pref.vicePrefeito).filter(([k, v]) => k !== 'editing' && v)),
                secretarias: pref.secretarias,
              };
              await onSave({ ...m, prefeitura: prefData, atualizadoEm: new Date().toISOString() });
              setPref(p => ({ ...p, editing: false }));
            };

            const addSecretaria = () => {
              if (!pref.newSecretaria.nome.trim()) return;
              const s: SecretariaMunicipal = { id: `sec_${Date.now()}`, ...pref.newSecretaria };
              setPref(p => ({ ...p, secretarias: [...p.secretarias, s], newSecretaria: { nome: '', secretario: '', telefone: '', email: '', site: '', observacoes: '' } }));
            };

            const PessoaCard = ({ label, pessoa, icon, cardKey }: { label: string; pessoa?: PessoaGoverno; icon: string; cardKey: string }) => {
              const activeTab = pessoaTabs[cardKey] || 'contatos';
              const hasObs = !!(pessoa?.observacoes);
              return (
                <div style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)' }} className="dark-surface rounded-2xl overflow-hidden shadow-xl">
                  {/* Top row: photo + name/role + icon buttons */}
                  <div className="flex gap-4 px-4 pt-4 pb-3">
                    {/* Photo */}
                    <div className="flex-shrink-0">
                      {pessoa?.foto ? (
                        <img src={pessoa.foto} alt={pessoa.nome} className="w-20 h-20 rounded-xl object-cover" style={{ border: '2px solid rgba(255,255,255,0.1)' }} />
                      ) : (
                        <div className="w-20 h-20 rounded-xl flex items-center justify-center text-3xl" style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
                          {icon}
                        </div>
                      )}
                    </div>
                    {/* Name + role + partido */}
                    <div className="flex-1 min-w-0">
                      <p style={{ color: pessoa?.nome ? '#f1f5f9' : '#475569' }} className="text-base font-black leading-tight">
                        {pessoa?.nome || 'Não cadastrado'}
                      </p>
                      <span style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.25)' }}
                        className="inline-block text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mt-1">
                        {label}
                      </span>
                      {pessoa?.partido && (
                        <p style={{ color: '#818cf8' }} className="text-xs font-semibold mt-1">
                          {pessoa.partido}{pessoa.mandato && ` · ${pessoa.mandato}`}
                        </p>
                      )}
                    </div>
                    {/* Icon-only contact buttons stacked top-right */}
                    <div className="flex-shrink-0 flex flex-col items-end gap-1.5">
                      {pessoa?.telefone && (
                        <a href={`tel:${pessoa.telefone}`} title={pessoa.telefone}
                          style={{ background: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}
                          className="w-7 h-7 flex items-center justify-center rounded-full hover:opacity-80 transition-opacity">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 10.8 19.79 19.79 0 01.1 2.2 2 2 0 012.11 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 7.09a16 16 0 006 6l.56-.56a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 14.92z"/></svg>
                        </a>
                      )}
                      {pessoa?.whatsapp && (
                        <a href={`https://wa.me/${pessoa.whatsapp.replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer" title="WhatsApp"
                          style={{ background: 'rgba(34,197,94,0.15)', color: '#4ade80' }}
                          className="w-7 h-7 flex items-center justify-center rounded-full hover:opacity-80 transition-opacity">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                        </a>
                      )}
                      {pessoa?.email && (
                        <a href={`mailto:${pessoa.email}`} title={pessoa.email}
                          style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc' }}
                          className="w-7 h-7 flex items-center justify-center rounded-full hover:opacity-80 transition-opacity">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                        </a>
                      )}
                      {pessoa?.instagram && (
                        <a href={pessoa.instagram.startsWith('http') ? pessoa.instagram : `https://instagram.com/${pessoa.instagram.replace('@','')}`}
                          target="_blank" rel="noopener noreferrer" title="Instagram"
                          style={{ background: 'rgba(236,72,153,0.15)', color: '#f9a8d4' }}
                          className="w-7 h-7 flex items-center justify-center rounded-full hover:opacity-80 transition-opacity">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
                        </a>
                      )}
                      {pessoa?.site && (
                        <a href={pessoa.site.startsWith('http') ? pessoa.site : `https://${pessoa.site}`}
                          target="_blank" rel="noopener noreferrer" title="Site"
                          style={{ background: 'rgba(6,182,212,0.15)', color: '#67e8f9' }}
                          className="w-7 h-7 flex items-center justify-center rounded-full hover:opacity-80 transition-opacity">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>
                        </a>
                      )}
                    </div>
                  </div>
                  {/* Tabs — only if there's bio text */}
                  {hasObs && (
                    <>
                      <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }} className="flex">
                        {(['contatos', 'sobre'] as const).map(tab => (
                          <button key={tab} onClick={() => setPessoaTabs(prev => ({ ...prev, [cardKey]: tab }))}
                            style={{
                              color: activeTab === tab ? '#a5b4fc' : 'rgba(255,255,255,0.35)',
                              borderBottom: activeTab === tab ? '2px solid #818cf8' : '2px solid transparent',
                              background: 'transparent'
                            }}
                            className="flex-1 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors">
                            {tab === 'contatos' ? 'Contatos' : 'Sobre'}
                          </button>
                        ))}
                      </div>
                      {activeTab === 'sobre' && (
                        <div className="px-4 py-3">
                          <p style={{ color: 'rgba(255,255,255,0.65)' }} className="text-xs leading-relaxed">{pessoa?.observacoes}</p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            };

            const PessoaEditForm = ({ label, field }: { label: string; field: 'prefeito' | 'vicePrefeito' }) => {
              const val = pref[field] as PessoaGoverno & { editing: boolean };
              const set = (k: string, v: string) => setPref(p => ({ ...p, [field]: { ...p[field], [k]: v } }));
              const fotoRef = field === 'prefeito' ? prefeitoFotoRef : viceFotoRef;
              const uploadingFoto = field === 'prefeito' ? uploadingPrefeitoFoto : uploadingViceFoto;
              return (
                <div className="glass-card border border-white/5 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/5 bg-white/2">
                    <p className="text-sm font-bold text-white">{label}</p>
                  </div>
                  <div className="p-4 space-y-3">
                    {/* Photo upload */}
                    <div className="flex items-center gap-3">
                      <label className="cursor-pointer group relative flex-shrink-0 w-16 h-16 rounded-full overflow-hidden border-2 border-dashed border-slate-600 hover:border-indigo-400 bg-slate-800 transition-colors">
                        {uploadingFoto ? (
                          <div className="w-full h-full flex items-center justify-center">
                            <div className="animate-spin w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full" />
                          </div>
                        ) : val.foto ? (
                          <>
                            <img src={val.foto} alt={val.nome} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-[10px] text-white font-bold text-center leading-tight px-1">Trocar foto</div>
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                            <span className="text-[9px] text-slate-400">Foto</span>
                          </div>
                        )}
                        <input ref={fotoRef} type="file" accept="image/*" className="hidden" onChange={e => handlePessoaFotoUpload(e, field, m.id)} />
                      </label>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-slate-400 mb-1">Foto</p>
                        <p className="text-[10px] text-slate-500">Clique no círculo para fazer upload ou cole uma URL abaixo</p>
                        <input value={val.foto || ''} onChange={e => set('foto', e.target.value)} placeholder="https://... (URL da imagem)"
                          className="mt-1 w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { k: 'nome', label: 'Nome completo', placeholder: 'ex: João Silva', col: 2 },
                        { k: 'partido', label: 'Partido', placeholder: 'ex: PP', col: 1 },
                        { k: 'mandato', label: 'Mandato', placeholder: 'ex: 2021–2024', col: 1 },
                        { k: 'telefone', label: '📞 Telefone', placeholder: '', col: 1 },
                        { k: 'whatsapp', label: '💬 WhatsApp', placeholder: '', col: 1 },
                        { k: 'email', label: '✉️ E-mail', placeholder: '', col: 2 },
                        { k: 'instagram', label: '📸 Instagram', placeholder: '@usuario', col: 1 },
                        { k: 'site', label: '🌐 Site', placeholder: 'https://...', col: 1 },
                      ].map(f => (
                        <div key={f.k} className={f.col === 2 ? 'col-span-2' : ''}>
                          <label className="block text-[10px] text-slate-400 mb-1">{f.label}</label>
                          <input value={(val as any)[f.k] || ''} onChange={e => set(f.k, e.target.value)} placeholder={f.placeholder}
                            className="w-full px-3 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400" />
                        </div>
                      ))}
                      <div className="col-span-2">
                        <label className="block text-[10px] text-slate-400 mb-1">Observações</label>
                        <textarea value={val.observacoes || ''} onChange={e => set('observacoes', e.target.value)} rows={2}
                          className="w-full px-3 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-indigo-400 resize-none" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            };

            return (
              <div className="space-y-6">
                {/* Header */}
                <div style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)' }} className="dark-surface rounded-xl px-4 py-3 flex items-center gap-4 flex-wrap">
                  {/* Logo */}
                  {(pd.logo || pref.editing) && (
                    <div className="flex-shrink-0">
                      {pref.editing ? (
                        <label className="cursor-pointer group relative block w-16 h-16 rounded-xl overflow-hidden border-2 border-dashed border-slate-600 hover:border-indigo-400 bg-slate-800 transition-colors">
                          {uploadingLogo ? (
                            <div className="w-full h-full flex items-center justify-center">
                              <div className="animate-spin w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full" />
                            </div>
                          ) : pref.logo ? (
                            <>
                              <img src={pref.logo} alt="Logo" className="w-full h-full object-contain p-1" />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-[10px] text-white font-bold">Trocar</div>
                            </>
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                              <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                              <span className="text-[9px] text-slate-400 text-center leading-tight">Logo</span>
                            </div>
                          )}
                          <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={e => handleLogoUpload(e, m.id)} />
                        </label>
                      ) : pd.logo ? (
                        <img src={pd.logo} alt="Logo Prefeitura" className="w-16 h-16 object-contain rounded-xl border border-white/10 bg-white/5 p-1" />
                      ) : null}
                    </div>
                  )}

                  {/* Left: name + address + contacts */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-black text-white leading-tight">Prefeitura Municipal de {m.municipio}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 mt-1">
                      {pd.endereco && <span className="text-[11px] text-white/70">📍 {pd.endereco}</span>}
                      {pd.telefoneGeral && <span className="text-[11px] text-white/70">📞 {pd.telefoneGeral}</span>}
                      {pd.whatsappGeral && <span className="text-[11px] text-white/70">💬 {pd.whatsappGeral}</span>}
                      {pd.emailGeral && <span className="text-[11px] text-white/70">✉️ {pd.emailGeral}</span>}
                      {pd.horarioAtendimento && <span className="text-[11px] text-white/50">🕐 {pd.horarioAtendimento}</span>}
                      {pd.cnpj && <span className="text-[11px] text-white/40 font-mono">CNPJ: {pd.cnpj}</span>}
                    </div>
                  </div>

                  {/* Right: social icons + edit button */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {pd.site && (
                      <a href={pd.site} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors" title="Site oficial">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                      </a>
                    )}
                    {pd.instagram && (
                      <a href={`https://instagram.com/${pd.instagram.replace('@','')}`} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-white/5 hover:bg-pink-500/20 text-white/60 hover:text-pink-400 transition-colors" title="Instagram">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
                      </a>
                    )}
                    {pd.facebook && (
                      <a href={pd.facebook.startsWith('http') ? pd.facebook : `https://facebook.com/${pd.facebook}`} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-white/5 hover:bg-blue-500/20 text-white/60 hover:text-blue-400 transition-colors" title="Facebook">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
                      </a>
                    )}
                    {pd.linkedin && (
                      <a href={pd.linkedin.startsWith('http') ? pd.linkedin : `https://linkedin.com/in/${pd.linkedin}`} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-white/5 hover:bg-blue-600/20 text-white/60 hover:text-blue-300 transition-colors" title="LinkedIn">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>
                      </a>
                    )}
                    {pd.emailGeral && (
                      <a href={`mailto:${pd.emailGeral}`} className="p-2 rounded-lg bg-white/5 hover:bg-indigo-500/20 text-white/60 hover:text-indigo-300 transition-colors" title="E-mail">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                      </a>
                    )}
                    {pd.whatsappGeral && (
                      <a href={`https://wa.me/${pd.whatsappGeral.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-white/5 hover:bg-green-500/20 text-white/60 hover:text-green-400 transition-colors" title="WhatsApp">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>
                      </a>
                    )}
                    <div className="w-px h-5 bg-white/10 mx-1" />
                    {!pref.editing ? (
                      <div className="flex items-center gap-2">
                        <button onClick={() => setShowAIPrefModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 btn-blue-solid text-sm font-bold rounded-xl transition-colors">
                          🤖 Inserir Dados
                        </button>
                        <button onClick={openPrefEdit} className="flex items-center gap-1.5 px-3 py-1.5 btn-indigo-solid text-sm font-bold rounded-xl transition-colors">
                          <PencilIcon className="w-3.5 h-3.5" /> Editar
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button onClick={savePref} className="px-4 py-1.5 btn-indigo-solid text-sm font-bold rounded-xl">✓ Salvar</button>
                        <button onClick={() => setPref(p => ({ ...p, editing: false }))} className="px-3 py-1.5 btn-dark-solid text-sm rounded-xl">Cancelar</button>
                      </div>
                    )}
                  </div>
                </div>

                {!pref.editing ? (
                  <>
                    {/* Prefeito + Vice */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <PessoaCard label="Prefeito" icon="👨‍💼" pessoa={pd.prefeito} cardKey="prefeito" />
                      <PessoaCard label="Vice-Prefeito" icon="🤝" pessoa={pd.vicePrefeito} cardKey="vicePrefeito" />
                    </div>

                    {/* Secretarias */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-white">🏢 Secretarias Municipais
                          {pd.secretarias?.length ? <span className="text-xs text-slate-400 font-normal ml-2">({pd.secretarias.length})</span> : null}
                        </h4>
                        <button
                          onClick={() => setQuickSec(s => ({ ...s, show: !s.show }))}
                          className="flex items-center gap-1.5 px-3 py-1.5 btn-indigo-solid text-xs font-bold rounded-xl transition-colors"
                        >
                          <PlusIcon className="w-3.5 h-3.5" /> Nova Secretaria
                        </button>
                      </div>

                      {/* Inline add form */}
                      {quickSec.show && (
                        <div className="mb-4 bg-slate-800/80 border border-indigo-500/30 rounded-xl p-4 space-y-3">
                          <p className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Nova Secretaria</p>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="col-span-2">
                              <label className="block text-[10px] text-slate-400 mb-1">Nome da Secretaria *</label>
                              <input
                                value={quickSec.nome}
                                onChange={e => setQuickSec(s => ({ ...s, nome: e.target.value }))}
                                placeholder="ex: Secretaria de Urbanismo e Habitação"
                                className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400"
                                autoFocus
                              />
                            </div>
                            <div className="col-span-2">
                              <label className="block text-[10px] text-slate-400 mb-1">Secretário(a)</label>
                              <input value={quickSec.secretario} onChange={e => setQuickSec(s => ({ ...s, secretario: e.target.value }))} placeholder="Nome do secretário(a)"
                                className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1">📞 Telefone</label>
                              <input value={quickSec.telefone} onChange={e => setQuickSec(s => ({ ...s, telefone: e.target.value }))} placeholder=""
                                className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1">✉️ E-mail</label>
                              <input value={quickSec.email} onChange={e => setQuickSec(s => ({ ...s, email: e.target.value }))} placeholder=""
                                className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1">🌐 Site</label>
                              <input value={quickSec.site} onChange={e => setQuickSec(s => ({ ...s, site: e.target.value }))} placeholder="https://..."
                                className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1">Observações</label>
                              <input value={quickSec.observacoes} onChange={e => setQuickSec(s => ({ ...s, observacoes: e.target.value }))} placeholder=""
                                className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                            </div>
                          </div>
                          <div className="flex gap-2 pt-1">
                            <button onClick={() => saveQuickSecretaria(m)} disabled={!quickSec.nome.trim()}
                              className="flex-1 py-2 btn-indigo-solid text-sm font-bold rounded-xl disabled:opacity-40">
                              ✓ Salvar Secretaria
                            </button>
                            <button onClick={() => setQuickSec({ show: false, nome: '', secretario: '', telefone: '', email: '', site: '', observacoes: '' })}
                              className="px-4 py-2 btn-dark-solid text-sm rounded-xl">
                              Cancelar
                            </button>
                          </div>
                        </div>
                      )}

                      {pd.secretarias?.length ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {pd.secretarias.map(s => (
                            <div key={s.id} style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)' }} className="dark-surface rounded-xl px-4 py-3 space-y-1 group relative">
                              <button
                                onClick={() => { if (confirm(`Excluir "${s.nome}"?`)) deleteSecretariaDirectly(m, s.id); }}
                                className="absolute top-2 right-2 p-1 text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all rounded"
                                title="Excluir"
                              >
                                <DeleteIcon className="w-3.5 h-3.5" />
                              </button>
                              <p className="text-sm font-bold text-white leading-tight pr-5">{s.nome}</p>
                              {s.secretario && <p className="text-xs text-indigo-300">👤 {s.secretario}</p>}
                              <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                                {s.telefone && <span className="text-[11px] text-slate-300">📞 {s.telefone}</span>}
                                {s.email && <span className="text-[11px] text-slate-300">✉️ {s.email}</span>}
                                {s.site && <a href={s.site} target="_blank" rel="noreferrer" className="text-[11px] text-indigo-400 hover:underline">🌐 site</a>}
                              </div>
                              {s.observacoes && <p className="text-[11px] text-slate-400 italic">{s.observacoes}</p>}
                            </div>
                          ))}
                        </div>
                      ) : (
                        !quickSec.show && (
                          <div style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)' }} className="dark-surface text-center py-8 rounded-xl">
                            <p className="text-sm text-slate-500 mb-3">Nenhuma secretaria cadastrada ainda.</p>
                            <button onClick={() => setQuickSec(s => ({ ...s, show: true }))} className="text-sm text-indigo-400 hover:text-indigo-300 font-semibold">
                              + Adicionar primeira secretaria
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  </>
                ) : (
                  /* ── EDIT MODE ── */
                  <div className="space-y-6">
                    {/* Dados institucionais */}
                    <div className="glass-card border border-white/5 rounded-xl p-4">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Dados Institucionais</p>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { k: 'cnpj', label: 'CNPJ', placeholder: '00.000.000/0001-00', col: 1 },
                          { k: 'horarioAtendimento', label: '🕐 Horário de Atendimento', placeholder: 'ex: Seg–Sex 8h–17h', col: 1 },
                          { k: 'telefoneGeral', label: '📞 Telefone Geral', placeholder: '', col: 1 },
                          { k: 'whatsappGeral', label: '💬 WhatsApp Geral', placeholder: '', col: 1 },
                          { k: 'emailGeral', label: '✉️ E-mail Geral', placeholder: '', col: 2 },
                          { k: 'site', label: '🌐 Site Oficial', placeholder: 'https://...', col: 2 },
                          { k: 'instagram', label: '📸 Instagram', placeholder: '@prefeitura', col: 1 },
                          { k: 'facebook', label: '👤 Facebook', placeholder: 'usuario ou URL', col: 1 },
                          { k: 'linkedin', label: '💼 LinkedIn', placeholder: 'usuario ou URL', col: 2 },
                          { k: 'endereco', label: '📍 Endereço', placeholder: 'Rua, nº – Bairro – Município/UF', col: 2 },
                        ].map(f => (
                          <div key={f.k} className={f.col === 2 ? 'col-span-2' : ''}>
                            <label className="block text-[10px] text-slate-400 mb-1">{f.label}</label>
                            <input value={(pref as any)[f.k]} onChange={e => setPref(p => ({ ...p, [f.k]: e.target.value }))} placeholder={f.placeholder}
                              className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Prefeito + Vice forms */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {PessoaEditForm({ label: "👨‍💼 Prefeito", field: "prefeito" })}
                      {PessoaEditForm({ label: "🤝 Vice-Prefeito", field: "vicePrefeito" })}
                    </div>

                    {/* Secretarias */}
                    <div className="glass-card border border-white/5 rounded-xl p-4 space-y-3">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">🏢 Secretarias</p>

                      {pref.secretarias.length > 0 && (
                        <div className="space-y-2">
                          {pref.secretarias.map((s, i) => (
                            <div key={s.id} className="flex items-start gap-2 px-3 py-2.5 bg-slate-800/60 border border-slate-700 rounded-xl">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-white">{s.nome}</p>
                                {s.secretario && <p className="text-xs text-slate-400">👤 {s.secretario}</p>}
                                <div className="flex flex-wrap gap-2 mt-0.5">
                                  {s.telefone && <span className="text-[10px] text-slate-400">📞 {s.telefone}</span>}
                                  {s.email && <span className="text-[10px] text-slate-400">✉️ {s.email}</span>}
                                </div>
                              </div>
                              <button onClick={() => setPref(p => ({ ...p, secretarias: p.secretarias.filter((_, j) => j !== i) }))}
                                className="p-1 text-slate-500 hover:text-red-400 transition-colors flex-shrink-0 mt-0.5">
                                <DeleteIcon className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add secretaria */}
                      <div className="border-t border-slate-700 pt-3 grid grid-cols-2 gap-2">
                        <div className="col-span-2">
                          <label className="block text-[10px] text-slate-400 mb-1">Nome da Secretaria *</label>
                          <input value={pref.newSecretaria.nome} onChange={e => setPref(p => ({ ...p, newSecretaria: { ...p.newSecretaria, nome: e.target.value } }))}
                            placeholder="ex: Secretaria de Urbanismo e Habitação"
                            className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                        </div>
                        {[
                          { k: 'secretario', label: 'Secretário(a)', placeholder: 'Nome', col: 2 },
                          { k: 'telefone', label: '📞 Telefone', placeholder: '', col: 1 },
                          { k: 'email', label: '✉️ E-mail', placeholder: '', col: 1 },
                          { k: 'site', label: '🌐 Site', placeholder: 'https://...', col: 1 },
                          { k: 'observacoes', label: 'Observações', placeholder: '', col: 1 },
                        ].map(f => (
                          <div key={f.k} className={f.col === 2 ? 'col-span-2' : ''}>
                            <label className="block text-[10px] text-slate-400 mb-1">{f.label}</label>
                            <input value={(pref.newSecretaria as any)[f.k]} onChange={e => setPref(p => ({ ...p, newSecretaria: { ...p.newSecretaria, [f.k]: e.target.value } }))} placeholder={f.placeholder}
                              className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                          </div>
                        ))}
                        <button onClick={addSecretaria} className="col-span-2 py-2 btn-indigo-solid text-sm font-bold rounded-xl transition-colors">
                          + Adicionar Secretaria
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-slate-700">
                      <button onClick={savePref} className="flex-1 py-2.5 btn-indigo-solid text-sm font-bold rounded-xl">✓ Salvar dados da Prefeitura</button>
                      <button onClick={() => setPref(p => ({ ...p, editing: false }))} className="px-5 py-2.5 btn-dark-solid rounded-xl text-sm">Cancelar</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* ── TAB: MAPA ── */}
          {tab === 'mapa' && (
            <div className="space-y-4">
              {!m.linkMapa && !editingMap ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 bg-slate-900/40 rounded-2xl border border-slate-700/50">
                  <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-3xl mb-4">
                    🗺️
                  </div>
                  <p className="text-white font-bold text-lg mb-2">Nenhum mapa cadastrado</p>
                  <p className="text-slate-400 text-sm text-center max-w-sm mb-6">
                    Adicione um link do Google Maps ou código de incorporação (iframe) para visualizar o mapa do município diretamente aqui.
                  </p>
                  <button
                    onClick={() => { setEditingMap(true); setMapInput(''); }}
                    className="px-5 py-2.5 btn-indigo-solid text-sm font-bold rounded-xl transition-colors"
                  >
                    + Adicionar Link do Mapa
                  </button>
                </div>
              ) : editingMap ? (
                <div className="bg-slate-900/60 p-5 rounded-2xl border border-indigo-500/30 space-y-4">
                  <p className="text-sm font-bold text-indigo-300 uppercase tracking-wider">
                    {m.linkMapa ? 'Editar Link do Mapa' : 'Adicionar Link do Mapa'}
                  </p>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-300">Link ou Código Iframe do Google Maps</label>
                    <textarea
                      value={mapInput}
                      onChange={e => setMapInput(e.target.value)}
                      placeholder="Cole a URL de compartilhamento ou o código completo <iframe src='...'></iframe> do Google Maps"
                      rows={3}
                      className="w-full px-3 py-2 text-sm bg-slate-800 text-white border border-slate-700 rounded-xl focus:outline-none focus:border-indigo-400 resize-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        await onSave({
                          ...m,
                          linkMapa: mapInput.trim(),
                          atualizadoEm: new Date().toISOString()
                        });
                        setEditingMap(false);
                      }}
                      className="py-2.5 px-5 btn-indigo-solid text-sm font-bold rounded-xl transition-colors"
                    >
                      ✓ Salvar
                    </button>
                    <button
                      onClick={() => { setEditingMap(false); setMapInput(m.linkMapa || ''); }}
                      className="py-2.5 px-4 btn-dark-solid text-sm rounded-xl transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="w-full h-[520px] rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 shadow-inner relative">
                    {getEmbedUrl(m.linkMapa) ? (
                      <iframe
                        src={getEmbedUrl(m.linkMapa)}
                        className="w-full h-full border-0"
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                        <p className="text-slate-400 text-sm mb-4">
                          Este formato de link não suporta visualização direta.
                        </p>
                        <a
                          href={m.linkMapa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-5 py-2.5 btn-indigo-solid text-sm font-bold rounded-xl"
                        >
                          Abrir Mapa em Nova Aba
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between items-center gap-2 flex-wrap bg-slate-800/30 p-3 rounded-xl border border-slate-700/50">
                    <div className="flex items-center gap-2 overflow-hidden flex-1">
                      <span className="text-lg flex-shrink-0">📍</span>
                      <span className="text-xs text-slate-300 truncate max-w-lg font-mono">
                        {m.linkMapa}
                      </span>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <a
                        href={getEmbedUrl(m.linkMapa) || m.linkMapa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 btn-dark-solid text-xs font-bold rounded-xl transition-colors"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                        </svg>
                        Abrir Externo
                      </a>
                      <button
                        onClick={() => { setEditingMap(true); setMapInput(m.linkMapa || ''); }}
                        className="flex items-center gap-1.5 px-3 py-1.5 btn-indigo-solid text-xs font-bold rounded-xl transition-colors"
                      >
                        Editar Link
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── TAB: DOCUMENTOS ── */}
          {tab === 'docs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 items-center">
                <select value={uploadCat} onChange={e => setUploadCat(e.target.value as CategoriaMunicipioDoc)} className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400">
                  {CATEGORIAS_DOC.map(c => <option key={c}>{c}</option>)}
                </select>
                <button onClick={() => fileRef.current?.click()} disabled={uploading} className="flex items-center gap-1.5 px-3 py-2 btn-indigo-solid text-sm font-bold rounded-xl transition-colors disabled:opacity-50">
                  {uploading ? '⏳ Enviando…' : '⬆ Upload'}
                </button>
                <input ref={fileRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" className="hidden" onChange={e => handleUpload(e, m)} />
                <button onClick={() => setAddLink({ show: true, name: '', url: '', categoria: uploadCat })} className="flex items-center gap-1.5 px-3 py-2 btn-dark-solid text-sm font-bold rounded-xl transition-colors">
                  🔗 Link
                </button>
              </div>
              {addLink.show && (
                <div className="flex gap-2 flex-wrap">
                  <input value={addLink.name} onChange={e => setAddLink(a => ({ ...a, name: e.target.value }))} placeholder="Nome do documento" className="flex-1 min-w-32 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                  <input value={addLink.url} onChange={e => setAddLink(a => ({ ...a, url: e.target.value }))} placeholder="https://…" className="flex-1 min-w-48 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                  <button onClick={() => addLinkDoc(m)} className="px-4 py-2 btn-indigo-solid text-sm font-bold rounded-xl">+ Adicionar</button>
                  <button onClick={() => setAddLink({ show: false, name: '', url: '', categoria: 'Plano Diretor' })} className="px-3 py-2 btn-dark-solid text-sm rounded-xl">✕</button>
                </div>
              )}
              {m.docs.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">Nenhum documento. Faça upload ou adicione links.</p>
              ) : (
                <div className="space-y-1.5">
                  {CATEGORIAS_DOC.filter(cat => m.docs.some(d => d.categoria === cat)).map(cat => (
                    <div key={cat}>
                      <p className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border mb-1.5 ${CAT_DOC_COLOR[cat]}`}>{cat}</p>
                      {m.docs.filter(d => d.categoria === cat).map(doc => (
                        <div key={doc.id} className="flex items-center gap-2 py-1.5 px-3 rounded-xl bg-slate-800/50 border border-slate-700/50 group mb-1">
                          <span className="text-xs flex-shrink-0">{doc.fileType?.includes('pdf') ? '📄' : doc.fileType === 'link' ? '🔗' : '📎'}</span>
                          <span className="text-sm text-white truncate flex-1">{doc.name}</span>
                          {doc.url && <button onClick={() => openPDF(doc.url!, doc.name)} className="p-1 text-slate-400 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-all"><EyeIcon className="w-3.5 h-3.5" /></button>}
                          <button onClick={() => deleteDoc(m, doc.id)} className="p-1 text-slate-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"><DeleteIcon className="w-3.5 h-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── TAB: NETWORKING ── */}
          {tab === 'networking' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex flex-wrap gap-1.5">
                  <button onClick={() => setNetForm(f => ({ ...f, catFilter: '' }))}
                    className={`text-xs px-3 py-1.5 rounded-full font-bold border transition-colors ${!netForm.catFilter ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'}`}>
                    Todos ({netCount})
                  </button>
                  {CATEGORIAS_NET.map(c => {
                    const cnt = (m.networking || []).filter(x => x.categoria === c.key).length;
                    if (cnt === 0) return null;
                    return (
                      <button key={c.key} onClick={() => setNetForm(f => ({ ...f, catFilter: f.catFilter === c.key ? '' : c.key }))}
                        className={`text-xs px-3 py-1.5 rounded-full font-bold border transition-colors ${netForm.catFilter === c.key ? `${c.bg} ${c.color}` : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'}`}>
                        {c.icon} {c.key} ({cnt})
                      </button>
                    );
                  })}
                </div>
                <button onClick={() => openNetForm(m.id)}
                  style={{ background: '#0a0f1a', border: '1px solid rgba(255,255,255,0.12)', color: '#f1f5f9' }}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm font-bold rounded-xl hover:opacity-80 transition-opacity">
                  <PlusIcon className="w-4 h-4" /> Novo Contato
                </button>
              </div>

              {/* Inline form */}
              {netForm.show && netForm.municipioId === m.id && (
                <div className="bg-slate-900/70 rounded-2xl border border-indigo-500/30 p-5 space-y-4">
                  <p className="text-sm font-bold text-indigo-300 uppercase tracking-wider">{netForm.editId ? 'Editar Contato' : 'Novo Contato'}</p>
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col items-center gap-2 flex-shrink-0">
                      <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-slate-600 bg-slate-700 flex items-center justify-center">
                        {uploadingPhoto ? <div className="animate-spin w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full" /> : netForm.foto ? <img src={netForm.foto} alt="" className="w-full h-full object-cover" /> : <span className="text-slate-400 text-xs">Foto</span>}
                      </div>
                      <button onClick={() => photoRef.current?.click()} disabled={uploadingPhoto} className="text-[10px] px-2 py-1 btn-dark-solid rounded-lg transition-colors">⬆ Upload</button>
                      <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                    </div>
                    <div className="flex-1 grid grid-cols-2 gap-2">
                      <select value={netForm.categoria} onChange={e => setNetForm(f => ({ ...f, categoria: e.target.value as CategoriaNetworking }))} className="col-span-2 w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400">
                        {CATEGORIAS_NET.map(c => <option key={c.key} value={c.key}>{c.icon} {c.key}</option>)}
                      </select>
                      <input value={netForm.nome} onChange={e => setNetForm(f => ({ ...f, nome: e.target.value }))} placeholder="Nome *" className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                      <input value={netForm.cargo} onChange={e => setNetForm(f => ({ ...f, cargo: e.target.value }))} placeholder="Cargo / Função" className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input value={netForm.telefone} onChange={e => setNetForm(f => ({ ...f, telefone: e.target.value }))} placeholder="📞 Telefone" className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                    <input value={netForm.whatsapp} onChange={e => setNetForm(f => ({ ...f, whatsapp: e.target.value }))} placeholder="💬 WhatsApp" className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                    <input value={netForm.email} onChange={e => setNetForm(f => ({ ...f, email: e.target.value }))} placeholder="✉️ E-mail" className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                    <input value={netForm.site} onChange={e => setNetForm(f => ({ ...f, site: e.target.value }))} placeholder="🌐 Site" className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                    <input value={netForm.instagram} onChange={e => setNetForm(f => ({ ...f, instagram: e.target.value }))} placeholder="📸 Instagram" className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                    <input value={netForm.linkedin} onChange={e => setNetForm(f => ({ ...f, linkedin: e.target.value }))} placeholder="💼 LinkedIn" className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
                    <textarea value={netForm.observacoes} onChange={e => setNetForm(f => ({ ...f, observacoes: e.target.value }))} placeholder="Observações" rows={2} className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400 resize-none" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={saveContato} className="flex-1 py-2.5 btn-indigo-solid text-sm font-bold rounded-xl">{netForm.editId ? '✓ Salvar' : '+ Adicionar'}</button>
                    <button onClick={() => setNetForm(f => ({ ...f, show: false, editId: null }))} className="px-5 py-2.5 btn-dark-solid rounded-xl text-sm">Cancelar</button>
                  </div>
                </div>
              )}

              {/* Contacts grid */}
              {(() => {
                const filteredPref = prefContatos.filter(c => !netForm.catFilter || c.categoria === netForm.catFilter);
                const filteredNet = (m.networking || []).filter(c => !netForm.catFilter || c.categoria === netForm.catFilter);
                const allContatos = [...filteredPref, ...filteredNet];
                if (allContatos.length === 0) return (
                  <div className="text-center py-12 text-slate-500 bg-slate-800/40 rounded-2xl border border-dashed border-slate-700">
                    <p className="text-3xl mb-2">🤝</p>
                    <p className="font-bold">Nenhum contato{netForm.catFilter ? ` em ${netForm.catFilter}` : ''}</p>
                    <p className="text-sm mt-1">Clique em "Novo Contato" para adicionar.</p>
                  </div>
                );
                return (
                  <div className="space-y-4">
                    {filteredPref.length > 0 && (
                      <>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Da Prefeitura</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {filteredPref.map(c => <NetCard key={c.id} c={c} />)}
                        </div>
                      </>
                    )}
                    {filteredNet.length > 0 && (
                      <>
                        {filteredPref.length > 0 && <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mt-2">Adicionados</p>}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {filteredNet.map(c => (
                            <NetCard key={c.id} c={c}
                              onEdit={() => openNetForm(m.id, c)}
                              onDelete={() => { if (confirm(`Excluir ${c.nome}?`)) deleteContato(m.id, c.id); }}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ── TAB: AQUISIÇÕES ── */}
          {tab === 'aquisicoes' && (() => {
            const municipioLotes = lotes.filter(l => l.cidade?.toLowerCase() === m.municipio?.toLowerCase());
            if (municipioLotes.length === 0) return (
              <div style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.06)' }} className="dark-surface text-center py-16 rounded-2xl">
                <p className="text-4xl mb-3">🏗️</p>
                <p style={{ color: '#f1f5f9' }} className="text-base font-bold">Nenhuma aquisição em {m.municipio}</p>
                <p style={{ color: 'rgba(255,255,255,0.4)' }} className="text-sm mt-1">Ainda não há lotes ou terrenos cadastrados neste município.</p>
              </div>
            );
            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {municipioLotes.map(l => {
                  const foto = typeof l.fotoLote === 'string' ? l.fotoLote : null;
                  const logo = typeof l.logoEmpreendimento === 'string' ? l.logoEmpreendimento : null;
                  const valorFmt = l.valorAVista ? `R$ ${l.valorAVista.toLocaleString('pt-BR')}` : null;
                  return (
                    <div key={l.id} style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)' }}
                      className="dark-surface rounded-2xl overflow-hidden shadow-lg group cursor-pointer hover:border-indigo-500/50 transition-colors"
                      onClick={() => setView({ type: 'detail-lote', loteId: l.id })}>
                      {/* Cover photo */}
                      <div className="relative h-36 overflow-hidden" style={{ background: '#1e293b' }}>
                        {foto ? (
                          <img src={foto} alt={l.nomeEmpreendimento} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span style={{ color: 'rgba(255,255,255,0.15)' }} className="text-5xl">🏗️</span>
                          </div>
                        )}
                        {l.tipoAtivo && (
                          <span style={{ background: 'rgba(99,102,241,0.85)', color: '#fff' }} className="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full">
                            {l.tipoAtivo}
                          </span>
                        )}
                        {l.loteEstrategico && (
                          <span style={{ background: 'rgba(245,158,11,0.85)', color: '#fff' }} className="absolute top-2 right-2 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full">
                            Estratégico
                          </span>
                        )}
                      </div>
                      {/* Info */}
                      <div className="p-4 space-y-2">
                        <div className="flex items-start gap-2">
                          {logo && <img src={logo} alt="" className="w-8 h-8 rounded object-contain flex-shrink-0 mt-0.5" style={{ background: 'rgba(255,255,255,0.05)' }} />}
                          <div className="min-w-0">
                            <p style={{ color: '#f1f5f9' }} className="text-sm font-black leading-tight truncate">{l.nomeEmpreendimento}</p>
                            <p style={{ color: 'rgba(255,255,255,0.45)' }} className="text-[11px] truncate">{l.bairro}{l.bairro && l.estado ? ` · ${l.estado}` : l.estado}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-1" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                          <div>
                            {l.metragem && <span style={{ color: 'rgba(255,255,255,0.5)' }} className="text-[11px]">{l.metragem} m²</span>}
                          </div>
                          {valorFmt && (
                            <span style={{ color: '#4ade80' }} className="text-sm font-black">{valorFmt}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>

        {/* BuscaIA modal */}
        {buscaIAMunicipio && (
          <BuscaIAModal
            lote={{ cidade: buscaIAMunicipio.municipio, estado: buscaIAMunicipio.estado } as any}
            onClose={() => setBuscaIAMunicipio(null)}
            onApply={() => {}}
            municipioNome={buscaIAMunicipio.municipio}
            municipioEstado={buscaIAMunicipio.estado}
            onSaveToDiretorio={async (docs) => { await saveToDiretorio(buscaIAMunicipio.id, docs.map(d => ({ ...d, id: `doc_${Date.now()}_${Math.random().toString(36).slice(2)}`, uploadedAt: new Date().toISOString() }))); setBuscaIAMunicipio(null); }}
          />
        )}

        {/* AIInsertModal modal */}
        {showAIModal && (
          <AIInsertModal
            isOpen={showAIModal}
            onClose={() => setShowAIModal(false)}
            municipioNome={m.municipio}
            municipioEstado={m.estado}
            onDataExtracted={(data) => {
              setSobre({
                editing: true,
                populacao: data.populacao !== undefined ? data.populacao.toString() : (m.populacao?.toString() || ''),
                pibTotal: data.pibTotal !== undefined ? data.pibTotal.toString() : (m.pibTotal?.toString() || ''),
                pibPerCapita: data.pibPerCapita !== undefined ? data.pibPerCapita.toString() : (m.pibPerCapita?.toString() || ''),
                areaKm2: data.areaKm2 !== undefined ? data.areaKm2.toString() : (m.areaKm2?.toString() || ''),
                idh: data.idh !== undefined ? data.idh.toString() : (m.idh?.toString() || ''),
                altitudeM: data.altitudeM !== undefined ? data.altitudeM.toString() : (m.altitudeM?.toString() || ''),
                clima: data.clima !== undefined ? data.clima : (m.clima || ''),
                distanciaCapitalKm: data.distanciaCapitalKm !== undefined ? data.distanciaCapitalKm.toString() : (m.distanciaCapitalKm?.toString() || ''),
                regiao: data.regiao !== undefined ? data.regiao : (m.regiao || ''),
                fuso: data.fuso !== undefined ? data.fuso : (m.fuso || ''),
                gentilico: data.gentilico !== undefined ? data.gentilico : (m.gentilico || ''),
                vizinhos: data.vizinhos && data.vizinhos.length > 0 ? data.vizinhos : [...(m.vizinhos || [])],
                newVizinho: { nome: '', estado: 'CE', distanciaKm: '', populacao: '', pibTotal: '', distanciaCapitalKm: '' },
              });
            }}
          />
        )}

        {/* AIVizinhosInsertModal modal */}
        {showAIVizinhosModal && (
          <AIVizinhosInsertModal
            isOpen={showAIVizinhosModal}
            onClose={() => setShowAIVizinhosModal(false)}
            municipioNome={m.municipio}
            municipioEstado={m.estado}
            onVizinhosExtracted={(vizinhosList) => {
              setSobre(s => {
                const updatedVizinhos = [...s.vizinhos];
                for (const nv of vizinhosList) {
                  const idx = updatedVizinhos.findIndex(v => v.nome.toLowerCase() === nv.nome.toLowerCase());
                  if (idx !== -1) {
                    updatedVizinhos[idx] = { ...updatedVizinhos[idx], ...nv };
                  } else {
                    updatedVizinhos.push(nv);
                  }
                }
                return {
                  ...s,
                  vizinhos: updatedVizinhos
                };
              });
            }}
          />
        )}

        {/* AIPrefeituraInsertModal modal */}
        {showAIPrefModal && (
          <AIPrefeituraInsertModal
            isOpen={showAIPrefModal}
            onClose={() => setShowAIPrefModal(false)}
            municipioNome={m.municipio}
            municipioEstado={m.estado}
            onDataExtracted={(data) => {
              const pd = m.prefeitura || {};
              setPref({
                editing: true,
                logo: pd.logo || '',
                cnpj: data.cnpj || pd.cnpj || '',
                telefoneGeral: data.telefoneGeral || pd.telefoneGeral || '',
                whatsappGeral: data.whatsappGeral || pd.whatsappGeral || '',
                emailGeral: data.emailGeral || pd.emailGeral || '',
                endereco: data.endereco || pd.endereco || '',
                site: data.site || pd.site || '',
                instagram: data.instagram || pd.instagram || '',
                facebook: data.facebook || pd.facebook || '',
                linkedin: data.linkedin || pd.linkedin || '',
                horarioAtendimento: data.horarioAtendimento || pd.horarioAtendimento || '',
                prefeito: data.prefeito
                  ? { editing: false, nome: '', partido: '', mandato: '', telefone: '', whatsapp: '', email: '', foto: '', instagram: '', site: '', observacoes: '', ...pd.prefeito, ...data.prefeito }
                  : { editing: false, nome: '', partido: '', mandato: '', telefone: '', whatsapp: '', email: '', foto: '', instagram: '', site: '', observacoes: '', ...pd.prefeito },
                vicePrefeito: data.vicePrefeito
                  ? { editing: false, nome: '', partido: '', mandato: '', telefone: '', whatsapp: '', email: '', foto: '', instagram: '', site: '', observacoes: '', ...pd.vicePrefeito, ...data.vicePrefeito }
                  : { editing: false, nome: '', partido: '', mandato: '', telefone: '', whatsapp: '', email: '', foto: '', instagram: '', site: '', observacoes: '', ...pd.vicePrefeito },
                secretarias: [...(pd.secretarias || [])],
                newSecretaria: { nome: '', secretario: '', telefone: '', email: '', site: '', observacoes: '' },
              });
            }}
          />
        )}
      </div>
    );
  }

  // ── Main list view ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setView({ type: 'painel' })} className="p-2 rounded-lg btn-dark-solid transition-colors">
            <ArrowLeftIcon className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-black text-white flex items-center gap-3">🗺️ Diretório de Municípios</h2>
            <p className="text-white text-sm mt-0.5">Documentos e networking por município</p>
          </div>
        </div>
        <button onClick={openNewForm} className="flex items-center gap-2 px-4 py-2.5 btn-indigo-solid text-sm font-bold rounded-xl transition-colors">
          <PlusIcon className="w-4 h-4" /> Novo Município
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar município…" className="flex-1 px-4 py-2.5 text-sm bg-slate-800 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
        <select value={estadoFiltro} onChange={e => setEstadoFiltro(e.target.value)} className="px-3 py-2.5 text-sm bg-slate-800 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400">
          <option value="">Todos os estados</option>
          {ESTADOS_BR.map(e => <option key={e}>{e}</option>)}
        </select>
      </div>

      {/* New municipality form */}
      {showForm && (
        <div className="bg-slate-800/80 rounded-2xl border border-indigo-500/30 p-5 space-y-3">
          <p className="text-sm font-bold text-indigo-300 uppercase tracking-wider">{editingMunicipio ? 'Editar Município' : 'Novo Município'}</p>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <input value={form.municipio} onChange={e => setForm(f => ({ ...f, municipio: e.target.value }))} placeholder="Nome do município" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400" />
            </div>
            <select value={form.estado} onChange={e => setForm(f => ({ ...f, estado: e.target.value }))} className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400">
              {ESTADOS_BR.map(e => <option key={e}>{e}</option>)}
            </select>
            <div className="col-span-3">
              <textarea value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} placeholder="Observações (opcional)" rows={2} className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400 resize-none" />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={saveMunicipio} disabled={saving} className="flex-1 py-2 btn-indigo-solid text-sm font-bold rounded-xl disabled:opacity-50">{saving ? 'Salvando…' : editingMunicipio ? '✓ Salvar' : '+ Adicionar'}</button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 btn-dark-solid rounded-xl text-sm">Cancelar</button>
          </div>
        </div>
      )}

      {/* Municipalities */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-[#bccac0] glass-card border border-white/5 rounded-2xl">
          <p className="text-3xl mb-2">🗺️</p>
          <p className="font-bold mb-1">Nenhum município cadastrado</p>
          <p className="text-sm opacity-60">Clique em "Novo Município" para começar.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Card grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filtered.map(m => {
              const netCount = (m.networking || []).length;
              const docCount = m.docs.length;

              const palettes = [
                'from-indigo-800 to-blue-900', 'from-emerald-800 to-teal-900',
                'from-violet-800 to-purple-900', 'from-amber-800 to-orange-900',
                'from-rose-800 to-pink-900', 'from-cyan-800 to-sky-900', 'from-slate-700 to-slate-900',
              ];
              const gradient = palettes[(m.municipio.charCodeAt(0) + m.estado.charCodeAt(0)) % palettes.length];
              const mapDoc = m.docs.find(d => d.categoria === 'Mapa' && d.fileType?.match(/image|jpg|jpeg|png|webp/i));
              const coverImg = mapDoc?.url || null;

              return (
                <div
                  key={m.id}
                  className="flex flex-col rounded-xl overflow-hidden border border-white/5 glass-card hover:border-indigo-400/40 transition-all group cursor-pointer"
                  onClick={() => setView({ type: 'detail-municipio', municipioId: m.id })}
                >
                  {/* Image / hero */}
                  <div className="relative h-36 overflow-hidden flex-shrink-0">
                    {coverImg ? (
                      <img src={coverImg} alt={m.municipio} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                        <span className="text-5xl font-black text-white/10 select-none">{m.estado}</span>
                        <span className="absolute text-3xl opacity-30">🗺️</span>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                      </div>
                    )}

                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-sm text-[10px] font-mono font-bold text-indigo-300 border border-indigo-500/30">
                      {m.estado}
                    </span>

                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={e => { e.stopPropagation(); setBuscaIAMunicipio(m); }}
                        className="p-1.5 rounded-lg bg-blue-600/80 hover:bg-blue-500 text-white backdrop-blur-sm transition-colors" title="Buscar IA">
                        <span className="text-[11px]">🤖</span>
                      </button>
                      <button onClick={e => { e.stopPropagation(); openEditForm(m); }}
                        className="p-1.5 rounded-lg bg-black/50 hover:bg-white/20 text-white backdrop-blur-sm transition-colors">
                        <PencilIcon className="w-3 h-3" />
                      </button>
                      <button onClick={e => { e.stopPropagation(); if (confirm(`Excluir ${m.municipio}?`)) onDelete(m.id); }}
                        className="p-1.5 rounded-lg bg-black/50 hover:bg-red-500/60 text-white backdrop-blur-sm transition-colors">
                        <DeleteIcon className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Title + stats */}
                  <div className="px-3 py-2.5">
                    <h3 className="font-bold text-sm text-white truncate group-hover:text-indigo-300 transition-colors leading-tight">
                      {m.municipio}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-[#bccac0]">📁 {docCount}</span>
                      <span className="text-[10px] text-[#bccac0]">🤝 {netCount}</span>
                      <span className="ml-auto text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-wider">abrir →</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BuscaIA modal */}
      {buscaIAMunicipio && (
        <BuscaIAModal
          lote={{ cidade: buscaIAMunicipio.municipio, estado: buscaIAMunicipio.estado } as any}
          onClose={() => setBuscaIAMunicipio(null)}
          onApply={() => {}}
          municipioNome={buscaIAMunicipio.municipio}
          municipioEstado={buscaIAMunicipio.estado}
          onSaveToDiretorio={async (docs) => { await saveToDiretorio(buscaIAMunicipio.id, docs.map(d => ({ ...d, id: `doc_${Date.now()}_${Math.random().toString(36).slice(2)}`, uploadedAt: new Date().toISOString() }))); setBuscaIAMunicipio(null); }}
        />
      )}
    </div>
  );
};

interface AIInsertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataExtracted: (data: any) => void;
  municipioNome: string;
  municipioEstado?: string;
}

const AIInsertModal: React.FC<AIInsertModalProps> = ({ isOpen, onClose, onDataExtracted, municipioNome, municipioEstado }) => {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExtract = () => {
    if (!text.trim()) {
      setError('Por favor, insira o texto com as informações.');
      return;
    }
    setError(null);

    try {
      const lines = text.split('\n');
      const data: any = {};
      const vizinhosList: MunicipioVizinho[] = [];

      // Helper to parse numbers in BR format (e.g. 38.980 or 304,734 or 17.434,25)
      const parseBrNum = (valStr: string): number | undefined => {
        let clean = valStr.replace(/[^\d.,-]/g, '').trim();
        if (!clean) return undefined;
        
        if (clean.includes('.') && clean.includes(',')) {
          clean = clean.replace(/\./g, '').replace(',', '.');
        } else if (clean.includes(',')) {
          clean = clean.replace(',', '.');
        } else if (clean.includes('.')) {
          if (clean.startsWith('0.')) {
            // Keep decimal dot
          } else {
            clean = clean.replace(/\./g, '');
          }
        }
        const val = parseFloat(clean);
        return isNaN(val) ? undefined : val;
      };

      const parsePibValue = (valStr: string): number | undefined => {
        let num = parseBrNum(valStr);
        if (num !== undefined) {
          const valLower = valStr.toLowerCase();
          if (valLower.includes('milhão') || valLower.includes('milhoes') || valLower.includes('milões') || valLower.includes('mi') || valLower.includes('milhões')) {
            num = num * 1000000;
          } else if (valLower.includes('bilhão') || valLower.includes('bilhoes') || valLower.includes('bilões') || valLower.includes('bi') || valLower.includes('bilhões')) {
            num = num * 1000000000;
          }
          return num;
        }
        return undefined;
      };

      const extractNeighborsFromString = (str: string) => {
        const partsList = str.split(/[,;]|\s+e\s+/);
        for (const part of partsList) {
          let trimmedPart = part.trim();
          if (!trimmedPart) continue;

          // If the part contains a colon, e.g. "Sul: Maranguape", take only the part after the colon
          if (trimmedPart.includes(':')) {
            const subparts = trimmedPart.split(':');
            trimmedPart = subparts[subparts.length - 1].trim();
          }

          // Remove common prefixes (com, os, as, municípios, cidades, de, do, da, ao, em)
          trimmedPart = trimmedPart.replace(/^(?:com|os|as|municípios|municipios|cidades|de|do|da|ao|em|\s)+/i, '');

          const stateMatch = trimmedPart.match(/\b([A-Za-zÀ-ÿ\s'-]+?)\s*(?:-|–|\()?\s*([A-Z]{2})\b/);
          let nome = '';
          let estado = municipioEstado || 'CE';
          let distanciaKm = 0;
          let populacao: number | undefined = undefined;
          let pibTotal: number | undefined = undefined;
          let distanciaCapitalKm: number | undefined = undefined;
          
          if (stateMatch) {
            nome = stateMatch[1].trim();
            estado = stateMatch[2].toUpperCase();
          } else {
            const nameMatch = trimmedPart.match(/\b([A-Za-zÀ-ÿ\s'-]+)\b/);
            if (nameMatch) {
              nome = nameMatch[1].trim();
            }
          }

          // Parse population from the segment
          const popMatch = trimmedPart.match(/popula(?:ção|cao|c.|.)[^\d]*([\d.,]+)/i) || trimmedPart.match(/([\d.,]+)\s*hab/i);
          if (popMatch) {
            populacao = parseBrNum(popMatch[1]);
          }

          // Parse PIB from the segment
          const pibMatch = trimmedPart.match(/pib[^\d]*([\d.,]+(?:\s*(?:milh|bilh|mi|bi|m|b)[a-z]*)?)/i);
          if (pibMatch) {
            pibTotal = parsePibValue(pibMatch[1]);
          }

          // Parse distance to parent
          const parentDistMatch = trimmedPart.match(new RegExp("([\\d.,]+)\\s*km\\s*(?:de|até|ate|a)\\s*" + municipioNome, "i"));
          if (parentDistMatch) {
            distanciaKm = Math.round(parseBrNum(parentDistMatch[1]) || 0);
          } else {
            // Find first km distance in string that is NOT capital/Fortaleza
            const anyDistMatches = [...trimmedPart.matchAll(/([\d.,]+)\s*km/gi)];
            for (const dm of anyDistMatches) {
              const idx = dm.index || 0;
              const context = trimmedPart.substring(idx);
              if (!context.toLowerCase().includes('fortaleza') && !context.toLowerCase().includes('capital')) {
                distanciaKm = Math.round(parseBrNum(dm[1]) || 0);
                break;
              }
            }
          }

          // Parse distance to capital (Fortaleza)
          const capDistMatch = trimmedPart.match(/([\d.,]+)\s*km\s*(?:de|até|ate|a)\s*(?:fortaleza|capital)/i);
          if (capDistMatch) {
            distanciaCapitalKm = Math.round(parseBrNum(capDistMatch[1]) || 0);
          }
          
          nome = nome.replace(/\be\s+$/i, '').trim();
          
          if (nome && nome.toLowerCase() !== 'e' && nome.length > 2) {
            const lowerNome = nome.toLowerCase();
            if (
              lowerNome.includes('população') || 
              lowerNome.includes('pib') || 
              lowerNome.includes('idh') || 
              lowerNome.includes('área') || 
              lowerNome.includes('clima') ||
              lowerNome.includes('altitude') ||
              lowerNome.includes('distância') ||
              lowerNome.includes('região') ||
              lowerNome.includes('fuso') ||
              lowerNome.includes('gentílico') ||
              lowerNome.includes('vizinhos') ||
              lowerNome.includes('limítrofes') ||
              lowerNome.includes('prefeitura')
            ) {
              continue;
            }
            if (!vizinhosList.some(v => v.nome.toLowerCase() === nome.toLowerCase())) {
              vizinhosList.push({
                nome,
                estado,
                distanciaKm,
                populacao,
                pibTotal,
                distanciaCapitalKm
              });
            }
          }
        }
      };

      for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;

        const colonIdx = trimmedLine.indexOf(':');
        if (colonIdx !== -1) {
          const key = trimmedLine.substring(0, colonIdx).trim().toLowerCase();
          const valStr = trimmedLine.substring(colonIdx + 1).trim();

          if (key.includes('popula')) {
            data.populacao = parseBrNum(valStr);
          }
          else if (key.includes('pib') && (key.includes('capita') || key.includes('percapita'))) {
            data.pibPerCapita = parseBrNum(valStr);
          }
          else if (key.includes('pib')) {
            let num = parseBrNum(valStr);
            if (num !== undefined) {
              const valLower = valStr.toLowerCase();
              if (valLower.includes('milhão') || valLower.includes('milhoes') || valLower.includes('milões') || valLower.includes('mi') || valLower.includes('milhões')) {
                num = num * 1000000;
              } else if (valLower.includes('bilhão') || valLower.includes('bilhoes') || valLower.includes('bilões') || valLower.includes('bi') || valLower.includes('bilhões')) {
                num = num * 1000000000;
              }
              data.pibTotal = num;
            }
          }
          else if (key.includes('área') || key.includes('area')) {
            data.areaKm2 = parseBrNum(valStr);
          }
          else if (key.includes('idh')) {
            data.idh = parseBrNum(valStr);
          }
          else if (key.includes('altitude')) {
            data.altitudeM = parseBrNum(valStr);
          }
          else if (key.includes('clima')) {
            data.clima = valStr;
          }
          else if (
            key.includes('distância') || 
            key.includes('distancia') || 
            key.includes('dist.')
          ) {
            data.distanciaCapitalKm = parseBrNum(valStr);
          }
          else if (key.includes('região') || key.includes('regiao')) {
            data.regiao = valStr;
          }
          else if (key.includes('fuso')) {
            data.fuso = valStr;
          }
          else if (key.includes('gentílico') || key.includes('gentilico')) {
            data.gentilico = valStr;
          }
          else if (
            key.includes('vizinho') || 
            key.includes('vizinha') ||
            key.includes('limítrofe') || 
            key.includes('limitrofe') || 
            key.includes('fronteira') || 
            key.includes('divisa')
          ) {
            extractNeighborsFromString(valStr);
          }
        } else {
          // No colon: check for keyword lines or raw city names
          const lowerLine = trimmedLine.toLowerCase();
          const neighborKeywords = [
            'municípios vizinhos', 'município vizinho', 'cidades vizinhas', 'cidade vizinha',
            'municípios limítrofes', 'município limítrofe', 'limítrofes', 'limitrofes',
            'fronteiras', 'fronteira', 'divisas', 'divisa', 'limita-se'
          ];
          
          let keywordFound = false;
          for (const kw of neighborKeywords) {
            if (lowerLine.startsWith(kw)) {
              const remaining = trimmedLine.substring(kw.length).replace(/^[-\s:]+/, '').trim();
              if (remaining) {
                extractNeighborsFromString(remaining);
                keywordFound = true;
                break;
              }
            }
          }
          
          if (!keywordFound) {
            const hasStatsKeywords = [
              'população', 'pib', 'idh', 'área', 'altitude', 'clima', 'distância', 'região', 'fuso', 'gentílico'
            ].some(kw => lowerLine.includes(kw));

            if (!hasStatsKeywords) {
              extractNeighborsFromString(trimmedLine);
            }
          }
        }
      }

      if (vizinhosList.length > 0) {
        data.vizinhos = vizinhosList;
      }

      onDataExtracted(data);
      onClose();
    } catch (err: any) {
      console.error(err);
      setError('Erro ao processar o texto. Verifique se o formato está correto.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-5 border-b border-slate-700 flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">📋 Inserir Dados do Município</h3>
            <p className="text-xs text-slate-400 mt-0.5">Município: <span className="text-indigo-400 font-bold">{municipioNome}</span></p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl font-bold w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-800">✕</button>
        </div>
        
        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">
            Cole abaixo a ficha técnica do município no formato <span className="font-semibold text-white">"Campo: Valor"</span>.
            O sistema vai extrair e preencher automaticamente todos os campos de estatísticas e a lista de vizinhos para a sua revisão.
          </p>
          
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={`Exemplo de formato:
População: 38.980 habitantes
PIB Total: R$ 679,6 milhões
PIB per Capita: R$ 17.434,25
Área: 304,734 km²
IDH: 0,637
Altitude: 16 m
Clima: Tropical Semiúmido
Distância até Fortaleza-CE: 87 km
Região: Litoral Oeste
Fuso: UTC-3
Gentílico: paracuruense
Municípios Vizinhos: São Gonçalo do Amarante (CE), Trairi (CE)`}
            className="w-full h-72 p-3 bg-slate-800 text-white border border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 placeholder:text-slate-600 text-xs font-mono resize-none leading-relaxed"
          />
          
          {error && (
            <div className="p-3 bg-red-900/30 border border-red-500/30 text-red-400 text-xs rounded-xl">
              ⚠️ {error}
            </div>
          )}
        </div>
        
        <div className="p-5 border-t border-slate-700 flex justify-end gap-3 bg-slate-900/50">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-bold rounded-xl transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleExtract}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-xl transition-colors flex items-center gap-2"
          >
            ✓ Analisar e Preencher
          </button>
        </div>
      </div>
    </div>
  );
};

interface AIVizinhosInsertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVizinhosExtracted: (vizinhos: MunicipioVizinho[]) => void;
  municipioNome: string;
  municipioEstado?: string;
}

const AIVizinhosInsertModal: React.FC<AIVizinhosInsertModalProps> = ({ isOpen, onClose, onVizinhosExtracted, municipioNome, municipioEstado }) => {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExtract = () => {
    if (!text.trim()) {
      setError('Por favor, insira o texto com os municípios vizinhos.');
      return;
    }
    setError(null);

    try {
      const lines = text.split('\n');
      const vizinhosList: MunicipioVizinho[] = [];

      const parseBrNum = (valStr: string): number | undefined => {
        let clean = valStr.replace(/[^\d.,-]/g, '').trim();
        if (!clean) return undefined;
        
        if (clean.includes('.') && clean.includes(',')) {
          clean = clean.replace(/\./g, '').replace(',', '.');
        } else if (clean.includes(',')) {
          clean = clean.replace(',', '.');
        } else if (clean.includes('.')) {
          if (clean.startsWith('0.')) {
            // Keep decimal dot
          } else {
            clean = clean.replace(/\./g, '');
          }
        }
        const val = parseFloat(clean);
        return isNaN(val) ? undefined : val;
      };

      const parsePibValue = (valStr: string): number | undefined => {
        let num = parseBrNum(valStr);
        if (num !== undefined) {
          const valLower = valStr.toLowerCase();
          if (valLower.includes('milhão') || valLower.includes('milhoes') || valLower.includes('milões') || valLower.includes('mi') || valLower.includes('milhões')) {
            num = num * 1000000;
          } else if (valLower.includes('bilhão') || valLower.includes('bilhoes') || valLower.includes('bilões') || valLower.includes('bi') || valLower.includes('bilhões')) {
            num = num * 1000000000;
          }
          return num;
        }
        return undefined;
      };

      for (const line of lines) {
        let cleanedLine = line.trim();
        if (!cleanedLine) continue;

        // Strip line numbers/bullet points like "1. ", "2) ", "- ", "* "
        cleanedLine = cleanedLine.replace(/^\s*(?:\d+[\s.\-)]+|[\-*\u2022]\s*)/, '').trim();
        if (!cleanedLine) continue;

        // Check if the line has a label prefix like "Vizinhos:" or "Municípios Limítrofes:" and strip it
        const colonIdx = cleanedLine.indexOf(':');
        if (colonIdx !== -1) {
          const label = cleanedLine.substring(0, colonIdx).toLowerCase();
          if (
            label.includes('vizinho') || 
            label.includes('limítrofe') || 
            label.includes('limitrofe') || 
            label.includes('fronteira') || 
            label.includes('divisa')
          ) {
            cleanedLine = cleanedLine.substring(colonIdx + 1).trim();
          }
        }

        const lineLower = cleanedLine.toLowerCase();
        // Determine if this line contains metrics (population, pib, km)
        // If it does, we treat the entire line as a single municipality.
        // Otherwise, it's just a comma-separated list of names.
        const hasMetrics = lineLower.includes('km') || 
                           lineLower.includes('hab') || 
                           lineLower.includes('pop') || 
                           lineLower.includes('pib') || 
                           lineLower.includes('bi') || 
                           lineLower.includes('mi') ||
                           lineLower.includes('distância') ||
                           lineLower.includes('distancia');

        if (hasMetrics) {
          // Extract Name: usually at the start of the line before a dash, colon, parenthesis or number
          let nome = '';
          const nameMatch = cleanedLine.match(/^([A-Za-zÀ-ÿ\s'-]+?)(?:\s*[\(\:\-\d]|$)/);
          if (nameMatch) {
            nome = nameMatch[1].trim();
          } else {
            nome = cleanedLine.split(/\s+/).slice(0, 3).join(' ');
          }

          // Clean common prefix/suffix garbage from name
          nome = nome.replace(/^(?:com|os|as|municípios|municipios|cidades|de|do|da|ao|em|\s)+/i, '').trim();

          let estado = municipioEstado || 'CE';
          const stateMatch = cleanedLine.match(/\b([A-Z]{2})\b/);
          if (stateMatch) {
            estado = stateMatch[1];
          } else {
            const stateMatchLower = cleanedLine.match(/\b(ce|rn|pb|pe|al|se|ba|ma|pi|pa|am|ap|rr|ro|ac|to|go|ms|mt|df|mg|es|rj|sp|pr|sc|rs)\b/i);
            if (stateMatchLower) {
              estado = stateMatchLower[1].toUpperCase();
            }
          }

          // Strip the state abbreviation from the end of the name if it got captured there
          if (nome.toUpperCase().endsWith(' ' + estado)) {
            nome = nome.substring(0, nome.length - (estado.length + 1)).trim();
          }
          
          nome = nome.replace(/\be\s+$/i, '').trim();

          // Check if this is a valid name and not page labels
          if (nome && nome.toLowerCase() !== 'e' && nome.length > 2) {
            const lowerNome = nome.toLowerCase();
            if (
              lowerNome.includes('idh') || 
              lowerNome.includes('área') || 
              lowerNome.includes('clima') ||
              lowerNome.includes('altitude') ||
              lowerNome.includes('região') ||
              lowerNome.includes('fuso') ||
              lowerNome.includes('gentílico') ||
              lowerNome.includes('vizinhos') ||
              lowerNome.includes('limítrofes') ||
              lowerNome.includes('prefeitura')
            ) {
              continue;
            }

            // Extract population
            let populacao: number | undefined = undefined;
            const popMatch = cleanedLine.match(/popula(?:ção|cao|c\.|[^a-zA-Z0-9]*)\s*([\d.,]+(?:\s*mil)?)/i) || 
                             cleanedLine.match(/([\d.,]+(?:\s*mil)?)\s*hab/i) ||
                             cleanedLine.match(/pop\s*([\d.,]+)/i);
            if (popMatch) {
              let valStr = popMatch[1].toLowerCase();
              let multiplier = 1;
              if (valStr.includes('mil')) {
                multiplier = 1000;
                valStr = valStr.replace(/mil/g, '').trim();
              }
              const parsed = parseBrNum(valStr);
              if (parsed !== undefined) {
                populacao = Math.round(parsed * multiplier);
              }
            }

            // Extract PIB
            let pibTotal: number | undefined = undefined;
            const pibMatch = cleanedLine.match(/pib[^\d]*([\d.,]+\s*(?:milh|bilh|mi|bi|m|b)[a-z]*)/i) ||
                             cleanedLine.match(/pib[^\d]*([\d.,]+)/i);
            if (pibMatch) {
              pibTotal = parsePibValue(pibMatch[1]);
            }

            // Extract Distance to Parent (km de [municipioNome])
            let distanciaKm = 0;
            const parentDistMatch = cleanedLine.match(new RegExp("([\\d.,]+)\\s*km\\s*(?:de|da|até|ate|a)?\\s*" + municipioNome, "i")) ||
                                    cleanedLine.match(new RegExp("distancia[^\\d]*([\\d.,]+)\\s*km\\s*(?:de|da|até|ate|a)?\\s*" + municipioNome, "i"));
            if (parentDistMatch) {
              distanciaKm = Math.round(parseBrNum(parentDistMatch[1]) || 0);
            } else {
              // Fallback to any km distance that isn't for capital/Fortaleza
              const anyDistMatches = [...cleanedLine.matchAll(/([\d.,]+)\s*km/gi)];
              for (const dm of anyDistMatches) {
                const idx = dm.index || 0;
                const before = cleanedLine.substring(Math.max(0, idx - 30), idx).toLowerCase();
                const after = cleanedLine.substring(idx, Math.min(cleanedLine.length, idx + 40)).toLowerCase();
                if (!before.includes('fortaleza') && !before.includes('capital') &&
                    !after.includes('fortaleza') && !after.includes('capital')) {
                  distanciaKm = Math.round(parseBrNum(dm[1]) || 0);
                  break;
                }
              }
            }

            // Extract Distance to Capital/Fortaleza
            let distanciaCapitalKm: number | undefined = undefined;
            const capDistMatch = cleanedLine.match(/([\d.,]+)\s*km\s*(?:de|da|até|ate|a)\s*(?:fortaleza|capital)/i) ||
                                 cleanedLine.match(/(?:fortaleza|capital)[^\d]*([\d.,]+)\s*km/i);
            if (capDistMatch) {
              distanciaCapitalKm = Math.round(parseBrNum(capDistMatch[1]) || 0);
            }

            if (!vizinhosList.some(v => v.nome.toLowerCase() === nome.toLowerCase())) {
              vizinhosList.push({
                nome,
                estado,
                distanciaKm,
                populacao,
                pibTotal,
                distanciaCapitalKm
              });
            }
          }
        } else {
          // No metrics, treat as comma-separated or semicolon-separated list of names on this line
          const parts = cleanedLine.split(/[,;]|\s+e\s+/);
          for (const part of parts) {
            let nome = part.replace(/^(?:com|os|as|municípios|municipios|cidades|de|do|da|ao|em|\s)+/i, '').trim();
            let estado = municipioEstado || 'CE';
            
            // Look for state in parenthesis/dash
            const stateMatch = nome.match(/\b([A-Z]{2})\b/);
            if (stateMatch) {
              estado = stateMatch[1];
              nome = nome.replace(/\b[A-Z]{2}\b/, '').trim();
            }
            nome = nome.replace(/[\(\)\-\:\,]/g, '').trim();
            nome = nome.replace(/\be\s+$/i, '').trim();

            if (nome && nome.toLowerCase() !== 'e' && nome.length > 2) {
              if (!vizinhosList.some(v => v.nome.toLowerCase() === nome.toLowerCase())) {
                vizinhosList.push({
                  nome,
                  estado,
                  distanciaKm: 0
                });
              }
            }
          }
        }
      }

      onVizinhosExtracted(vizinhosList);
      onClose();
    } catch (err: any) {
      console.error(err);
      setError('Erro ao processar o texto. Verifique se o formato está correto.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-5 border-b border-slate-700 flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">📍 Inserir Municípios Vizinhos</h3>
            <p className="text-xs text-slate-400 mt-0.5">Município de Referência: <span className="text-indigo-400 font-bold">{municipioNome}</span></p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl font-bold w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-800">✕</button>
        </div>
        
        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">
            Cole abaixo a lista ou texto contendo os municípios vizinhos e suas informações (população, PIB, distância).
            O sistema vai extrair e adicionar todos à lista para a sua revisão.
          </p>
          
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={`Exemplos de formato aceito:
- Caucaia (população: 365.120 hab., PIB: R$ 7,5 bilhões, 87km de ${municipioNome}, 20km de Fortaleza)
- Trairi (população: 56.000 hab., 40km de ${municipioNome}, 120km de Fortaleza)
- São Gonçalo do Amarante (CE) - 25 km`}
            className="w-full h-72 p-3 bg-slate-800 text-white border border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 placeholder:text-slate-600 text-xs font-mono resize-none leading-relaxed"
          />
          
          {error && (
            <div className="p-3 bg-red-900/30 border border-red-500/30 text-red-400 text-xs rounded-xl">
              ⚠️ {error}
            </div>
          )}
        </div>
        
        <div className="p-5 border-t border-slate-700 flex justify-end gap-3 bg-slate-900/50">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-bold rounded-xl transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleExtract}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-xl transition-colors flex items-center gap-2"
          >
            ✓ Analisar e Adicionar
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── AIPrefeituraInsertModal ──────────────────────────────────────────────────

interface AIPrefeituraInsertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataExtracted: (data: any) => void;
  municipioNome: string;
}

const AIPrefeituraInsertModal: React.FC<AIPrefeituraInsertModalProps> = ({ isOpen, onClose, onDataExtracted, municipioNome }) => {
  const [text, setText] = React.useState('');
  const [preview, setPreview] = React.useState<any | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const parseText = (rawText: string): any => {
    const lines = rawText.split('\n');
    const data: any = {};
    const prefeito: any = {};
    const vicePrefeito: any = {};

    const getVal = (line: string) => {
      const idx = line.indexOf(':');
      return idx !== -1 ? line.substring(idx + 1).trim() : '';
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      const low = line.toLowerCase();

      if (low.includes('cnpj')) { data.cnpj = getVal(line); continue; }
      if (low.includes('endereço') || low.includes('endereco') || low.includes('sede')) { data.endereco = getVal(line); continue; }
      if (low.includes('horário') || low.includes('horario') || low.includes('atendimento')) { data.horarioAtendimento = getVal(line); continue; }
      if (low.includes('whatsapp') || low.includes('zap')) { data.whatsappGeral = getVal(line); continue; }
      if (low.includes('telefone') || low.includes('fone') || low.includes('tel.') || low.includes('cel.')) { data.telefoneGeral = getVal(line); continue; }
      if (low.includes('e-mail') || low.includes('email')) { data.emailGeral = getVal(line); continue; }
      if (low.includes('instagram')) { data.instagram = getVal(line); continue; }
      if (low.includes('facebook')) { data.facebook = getVal(line); continue; }
      if (low.includes('linkedin')) { data.linkedin = getVal(line); continue; }
      if (low.includes('site') || low.includes('website') || low.includes('portal')) { data.site = getVal(line); continue; }
      if (low.includes('vice') && (low.includes('prefeito') || low.includes('vice-prefeito'))) {
        const val = getVal(line);
        if (val) { vicePrefeito.nome = val; continue; }
      }
      if (low.includes('prefeito') && !low.includes('vice')) {
        const val = getVal(line);
        if (val) { prefeito.nome = val; continue; }
      }
      if (low.includes('partido')) { const val = getVal(line); if (val) prefeito.partido = val; continue; }
      if (low.includes('mandato')) { const val = getVal(line); if (val) prefeito.mandato = val; continue; }
      if (low.includes('tel. prefeito') || low.includes('fone prefeito')) { prefeito.telefone = getVal(line); continue; }
      if (low.includes('email prefeito') || low.includes('e-mail prefeito')) { prefeito.email = getVal(line); continue; }
      if (low.includes('instagram prefeito')) { prefeito.instagram = getVal(line); continue; }
      if (low.includes('foto prefeito') || low.includes('imagem prefeito')) { prefeito.foto = getVal(line); continue; }
    }

    if (Object.keys(prefeito).length > 0) data.prefeito = prefeito;
    if (Object.keys(vicePrefeito).length > 0) data.vicePrefeito = vicePrefeito;
    return data;
  };

  const handleAnalyze = () => {
    if (!text.trim()) {
      setError('Por favor, insira o texto com as informações da Prefeitura.');
      return;
    }
    setError(null);
    try {
      setPreview(parseText(text));
    } catch (err: any) {
      setError('Erro ao processar o texto. Verifique o formato.');
    }
  };

  const handleConfirm = () => {
    try {
      onDataExtracted(preview || parseText(text));
      onClose();
    } catch (err: any) {
      setError('Erro ao confirmar os dados. Tente novamente.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
        <div className="p-5 border-b border-slate-700 flex justify-between items-center flex-shrink-0">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">🤖 Inserir Dados da Prefeitura</h3>
            <p className="text-xs text-slate-400 mt-0.5">Município: <span className="text-indigo-400 font-bold">{municipioNome}</span></p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl font-bold w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-800">✕</button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <p className="text-xs text-slate-300 leading-relaxed">
            Cole abaixo as informações da Prefeitura no formato <span className="font-semibold text-white">&quot;Campo: Valor&quot;</span>.
            O sistema vai extrair e preencher automaticamente os campos do prefeito, vice-prefeito, contatos e redes sociais.
          </p>
          {!preview ? (
            <>
              <textarea
                value={text}
                onChange={e => { setText(e.target.value); setError(null); }}
                placeholder={`Prefeito: João da Silva\nVice-Prefeito: Maria Oliveira\nPartido: PP\nMandato: 2021-2024\nCNPJ: 07.123.456/0001-00\nEndereço: Rua da Prefeitura, 100\nTelefone: (85) 3344-1234\nWhatsApp: (85) 98765-4321\nE-mail: contato@municipio.ce.gov.br\nSite: https://www.municipio.ce.gov.br\nInstagram: @prefeituramunicipio\nHorário: 08h às 14h, seg a sex`}
                className="w-full h-72 p-3 bg-slate-800 text-white border border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 placeholder:text-slate-600 text-xs font-mono resize-none leading-relaxed"
              />
              {error && (
                <div className="p-3 bg-red-900/30 border border-red-500/30 text-red-400 text-xs rounded-xl">
                  ⚠️ {error}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-emerald-400">✓ Dados extraídos — revise antes de confirmar</p>
                <button onClick={() => setPreview(null)} className="text-xs text-slate-400 hover:text-white underline">← Editar texto</button>
              </div>
              <div className="bg-slate-800/60 rounded-xl border border-slate-700 p-4 space-y-2 text-xs max-h-64 overflow-y-auto">
                {(Object.entries({cnpj:'CNPJ',telefoneGeral:'Telefone',whatsappGeral:'WhatsApp',emailGeral:'E-mail',endereco:'Endereço',site:'Site',instagram:'Instagram',facebook:'Facebook',linkedin:'LinkedIn',horarioAtendimento:'Horário'}) as [string,string][]).map(([k, label]) =>
                  preview[k] ? (
                    <div key={k} className="flex gap-2">
                      <span className="text-slate-400 w-28 flex-shrink-0">{label}:</span>
                      <span className="text-white font-semibold">{preview[k]}</span>
                    </div>
                  ) : null
                )}
                {preview.prefeito && Object.values(preview.prefeito).some(Boolean) && (
                  <div className="pt-2 border-t border-slate-700">
                    <p className="text-indigo-300 font-bold mb-1">👨‍💼 Prefeito</p>
                    {Object.entries(preview.prefeito).map(([k, v]: any) => v ? (
                      <div key={k} className="flex gap-2 ml-2">
                        <span className="text-slate-400 w-20 flex-shrink-0 capitalize">{k}:</span>
                        <span className="text-white">{v}</span>
                      </div>
                    ) : null)}
                  </div>
                )}
                {preview.vicePrefeito && Object.values(preview.vicePrefeito).some(Boolean) && (
                  <div className="pt-2 border-t border-slate-700">
                    <p className="text-indigo-300 font-bold mb-1">🤝 Vice-Prefeito</p>
                    {Object.entries(preview.vicePrefeito).map(([k, v]: any) => v ? (
                      <div key={k} className="flex gap-2 ml-2">
                        <span className="text-slate-400 w-20 flex-shrink-0 capitalize">{k}:</span>
                        <span className="text-white">{v}</span>
                      </div>
                    ) : null)}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="p-5 border-t border-slate-700 flex justify-end gap-3 bg-slate-900/50 flex-shrink-0">
          <button onClick={onClose} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-bold rounded-xl transition-colors">
            Cancelar
          </button>
          {!preview ? (
            <button onClick={handleAnalyze} className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl transition-colors flex items-center gap-2">
              🔍 Analisar Texto
            </button>
          ) : (
            <button onClick={handleConfirm} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-xl transition-colors flex items-center gap-2">
              ✓ Confirmar e Preencher
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MunicipioDiretorioPage;
