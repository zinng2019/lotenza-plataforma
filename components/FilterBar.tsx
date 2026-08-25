
import React, { useState } from 'react';
import { Lote, StatusInfraestrutura, TipoDocumento } from '../types';
import { SearchIcon } from './ui/Icons';

interface FilterBarProps {
  filters: any;
  setFilters: (filters: any) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  lotes: Lote[];
}

const FilterBar: React.FC<FilterBarProps> = ({ filters, setFilters, searchTerm, setSearchTerm, lotes }) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const uniqueCities = Array.from(new Set((lotes || []).map(l => l.cidade || ''))).filter(Boolean).sort() as string[];

  return (
    <div style={{ padding: '16px', background: '#151720', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.07)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
      <div className="flex flex-col lg:flex-row lg:items-end lg:gap-3 space-y-4 lg:space-y-0">
        {/* Search */}
        <div className="flex-grow">
          <label htmlFor="search" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e1e1ef', marginBottom: '6px' }}>Busca Livre</label>
          <div className="mt-1 relative text-white">
            {!isSearchOpen && !searchTerm ? (
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                style={{ width: '100%', textAlign: 'left', padding: '8px 12px', background: '#1d1f29', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#9ca3af', display: 'flex', alignItems: 'center' }}
              >
                <SearchIcon />
                <span className="ml-2">Buscar por qualquer campo...</span>
              </button>
            ) : (
              <input
                type="text"
                id="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onBlur={() => { if (!searchTerm) setIsSearchOpen(false); }}
                placeholder="Buscar por qualquer campo..."
                style={{ display: 'block', width: '100%', padding: '8px 12px', background: '#1d1f29', color: '#ffffff', border: '1px solid rgba(89,221,169,0.3)', borderRadius: '6px', outline: 'none' }}
                autoFocus
              />
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex-shrink-0 lg:w-40">
          <label htmlFor="cidade" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e1e1ef', marginBottom: '6px' }}>Cidade</label>
          <select id="cidade" name="cidade" value={filters.cidade} onChange={handleFilterChange} style={{ display: 'block', width: '100%', padding: '8px 12px', background: '#1d1f29', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', outline: 'none' }}>
            <option value="">Todas</option>
            {uniqueCities.map(city => <option key={city} value={city}>{city}</option>)}
          </select>
        </div>
        <div className="flex-shrink-0 lg:w-44">
          <label htmlFor="infraestrutura" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e1e1ef', marginBottom: '6px' }}>Infraestrutura</label>
          <select id="infraestrutura" name="infraestrutura" value={filters.infraestrutura} onChange={handleFilterChange} style={{ display: 'block', width: '100%', padding: '8px 12px', background: '#1d1f29', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', outline: 'none' }}>
            <option value="">Todos</option>
            {Object.values(StatusInfraestrutura).map(status => <option key={status} value={status}>{status}</option>)}
          </select>
        </div>
        <div className="flex-shrink-0 lg:w-44">
          <label htmlFor="loteEstrategico" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e1e1ef', marginBottom: '6px' }}>Lote Estratégico</label>
          <select id="loteEstrategico" name="loteEstrategico" value={filters.loteEstrategico} onChange={handleFilterChange} style={{ display: 'block', width: '100%', padding: '8px 12px', background: '#1d1f29', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', outline: 'none' }}>
            <option value="">Todos</option>
            <option value="true">Sim</option>
            <option value="false">Não</option>
          </select>
        </div>
        <div className="flex-shrink-0 lg:w-52">
          <label htmlFor="tipoDocumento" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e1e1ef', marginBottom: '6px' }}>Documentação</label>
          <select id="tipoDocumento" name="tipoDocumento" value={filters.tipoDocumento} onChange={handleFilterChange} style={{ display: 'block', width: '100%', padding: '8px 12px', background: '#1d1f29', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', outline: 'none' }}>
            <option value="">Todos</option>
            {Object.values(TipoDocumento).map(doc => <option key={doc} value={doc}>{doc}</option>)}
          </select>
        </div>
        <div className="flex-shrink-0 lg:w-32">
            <label htmlFor="valorMin" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e1e1ef', marginBottom: '6px' }}>Valor Mínimo</label>
            <input type="number" id="valorMin" name="valorMin" value={filters.valorMin} onChange={handleFilterChange} placeholder="Ex: 100000" style={{ display: 'block', width: '100%', padding: '8px 12px', background: '#1d1f29', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', outline: 'none' }} />
        </div>
        <div className="flex-shrink-0 lg:w-32">
            <label htmlFor="valorMax" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e1e1ef', marginBottom: '6px' }}>Valor Máximo</label>
            <input type="number" id="valorMax" name="valorMax" value={filters.valorMax} onChange={handleFilterChange} placeholder="Ex: 500000" style={{ display: 'block', width: '100%', padding: '8px 12px', background: '#1d1f29', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', outline: 'none' }} />
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
