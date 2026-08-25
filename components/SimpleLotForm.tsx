import React, { useState, useEffect } from 'react';
import { Lote, StatusInfraestrutura, Topografia, TipoDocumento } from '../types';
import CurrencyInput from './CurrencyInput';

interface SimpleLotFormProps {
    onSave: (lote: Partial<Lote>, isEditing: boolean) => void;
    onCancel: () => void;
    existingLote?: Lote;
}

const SimpleLotForm: React.FC<SimpleLotFormProps> = ({ onSave, onCancel, existingLote }) => {
    const [lote, setLote] = useState<Partial<Lote>>(existingLote || {
        tipoAtivo: 'Lote',
        tipoProprietario: 'Incorporadora',
        status: 'pendente'
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
            const { checked } = e.target as HTMLInputElement;
            setLote(prev => ({ ...prev, [name]: checked }));
        } else {
            setLote(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) || 0 : value }));
        }
    };

    const handleCurrencyChange = (name: string, value: number) => {
        setLote(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const isEditing = !!existingLote?.id;
        onSave(lote, isEditing);
    };

    const fieldClasses = "mt-1 block w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm";
    const labelClasses = "block text-sm font-medium text-white mb-1";

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
            <div className="max-w-4xl mx-auto">
                <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700 shadow-2xl p-8">
                    <h2 className="text-3xl font-bold text-white mb-6">
                        {existingLote?.id ? 'Editar' : 'Adicionar'} {lote.tipoAtivo || 'Lote'}
                    </h2>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Informações Básicas */}
                        <div className="bg-slate-700/30 rounded-lg p-6 border border-slate-600">
                            <h3 className="text-xl font-bold text-white mb-4">Informações Básicas</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClasses}>Nome/Identificação<span className="text-red-500">*</span></label>
                                    <input
                                        name="nomeEmpreendimento"
                                        type="text"
                                        value={lote.nomeEmpreendimento || ''}
                                        onChange={handleChange}
                                        required
                                        className={fieldClasses}
                                        placeholder="Ex: Gleba Rural 107ha"
                                    />
                                </div>

                                <div>
                                    <label className={labelClasses}>Tipo de Ativo<span className="text-red-500">*</span></label>
                                    <select
                                        name="tipoAtivo"
                                        value={lote.tipoAtivo || 'Lote'}
                                        onChange={handleChange}
                                        required
                                        className={fieldClasses}
                                    >
                                        <option value="Lote">Lote</option>
                                        <option value="Terreno">Terreno</option>
                                    </select>
                                </div>

                                <div>
                                    <label className={labelClasses}>Bairro<span className="text-red-500">*</span></label>
                                    <input
                                        name="bairro"
                                        type="text"
                                        value={lote.bairro || ''}
                                        onChange={handleChange}
                                        required
                                        className={fieldClasses}
                                    />
                                </div>

                                <div>
                                    <label className={labelClasses}>Cidade<span className="text-red-500">*</span></label>
                                    <input
                                        name="cidade"
                                        type="text"
                                        value={lote.cidade || ''}
                                        onChange={handleChange}
                                        required
                                        className={fieldClasses}
                                    />
                                </div>

                                <div>
                                    <label className={labelClasses}>Estado (UF)<span className="text-red-500">*</span></label>
                                    <input
                                        name="estado"
                                        type="text"
                                        value={lote.estado || ''}
                                        onChange={handleChange}
                                        required
                                        maxLength={2}
                                        className={fieldClasses}
                                        placeholder="Ex: RN"
                                    />
                                </div>

                                <div>
                                    <label className={labelClasses}>Unidade de Área</label>
                                    <select
                                        name="unidadeArea"
                                        value={lote.unidadeArea || 'm²'}
                                        onChange={handleChange}
                                        className={fieldClasses}
                                    >
                                        <option value="m²">m² (metros quadrados)</option>
                                        <option value="ha">ha (hectares)</option>
                                    </select>
                                </div>

                                <div>
                                    <label className={labelClasses}>
                                        Metragem {lote.unidadeArea === 'ha' ? '(hectares)' : '(m²)'}
                                    </label>
                                    <input
                                        name="metragem"
                                        type="number"
                                        step="0.01"
                                        value={lote.metragem || ''}
                                        onChange={handleChange}
                                        className={fieldClasses}
                                        placeholder={lote.unidadeArea === 'ha' ? 'Ex: 107' : 'Ex: 1070000'}
                                    />
                                </div>

                                <div>
                                    <label className={labelClasses}>Quadra</label>
                                    <input
                                        name="quadra"
                                        type="text"
                                        value={lote.quadra || ''}
                                        onChange={handleChange}
                                        className={fieldClasses}
                                        placeholder="Ex: A"
                                    />
                                </div>

                                <div>
                                    <label className={labelClasses}>Lote Nº</label>
                                    <input
                                        name="numero"
                                        type="text"
                                        value={lote.numero || ''}
                                        onChange={handleChange}
                                        className={fieldClasses}
                                        placeholder="Ex: 15"
                                    />
                                </div>

                                <div>
                                    <label className={labelClasses}>Finalidade (Principais da Incorporação)</label>
                                    <select
                                        name="finalidade"
                                        value={lote.finalidade || ''}
                                        onChange={handleChange}
                                        className={fieldClasses}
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

                                <div className="md:col-span-2">
                                    <label className={labelClasses}>Inserir Vídeos (Upload de Arquivos)</label>
                                    <input
                                        type="file"
                                        multiple
                                        accept="video/*"
                                        onChange={(e) => {
                                            const files = Array.from(e.target.files || []);
                                            setLote(prev => ({ ...prev, videoFiles: [...(prev.videoFiles || []), ...files] }));
                                        }}
                                        className="w-full text-white text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 transition-colors"
                                    />
                                    {lote.videoFiles && lote.videoFiles.length > 0 && (
                                        <div className="mt-2 flex flex-wrap gap-2">
                                            {(lote.videoFiles || []).map((v, i) => (
                                                <div key={i} className="px-2 py-1 bg-slate-700 rounded text-xs text-white flex items-center gap-2">
                                                    <span>Vídeo {i + 1}</span>
                                                    <button 
                                                        type="button"
                                                        onClick={() => {
                                                            const newFiles = [...(lote.videoFiles || [])];
                                                            newFiles.splice(i, 1);
                                                            setLote(prev => ({ ...prev, videoFiles: newFiles }));
                                                        }}
                                                        className="text-red-400 hover:text-red-300"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="md:col-span-2">
                                    <label className={labelClasses}>Inserir Fotos (Múltiplas)</label>
                                    <input
                                        type="file"
                                        multiple
                                        accept="image/*"
                                        onChange={(e) => {
                                            const files = Array.from(e.target.files || []);
                                            setLote(prev => ({ ...prev, fotos: [...(prev.fotos || []), ...files] }));
                                        }}
                                        className="w-full text-white text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 transition-colors"
                                    />
                                    {lote.fotos && lote.fotos.length > 0 && (
                                        <div className="mt-2 grid grid-cols-4 sm:grid-cols-6 gap-2">
                                            {(lote.fotos || []).map((f, i) => (
                                                <div key={i} className="relative aspect-square rounded-md overflow-hidden border border-slate-700">
                                                    <img 
                                                        src={typeof f === 'string' ? f : URL.createObjectURL(f)} 
                                                        alt={`Foto ${i + 1}`} 
                                                        className="w-full h-full object-cover"
                                                    />
                                                    <button 
                                                        type="button"
                                                        onClick={() => {
                                                            const newFiles = [...(lote.fotos || [])];
                                                            newFiles.splice(i, 1);
                                                            setLote(prev => ({ ...prev, fotos: newFiles }));
                                                        }}
                                                        className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] hover:bg-red-700"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="md:col-span-2">
                                    <label className={labelClasses}>Endereço Completo</label>
                                    <textarea
                                        name="endereco"
                                        value={lote.endereco || ''}
                                        onChange={handleChange}
                                        rows={2}
                                        className={fieldClasses}
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className={labelClasses}>Link Google Maps</label>
                                    <input
                                        name="linkGoogleMaps"
                                        type="url"
                                        value={lote.linkGoogleMaps || ''}
                                        onChange={handleChange}
                                        className={fieldClasses}
                                    />
                                </div>

                                <div className="md:col-span-2 mt-2 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <input
                                            id="isAcquisition"
                                            name="isAcquisition"
                                            type="checkbox"
                                            checked={lote.status === 'Aquisição'}
                                            onChange={(e) => {
                                                const checked = e.target.checked;
                                                setLote(prev => ({ ...prev, status: checked ? 'Aquisição' : 'pendente' }));
                                            }}
                                            className="h-5 w-5 text-emerald-600 bg-slate-700 border-slate-600 rounded focus:ring-emerald-500"
                                        />
                                        <label htmlFor="isAcquisition" className="text-emerald-400 font-bold">
                                            Assinalar como Aquisição (Ir direto para Pipeline)
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Informações Financeiras */}
                        <div className="bg-slate-700/30 rounded-lg p-6 border border-slate-600">
                            <h3 className="text-xl font-bold text-white mb-4">Informações Financeiras</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <CurrencyInput
                                    label="Valor à Vista"
                                    name="valorAVista"
                                    value={lote.valorAVista || 0}
                                    onChange={handleCurrencyChange}
                                    className={fieldClasses}
                                    labelClassName={labelClasses}
                                />

                                <CurrencyInput
                                    label="Valor Parcelado"
                                    name="valorParcelado"
                                    value={lote.valorParcelado || 0}
                                    onChange={handleCurrencyChange}
                                    className={fieldClasses}
                                    labelClassName={labelClasses}
                                />

                                <CurrencyInput
                                    label="Valor Entrada"
                                    name="valorEntrada"
                                    value={lote.valorEntrada || 0}
                                    onChange={handleCurrencyChange}
                                    className={fieldClasses}
                                    labelClassName={labelClasses}
                                />

                                <div>
                                    <label className={labelClasses}>Número de Parcelas</label>
                                    <input
                                        name="numeroParcelas"
                                        type="number"
                                        value={lote.numeroParcelas || ''}
                                        onChange={handleChange}
                                        className={fieldClasses}
                                    />
                                </div>

                                <CurrencyInput
                                    label="Valor da Parcela"
                                    name="valorParcela"
                                    value={lote.valorParcela || 0}
                                    onChange={handleCurrencyChange}
                                    className={fieldClasses}
                                    labelClassName={labelClasses}
                                />
                            </div>
                        </div>

                        {/* Condições de Negociação */}
                        <div className="bg-slate-700/30 rounded-lg p-6 border border-slate-600">
                            <h3 className="text-xl font-bold text-white mb-4">Condições de Negociação</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex items-center gap-3">
                                    <input
                                        id="aceitaProposta"
                                        name="aceitaProposta"
                                        type="checkbox"
                                        checked={lote.aceitaProposta || false}
                                        onChange={handleChange}
                                        className="h-5 w-5 text-emerald-600 bg-slate-700 border-slate-600 rounded focus:ring-emerald-500"
                                    />
                                    <label htmlFor="aceitaProposta" className="text-slate-200 font-medium">
                                        Aceita Proposta
                                    </label>
                                </div>

                                <div>
                                    <label className={labelClasses}>Tipo de Permuta</label>
                                    <select
                                        name="tipoPermuta"
                                        value={lote.tipoPermuta || 'Nenhuma'}
                                        onChange={handleChange}
                                        className={fieldClasses}
                                    >
                                        <option value="Nenhuma">Nenhuma</option>
                                        <option value="Permuta 100%">Permuta 100%</option>
                                        <option value="Permuta Parcial">Permuta Parcial</option>
                                    </select>
                                </div>

                                {lote.tipoPermuta === 'Permuta Parcial' && (
                                    <div className="md:col-span-2">
                                        <label className={labelClasses}>Descrição da Permuta Parcial</label>
                                        <textarea
                                            name="descricaoPermuta"
                                            value={lote.descricaoPermuta || ''}
                                            onChange={handleChange}
                                            rows={2}
                                            className={fieldClasses}
                                            placeholder="Descreva as condições da permuta parcial..."
                                        />
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Características do Terreno */}
                        <div className="bg-slate-700/30 rounded-lg p-6 border border-slate-600">
                            <h3 className="text-xl font-bold text-white mb-4">Características do Terreno</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClasses}>Topografia</label>
                                    <select
                                        name="topografia"
                                        value={lote.topografia || 'Plano'}
                                        onChange={handleChange}
                                        className={fieldClasses}
                                    >
                                        <option value="Plano">Plano</option>
                                        <option value="Aclive">Aclive</option>
                                        <option value="Declive">Declive</option>
                                        <option value="Irregular">Irregular</option>
                                    </select>
                                </div>

                                <div>
                                    <label className={labelClasses}>Vocação do Lote</label>
                                    <select
                                        name="vocacaoLote"
                                        value={lote.vocacaoLote || ''}
                                        onChange={handleChange}
                                        className={fieldClasses}
                                    >
                                        <option value="">Selecione...</option>
                                        <option value="Urbano">Urbano</option>
                                        <option value="Rural">Rural</option>
                                    </select>
                                </div>

                                <div className="md:col-span-2">
                                    <label className={labelClasses}>Descrição/Observações</label>
                                    <textarea
                                        name="descricao"
                                        value={lote.descricao || ''}
                                        onChange={handleChange}
                                        rows={3}
                                        className={fieldClasses}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Botões de Ação */}
                        <div className="flex justify-end gap-4 pt-6 border-t border-slate-600">
                            <button
                                type="button"
                                onClick={onCancel}
                                className="px-6 py-2.5 bg-slate-600 text-white rounded-lg hover:bg-slate-500 transition-colors font-medium"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                className="px-6 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium"
                            >
                                {existingLote?.id ? 'Salvar Alterações' : 'Criar Lote/Terreno'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default SimpleLotForm;
