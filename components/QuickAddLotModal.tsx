import React, { useState, useEffect } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline'; // Direct import since Icons.tsx might miss it
import { Lote, TipoDocumento, StatusInfraestrutura, Topografia } from '../types';

interface QuickAddLotModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (lotData: Partial<Lote>) => void;
    onLinkEmpreendimento?: (empreendimentoNome: string) => void;
    incorporadoraNome: string;
    existingEmpreendimentos: string[];
}

const QuickAddLotModal: React.FC<QuickAddLotModalProps> = ({ isOpen, onClose, onSave, onLinkEmpreendimento, incorporadoraNome, existingEmpreendimentos }) => {
    const [nomeEmpreendimento, setNomeEmpreendimento] = useState(existingEmpreendimentos[0] || '');
    const [isNewEmpreendimento, setIsNewEmpreendimento] = useState(false);
    const [numero, setNumero] = useState('');
    const [quadra, setQuadra] = useState('');
    const [metragem, setMetragem] = useState('');
    const [valorAVista, setValorAVista] = useState('');
    const [valorParcelado, setValorParcelado] = useState('');
    const [isAcquisition, setIsAcquisition] = useState(false);
    const [finalidade, setFinalidade] = useState('');
    const [videoFiles, setVideoFiles] = useState<(File | string)[]>([]);
    const [fotos, setFotos] = useState<(File | string)[]>([]);

    // Reset form when opening
    useEffect(() => {
        if (isOpen) {
            if (existingEmpreendimentos.length > 0) {
                setNomeEmpreendimento(existingEmpreendimentos[0]);
                setIsNewEmpreendimento(false);
            } else {
                setNomeEmpreendimento('');
                setIsNewEmpreendimento(true);
            }
            setNumero('');
            setQuadra('');
            setMetragem('');
            setValorAVista('');
            setValorParcelado('');
            setIsAcquisition(false);
            setFinalidade('');
            setVideoFiles([]);
            setFotos([]);
        }
    }, [isOpen, existingEmpreendimentos]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        // If we are selecting an existing empreendimento, just link it
        if (!isNewEmpreendimento && existingEmpreendimentos.length > 0 && nomeEmpreendimento) {
            if (onLinkEmpreendimento) {
                onLinkEmpreendimento(nomeEmpreendimento);
                onClose();
                return;
            }
        }

        const newLot: Partial<Lote> = {
            nomeIncorporadora: incorporadoraNome,
            nomeEmpreendimento,
            numero,
            quadra,
            metragem: Number(metragem),
            valorAVista: Number(valorAVista),
            valorParcelado: Number(valorParcelado),
            // Default values for required fields to avoid errors in list view
            cidade: 'A definir',
            estado: 'UF',
            bairro: 'A definir',
            statusInfraestrutura: StatusInfraestrutura.NaoIniciada,
            topografia: Topografia.Plano,
            tipoDocumento: TipoDocumento.ContratoCompraVenda,
            loteEstrategico: false,
            conjuntoLotes: false,
            descontoMultiplosLotes: false,
            matriculaIndividual: false,
            levantamentoTopografico: false,
            linkGoogleMaps: '',
            status: isAcquisition ? 'Aquisição' : 'pendente',
            finalidade,
            videoFiles,
            fotos
        };
        onSave(newLot);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>

            {/* Modal Content */}
            <div className="relative bg-slate-800 rounded-lg shadow-xl w-full max-w-md border border-slate-700 z-10">
                <div className="flex justify-between items-center p-4 border-b border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-100">Adicionar Lote Rápido</h3>
                    <button onClick={onClose} className="text-white hover:text-slate-200">
                        <XMarkIcon className="w-6 h-6" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">

                    {/* Incorporadora (Read-only) */}
                    <div>
                        <label className="block text-sm font-medium text-white mb-1">Incorporadora</label>
                        <input
                            type="text"
                            value={incorporadoraNome}
                            disabled
                            className="w-full bg-slate-700/50 border border-slate-600 rounded-md px-3 py-2 text-white cursor-not-allowed"
                        />
                    </div>

                    {/* Empreendimento Selection */}
                    <div>
                        <label className="block text-sm font-medium text-white mb-1">Empreendimento</label>
                        {!isNewEmpreendimento && existingEmpreendimentos.length > 0 ? (
                            <div className="flex gap-2">
                                <select
                                    value={nomeEmpreendimento}
                                    onChange={(e) => setNomeEmpreendimento(e.target.value)}
                                    className="flex-1 bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                >
                                    {(existingEmpreendimentos || []).map(emp => (
                                        <option key={emp} value={emp}>{emp}</option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={() => { setIsNewEmpreendimento(true); setNomeEmpreendimento(''); }}
                                    className="text-xs text-emerald-400 hover:text-emerald-300 whitespace-nowrap"
                                >
                                    Novo?
                                </button>
                            </div>
                        ) : (
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={nomeEmpreendimento}
                                    onChange={(e) => setNomeEmpreendimento(e.target.value)}
                                    placeholder="Nome do Empreendimento"
                                    className="flex-1 bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                    required
                                />
                                {existingEmpreendimentos.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => { setIsNewEmpreendimento(false); setNomeEmpreendimento(existingEmpreendimentos[0]); }}
                                        className="text-xs text-emerald-400 hover:text-emerald-300 whitespace-nowrap"
                                    >
                                        Lista
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Only show these fields if creating a new lote/empreendimento */}
                    {isNewEmpreendimento && (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                {/* Lote Nº */}
                                <div>
                                    <label className="block text-sm font-medium text-white mb-1">Lote Nº</label>
                                    <input
                                        type="text"
                                        value={numero}
                                        onChange={(e) => setNumero(e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                        required
                                    />
                                </div>

                                {/* Quadra */}
                                <div>
                                    <label className="block text-sm font-medium text-white mb-1">Quadra</label>
                                    <input
                                        type="text"
                                        value={quadra}
                                        onChange={(e) => setQuadra(e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                    />
                                </div>

                                {/* Metragem */}
                                <div>
                                    <label className="block text-sm font-medium text-white mb-1">Metragem (m²)</label>
                                    <input
                                        type="number"
                                        value={metragem}
                                        onChange={(e) => setMetragem(e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                        required
                                    />
                                </div>

                                {/* Finalidade */}
                                <div>
                                    <label className="block text-sm font-medium text-white mb-1">Finalidade</label>
                                    <select
                                        value={finalidade}
                                        onChange={(e) => setFinalidade(e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                    >
                                        <option value="">Selecione...</option>
                                        <option value="Residência">Residência</option>
                                        <option value="Casa Litoral">Casa Litoral</option>
                                        <option value="Chalé">Chalé</option>
                                        <option value="Chácara">Chácara</option>
                                        <option value="Comercial">Comercial</option>
                                        <option value="Industrial">Industrial</option>
                                        <option value="Vertical">Vertical</option>
                                        <option value="Multifamiliar">Multifamiliar</option>
                                        <option value="Resort">Resort</option>
                                        <option value="Condomínio Industrial">Condomínio Industrial</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                {/* Valor à Vista */}
                                <div>
                                    <label className="block text-sm font-medium text-white mb-1">Valor à Vista</label>
                                    <input
                                        type="number"
                                        value={valorAVista}
                                        onChange={(e) => setValorAVista(e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                    />
                                </div>

                                {/* Valor Parcelado */}
                                <div>
                                    <label className="block text-sm font-medium text-white mb-1">Valor Parcelado</label>
                                    <input
                                        type="number"
                                        value={valorParcelado}
                                        onChange={(e) => setValorParcelado(e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                    />
                                </div>
                            </div>

                            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <input
                                        id="modal-isAcquisition"
                                        name="isAcquisition"
                                        type="checkbox"
                                        checked={isAcquisition}
                                        onChange={(e) => setIsAcquisition(e.target.checked)}
                                        className="h-5 w-5 text-emerald-600 bg-slate-900 border-slate-600 rounded focus:ring-emerald-500"
                                    />
                                    <label htmlFor="modal-isAcquisition" className="text-emerald-400 font-bold text-sm">
                                        Assinalar como Aquisição (Ir direto para Pipeline)
                                    </label>
                                </div>
                            </div>

                            {/* Photos Upload */}
                            <div className="border-t border-slate-700 pt-4">
                                <label className="block text-sm font-medium text-white mb-2">Inserir Fotos (Múltiplas)</label>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={(e) => {
                                        const files = Array.from(e.target.files || []);
                                        setFotos(prev => [...prev, ...files]);
                                    }}
                                    className="w-full text-white text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 transition-colors"
                                />
                                {fotos.length > 0 && (
                                    <div className="mt-2 grid grid-cols-5 gap-2">
                                        {(fotos || []).map((f, i) => (
                                            <div key={i} className="relative aspect-square rounded overflow-hidden border border-slate-700">
                                                <img 
                                                    src={typeof f === 'string' ? f : URL.createObjectURL(f)} 
                                                    alt={`Foto ${i + 1}`} 
                                                    className="w-full h-full object-cover"
                                                />
                                                <button 
                                                    type="button"
                                                    onClick={() => {
                                                        const newFiles = [...fotos];
                                                        newFiles.splice(i, 1);
                                                        setFotos(newFiles);
                                                    }}
                                                    className="absolute top-0 right-0 w-4 h-4 bg-red-600 text-white rounded-bl flex items-center justify-center text-[8px] hover:bg-red-700"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Videos Upload */}
                            <div className="border-t border-slate-700 pt-4">
                                <label className="block text-sm font-medium text-white mb-2">Inserir Vídeos (Arquivos)</label>
                                <input
                                    type="file"
                                    multiple
                                    accept="video/*"
                                    onChange={(e) => {
                                        const files = Array.from(e.target.files || []);
                                        setVideoFiles(prev => [...prev, ...files]);
                                    }}
                                    className="w-full text-white text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 transition-colors"
                                />
                                {videoFiles.length > 0 && (
                                    <div className="mt-2 space-y-2">
                                        {videoFiles.map((f, i) => (
                                            <div key={i} className="flex justify-between items-center text-sm text-slate-300 bg-slate-900 p-2 rounded border border-slate-700">
                                                <span className="truncate flex-1">{typeof f === 'string' ? 'Vídeo Carregado' : f.name}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const newFiles = [...videoFiles];
                                                        newFiles.splice(i, 1);
                                                        setVideoFiles(newFiles);
                                                    }}
                                                    className="text-red-400 hover:text-red-300 ml-4"
                                                >
                                                    Remover
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-700 mt-6">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-md text-white hover:bg-slate-700 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-md font-medium transition-colors"
                        >
                            {!isNewEmpreendimento && existingEmpreendimentos.length > 0 ? 'Vincular Empreendimento' : 'Salvar Lote'}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
};

export default QuickAddLotModal;
