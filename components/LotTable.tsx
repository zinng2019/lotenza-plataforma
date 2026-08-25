import React, { useState } from 'react';
import { Lote } from '../types';

interface LotTableProps {
  lotes: Lote[];
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onViewDetails: (id: string) => void;
  requestSort: (key: keyof Lote) => void;
  sortConfig: { key: keyof Lote; direction: 'ascending' | 'descending' } | null;
  isReadOnly?: boolean;
  pageSize?: number;
  onCorretorClick?: (nome: string) => void;
  onTransferToAquisicao?: (id: string) => void;
}

const ICON_COLORS = [
  { bg: '#1a3a2e', icon: '#59dda9', mat: 'landscape' },
  { bg: '#1e2a3a', icon: '#60a5fa', mat: 'villa' },
  { bg: '#2d1e3a', icon: '#c084fc', mat: 'holiday_village' },
  { bg: '#3a2a1a', icon: '#fb923c', mat: 'home_work' },
  { bg: '#3a1e2a', icon: '#f472b6', mat: 'maps_home_work' },
  { bg: '#1e3a3a', icon: '#34d399', mat: 'real_estate_agent' },
];

const fmtBRL = (v?: number | null) => {
  if (!v && v !== 0) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
};

const SortTh: React.FC<{
  label: string;
  sortKey: keyof Lote;
  requestSort: (k: keyof Lote) => void;
  sortConfig: { key: keyof Lote; direction: 'ascending' | 'descending' } | null;
  center?: boolean;
}> = ({ label, sortKey, requestSort, sortConfig, center }) => {
  const active = sortConfig?.key === sortKey;
  return (
    <th
      scope="col"
      onClick={() => requestSort(sortKey)}
      style={{
        padding: '14px 16px',
        textAlign: center ? 'center' : 'left',
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: active ? '#59dda9' : '#5a6a64',
        cursor: 'pointer',
        userSelect: 'none',
        whiteSpace: 'nowrap',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        transition: 'color 0.15s',
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        {label}
        <span
          className="material-symbols-outlined"
          style={{
            fontSize: '13px',
            color: active ? '#59dda9' : 'rgba(255,255,255,0.15)',
            transform: active && sortConfig?.direction === 'ascending' ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s',
          }}
        >
          {active ? 'arrow_downward' : 'unfold_more'}
        </span>
      </span>
    </th>
  );
};

const LotTable: React.FC<LotTableProps> = ({
  lotes,
  onEdit,
  onDelete,
  onViewDetails,
  requestSort,
  sortConfig,
  isReadOnly = false,
  pageSize = 15,
  onCorretorClick,
  onTransferToAquisicao,
}) => {
  const [page, setPage] = useState(1);
  const total = lotes.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageStart = (page - 1) * pageSize;
  const pageEnd = Math.min(pageStart + pageSize, total);
  const pageLotes = lotes.slice(pageStart, pageEnd);

  // Reset to page 1 when lotes change
  React.useEffect(() => { setPage(1); }, [lotes.length]);

  const getLogo = (lote: Lote): string | null => {
    if (typeof lote.fotoLote === 'string' && lote.fotoLote) return lote.fotoLote;
    if (Array.isArray((lote as any).fotos) && typeof (lote as any).fotos[0] === 'string') return (lote as any).fotos[0];
    if (typeof lote.logoEmpreendimento === 'string' && lote.logoEmpreendimento) return lote.logoEmpreendimento;
    return null;
  };

  const getM2 = (lote: Lote) => {
    if (lote.valorAVista && lote.metragem && lote.metragem > 0)
      return Math.round(lote.valorAVista / lote.metragem);
    return (lote as any).valorM2Sugerido || (lote as any).valorM2Mercado || 0;
  };

  const iconColor = (lote: Lote) => ICON_COLORS[Math.abs((lote.id?.charCodeAt(0) || 0) + (lote.id?.charCodeAt(1) || 0)) % ICON_COLORS.length];

  const pagesShown = () => {
    const pages: (number | '...')[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push('...');
      for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
      if (page < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  const colSpan = isReadOnly ? 9 : 10;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      <div style={{
        background: '#151720',
        borderRadius: '14px',
        border: '1px solid rgba(255,255,255,0.07)',
        overflow: 'hidden',
        boxShadow: '0 8px 32px rgba(0,0,0,0.45)',
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
            {/* HEAD */}
            <thead style={{ background: '#0e1018' }}>
              <tr>
                <SortTh label="Empreendimento"    sortKey="nomeEmpreendimento" requestSort={requestSort} sortConfig={sortConfig} />
                <SortTh label="Localização"       sortKey="cidade"             requestSort={requestSort} sortConfig={sortConfig} />
                <SortTh label="Metragem"          sortKey="metragem"           requestSort={requestSort} sortConfig={sortConfig} />
                <SortTh label="Valor m²"          sortKey="valorM2Sugerido"    requestSort={requestSort} sortConfig={sortConfig} />
                <SortTh label="Valor Total"       sortKey="valorAVista"        requestSort={requestSort} sortConfig={sortConfig} />
                <SortTh label="Parcelas"          sortKey="numeroParcelas"     requestSort={requestSort} sortConfig={sortConfig} center />
                <SortTh label="Entrada"           sortKey="valorEntrada"       requestSort={requestSort} sortConfig={sortConfig} />
                <SortTh label="Valor Parc."       sortKey="valorParcela"       requestSort={requestSort} sortConfig={sortConfig} />
                <SortTh label="Corretor"          sortKey="nomeCorretor"       requestSort={requestSort} sortConfig={sortConfig} />
                {!isReadOnly && (
                  <th scope="col" style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#5a6a64', borderBottom: '1px solid rgba(255,255,255,0.06)', whiteSpace: 'nowrap' }}>
                    Ações
                  </th>
                )}
              </tr>
            </thead>

            {/* BODY */}
            <tbody>
              {pageLotes.length > 0 ? pageLotes.map((lote, idx) => {
                const logo = getLogo(lote);
                const m2 = getM2(lote);
                const ic = iconColor(lote);
                const rowBg = idx % 2 === 0 ? '#151720' : '#131519';

                return (
                  <tr
                    key={lote.id}
                    className="dark-table-row"
                    style={{ background: rowBg, transition: 'background 0.15s', borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(89,221,169,0.05)')}
                    onMouseLeave={e => (e.currentTarget.style.background = rowBg)}
                  >
                    {/* Empreendimento */}
                    <td style={{ padding: '10px 12px', minWidth: '180px', maxWidth: '230px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {/* Thumbnail */}
                        <div style={{
                          width: '34px', height: '34px', borderRadius: '8px', flexShrink: 0, overflow: 'hidden',
                          background: ic.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          {logo ? (
                            <img src={logo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <span className="material-symbols-outlined" style={{ fontSize: '18px', color: ic.icon, fontVariationSettings: "'FILL' 1" }}>{ic.mat}</span>
                          )}
                        </div>
                        <div style={{ overflow: 'hidden' }}>
                          <button
                            onClick={() => onViewDetails(lote.id)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, textAlign: 'left', display: 'block' }}
                            title={`Ver detalhes de ${lote.nomeEmpreendimento}`}
                          >
                            <span style={{ fontSize: '13px', fontWeight: 700, color: '#e1e1ef', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '160px' }}>
                              {lote.nomeEmpreendimento || '—'}
                            </span>
                          </button>
                          {lote.nomeIncorporadora && (
                            <span style={{ fontSize: '11px', color: '#5a6a64', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '160px' }}>
                              {lote.nomeIncorporadora}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Localização */}
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: '12px', color: '#ffffff' }}>
                        {lote.cidade}{lote.estado ? `/${lote.estado}` : ''}
                      </span>
                    </td>

                    {/* Metragem */}
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: '12px', color: '#ffffff', fontFamily: 'monospace' }}>
                        {lote.metragem ? `${lote.metragem.toLocaleString('pt-BR')} m²` : '—'}
                      </span>
                    </td>

                    {/* Valor m² — two lines, green */}
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      {m2 > 0 ? (
                        <div>
                          <span style={{ fontSize: '10px', color: '#59dda9', display: 'block', fontFamily: 'monospace', fontWeight: 700 }}>R$</span>
                          <span style={{ fontSize: '13px', color: '#59dda9', fontFamily: 'monospace', fontWeight: 800 }}>
                            {new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(m2)}
                          </span>
                        </div>
                      ) : <span style={{ color: '#4b5563', fontSize: '12px' }}>—</span>}
                    </td>

                    {/* Valor Total */}
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: '12px', color: '#e1e1ef', fontFamily: 'monospace', fontWeight: 600 }}>
                        {fmtBRL(lote.valorAVista)}
                      </span>
                    </td>

                    {/* Parcelas */}
                    <td style={{ padding: '10px 12px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                      {lote.numeroParcelas ? (
                        <span style={{
                          background: 'rgba(89,221,169,0.08)',
                          color: '#59dda9',
                          border: '1px solid rgba(89,221,169,0.2)',
                          borderRadius: '6px',
                          padding: '2px 10px',
                          fontSize: '11px',
                          fontWeight: 800,
                          fontFamily: 'monospace',
                        }}>
                          {lote.numeroParcelas}x
                        </span>
                      ) : <span style={{ color: '#4b5563', fontSize: '12px' }}>—</span>}
                    </td>

                    {/* Entrada */}
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: '12px', color: '#ffffff', fontFamily: 'monospace' }}>
                        {fmtBRL(lote.valorEntrada)}
                      </span>
                    </td>

                    {/* Valor Parcela */}
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: '12px', color: '#59dda9', fontFamily: 'monospace', fontWeight: 600 }}>
                        {fmtBRL(lote.valorParcela)}
                      </span>
                    </td>

                    {/* Corretor */}
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap', maxWidth: '160px' }}>
                      {lote.nomeCorretor ? (
                        <button
                          onClick={() => onCorretorClick && onCorretorClick(lote.nomeCorretor!)}
                          style={{
                            background: 'none', border: 'none', padding: 0, margin: 0,
                            fontSize: '12px', color: '#ffffff', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            cursor: onCorretorClick ? 'pointer' : 'default',
                            textAlign: 'left',
                            textDecoration: 'none'
                          }}
                          title={onCorretorClick ? `Ver perfil de ${lote.nomeCorretor}` : ''}
                        >
                          {lote.nomeCorretor}
                        </button>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#ffffff', display: 'block' }}>—</span>
                      )}
                    </td>

                    {/* Ações — icon-only, no backgrounds */}
                    {!isReadOnly && (
                      <td style={{ padding: '10px 12px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px' }}>
                          {onTransferToAquisicao && lote.status !== 'Aquisição' && (
                            <button
                              onClick={() => onTransferToAquisicao(lote.id)}
                              title="Transferir para Aquisição"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: '#5a6a64', transition: 'color 0.15s', display: 'flex', alignItems: 'center' }}
                              onMouseEnter={e => (e.currentTarget.style.color = '#59dda9')}
                              onMouseLeave={e => (e.currentTarget.style.color = '#5a6a64')}
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: '19px' }}>storefront</span>
                            </button>
                          )}
                          <button
                            onClick={() => onViewDetails(lote.id)}
                            title="Ver detalhes"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: '#5a6a64', transition: 'color 0.15s', display: 'flex', alignItems: 'center' }}
                            onMouseEnter={e => (e.currentTarget.style.color = '#59dda9')}
                            onMouseLeave={e => (e.currentTarget.style.color = '#5a6a64')}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '19px' }}>visibility</span>
                          </button>
                          <button
                            onClick={() => onEdit(lote.id)}
                            title="Editar"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: '#5a6a64', transition: 'color 0.15s', display: 'flex', alignItems: 'center' }}
                            onMouseEnter={e => (e.currentTarget.style.color = '#fbbf24')}
                            onMouseLeave={e => (e.currentTarget.style.color = '#5a6a64')}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '19px' }}>edit</span>
                          </button>
                          <button
                            onClick={() => onDelete(lote.id)}
                            title="Excluir"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: '#5a6a64', transition: 'color 0.15s', display: 'flex', alignItems: 'center' }}
                            onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
                            onMouseLeave={e => (e.currentTarget.style.color = '#5a6a64')}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '19px' }}>delete</span>
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={colSpan} style={{ padding: '56px 24px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '44px', color: '#2a3040' }}>search_off</span>
                      <p style={{ fontSize: '14px', color: '#5a6a64', margin: 0, fontWeight: 600 }}>Nenhum lote encontrado</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer / Pagination */}
        {total > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 20px',
            borderTop: '1px solid rgba(255,255,255,0.05)',
            flexWrap: 'wrap',
            gap: '10px',
          }}>
            <span style={{ fontSize: '12px', color: '#5a6a64' }}>
              Mostrando <strong style={{ color: '#9ca3af' }}>{pageStart + 1}–{pageEnd}</strong> de <strong style={{ color: '#9ca3af' }}>{total}</strong> empreendimentos
            </span>

            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {/* Prev */}
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{
                    width: '30px', height: '30px', borderRadius: '7px', border: '1px solid rgba(255,255,255,0.08)',
                    background: 'rgba(255,255,255,0.04)', color: page === 1 ? '#2a3040' : '#9ca3af',
                    cursor: page === 1 ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.15s',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>chevron_left</span>
                </button>

                {pagesShown().map((p, i) =>
                  p === '...' ? (
                    <span key={`dots-${i}`} style={{ fontSize: '12px', color: '#4b5563', padding: '0 4px' }}>…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p as number)}
                      style={{
                        width: '30px', height: '30px', borderRadius: '7px',
                        border: `1px solid ${page === p ? '#59dda9' : 'rgba(255,255,255,0.08)'}`,
                        background: page === p ? '#59dda9' : 'rgba(255,255,255,0.04)',
                        color: page === p ? '#0e1018' : '#9ca3af',
                        cursor: 'pointer',
                        fontSize: '12px', fontWeight: page === p ? 800 : 500,
                        transition: 'all 0.15s',
                      }}
                    >
                      {p}
                    </button>
                  )
                )}

                {/* Next */}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  style={{
                    width: '30px', height: '30px', borderRadius: '7px', border: '1px solid rgba(255,255,255,0.08)',
                    background: 'rgba(255,255,255,0.04)', color: page === totalPages ? '#2a3040' : '#9ca3af',
                    cursor: page === totalPages ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.15s',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>chevron_right</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default LotTable;