import React, { useState, useMemo } from 'react';
import { Lote, TipoDocumento } from '../types';
import { ArrowLeftIcon } from './ui/Icons';
import CurrencyInput from './CurrencyInput';

interface QuickLotFormProps {
    incorporadoraData: Partial<Lote>;
    empreendimentoNome: string;
    lotes: Lote[];
    onSave: (lote: Partial<Lote>) => void;
    onCancel: () => void;
}

const QuickLotForm: React.FC<QuickLotFormProps> = ({
    incorporadoraData,
    empreendimentoNome,
    lotes,
    onSave,
    onCancel
}) => {
    // Lot-specific fields
    const [numero, setNumero] = useState('');
    const [quadra, setQuadra] = useState('');
    const [valorAVista, setValorAVista] = useState<number>(0);
    const [valorParcelado, setValorParcelado] = useState<number>(0);
    const [metragem, setMetragem] = useState('');
    const [fotoLote, setFotoLote] = useState<File | null>(null);
    const [linkGoogleEarth, setLinkGoogleEarth] = useState('');
    const [tipoDocumento, setTipoDocumento] = useState<TipoDocumento>(TipoDocumento.Matricula);
    const [documentoFile, setDocumentoFile] = useState<File | null>(null);
    const [isAcquisition, setIsAcquisition] = useState(false);
    const [finalidade, setFinalidade] = useState('');
    const [videoFiles, setVideoFiles] = useState<(File | string)[]>([]);
    const [fotos, setFotos] = useState<(File | string)[]>([]);

    // Corretor fields
    const [corretorExistente, setCorretorExistente] = useState<string>('');
    const [isNewCorretor, setIsNewCorretor] = useState(false);
    const [nomeCorretor, setNomeCorretor] = useState('');
    const [creci, setCreci] = useState('');
    const [telefoneCorretor, setTelefoneCorretor] = useState('');
    const [emailCorretor, setEmailCorretor] = useState('');
    const [whatsappCorretor, setWhatsappCorretor] = useState('');

    // Extract unique corretores
    const corretores = useMemo(() => {
        const uniqueCorretores = new Map<string, Lote>();
        (lotes || []).forEach(lote => {
            if (lote.nomeCorretor && !uniqueCorretores.has(lote.nomeCorretor)) {
                uniqueCorretores.set(lote.nomeCorretor, lote);
            }
        });
        return Array.from(uniqueCorretores.values()).sort((a, b) =>
            a.nomeCorretor.localeCompare(b.nomeCorretor)
        );
    }, [lotes]);

    const handleCorretorChange = (corretorNome: string) => {
        setCorretorExistente(corretorNome);
        if (corretorNome) {
            const corretor = corretores.find(c => c.nomeCorretor === corretorNome);
            if (corretor) {
                setNomeCorretor(corretor.nomeCorretor);
                setCreci(corretor.creci || '');
                setTelefoneCorretor(corretor.telefoneCorretor || '');
                setEmailCorretor(corretor.emailCorretor || '');
                setWhatsappCorretor(corretor.whatsappCorretor || '');
                setIsNewCorretor(false);
            }
        }
    };

    const handleNewCorretor = () => {
        setIsNewCorretor(true);
        setCorretorExistente('');
        setNomeCorretor('');
        setCreci('');
        setTelefoneCorretor('');
        setEmailCorretor('');
        setWhatsappCorretor('');
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Validate required fields
        if (!numero || !valorAVista || !valorParcelado || !metragem || !nomeCorretor || !creci || !telefoneCorretor || !emailCorretor) {
            alert('Por favor, preencha todos os campos obrigatórios.');
            return;
        }

        // Create complete lote object
        const newLote: Partial<Lote> = {
            // Incorporadora data (inherited)
            ...incorporadoraData,

            // Lot-specific data
            numero,
            quadra,
            valorAVista: valorAVista,
            valorParcelado: valorParcelado,
            metragem: parseFloat(metragem),
            fotoLote: fotoLote || undefined,
            linkKML: linkGoogleEarth,
            tipoDocumento,
            urlImagemMatricula: documentoFile || undefined,

            // Corretor data
            nomeCorretor,
            creci,
            telefoneCorretor,
            emailCorretor,
            whatsappCorretor,

            // Default values for required fields
            valorEntrada: 0,
            numeroParcelas: 0,
            valorParcela: 0,
            descontoMultiplosLotes: false,
            loteEstrategico: false,
            conjuntoLotes: false,
            statusInfraestrutura: 'Pronta' as any,
            descricaoInfraestrutura: '',
            prazoEntregaInfra: '',
            dataLiberacaoConstrucao: '',
            regrasConstrucao: '',
            tipoConstrucaoPermitida: '',
            limitePavimentos: 0,
            taxaOcupacao: 0,
            topografia: 'Plano' as any,
            levantamentoTopografico: false,
            status: isAcquisition ? 'Aquisição' : 'pendente',
            matriculaIndividual: tipoDocumento === TipoDocumento.Matricula,
            finalidade,
            videoFiles,
            fotos
        };

        onSave(newLote);
    };

    return (
        <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-6">
                <button
                    onClick={onCancel}
                    className="flex items-center gap-2 text-sm font-semibold text-white hover:text-slate-100 mb-4"
                >
                    <ArrowLeftIcon /> Voltar
                </button>
                <h2 className="text-3xl font-bold text-slate-100">Cadastro Rápido de Lote</h2>
                <p className="text-white mt-2">Preencha apenas os dados específicos do lote</p>
            </div>

            {/* Incorporadora Info (Read-only) */}
            <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
                <h3 className="text-lg font-semibold text-slate-100 mb-4">Incorporadora Selecionada</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                        <span className="text-white">Nome:</span>
                        <span className="text-slate-200 ml-2 font-medium">{incorporadoraData.nomeIncorporadora}</span>
                    </div>
                    <div>
                        <span className="text-white">Empreendimento:</span>
                        <span className="text-slate-200 ml-2 font-medium">{empreendimentoNome}</span>
                    </div>
                    <div>
                        <span className="text-white">Cidade:</span>
                        <span className="text-slate-200 ml-2">{incorporadoraData.cidade}, {incorporadoraData.estado}</span>
                    </div>
                </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                {/* Lot Details */}
                <div className="mb-8">
                    <h3 className="text-xl font-semibold text-slate-100 mb-4">Dados do Lote</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-white mb-2">
                                Número do Lote <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={numero}
                                onChange={(e) => setNumero(e.target.value)}
                                required
                                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                placeholder="Ex: 15"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-white mb-2">
                                Quadra
                            </label>
                            <input
                                type="text"
                                value={quadra}
                                onChange={(e) => setQuadra(e.target.value)}
                                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                placeholder="Ex: A"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-white mb-2">
                                Metragem (m²) <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={metragem}
                                onChange={(e) => setMetragem(e.target.value)}
                                required
                                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                placeholder="Ex: 450.00"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-white mb-2">
                                Finalidade <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={finalidade}
                                onChange={(e) => setFinalidade(e.target.value)}
                                required
                                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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

                        <div>
                            <label className="block text-sm font-medium text-white mb-2">
                                Valor à Vista (R$) <span className="text-red-500">*</span>
                            </label>
                            <CurrencyInput
                                label="Valor à Vista (R$)"
                                name="valorAVista"
                                value={valorAVista}
                                onChange={(_, value) => setValorAVista(value)}
                                required
                                className="w-full pl-12 px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-white mb-2">
                                Valor Parcelado (R$) <span className="text-red-500">*</span>
                            </label>
                            <CurrencyInput
                                label="Valor Parcelado (R$)"
                                name="valorParcelado"
                                value={valorParcelado}
                                onChange={(_, value) => setValorParcelado(value)}
                                required
                                className="w-full pl-12 px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-white mb-2">
                                Link Google Earth
                            </label>
                            <input
                                type="url"
                                value={linkGoogleEarth}
                                onChange={(e) => setLinkGoogleEarth(e.target.value)}
                                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                placeholder="https://earth.google.com/..."
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-white mb-2">
                                Tipo de Documento <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={tipoDocumento}
                                onChange={(e) => setTipoDocumento(e.target.value as TipoDocumento)}
                                required
                                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value={TipoDocumento.Matricula}>Matrícula</option>
                                <option value={TipoDocumento.ContratoCompraVenda}>Contrato de Compra e Venda</option>
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-white mb-2">
                                Foto do Lote
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setFotoLote(e.target.files?.[0] || null)}
                                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-emerald-600 file:text-white hover:file:bg-emerald-700"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-white mb-2">
                                Upload do Documento ({tipoDocumento})
                            </label>
                            <input
                                type="file"
                                accept="image/*,application/pdf"
                                onChange={(e) => setDocumentoFile(e.target.files?.[0] || null)}
                                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-emerald-600 file:text-white hover:file:bg-emerald-700"
                            />
                        </div>
                        <div className="md:col-span-2 mt-2 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                            <div className="flex items-center gap-3">
                                <input
                                    id="isAcquisition"
                                    name="isAcquisition"
                                    type="checkbox"
                                    checked={isAcquisition}
                                    onChange={(e) => setIsAcquisition(e.target.checked)}
                                    className="h-5 w-5 text-emerald-600 bg-slate-700 border-slate-600 rounded focus:ring-emerald-500"
                                />
                                <label htmlFor="isAcquisition" className="text-emerald-400 font-bold text-sm">
                                    Assinalar como Aquisição (Ir direto para Pipeline)
                                </label>
                            </div>
                        </div>

                        {/* Photos Upload */}
                        <div className="md:col-span-2 mt-4 border-t border-slate-700 pt-4">
                            <label className="block text-sm font-medium text-white mb-2">
                                Inserir Fotos (Múltiplas)
                            </label>
                            <div className="flex items-center gap-4">
                                <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 py-2 px-4 border border-emerald-500 rounded-md shadow-sm text-sm font-medium text-white transition-colors">
                                    <span>{fotos.length > 0 ? `Adicionar mais fotos (${fotos.length})` : 'Adicionar fotos'}</span>
                                    <input
                                        type="file"
                                        multiple
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={(e) => {
                                            const files = Array.from(e.target.files || []);
                                            setFotos(prev => [...prev, ...files]);
                                        }}
                                    />
                                </label>
                            </div>
                            {fotos.length > 0 && (
                                <div className="mt-4 grid grid-cols-4 sm:grid-cols-6 gap-3">
                                    {(fotos || []).map((f, i) => (
                                        <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-slate-600 group">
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
                                                className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] hover:bg-red-700 shadow-md"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Videos Upload */}
                        <div className="md:col-span-2 mt-4 border-t border-slate-700 pt-4">
                            <label className="block text-sm font-medium text-white mb-2">
                                Inserir Vídeos (Upload de Arquivos)
                            </label>
                            <div className="flex items-center gap-4">
                                <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 py-2 px-4 border border-emerald-500 rounded-md shadow-sm text-sm font-medium text-white transition-colors">
                                    <span>{videoFiles.length > 0 ? `Adicionar mais vídeos (${videoFiles.length})` : 'Adicionar arquivos de vídeo'}</span>
                                    <input
                                        type="file"
                                        multiple
                                        accept="video/*"
                                        className="sr-only"
                                        onChange={(e) => {
                                            const files = Array.from(e.target.files || []);
                                            setVideoFiles(prev => [...prev, ...files]);
                                        }}
                                    />
                                </label>
                            </div>
                            {videoFiles.length > 0 && (
                                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {(videoFiles || []).map((v, i) => (
                                        <div key={i} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-md border border-slate-600 group">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 bg-emerald-500/20 rounded flex items-center justify-center">
                                                    <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                    </svg>
                                                </div>
                                                <span className="text-sm text-white truncate max-w-[150px]">
                                                    {typeof v === 'string' ? `Vídeo ${i+1}` : v.name}
                                                </span>
                                            </div>
                                            <button 
                                                type="button"
                                                onClick={() => {
                                                    const newFiles = [...videoFiles];
                                                    newFiles.splice(i, 1);
                                                    setVideoFiles(newFiles);
                                                }}
                                                className="text-red-400 hover:text-red-300 transition-colors"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Corretor Section */}
                <div className="mb-8">
                    <h3 className="text-xl font-semibold text-slate-100 mb-4">Dados do Corretor</h3>

                    {/* Corretor Selection */}
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-white mb-2">
                            Selecionar Corretor Existente
                        </label>
                        <div className="flex gap-3">
                            <select
                                value={corretorExistente}
                                onChange={(e) => handleCorretorChange(e.target.value)}
                                disabled={isNewCorretor}
                                className="flex-1 px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                            >
                                <option value="">Selecione um corretor...</option>
                                {(corretores || []).map(corretor => (
                                    <option key={corretor.nomeCorretor} value={corretor.nomeCorretor}>
                                        {corretor.nomeCorretor} - CRECI: {corretor.creci}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={handleNewCorretor}
                                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                            >
                                Novo Corretor
                            </button>
                        </div>
                    </div>

                    {/* Corretor Fields */}
                    {(isNewCorretor || corretorExistente) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                            <div>
                                <label className="block text-sm font-medium text-white mb-2">
                                    Nome do Corretor <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={nomeCorretor}
                                    onChange={(e) => setNomeCorretor(e.target.value)}
                                    required
                                    disabled={!isNewCorretor}
                                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                                    placeholder="Nome completo"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-white mb-2">
                                    CRECI <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={creci}
                                    onChange={(e) => setCreci(e.target.value)}
                                    required
                                    disabled={!isNewCorretor}
                                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                                    placeholder="CRECI"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-white mb-2">
                                    Telefone <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="tel"
                                    value={telefoneCorretor}
                                    onChange={(e) => setTelefoneCorretor(e.target.value)}
                                    required
                                    disabled={!isNewCorretor}
                                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                                    placeholder="(00) 00000-0000"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-white mb-2">
                                    E-mail <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    value={emailCorretor}
                                    onChange={(e) => setEmailCorretor(e.target.value)}
                                    required
                                    disabled={!isNewCorretor}
                                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                                    placeholder="email@exemplo.com"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-white mb-2">
                                    WhatsApp
                                </label>
                                <input
                                    type="tel"
                                    value={whatsappCorretor}
                                    onChange={(e) => setWhatsappCorretor(e.target.value)}
                                    disabled={!isNewCorretor}
                                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                                    placeholder="(00) 00000-0000"
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end gap-3 pt-6 border-t border-slate-700">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-6 py-2 bg-slate-700 text-slate-200 rounded-lg hover:bg-slate-600 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                    >
                        Salvar Lote
                    </button>
                </div>
            </form>
        </div>
    );
};

export default QuickLotForm;
