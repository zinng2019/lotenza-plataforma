import React, { useState, useMemo, useEffect } from 'react';
import { Lote, View, StatusInfraestrutura, CorretorProfile } from '../types';
import {
    UserCircleIcon,
    PhoneIcon,
    MailIcon,
    WhatsAppIcon,
    InstagramIcon,
    BuildingOffice2Icon,
    ArrowLeftIcon,
    PlusIcon,
    TrashIcon,
    StatusInfraestruturaIcon,
    DocumentTextIcon,
    CalendarIcon,
    EditIcon,
    CheckBadgeIcon,
    XCircleIcon,
    BriefcaseIcon,
    LinkIcon
} from './ui/Icons';
import useLocalStorage from '../hooks/useLocalStorage';
import SchedulingSection from './SchedulingSection';

interface CorretorDetailProps {
    corretorNome: string;
    lotes: Lote[];
    setView: React.Dispatch<React.SetStateAction<View>>;
    onUpdateLote?: (lote: Partial<Lote>) => void;
    onUpdateCorretor?: (newData: Partial<Lote>) => Promise<void>;
    corretorProfile?: CorretorProfile;
}

const CorretorDetail: React.FC<CorretorDetailProps> = ({ corretorNome, lotes, setView, onUpdateLote, onUpdateCorretor, corretorProfile }) => {
    const [isAddingEmpreendimento, setIsAddingEmpreendimento] = useState(false);
    const [selectedEmpreendimentoToAdd, setSelectedEmpreendimentoToAdd] = useState('');


    // State for associating lots
    const [isAssociatingLote, setIsAssociatingLote] = useState(false);
    const [selectedLoteIdToAssociate, setSelectedLoteIdToAssociate] = useState('');

    // Persistence for manually associated developments
    // Structure: { [corretorNome]: string[] (list of empreendimento names) }
    const [brokerAssociations, setBrokerAssociations] = useLocalStorage<Record<string, string[]>>('broker_associations', {});

    const corretorInfo = useMemo(() => {
        return lotes.find(l => l.nomeCorretor === corretorNome);
    }, [lotes, corretorNome]);

    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<Partial<Lote> | null>(null);
    const photoInputRef = React.useRef<HTMLInputElement>(null);

    // Initialize formData
    useEffect(() => {
        if (corretorInfo && isEditing && !formData) {
            setFormData({
                nomeCorretor: corretorInfo.nomeCorretor,
                creci: corretorInfo.creci,
                telefoneCorretor: corretorInfo.telefoneCorretor,
                emailCorretor: corretorInfo.emailCorretor,
                whatsappCorretor: corretorInfo.whatsappCorretor,
                instagramCorretor: corretorInfo.instagramCorretor,
                fotoCorretor: corretorInfo.fotoCorretor
            });
        }
    }, [isEditing, corretorInfo, formData]);

    const handleFieldChange = (field: keyof Lote, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = async () => {
        if (formData) {
            try {
                await onUpdateCorretor?.(formData);
                setIsEditing(false);
                setFormData(null);
            } catch (err: any) {
                console.error("Erro ao salvar corretor:", err);
                alert("Erro ao salvar: " + (err.message || JSON.stringify(err)));
            }
        }
    };

    const handleCancel = () => {
        setIsEditing(false);
        setFormData(null);
    };

    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            handleFieldChange('fotoCorretor', file);
        }
    };

    const associatedIncorporadoras = useMemo(() => {
        const map = new Map<string, { data: Lote; empreendimentos: Set<string> }>();
        (lotes || [])
            .filter(l => l.nomeCorretor === corretorNome && l.nomeIncorporadora)
            .forEach(l => {
                const existing = map.get(l.nomeIncorporadora);
                if (existing) {
                    existing.empreendimentos.add(l.nomeEmpreendimento);
                } else {
                    map.set(l.nomeIncorporadora, { data: l, empreendimentos: new Set([l.nomeEmpreendimento]) });
                }
            });
        return Array.from(map.values()).sort((a, b) => a.data.nomeIncorporadora.localeCompare(b.data.nomeIncorporadora));
    }, [lotes, corretorNome]);

    const associatedEmpreendimentos = useMemo(() => {
        // 1. Get empreendimentos automatically associated via assignments in 'lotes'
        const systemAssociated = new Set<string>(
            (lotes || [])
                .filter(l => l.nomeCorretor === corretorNome)
                .map(l => l.nomeEmpreendimento)
        );

        // 2. Get manually associated empreendimentos from localStorage
        const associations = brokerAssociations || {};
        const manualAssociated: string[] = (associations[corretorNome] as string[]) || [];
        if (Array.isArray(manualAssociated)) {
            (manualAssociated || []).forEach(emp => systemAssociated.add(emp));
        }

        // 3. Create the final list of full objects (getting details from any lot of that empreendimento)
        const uniqueList: { name: string, detail: Lote }[] = [];
        (systemAssociated || []).forEach(empName => {
            const sampleLote = lotes.find(l => l.nomeEmpreendimento === empName);
            if (sampleLote) {
                uniqueList.push({ name: empName, detail: sampleLote });
            }
        });

        return uniqueList.sort((a, b) => a.name.localeCompare(b.name));
    }, [lotes, corretorNome, brokerAssociations]);

    const availableEmpreendimentosToCheck = useMemo(() => {
        // List of all unique empreendimentos in the system
        const allEmpreendimentos = Array.from(new Set((lotes || []).map(l => l.nomeEmpreendimento)));

        // Filter out those already associated
        const associatedNames = new Set((associatedEmpreendimentos || []).map(e => e.name));
        return (allEmpreendimentos || []).filter(e => !associatedNames.has(e)).sort();
    }, [lotes, associatedEmpreendimentos]);

    // Available lots to associate (those without a broker)
    const availableLotesToAssociate = useMemo(() => {
        return (lotes || [])
            .filter(l => !l.nomeCorretor) // Only lots without a broker
            .sort((a, b) => (a.nomeEmpreendimento + a.numero).localeCompare(b.nomeEmpreendimento + b.numero));
    }, [lotes]);

    const handleAddLoteAssociation = () => {
        if (!selectedLoteIdToAssociate) return;

        const lote = lotes.find(l => l.id === selectedLoteIdToAssociate);
        if (lote) {
            onUpdateLote?.({ ...lote, nomeCorretor: corretorNome });
            setIsAssociatingLote(false);
            setSelectedLoteIdToAssociate('');
        }
    };

    const handleRemoveLoteAssociation = (lote: Lote) => {
        if (window.confirm(`Deseja remover o lote ${lote.numero} (${lote.nomeEmpreendimento}) da carteira deste corretor?`)) {
            onUpdateLote?.({ ...lote, nomeCorretor: '' });
        }
    };

    const handleAddAssociation = () => {
        if (!selectedEmpreendimentoToAdd) return;

        const currentAssociations = (brokerAssociations[corretorNome] as string[]) || [];
        const newAssociations = [...currentAssociations, selectedEmpreendimentoToAdd];

        setBrokerAssociations({
            ...brokerAssociations,
            [corretorNome]: newAssociations
        });

        setIsAddingEmpreendimento(false);
        setSelectedEmpreendimentoToAdd('');
    };

    const handleRemoveAssociation = (empName: string) => {
        // We can only remove manually associated ones efficiently with this structure. 
        // If it's system associated (has lots assigned), we can't "remove" it here without changing the lots.
        // For now, let's just remove from the manual list.
        // If the user wants to remove a system association, they would need to reassign the lots.

        const currentAssociations = (brokerAssociations[corretorNome] as string[]) || [];
        const newAssociations = (currentAssociations || []).filter(name => name !== empName);

        setBrokerAssociations({
            ...brokerAssociations,
            [corretorNome]: newAssociations
        });

        // Optional: Notify user if they tried to remove a system association that it won't fully disappear
        const isSystemAssociated = lotes.some(l => l.nomeCorretor === corretorNome && l.nomeEmpreendimento === empName);
        if (isSystemAssociated) {
            alert('Este empreendimento possui lotes vinculados a este corretor no sistema. Para desvinculá-lo totalmente, reatribua os lotes.');
        }
    };


    const formatCurrency = (value: number) => {
        return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    // Filter lots for this broker
    const brokerLotes = (lotes || []).filter(l => l.nomeCorretor === corretorNome);

    // Para corretores standalone (sem lotes), usa os dados do profile
    const displayInfo = corretorInfo || (corretorProfile ? {
        nomeCorretor: corretorProfile.nome,
        creci: corretorProfile.creci || '',
        telefoneCorretor: corretorProfile.telefone || '',
        emailCorretor: corretorProfile.email || '',
        whatsappCorretor: corretorProfile.whatsapp || '',
        instagramCorretor: corretorProfile.instagram || '',
        fotoCorretor: corretorProfile.foto,
    } as any : null);

    if (!displayInfo && brokerLotes.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-white">
                <p>Corretor não encontrado.</p>
                <button onClick={() => setView({ type: 'list-corretores' })} className="mt-4 text-emerald-400 hover:underline">Voltar</button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center mb-4">
                <button
                    onClick={() => setView({ type: 'list-corretores' })}
                    className="flex items-center gap-2 text-white hover:text-white transition-colors"
                >
                    <ArrowLeftIcon /> Voltar para Lista
                </button>

                {!isEditing ? (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-md transition-colors text-sm font-medium border border-slate-600"
                    >
                        <EditIcon /> Editar
                    </button>
                ) : (
                    <div className="flex gap-2">
                        <button
                            onClick={handleCancel}
                            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-md transition-colors text-sm font-medium border border-slate-600"
                        >
                            <XCircleIcon /> Cancelar
                        </button>
                        <button
                            onClick={handleSave}
                            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-md transition-colors text-sm font-medium shadow-sm"
                        >
                            <CheckBadgeIcon /> Salvar
                        </button>
                    </div>
                )}
            </div>

            {/* Header / Profile Card - Compact */}
            <div className="bg-slate-800 rounded-lg shadow-md border border-slate-700 p-6 flex items-center gap-6">
                <div className="flex-shrink-0 h-24 w-24 relative group">
                    <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                    {isEditing ? (
                        <div
                            className="h-full w-full rounded-full overflow-hidden cursor-pointer relative"
                            onClick={() => photoInputRef.current?.click()}
                        >
                            {(formData?.fotoCorretor || corretorInfo?.fotoCorretor) ? (
                                <img
                                    src={typeof (formData?.fotoCorretor || corretorInfo?.fotoCorretor) === 'string' ? (formData?.fotoCorretor || corretorInfo?.fotoCorretor) as string : URL.createObjectURL((formData?.fotoCorretor || corretorInfo?.fotoCorretor) as File)}
                                    alt="Foto Preview"
                                    className="h-full w-full object-cover border-2 border-emerald-500"
                                />
                            ) : (
                                <div className="h-full w-full rounded-full bg-slate-700 text-white flex items-center justify-center border-2 border-dashed border-emerald-500">
                                    <PlusIcon className="h-8 w-8" />
                                </div>
                            )}
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="text-white text-[10px] uppercase font-bold text-center px-1">Alterar Foto</span>
                            </div>
                        </div>
                    ) : (
                        <div className="h-full w-full">
                            {displayInfo?.fotoCorretor ? (
                                <img
                                    src={typeof displayInfo.fotoCorretor === 'string' ? displayInfo.fotoCorretor : URL.createObjectURL(displayInfo.fotoCorretor as File)}
                                    alt={`Foto de ${displayInfo.nomeCorretor}`}
                                    className="h-full w-full rounded-full object-cover border-2 border-slate-600"
                                />
                            ) : (
                                <div className="h-full w-full rounded-full bg-slate-700 text-white flex items-center justify-center border-2 border-slate-600">
                                    <UserCircleIcon className="h-12 w-12" />
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex-grow min-w-0 flex flex-col gap-3">
                    {/* Row 1: Name and CRECI */}
                    <div className="flex items-center gap-4">
                        {isEditing ? (
                            <>
                                <input
                                    type="text"
                                    value={formData?.nomeCorretor || ''}
                                    onChange={(e) => handleFieldChange('nomeCorretor', e.target.value)}
                                    className="text-2xl font-bold text-white bg-slate-900 border border-slate-600 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 flex-grow"
                                    placeholder="Nome do Corretor"
                                />
                                <div className="flex items-center gap-2">
                                    <span className="text-white text-sm whitespace-nowrap">CRECI:</span>
                                    <input
                                        type="text"
                                        value={formData?.creci || ''}
                                        onChange={(e) => handleFieldChange('creci', e.target.value)}
                                        className="text-sm text-white bg-slate-900 border border-slate-600 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 w-32"
                                        placeholder="CRECI"
                                    />
                                </div>
                            </>
                        ) : (
                            <div className="flex items-baseline gap-3">
                                <h1 className="text-2xl font-bold text-white truncate">{displayInfo?.nomeCorretor}</h1>
                                <span className="text-white text-sm">CRECI: {displayInfo?.creci}</span>
                            </div>
                        )}
                    </div>

                    {/* Row 2: All Contacts and Actions Inline */}
                    <div className="flex flex-wrap items-center gap-6 text-sm">
                        {isEditing ? (
                            <>
                                <div className="flex items-center gap-2 text-white min-w-[200px]">
                                    <PhoneIcon />
                                    <input
                                        type="text"
                                        value={formData?.telefoneCorretor || ''}
                                        onChange={(e) => handleFieldChange('telefoneCorretor', e.target.value)}
                                        className="bg-slate-900 border border-slate-600 rounded px-2 py-0.5 focus:outline-none focus:border-emerald-500 w-full"
                                        placeholder="Telefone"
                                    />
                                </div>
                                <div className="flex items-center gap-2 text-white min-w-[250px]">
                                    <MailIcon />
                                    <input
                                        type="email"
                                        value={formData?.emailCorretor || ''}
                                        onChange={(e) => handleFieldChange('emailCorretor', e.target.value)}
                                        className="bg-slate-900 border border-slate-600 rounded px-2 py-0.5 focus:outline-none focus:border-emerald-500 w-full"
                                        placeholder="E-mail"
                                    />
                                </div>
                                <div className="flex items-center gap-2 text-white min-w-[150px]">
                                    <WhatsAppIcon />
                                    <input
                                        type="text"
                                        value={formData?.whatsappCorretor || ''}
                                        onChange={(e) => handleFieldChange('whatsappCorretor', e.target.value)}
                                        className="bg-slate-900 border border-slate-600 rounded px-2 py-0.5 focus:outline-none focus:border-emerald-500 w-full"
                                        placeholder="WhatsApp"
                                    />
                                </div>
                                <div className="flex items-center gap-2 text-white min-w-[200px]">
                                    <InstagramIcon />
                                    <input
                                        type="text"
                                        value={formData?.instagramCorretor || ''}
                                        onChange={(e) => handleFieldChange('instagramCorretor', e.target.value)}
                                        className="bg-slate-900 border border-slate-600 rounded px-2 py-0.5 focus:outline-none focus:border-emerald-500 w-full"
                                        placeholder="Instagram Link"
                                    />
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="flex items-center gap-2 text-white">
                                    <PhoneIcon /> <span>{displayInfo?.telefoneCorretor || 'Não informado'}</span>
                                </div>
                                <div className="flex items-center gap-2 text-white">
                                    <MailIcon /> <span>{displayInfo?.emailCorretor || 'Não informado'}</span>
                                </div>

                                <div className="flex items-center gap-3 ml-auto sm:ml-0">
                                    {displayInfo?.whatsappCorretor && (
                                        <a href={`https://wa.me/${displayInfo.whatsappCorretor.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 rounded-md text-white font-medium transition-colors text-xs uppercase tracking-wide">
                                            <WhatsAppIcon /> WhatsApp
                                        </a>
                                    )}
                                    {displayInfo?.instagramCorretor && (
                                        <a href={displayInfo.instagramCorretor} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 rounded-md text-white font-medium transition-colors text-xs uppercase tracking-wide">
                                            <InstagramIcon /> Instagram
                                        </a>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Associated Developments Section */}
            <div className="bg-slate-900/50 rounded-lg border border-slate-800 p-6">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <BuildingOffice2Icon /> Empreendimentos Representados
                    </h2>
                    <button
                        onClick={() => setIsAddingEmpreendimento(true)}
                        className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
                    >
                        <PlusIcon /> Adicionar Empreendimento
                    </button>
                </div>

                {/* Add Association Modal / Inline Form */}
                {isAddingEmpreendimento && (
                    <div className="mb-6 bg-slate-800 p-4 rounded-lg border border-slate-700 animate-fadeIn">
                        <label className="block text-sm font-medium text-white mb-2">Selecione um Empreendimento para vincular:</label>
                        <div className="flex gap-2">
                            <select
                                value={selectedEmpreendimentoToAdd}
                                onChange={(e) => setSelectedEmpreendimentoToAdd(e.target.value)}
                                className="flex-grow bg-slate-900 border border-slate-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value="">Selecione...</option>
                                {availableEmpreendimentosToCheck.map(name => (
                                    <option key={name} value={name}>{name}</option>
                                ))}
                            </select>
                            <button
                                onClick={handleAddAssociation}
                                disabled={!selectedEmpreendimentoToAdd}
                                className="bg-green-600 hover:bg-green-700 disabled:bg-slate-700 disabled:text-white text-white px-4 py-2 rounded-md font-medium transition-colors"
                            >
                                Confirmar
                            </button>
                            <button
                                onClick={() => setIsAddingEmpreendimento(false)}
                                className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-md font-medium transition-colors"
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {associatedEmpreendimentos.length > 0 ? associatedEmpreendimentos.map((emp) => (
                        <div key={emp.name} className="bg-slate-800 rounded-lg border border-slate-700 p-4 hover:border-emerald-500 transition-colors group relative">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (window.confirm(`Deseja remover o vínculo com ${emp.name}?`)) {
                                        handleRemoveAssociation(emp.name);
                                    }
                                }}
                                className="absolute top-2 right-2 p-1 text-white hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Remover vínculo"
                            >
                                <TrashIcon className="h-4 w-4" />
                            </button>

                            <div
                                onClick={() => setView({ type: 'detail-empreendimento', empreendimentoNome: emp.name })}
                                className="cursor-pointer"
                            >
                                <h3 className="text-lg font-semibold text-white mb-1 group-hover:text-emerald-400 transition-colors">{emp.name}</h3>
                                <p className="text-sm text-white mb-3">{emp.detail.cidade} - {emp.detail.estado}</p>

                                <div className="flex flex-wrap gap-2">
                                    <span className={`text-xs px-2 py-1 rounded-full border ${emp.detail.statusInfraestrutura === StatusInfraestrutura.Pronta ? 'bg-green-900/30 border-green-700 text-green-400' :
                                        emp.detail.statusInfraestrutura === StatusInfraestrutura.EmAndamento ? 'bg-yellow-900/30 border-yellow-700 text-yellow-400' :
                                            'bg-slate-700 border-slate-600 text-white'
                                        }`}>
                                        {emp.detail.statusInfraestrutura}
                                    </span>
                                    <span className="text-xs px-2 py-1 rounded-full bg-slate-700 text-white">
                                        {emp.detail.vocacaoLote || 'N/A'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )) : (
                        <div className="col-span-full py-8 text-center text-white bg-slate-800/50 rounded-lg border border-dashed border-slate-700">
                            Nenhum empreendimento vinculado a este corretor.
                        </div>
                    )}
                </div>
            </div>

            {/* Incorporadoras Vinculadas */}
            <div className="bg-slate-900/50 rounded-lg border border-slate-800 p-6">
                <div className="flex justify-between items-center mb-5">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <BriefcaseIcon className="w-5 h-5 text-emerald-400" /> Incorporadoras Vinculadas
                    </h2>
                    <span className="text-xs text-white">{associatedIncorporadoras.length} incorporadora{associatedIncorporadoras.length !== 1 ? 's' : ''}</span>
                </div>

                {associatedIncorporadoras.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {associatedIncorporadoras.map(({ data, empreendimentos }) => (
                            <div
                                key={data.nomeIncorporadora}
                                onClick={() => setView({ type: 'detail-incorporadora', incorporadoraNome: data.nomeIncorporadora })}
                                className="bg-slate-800 rounded-lg border border-slate-700 p-4 hover:border-emerald-500 transition-colors cursor-pointer group"
                            >
                                <div className="flex items-center gap-3 mb-3">
                                    {data.logoIncorporadora && typeof data.logoIncorporadora === 'string' ? (
                                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-700 border border-slate-600 flex-shrink-0">
                                            <img src={data.logoIncorporadora} alt="Logo" className="w-full h-full object-contain p-0.5" />
                                        </div>
                                    ) : (
                                        <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                                            <BriefcaseIcon className="w-5 h-5 text-emerald-400" />
                                        </div>
                                    )}
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-white truncate group-hover:text-emerald-400 transition-colors text-sm">{data.nomeIncorporadora}</h3>
                                        {data.cnpjIncorporadora && <p className="text-[10px] text-white">CNPJ: {data.cnpjIncorporadora}</p>}
                                    </div>
                                </div>
                                <div className="flex items-center justify-between text-[11px] text-white border-t border-slate-700 pt-2">
                                    <span>{empreendimentos.size} empreendimento{empreendimentos.size !== 1 ? 's' : ''}</span>
                                    {(data.whatsappIncorporadora || data.emailIncorporadora) && (
                                        <div className="flex gap-2">
                                            {data.whatsappIncorporadora && (
                                                <a href={`https://wa.me/${data.whatsappIncorporadora.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="text-green-400 hover:text-green-300">
                                                    <WhatsAppIcon className="w-3.5 h-3.5" />
                                                </a>
                                            )}
                                            {data.emailIncorporadora && (
                                                <a href={`mailto:${data.emailIncorporadora}`} onClick={e => e.stopPropagation()} className="text-white hover:text-emerald-400">
                                                    <MailIcon className="w-3.5 h-3.5" />
                                                </a>
                                            )}
                                            {data.siteIncorporadora && (
                                                <a href={data.siteIncorporadora} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="text-white hover:text-emerald-400 [&>svg]:w-3.5 [&>svg]:h-3.5">
                                                    <LinkIcon />
                                                </a>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="py-8 text-center text-white bg-slate-800/50 rounded-lg border border-dashed border-slate-700">
                        Nenhuma incorporadora vinculada a este corretor.
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Section 1: Lotes em Negociação */}
                <div className="bg-slate-800 rounded-lg shadow-md border border-slate-700 overflow-hidden">
                    <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-900/50">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <BuildingOffice2Icon /> Lotes/Terrenos em Negociação
                        </h2>
                        <button
                            onClick={() => setIsAssociatingLote(!isAssociatingLote)}
                            className="text-sm bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded transition-colors flex items-center gap-1"
                        >
                            <PlusIcon /> Add Lote
                        </button>
                    </div>

                    {/* Add Lote UI */}
                    {isAssociatingLote && (
                        <div className="p-4 bg-slate-900/80 border-b border-slate-700 flex gap-2 animate-fadeIn">
                            <select
                                value={selectedLoteIdToAssociate}
                                onChange={(e) => setSelectedLoteIdToAssociate(e.target.value)}
                                className="flex-grow bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-emerald-500"
                            >
                                <option value="">Selecione um lote disponível...</option>
                                {availableLotesToAssociate.map(l => (
                                    <option key={l.id} value={l.id}>
                                        {l.nomeEmpreendimento} - {l.numero} ({l.metragem}m²)
                                    </option>
                                ))}
                            </select>
                            <button
                                onClick={handleAddLoteAssociation}
                                disabled={!selectedLoteIdToAssociate}
                                className="bg-green-600 hover:bg-green-700 disabled:bg-slate-700 disabled:text-white text-white px-4 py-2 rounded text-sm font-medium transition-colors"
                            >
                                Confirmar
                            </button>
                        </div>
                    )}

                    <div className="overflow-x-auto text-sm">
                        <table className="w-full text-left text-white">
                            <thead className="text-xs uppercase bg-slate-700/50 text-white">
                                <tr>
                                    <th className="px-4 py-3">Empreendimento</th>
                                    <th className="py-3">Lote</th>
                                    <th className="py-3">Metragem</th>
                                    <th className="py-3">Valor</th>
                                    <th className="py-3">Status</th>
                                    <th className="py-3 w-10"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700">
                                {brokerLotes.length > 0 ? (
                                    brokerLotes.map(lote => (
                                        <tr key={lote.id} className="hover:bg-slate-700/30 transition-colors group">
                                            <td className="px-4 py-3 font-medium text-white">
                                                <button
                                                    onClick={() => setView({ type: 'detail-empreendimento', empreendimentoNome: lote.nomeEmpreendimento })}
                                                    className="hover:underline hover:text-emerald-400 text-left"
                                                >
                                                    {lote.nomeEmpreendimento}
                                                </button>
                                            </td>
                                            <td className="py-3">{lote.numero}</td>
                                            <td className="py-3">{lote.metragem} m²</td>
                                            <td className="py-3">
                                                {lote.valorAVista ? lote.valorAVista.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'R$ 0,00'}
                                            </td>
                                            <td className="py-3">
                                                <span className="text-xs px-2 py-1 rounded-full border bg-green-900/30 border-green-700 text-green-400">
                                                    Disponível
                                                </span>
                                            </td>
                                            <td className="py-3 pr-4 text-right">
                                                <button
                                                    onClick={() => handleRemoveLoteAssociation(lote)}
                                                    className="text-slate-100 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                                                    title="Remover da carteira"
                                                >
                                                    <TrashIcon className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-8 text-center text-white">
                                            Nenhum lote em negociação no momento.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Section 2: Agendamento e Observações */}
                <SchedulingSection corretorNome={corretorNome} />
            </div>
        </div>
    );
};



export default CorretorDetail;
