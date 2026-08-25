import React, { useState, useMemo } from 'react';
import { Lote } from '../types';
import { SearchIcon } from './ui/Icons';

interface IncorporadoraFinderModalProps {
    isOpen: boolean;
    onClose: () => void;
    lotes: Lote[];
    onSelect: (incorporadoraData: Partial<Lote>, empreendimentoNome: string) => void;
}

interface IncorporadoraInfo {
    nome: string;
    estado: string;
    empreendimentos: string[];
    sampleLote: Lote;
}

const IncorporadoraFinderModal: React.FC<IncorporadoraFinderModalProps> = ({ isOpen, onClose, lotes, onSelect }) => {
    const [selectedState, setSelectedState] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIncorporadora, setSelectedIncorporadora] = useState<IncorporadoraInfo | null>(null);
    const [selectedEmpreendimento, setSelectedEmpreendimento] = useState<string>('');

    // Extract unique incorporadoras with their info
    const incorporadoras = useMemo(() => {
        const map = new Map<string, IncorporadoraInfo>();

        (lotes || []).forEach(lote => {
            if (!map.has(lote.nomeIncorporadora)) {
                map.set(lote.nomeIncorporadora, {
                    nome: lote.nomeIncorporadora,
                    estado: lote.estado,
                    empreendimentos: [lote.nomeEmpreendimento],
                    sampleLote: lote
                });
            } else {
                const info = map.get(lote.nomeIncorporadora)!;
                if (!info.empreendimentos.includes(lote.nomeEmpreendimento)) {
                    info.empreendimentos.push(lote.nomeEmpreendimento);
                }
            }
        });

        return Array.from(map.values()).sort((a, b) => a.nome.localeCompare(b.nome));
    }, [lotes]);

    // Extract unique states
    const states = useMemo(() => {
        const uniqueStates = new Set((lotes || []).map(l => l.estado));
        return Array.from(uniqueStates).sort();
    }, [lotes]);

    // Filter incorporadoras
    const filteredIncorporadoras = useMemo(() => {
        return (incorporadoras || []).filter(inc => {
            const matchesState = !selectedState || inc.estado === selectedState;
            const matchesSearch = !searchTerm || inc.nome.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesState && matchesSearch;
        });
    }, [incorporadoras, selectedState, searchTerm]);

    const handleSelectIncorporadora = (inc: IncorporadoraInfo) => {
        setSelectedIncorporadora(inc);
        if (inc.empreendimentos.length === 1) {
            setSelectedEmpreendimento(inc.empreendimentos[0]);
        } else {
            setSelectedEmpreendimento('');
        }
    };

    const handleConfirm = () => {
        if (!selectedIncorporadora || !selectedEmpreendimento) return;

        // Find a sample lote from the selected empreendimento
        const sampleLote = lotes.find(
            l => l.nomeIncorporadora === selectedIncorporadora.nome &&
                l.nomeEmpreendimento === selectedEmpreendimento
        );

        if (sampleLote) {
            const incorporadoraData: Partial<Lote> = {
                nomeIncorporadora: sampleLote.nomeIncorporadora,
                enderecoIncorporadora: sampleLote.enderecoIncorporadora,
                cnpjIncorporadora: sampleLote.cnpjIncorporadora,
                emailIncorporadora: sampleLote.emailIncorporadora,
                siteIncorporadora: sampleLote.siteIncorporadora,
                whatsappIncorporadora: sampleLote.whatsappIncorporadora,
                nomeEmpreendimento: sampleLote.nomeEmpreendimento,
                enderecoEmpreendimento: sampleLote.enderecoEmpreendimento,
                bairro: sampleLote.bairro,
                cidade: sampleLote.cidade,
                estado: sampleLote.estado,
                siteEmpreendimento: sampleLote.siteEmpreendimento,
                emailEmpreendimento: sampleLote.emailEmpreendimento,
                linkGoogleMaps: sampleLote.linkGoogleMaps,
            };

            onSelect(incorporadoraData, selectedEmpreendimento);
            handleClose();
        }
    };

    const handleClose = () => {
        setSelectedState('');
        setSearchTerm('');
        setSelectedIncorporadora(null);
        setSelectedEmpreendimento('');
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center" onClick={handleClose}>
            <div className="bg-slate-800 rounded-lg shadow-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto transform transition-all border border-slate-700" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-slate-100">Encontre a Incorporadora</h2>
                    <button onClick={handleClose} className="text-white hover:text-slate-200 transition-colors text-2xl">
                        ✕
                    </button>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {/* State Filter */}
                    <div>
                        <label className="block text-sm font-medium text-white mb-2">Filtrar por Estado</label>
                        <select
                            value={selectedState}
                            onChange={(e) => setSelectedState(e.target.value)}
                            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                            <option value="">Todos os Estados</option>
                            {(states || []).map(state => (
                                <option key={state} value={state}>{state}</option>
                            ))}
                        </select>
                    </div>

                    {/* Search */}
                    <div>
                        <label className="block text-sm font-medium text-white mb-2">Buscar Incorporadora</label>
                        <div className="relative">
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Digite o nome..."
                                className="w-full px-4 py-2 pl-10 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                            <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white">
                                <SearchIcon />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Incorporadoras List */}
                <div className="mb-6">
                    <h3 className="text-lg font-semibold text-slate-200 mb-3">
                        Incorporadoras Disponíveis ({filteredIncorporadoras.length})
                    </h3>
                    <div className="grid grid-cols-1 gap-3 max-h-64 overflow-y-auto">
                        {(filteredIncorporadoras || []).map(inc => (
                            <button
                                key={inc.nome}
                                onClick={() => handleSelectIncorporadora(inc)}
                                className={`p-4 border rounded-lg text-left transition-all ${selectedIncorporadora?.nome === inc.nome
                                    ? 'border-green-500 bg-green-900/30'
                                    : 'border-slate-600 bg-slate-700/50 hover:bg-slate-700'
                                    }`}
                            >
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h4 className="font-semibold text-slate-100">{inc.nome}</h4>
                                        <p className="text-sm text-white mt-1">{inc.estado}</p>
                                    </div>
                                    <span className="text-xs bg-emerald-600 text-white px-2 py-1 rounded">
                                        {inc.empreendimentos.length} empreendimento{inc.empreendimentos.length > 1 ? 's' : ''}
                                    </span>
                                </div>
                            </button>
                        ))}
                        {filteredIncorporadoras.length === 0 && (
                            <div className="text-center py-8 text-white">
                                Nenhuma incorporadora encontrada com os filtros selecionados.
                            </div>
                        )}
                    </div>
                </div>

                {/* Empreendimento Selection */}
                {selectedIncorporadora && selectedIncorporadora.empreendimentos.length > 1 && (
                    <div className="mb-6">
                        <h3 className="text-lg font-semibold text-slate-200 mb-3">Selecione o Empreendimento</h3>
                        <div className="grid grid-cols-1 gap-2">
                            {(selectedIncorporadora.empreendimentos || []).map(emp => (
                                <button
                                    key={emp}
                                    onClick={() => setSelectedEmpreendimento(emp)}
                                    className={`p-3 border rounded-lg text-left transition-all ${selectedEmpreendimento === emp
                                        ? 'border-green-500 bg-green-900/30'
                                        : 'border-slate-600 bg-slate-700/50 hover:bg-slate-700'
                                        }`}
                                >
                                    <span className="text-slate-100">{emp}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-700">
                    <button
                        onClick={handleClose}
                        className="px-6 py-2 bg-slate-700 text-slate-200 rounded-lg hover:bg-slate-600 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={!selectedIncorporadora || !selectedEmpreendimento}
                        className={`px-6 py-2 rounded-lg transition-colors ${selectedIncorporadora && selectedEmpreendimento
                            ? 'bg-green-600 text-white hover:bg-green-700'
                            : 'bg-slate-600 text-white cursor-not-allowed'
                            }`}
                    >
                        Continuar
                    </button>
                </div>
            </div>
        </div>
    );
};

export default IncorporadoraFinderModal;
