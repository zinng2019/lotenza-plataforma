import React, { useState, useMemo } from 'react';
import { MunicipioDir, ContatoNetworking, CategoriaNetworking, View, Lote } from '../types';
import { ArrowLeftIcon, PencilIcon, DeleteIcon } from './ui/Icons';

interface Props {
  municipios: MunicipioDir[];
  lotes?: Lote[];
  setView: (v: View) => void;
}

interface FlatContact extends ContatoNetworking {
  municipioId: string;
  municipioNome: string;
  estado: string;
}

const CATEGORIAS_NET: { key: CategoriaNetworking; icon: string; color: string; bg: string; ring: string }[] = [
  { key: 'Prefeitura',             icon: '🏛️', color: 'text-blue-300',    bg: 'bg-blue-500/20',    ring: 'ring-blue-500/40' },
  { key: 'Cartório',               icon: '📜', color: 'text-amber-300',   bg: 'bg-amber-500/20',   ring: 'ring-amber-500/40' },
  { key: 'Parceiro',               icon: '🤝', color: 'text-emerald-300', bg: 'bg-emerald-500/20', ring: 'ring-emerald-500/40' },
  { key: 'Serviço',                icon: '🛠️', color: 'text-violet-300',  bg: 'bg-violet-500/20',  ring: 'ring-violet-500/40' },
  { key: 'Produto',                icon: '📦', color: 'text-orange-300',  bg: 'bg-orange-500/20',  ring: 'ring-orange-500/40' },
  { key: 'Associação Comunitária', icon: '🏘️', color: 'text-pink-300',   bg: 'bg-pink-500/20',    ring: 'ring-pink-500/40' },
  { key: 'Outro',                  icon: '👤', color: 'text-white',       bg: 'bg-slate-500/20',   ring: 'ring-slate-500/40' },
];
const netMeta = (cat: CategoriaNetworking) => CATEGORIAS_NET.find(c => c.key === cat) ?? CATEGORIAS_NET[6];

// ─── Social icon SVGs ─────────────────────────────────────────────────────────

const IconPhone = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 10.8 19.79 19.79 0 01.1 2.2 2 2 0 012.11 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 7.09a16 16 0 006 6l.56-.56a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 14.92z" />
  </svg>
);
const IconWhatsApp = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);
const IconEmail = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
  </svg>
);
const IconGlobe = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
  </svg>
);
const IconInstagram = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
  </svg>
);
const IconLinkedIn = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/>
  </svg>
);

// ─── Contact Card ─────────────────────────────────────────────────────────────

