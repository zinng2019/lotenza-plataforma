import React, { useMemo, useState } from 'react';
import { Lote, View } from '../types';
import {
    UserIcon, MapPinIcon, PhoneIcon, EnvelopeIcon, ArrowLeftIcon,
    IdentificationIcon, BuildingOffice2Icon, BriefcaseIcon, WhatsAppIcon
} from './ui/Icons';

import { ProprietarioProfile } from '../types';

interface ProprietarioDetailProps {
    proprietarioNome: string;
    lotes: Lote[];
    setView: React.Dispatch<React.SetStateAction<View>>;
    proprietarioProfile?: ProprietarioProfile;
}

const fmtBRL = (v: number) => v >= 1_000_000
    ? `R$ ${(v / 1_000_000).toFixed(1)}M`
    : v >= 1_000 ? `R$ ${(v / 1_000).toFixed(0)}K`
    : `R$ ${v.toLocaleString('pt-BR')}`;

const ProprietarioDetail: React.FC<ProprietarioDetailProps> = ({ proprietarioNome, lotes, setView, proprietarioProfile }) => {
    const [tab, setTab] = useState<'lotes' | 'terrenos'>('lotes');

    const { ownerLotes, ownerTerrenos, info } = useMemo(() => {
        const all = (lotes || []).filter(l => l.nomeProprietario === proprietarioNome);
        const ownerLotes = all.filter(l => l.tipoAtivo !== 'Terreno');
        const ownerTerrenos = all.filter(l => l.tipoAtivo === 'Terreno');
        const ref = all[0];
        const info = ref ? {
            cpf: ref.cpfProprietario,
            rg: ref.rgProprietario,
            telefone: ref.telefoneProprietario,
            whatsapp: ref.whatsappProprietario,
            email: ref.emailProprietario,
            endereco: ref.enderecoProprietario,
            profissao: ref.profissaoProprietario,
            estadoCivil: ref.estadoCivilProprietario,
            conjuge: ref.conjugeProprietario,
            cidade: ref.cidade,
            estado: ref.estado,
        } : proprietarioProfile ? {
            cpf: proprietarioProfile.cpf,
            telefone: proprietarioProfile.telefone,
            whatsapp: proprietarioProfile.whatsapp,
            email: proprietarioProfile.email,
        } : null;
        return { ownerLotes, ownerTerrenos, info };
    }, [lotes, proprietarioNome, proprietarioProfile]);

    const valorTotal = useMemo(() => {
        return [...ownerLotes, ...ownerTerrenos].reduce((s, l) => s + (l.valorAVista || 0), 0);
    }, [ownerLotes, ownerTerrenos]);

    const initials = (nome: string) =>
        nome.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

    if (!info && !proprietarioProfile && ownerLotes.length === 0 && ownerTerrenos.length === 0) {
        return (
            <div className="text-center py-20 text-white">
                <h2 className="text-xl font-bold">Proprietário não encontrado.</h2>
                <button onClick={() => setView({ type: 'list-proprietarios' })} className="mt-4 text-orange-400 hover:text-orange-300 font-semibold">
                    ← Voltar para Proprietários
                </button>
            </div>
        );
    }

    const tabItems = tab === 'lotes' ? ownerLotes : ownerTerrenos;

    return (
        <div className="space-y-5">
            {/* Voltar */}
            <button
                onClick={() => setView({ type: 'list-proprietarios' })}
                className="flex items-center gap-2 text-sm text-white hover:text-white transition-colors"
            >
                <ArrowLeftIcon className="w-4 h-4" /> Voltar para Proprietários
            </button>

            {/* Header card */}
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-6">
                <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
                    {/* Avatar */}
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white font-black text-2xl flex-shrink-0 shadow-xl shadow-orange-500/20">
                        {initials(proprietarioNome)}
                    </div>

                    {/* Nome + info principal */}
                    <div className="flex-1 min-w-0">
                        <h1 className="text-2xl font-black text-white mb-1">{proprietarioNome}</h1>
                        <div className="flex flex-wrap gap-3 mt-2">
                            {info?.cpf && (
                                <span className="flex items-center gap-1.5 text-sm text-white bg-slate-700/60 px-3 py-1 rounded-full border border-slate-600">
                                    <IdentificationIcon className="w-3.5 h-3.5 text-orange-400" /> {info.cpf}
                                </span>
                            )}
                            {info?.rg && (
                                <span className="flex items-center gap-1.5 text-sm text-white bg-slate-700/60 px-3 py-1 rounded-full border border-slate-600">
                                    <IdentificationIcon className="w-3.5 h-3.5 text-white" /> RG: {info.rg}
                                </span>
                            )}
                            {(info?.cidade || info?.estado) && (
                                <span className="flex items-center gap-1.5 text-sm text-white bg-slate-700/60 px-3 py-1 rounded-full border border-slate-600">
                                    <MapPinIcon className="w-3.5 h-3.5 text-orange-400" />
                                    {[info.cidade, info.estado].filter(Boolean).join('/')}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Contatos */}
                    <div className="flex flex-col gap-2 flex-shrink-0">
                        {info?.telefone && (
                            <a href={`tel:${info.telefone}`} className="flex items-center gap-2 text-sm text-white/80 hover:text-white transition-colors">
                                <PhoneIcon className="w-4 h-4 text-orange-400" /> {info.telefone}
                            </a>
                        )}
                        {info?.whatsapp && (
                            <a href={`https://wa.me/${info.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-white/80 hover:text-green-400 transition-colors">
                                <WhatsAppIcon className="w-4 h-4 text-green-500" /> {info.whatsapp}
                            </a>
                        )}
                        {info?.email && (
                            <a href={`mailto:${info.email}`} className="flex items-center gap-2 text-sm text-white/80 hover:text-orange-400 transition-colors">
                                <EnvelopeIcon className="w-4 h-4 text-orange-400" /> {info.email}
                            </a>
                        )}
                    </div>
                </div>

                {/* Info extra */}
                {(info?.profissao || info?.estadoCivil || info?.conjuge || info?.endereco) && (
                    <div className="mt-5 pt-5 border-t border-slate-700 grid grid-cols-2 md:grid-cols-4 gap-4">
                        {info?.profissao && (
                            <div className="flex items-start gap-2">
                                <BriefcaseIcon className="w-4 h-4 text-white mt-0.5 flex-shrink-0" />
                                <div>
                                    <p className="text-xs text-white uppercase font-bold tracking-wider">Profissão</p>
                                    <p className="text-sm text-white font-semibold mt-0.5">{info.profissao}</p>
                                </div>
                            </div>
                        )}
                        {info?.estadoCivil && (
                            <div className="flex items-start gap-2">
                                <UserIcon className="w-4 h-4 text-white mt-0.5 flex-shrink-0" />
                                <div>
                                    <p className="text-xs text-white uppercase font-bold tracking-wider">Estado Civil</p>
                                    <p className="text-sm text-white font-semibold mt-0.5">{info.estadoCivil}</p>
                                </div>
                            </div>
                        )}
                        {info?.conjuge && (
                            <div className="flex items-start gap-2">
                                <UserIcon className="w-4 h-4 text-white mt-0.5 flex-shrink-0" />
                                <div>
                                    <p className="text-xs text-white uppercase font-bold tracking-wider">Cônjuge</p>
                                    <p className="text-sm text-white font-semibold mt-0.5">{info.conjuge}</p>
                                </div>
                            </div>
                        )}
                        {info?.endereco && (
                            <div className="flex items-start gap-2 md:col-span-2">
                                <MapPinIcon className="w-4 h-4 text-white mt-0.5 flex-shrink-0" />
                                <div>
                                    <p className="text-xs text-white uppercase font-bold tracking-wider">Endereço</p>
                                    <p className="text-sm text-white font-semibold mt-0.5">{info.endereco}</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-800/60 border border-emerald-500/30 rounded-xl p-4 text-center">
                    <p className="text-2xl font-black text-emerald-300">{ownerLotes.length}</p>
                    <p className="text-sm text-white font-semibold mt-1">Lotes</p>
                </div>
                <div className="bg-slate-800/60 border border-blue-500/30 rounded-xl p-4 text-center">
                    <p className="text-2xl font-black text-blue-300">{ownerTerrenos.length}</p>
                    <p className="text-sm text-white font-semibold mt-1">Terrenos</p>
                </div>
                <div className="bg-slate-800/60 border border-yellow-500/30 rounded-xl p-4 text-center">
                    <p className="text-2xl font-black text-yellow-300">{fmtBRL(valorTotal)}</p>
                    <p className="text-sm text-white font-semibold mt-1">Valor Total</p>
                </div>
            </div>

            {/* Tabs + lista */}
            <div className="bg-slate-800/60 border border-slate-700 rounded-xl overflow-hidden">
                <div className="flex border-b border-slate-700">
                    <button
                        onClick={() => setTab('lotes')}
                        className={`flex items-center gap-2 px-5 py-3.5 text-sm font-bold transition-colors ${tab === 'lotes' ? 'text-emerald-400 border-b-2 border-emerald-400 bg-emerald-500/5' : 'text-white hover:text-white'}`}
                    >
                        <BuildingOffice2Icon className="w-4 h-4" />
                        Lotes ({ownerLotes.length})
                    </button>
                    <button
                        onClick={() => setTab('terrenos')}
                        className={`flex items-center gap-2 px-5 py-3.5 text-sm font-bold transition-colors ${tab === 'terrenos' ? 'text-blue-400 border-b-2 border-blue-400 bg-blue-500/5' : 'text-white hover:text-white'}`}
                    >
                        <MapPinIcon className="w-4 h-4" />
                        Terrenos ({ownerTerrenos.length})
                    </button>
                </div>

                {tabItems.length > 0 ? (
                    <div className="divide-y divide-slate-700/50">
                        {tabItems.map(item => (
                            <button
                                key={item.id}
                                onClick={() => setView({ type: 'detail-lote', loteId: item.id })}
                                className="w-full text-left px-5 py-4 hover:bg-slate-700/40 transition-colors group flex items-center gap-4"
                            >
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${tab === 'lotes' ? 'bg-emerald-500/15 border border-emerald-500/30' : 'bg-blue-500/15 border border-blue-500/30'}`}>
                                    {tab === 'lotes'
                                        ? <BuildingOffice2Icon className="w-5 h-5 text-emerald-400" />
                                        : <MapPinIcon className="w-5 h-5 text-blue-400" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className={`text-base font-bold text-white truncate group-hover:${tab === 'lotes' ? 'text-emerald-400' : 'text-blue-400'} transition-colors`}>
                                        {item.nomeEmpreendimento || 'Sem nome'}
                                    </p>
                                    <p className="text-sm text-white/55">{[item.cidade, item.estado].filter(Boolean).join('/')}</p>
                                </div>
                                <div className="flex-shrink-0 text-right">
                                    {item.valorAVista > 0 && (
                                        <p className={`text-sm font-bold ${tab === 'lotes' ? 'text-emerald-300' : 'text-blue-300'}`}>
                                            {fmtBRL(item.valorAVista)}
                                        </p>
                                    )}
                                    {item.metragem && tab === 'terrenos' && (
                                        <p className="text-xs text-white">{item.metragem.toLocaleString('pt-BR')} m²</p>
                                    )}
                                    {item.status && (
                                        <p className="text-xs text-white mt-0.5">{item.status}</p>
                                    )}
                                </div>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="py-12 flex flex-col items-center justify-center text-white/30">
                        {tab === 'lotes'
                            ? <BuildingOffice2Icon className="w-10 h-10 mb-2 opacity-30" />
                            : <MapPinIcon className="w-10 h-10 mb-2 opacity-30" />}
                        <p className="text-sm">Nenhum {tab === 'lotes' ? 'lote' : 'terreno'} vinculado</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProprietarioDetail;
