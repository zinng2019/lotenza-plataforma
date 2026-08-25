import React, { useState } from 'react';

interface Props {
    onClose: () => void;
    onExport: (filter: string, format: 'CSV' | 'PDF') => void;
}

export const ExportModal: React.FC<Props> = ({ onClose, onExport }) => {
    const [selectedFilter, setSelectedFilter] = useState('MES');
    const [selectedFormat, setSelectedFormat] = useState<'CSV' | 'PDF'>('CSV');

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>

            {/* Modal Content */}
            <div className="relative bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md border border-slate-700 z-10 overflow-hidden" style={{ background: '#151720', borderColor: 'rgba(255,255,255,0.08)' }}>
                <div className="flex justify-between items-center p-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)', background: '#0e1018' }}>
                    <h3 className="text-lg font-bold text-white">Exportar Relatório</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors" style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '18px' }}>
                        ✕
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">O que você deseja exportar?</label>
                        <select
                            value={selectedFilter}
                            onChange={(e) => setSelectedFilter(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-emerald-500"
                            style={{ background: '#1d1f29', color: '#ffffff', borderColor: 'rgba(255,255,255,0.1)' }}
                        >
                            <option value="MES">Movimentações do Mês</option>
                            <option value="TODAS">Todas as Movimentações</option>
                            <option value="PAGAS">Lotes Pagos</option>
                            <option value="A_VENCER">Lotes a Vencer</option>
                            <option value="CUSTOS">Custos Gerais</option>
                            <option value="CUSTOS_FUTUROS">Custos Planejados</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">Formato do Arquivo</label>
                        <div className="flex gap-4">
                            <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                                <input
                                    type="radio"
                                    name="format"
                                    value="CSV"
                                    checked={selectedFormat === 'CSV'}
                                    onChange={() => setSelectedFormat('CSV')}
                                    className="text-emerald-500 focus:ring-emerald-500 bg-slate-900 border-slate-700"
                                />
                                <span className="font-medium text-sm">CSV (Excel)</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                                <input
                                    type="radio"
                                    name="format"
                                    value="PDF"
                                    checked={selectedFormat === 'PDF'}
                                    onChange={() => setSelectedFormat('PDF')}
                                    className="text-emerald-500 focus:ring-emerald-500 bg-slate-900 border-slate-700"
                                />
                                <span className="font-medium text-sm">PDF (Documento)</span>
                            </label>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)', marginTop: '24px' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-md text-white hover:bg-slate-700 transition-colors cursor-pointer"
                            style={{ background: 'transparent', border: 'none' }}
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                onExport(selectedFilter, selectedFormat);
                                onClose();
                            }}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-md font-bold transition-colors cursor-pointer"
                            style={{ background: '#10b981', border: 'none' }}
                        >
                            Exportar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