export const NetCard: React.FC<{
  c: FlatContact | ContatoNetworking;
  municipioNome?: string;
  estado?: string;
  onEdit?: () => void;
  onDelete?: () => void;
}> = ({ c, municipioNome, estado, onEdit, onDelete }) => {
  const meta = netMeta(c.categoria);
  const loc = municipioNome || (c as FlatContact).municipioNome;
  const uf  = estado       || (c as FlatContact).estado;

  return (
    <div style={{ background: '#0a0f1a', border: '1px solid rgba(255,255,255,0.08)' }} className="dark-surface rounded-2xl p-4 flex gap-4 group hover:border-indigo-500/40 transition-all">
      {/* Photo */}
      <div className={`w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center ring-2 ${meta.ring}`} style={{ background: '#1e293b' }}>
        {c.foto
          ? <img src={c.foto} alt={c.nome} className="w-full h-full object-cover" />
          : <span className="text-3xl font-black" style={{ color: '#ffffff' }}>{c.nome[0]?.toUpperCase()}</span>
        }
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        {/* Category badge */}
        <span style={{ color: '#ffffff' }} className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full mb-1.5 ${meta.bg}`}>
          {meta.icon} {c.categoria}
        </span>

        {/* Name */}
        <p className="font-black text-base leading-tight truncate" style={{ color: '#f1f5f9' }}>{c.nome}</p>

        {/* Role */}
        {c.cargo && <p className="text-sm mt-0.5 truncate" style={{ color: 'rgba(255,255,255,0.6)' }}>{c.cargo}</p>}

        {/* City / UF */}
        {(loc || uf) && (
          <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{loc}{loc && uf ? ' / ' : ''}{uf}</p>
        )}

        {/* Social icons */}
        <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
          {c.telefone && (
            <a href={`tel:${c.telefone}`} title={c.telefone}
              style={{ background: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity">
              <IconPhone />
            </a>
          )}
          {c.whatsapp && (
            <a href={`https://wa.me/${c.whatsapp.replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer" title={c.whatsapp}
              style={{ background: 'rgba(34,197,94,0.15)', color: '#4ade80' }}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity">
              <IconWhatsApp />
            </a>
          )}
          {c.email && (
            <a href={`mailto:${c.email}`} title={c.email}
              style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc' }}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity">
              <IconEmail />
            </a>
          )}
          {c.site && (
            <a href={c.site.startsWith('http') ? c.site : `https://${c.site}`} target="_blank" rel="noopener noreferrer" title={c.site}
              style={{ background: 'rgba(6,182,212,0.15)', color: '#67e8f9' }}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity">
              <IconGlobe />
            </a>
          )}
          {c.instagram && (
            <a href={c.instagram.startsWith('http') ? c.instagram : `https://instagram.com/${c.instagram.replace('@','')}`} target="_blank" rel="noopener noreferrer" title={c.instagram}
              style={{ background: 'rgba(236,72,153,0.15)', color: '#f9a8d4' }}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity">
              <IconInstagram />
            </a>
          )}
          {c.linkedin && (
            <a href={c.linkedin.startsWith('http') ? c.linkedin : `https://linkedin.com/in/${c.linkedin}`} target="_blank" rel="noopener noreferrer" title={c.linkedin}
              style={{ background: 'rgba(14,165,233,0.15)', color: '#7dd3fc' }}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity">
              <IconLinkedIn />
            </a>
          )}
        </div>
      </div>

      {/* Edit / Delete */}
      {(onEdit || onDelete) && (
        <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
          {onEdit && (
            <button onClick={onEdit} style={{ background: 'rgba(255,255,255,0.05)', color: '#a5b4fc' }} className="p-1.5 rounded-lg hover:opacity-80 transition-opacity">
              <PencilIcon className="w-3.5 h-3.5" />
            </button>
          )}
          {onDelete && (
            <button onClick={onDelete} style={{ background: 'rgba(255,255,255,0.05)', color: '#f87171' }} className="p-1.5 rounded-lg hover:opacity-80 transition-opacity">
              <DeleteIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Networking Page ──────────────────────────────────────────────────────────

const NetworkingPage: React.FC<Props> = ({ municipios, lotes = [], setView }) => {
  const [search, setSearch] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroCidade, setFiltroCidade] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState<CategoriaNetworking | ''>('');

  const allContacts = useMemo<FlatContact[]>(() => {
    const fromMunicipios = municipios.flatMap(m => {
      const base = { municipioId: m.id, municipioNome: m.municipio, estado: m.estado };
      const pf = m.prefeitura || {};
      const prefDerived: FlatContact[] = [];

      // Prefeitura institution itself
      const hasPfData = pf.telefoneGeral || pf.emailGeral || pf.whatsappGeral || pf.site || pf.instagram || pf.logo;
      if (hasPfData) prefDerived.push({
        ...base, id: `__pref_inst_${m.id}`, categoria: 'Prefeitura',
        nome: `Prefeitura Municipal de ${m.municipio}`,
        cargo: pf.endereco || undefined,
        foto: pf.logo,
        telefone: pf.telefoneGeral, whatsapp: pf.whatsappGeral,
        email: pf.emailGeral, site: pf.site, instagram: pf.instagram,
        criadoEm: '',
      });

      if (pf.prefeito?.nome) prefDerived.push({
        ...base, id: `__pref_prefeito_${m.id}`, categoria: 'Prefeitura',
        nome: pf.prefeito.nome,
        cargo: `Prefeito${pf.prefeito.partido ? ` · ${pf.prefeito.partido}` : ''}${pf.prefeito.mandato ? ` · ${pf.prefeito.mandato}` : ''}`,
        foto: pf.prefeito.foto, telefone: pf.prefeito.telefone, whatsapp: pf.prefeito.whatsapp,
        email: pf.prefeito.email, instagram: pf.prefeito.instagram, site: pf.prefeito.site,
        observacoes: pf.prefeito.observacoes, criadoEm: '',
      });
      if (pf.vicePrefeito?.nome) prefDerived.push({
        ...base, id: `__pref_vice_${m.id}`, categoria: 'Prefeitura',
        nome: pf.vicePrefeito.nome,
        cargo: `Vice-Prefeito${pf.vicePrefeito.partido ? ` · ${pf.vicePrefeito.partido}` : ''}`,
        foto: pf.vicePrefeito.foto, telefone: pf.vicePrefeito.telefone, whatsapp: pf.vicePrefeito.whatsapp,
        email: pf.vicePrefeito.email, instagram: pf.vicePrefeito.instagram, site: pf.vicePrefeito.site,
        observacoes: pf.vicePrefeito.observacoes, criadoEm: '',
      });
      (pf.secretarias || []).forEach(s => {
        if (!s.secretario && !s.nome) return;
        prefDerived.push({
          ...base, id: `__pref_sec_${s.id}`, categoria: 'Prefeitura',
          nome: s.secretario || s.nome,
          cargo: s.secretario ? s.nome : undefined,
          telefone: s.telefone, email: s.email, site: s.site,
          observacoes: s.observacoes, criadoEm: '',
        });
      });

      const manual: FlatContact[] = (m.networking || []).map(c => ({ ...c, ...base }));
      return [...prefDerived, ...manual];
    });

    const fromIncorporadoras = lotes.flatMap(lote => {
      if (!lote.networkingIncorporadora || lote.networkingIncorporadora.length === 0) return [];
      return lote.networkingIncorporadora.map(c => ({
        ...c,
        municipioId: lote.nomeIncorporadora,
        municipioNome: `Incorporadora ${lote.nomeIncorporadora}`,
        estado: lote.estado || 'BR',
      }));
    });

    const uniqueIncContacts = Array.from(new Map(fromIncorporadoras.map(c => [c.id, c])).values());

    return [...fromMunicipios, ...uniqueIncContacts];
  }, [municipios, lotes]);

  const estados = useMemo(() => [...new Set(allContacts.map(c => c.estado))].sort(), [allContacts]);

  const cidades = useMemo(() => {
    const src = filtroEstado ? allContacts.filter(c => c.estado === filtroEstado) : allContacts;
    return [...new Set(src.map(c => c.municipioNome))].sort();
  }, [allContacts, filtroEstado]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return allContacts.filter(c => {
      if (filtroEstado && c.estado !== filtroEstado) return false;
      if (filtroCidade && c.municipioNome !== filtroCidade) return false;
      if (filtroCategoria && c.categoria !== filtroCategoria) return false;
      if (q) return c.nome.toLowerCase().includes(q) || c.municipioNome.toLowerCase().includes(q) || (c.cargo || '').toLowerCase().includes(q);
      return true;
    });
  }, [allContacts, filtroEstado, filtroCidade, filtroCategoria, search]);

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => setView({ type: 'painel' })} className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white transition-colors">
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-2xl font-black text-white">Networking</h2>
          <p className="text-white text-sm mt-0.5">{filtered.length} contato{filtered.length !== 1 ? 's' : ''} encontrado{filtered.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Filters row */}
      <div className="flex flex-wrap gap-3">
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por nome, cargo ou cidade…"
          className="flex-1 min-w-52 px-4 py-2.5 text-base bg-slate-800 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400"
        />
        <select value={filtroEstado} onChange={e => { setFiltroEstado(e.target.value); setFiltroCidade(''); }}
          className="px-3 py-2.5 text-base bg-slate-800 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400">
          <option value="">Todos os estados</option>
          {estados.map(e => <option key={e}>{e}</option>)}
        </select>
        <select value={filtroCidade} onChange={e => setFiltroCidade(e.target.value)}
          className="px-3 py-2.5 text-base bg-slate-800 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400">
          <option value="">Todas as cidades</option>
          {cidades.map(c => <option key={c}>{c}</option>)}
        </select>
        <select value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value as CategoriaNetworking | '')}
          className="px-3 py-2.5 text-base bg-slate-800 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-indigo-400">
          <option value="">Todas as categorias</option>
          {CATEGORIAS_NET.map(c => <option key={c.key} value={c.key}>{c.icon} {c.key}</option>)}
        </select>
      </div>

      {/* Category chips */}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setFiltroCategoria('')}
          className={`text-sm px-3 py-1.5 rounded-full font-bold border transition-colors ${!filtroCategoria ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-800 text-white border-slate-700 hover:border-slate-500'}`}>
          Todos ({allContacts.length})
        </button>
        {CATEGORIAS_NET.map(c => {
          const cnt = allContacts.filter(x => x.categoria === c.key).length;
          if (cnt === 0) return null;
          return (
            <button key={c.key} onClick={() => setFiltroCategoria(filtroCategoria === c.key ? '' : c.key)}
              className={`text-sm px-3 py-1.5 rounded-full font-bold border transition-colors ${filtroCategoria === c.key ? `${c.bg} ${c.color} border-current` : 'bg-slate-800 text-white border-slate-700 hover:border-slate-500'}`}>
              {c.icon} {c.key} ({cnt})
            </button>
          );
        })}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-slate-800/40 rounded-2xl border border-dashed border-slate-700">
          <p className="text-3xl mb-2">🤝</p>
          <p className="font-bold text-white mb-1">Nenhum contato encontrado</p>
          <p className="text-white text-sm">Ajuste os filtros ou adicione contatos no Diretório de Municípios.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(c => (
            <NetCard key={`${c.municipioId}-${c.id}`} c={c} />
          ))}
        </div>
      )}
    </div>
  );
};

export default NetworkingPage;
