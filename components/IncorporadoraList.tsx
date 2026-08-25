import React, { useState, useMemo } from 'react';
import { Lote, View } from '../types';
import { BriefcaseIcon, MapPinIcon, BanknotesIcon, MagnifyingGlassIcon } from './ui/Icons';
import FilterDropdown from './ui/FilterDropdown';

interface IncorporadoraListProps {
  lotes: Lote[];
  setView: React.Dispatch<React.SetStateAction<View>>;
}

const IncorporadoraList: React.FC<IncorporadoraListProps> = ({ lotes, setView }) => {
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [cidadeFiltro, setCidadeFiltro] = useState('');
  const [search, setSearch] = useState('');

  const uniqueEstados = useMemo(() => Array.from(new Set((lotes || []).map(l => l.estado))).sort(), [lotes]);
  const uniqueCidades = useMemo(() => {
    if (!estadoFiltro) return [];
    return Array.from(new Set((lotes || []).filter(l => l.estado === estadoFiltro).map(l => l.cidade))).sort();
  }, [lotes, estadoFiltro]);

  const incorporadoras = useMemo(() => {
    const filtered = (lotes || []).filter(l => {
      if (!l.nomeIncorporadora) return false;
      const eMatch = !estadoFiltro || l.estado === estadoFiltro;
      const cMatch = !cidadeFiltro || l.cidade === cidadeFiltro;
      const sMatch = !search || l.nomeIncorporadora.toLowerCase().includes(search.toLowerCase());
      return eMatch && cMatch && sMatch;
    });

    const map = new Map<string, { data: Lote; allLotes: Lote[]; empreendimentos: Set<string> }>();
    filtered.forEach(lote => {
      const existing = map.get(lote.nomeIncorporadora);
      if (existing) {
        existing.allLotes.push(lote);
        existing.empreendimentos.add(lote.nomeEmpreendimento);
        // Atualiza o lote representativo se o atual tiver mais dados preenchidos
        const score = (l: Lote) => [l.cnpjIncorporadora, l.emailIncorporadora, l.whatsappIncorporadora, l.siteIncorporadora, l.enderecoIncorporadora, l.logoIncorporadora].filter(Boolean).length;
        if (score(lote) > score(existing.data)) existing.data = lote;
      } else {
        map.set(lote.nomeIncorporadora, {
          data: lote,
          allLotes: [lote],
          empreendimentos: new Set([lote.nomeEmpreendimento]),
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.allLotes.length - a.allLotes.length);
  }, [lotes, estadoFiltro, cidadeFiltro, search]);

  const handleEstadoChange = (value: string) => { setEstadoFiltro(value); setCidadeFiltro(''); };

  const getPhotos = (allLotes: Lote[]): string[] => {
    const photos: string[] = [];
    for (const l of allLotes) {
      if (photos.length >= 3) break;
      if (typeof l.fotoLote === 'string' && l.fotoLote) photos.push(l.fotoLote);
      else if (Array.isArray(l.fotos)) {
        for (const f of l.fotos) {
          if (photos.length >= 3) break;
          if (typeof f === 'string' && f) photos.push(f);
        }
      }
    }
    return photos;
  };

  const getTotalValue = (allLotes: Lote[]) =>
    allLotes.reduce((acc, l) => acc + (l.valorAVista || 0), 0);

  const getEstados = (allLotes: Lote[]) =>
    [...new Set(allLotes.map(l => l.estado).filter(Boolean))];

  const fmt = (v: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 }).format(v);

  // Generate a consistent color from the incorporadora name
  const nameToColor = (name: string) => {
    const colors = ['from-emerald-600 to-teal-700', 'from-blue-600 to-indigo-700', 'from-violet-600 to-purple-700', 'from-amber-600 to-orange-700', 'from-rose-600 to-pink-700', 'from-cyan-600 to-sky-700'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', overflow: 'hidden', background: 'transparent', borderRadius: '16px', padding: '24px', minHeight: '100%' }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#1e293b', margin: 0, letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BriefcaseIcon className="w-6 h-6" style={{ color: '#59dda9' }} />
            Incorporadoras
          </h2>
          <p style={{ fontSize: '12px', color: '#64748b', margin: '3px 0 0 0' }}>
            {incorporadoras.length} incorporadoras cadastradas
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar incorporadora..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                padding: '8px 12px 8px 36px',
                background: '#151720',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#e1e1ef',
                fontSize: '12px',
                borderRadius: '8px',
                width: '200px',
                outline: 'none',
              }}
              onFocus={e => (e.currentTarget.style.border = '1px solid #59dda9')}
              onBlur={e => (e.currentTarget.style.border = '1px solid rgba(255,255,255,0.1)')}
            />
          </div>
          <FilterDropdown label="Todos os Estados" options={uniqueEstados} selectedValue={estadoFiltro} onSelect={handleEstadoChange} />
          <FilterDropdown label="Todas as Cidades" options={uniqueCidades} selectedValue={cidadeFiltro} onSelect={setCidadeFiltro} disabled={!estadoFiltro} />
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {incorporadoras.length > 0 ? incorporadoras.map(({ data, allLotes, empreendimentos }) => {
          const photos = getPhotos(allLotes);
          const total = getTotalValue(allLotes);
          const estados = getEstados(allLotes);
          const gradient = nameToColor(data.nomeIncorporadora);
          const initials = data.nomeIncorporadora.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();

          return (
            <div
              key={data.nomeIncorporadora}
              onClick={() => setView({ type: 'detail-incorporadora', incorporadoraNome: data.nomeIncorporadora })}
              style={{
                background: '#151720',
                borderRadius: '14px',
                border: '1px solid rgba(255,255,255,0.07)',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.border = '1px solid rgba(89,221,169,0.3)';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.4)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.border = '1px solid rgba(255,255,255,0.07)';
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {/* Photo collage header */}
              <div style={{ height: '140px', position: 'relative', overflow: 'hidden', background: '#0e1018' }}>
                {data.logoIncorporadora && typeof data.logoIncorporadora === 'string' ? (
                  <div className="w-full h-full flex items-center justify-center bg-[#1a1d27]">
                    <img src={data.logoIncorporadora} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ) : photos.length >= 3 ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', gap: '2px' }}>
                    <img src={photos[0]} alt="" style={{ width: '50%', height: '100%', objectFit: 'cover' }} />
                    <div style={{ width: '50%', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <img src={photos[1]} alt="" style={{ height: '50%', width: '100%', objectFit: 'cover' }} />
                      <img src={photos[2]} alt="" style={{ height: '50%', width: '100%', objectFit: 'cover' }} />
                    </div>
                  </div>
                ) : photos.length === 2 ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', gap: '2px' }}>
                    <img src={photos[0]} alt="" style={{ width: '50%', height: '100%', objectFit: 'cover' }} />
                    <img src={photos[1]} alt="" style={{ width: '50%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ) : photos.length === 1 ? (
                  <img src={photos[0]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                    <span style={{ fontSize: '32px', fontWeight: 900, color: 'rgba(255,255,255,0.8)' }}>{initials}</span>
                  </div>
                )}

                {/* Gradient overlay */}
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(15,17,23,0.8) 0%, rgba(15,17,23,0) 60%)', pointerEvents: 'none' }} />

                {/* Lote count badge */}
                <div style={{ position: 'absolute', top: '12px', right: '12px', padding: '4px 8px', borderRadius: '8px', background: 'rgba(15,17,23,0.8)', border: '1px solid rgba(255,255,255,0.1)', color: '#e1e1ef', fontSize: '11px', fontWeight: 700, backdropFilter: 'blur(4px)' }}>
                  {allLotes.length} {allLotes.length === 1 ? 'lote' : 'lotes'}
                </div>
              </div>

              {/* Card Body */}
              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Name */}
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#e1e1ef', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {data.nomeIncorporadora}
                  </h3>
                  {data.cnpjIncorporadora && (
                    <p style={{ fontSize: '11px', color: '#ffffff', marginTop: '2px' }}>CNPJ: {data.cnpjIncorporadora}</p>
                  )}
                </div>

                {/* Stats row */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '8px', textAlign: 'center', border: '1px solid rgba(89,221,169,0.3)' }}>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#59dda9' }}>{empreendimentos.size}</div>
                    <div style={{ fontSize: '10px', color: '#ffffff' }}>Empreend.</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '8px', textAlign: 'center', border: '1px solid rgba(89,221,169,0.3)' }}>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#e1e1ef' }}>{allLotes.length}</div>
                    <div style={{ fontSize: '10px', color: '#ffffff' }}>Lotes</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '8px', textAlign: 'center', border: '1px solid rgba(89,221,169,0.3)' }}>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#e1e1ef' }}>{estados.length}</div>
                    <div style={{ fontSize: '10px', color: '#ffffff' }}>Estados</div>
                  </div>
                </div>

                {/* Value + Location */}
                <div style={{ paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <BanknotesIcon className="w-4 h-4" style={{ color: '#59dda9' }} />
                    <span style={{ fontSize: '14px', fontWeight: 800, color: '#59dda9', fontFamily: 'monospace' }}>{fmt(total)}</span>
                    <span style={{ fontSize: '11px', color: '#ffffff' }}>portfólio</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MapPinIcon className="w-4 h-4" style={{ color: '#e1e1ef' }} />
                    <span style={{ fontSize: '12px', color: '#e1e1ef', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {estados.join(', ') || data.cidade + ' – ' + data.estado}
                    </span>
                  </div>
                </div>

                {/* Contact icons */}
                {(data.whatsappIncorporadora || data.emailIncorporadora || data.siteIncorporadora) && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '4px' }}>
                    {data.whatsappIncorporadora && (
                      <a
                        href={`https://wa.me/${data.whatsappIncorporadora.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '4px', background: 'rgba(89,221,169,0.1)', border: '1px solid rgba(89,221,169,0.2)', color: '#59dda9', textDecoration: 'none' }}
                      >
                        WhatsApp
                      </a>
                    )}
                    {data.emailIncorporadora && (
                      <a
                        href={`mailto:${data.emailIncorporadora}`}
                        onClick={e => e.stopPropagation()}
                        style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '4px', background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.2)', color: '#60a5fa', textDecoration: 'none' }}
                      >
                        E-mail
                      </a>
                    )}
                    {data.siteIncorporadora && (
                      <a
                        href={data.siteIncorporadora}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '4px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#e1e1ef', textDecoration: 'none' }}
                      >
                        Site
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        }) : (
          <div style={{ gridColumn: '1 / -1', padding: '60px 20px', textAlign: 'center' }}>
            <BriefcaseIcon className="w-12 h-12 mx-auto mb-3" style={{ color: '#2a3040' }} />
            <p style={{ color: '#5a6a64', fontSize: '14px', fontWeight: 600 }}>Nenhuma incorporadora encontrada.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default IncorporadoraList;
