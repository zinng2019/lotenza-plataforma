import React, { useState } from 'react';
import { Lote } from '../types';
import TerrenoList from './TerrenoList';
import GeneralDashboard from './GeneralDashboard';
import { ChartPieIcon, BanknotesIcon, ClockIcon, ArchiveBoxIcon, PlusIcon, ListBulletIcon } from './ui/Icons';

interface TerrenoPageProps {
    lotes: Lote[];
    onAddNew: () => void;
    onEdit: (id: string) => void;
    onDelete: (id: string) => void;
    onViewDetails: (id: string) => void;
    onViewCorretor: (nome: string) => void;
}

const TerrenoPage: React.FC<TerrenoPageProps> = ({
    lotes,
    onAddNew,
    onEdit,
    onDelete,
    onViewDetails,
    onViewCorretor
}) => {
    const [activeTab, setActiveTab] = useState('dashboard');

    // Filter only terrains for the dashboard (TerrenoList filters internally, but GeneralDashboard needs filtered data)
    const terrenos = (lotes || []).filter(l => l.tipoAtivo === 'Terreno');

    const renderTabButton = (id: string, label: string, icon: React.ReactNode) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-6 py-3 font-medium text-sm transition-colors border-b-2 ${activeTab === id
                ? 'border-emerald-500 text-emerald-400 bg-slate-800/50'
                : 'border-transparent text-white hover:text-slate-200 hover:bg-slate-800/30'
                }`}
        >
            {icon}
            {label}
        </button>
    );

    return (
        <div className="space-y-6">
            {/* Tabs Header */}
            <div className="bg-slate-900 border-b border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-4 pr-0 sm:pr-4">
                <div className="flex overflow-x-auto w-full sm:w-auto scrollbar-thin scrollbar-thumb-slate-700">
                    {renderTabButton('dashboard', 'Painel Geral', <ListBulletIcon className="w-4 h-4" />)}
                    {renderTabButton('analise', 'Análise Geral', <ChartPieIcon className="w-4 h-4" />)}
                    {renderTabButton('aquisicao', 'Aquisição', <BanknotesIcon className="w-4 h-4" />)}
                    {renderTabButton('andamento', 'Em Andamento', <ClockIcon className="w-4 h-4" />)}
                    {renderTabButton('arquivados', 'Arquivados', <ArchiveBoxIcon className="w-4 h-4" />)}
                </div>
                <div className="px-4 pb-3 sm:px-0 sm:pb-0">
                    <button
                        onClick={onAddNew}
                        className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-sm px-4 py-2 transition-colors shadow-lg shadow-emerald-900/40 whitespace-nowrap"
                    >
                        <PlusIcon className="w-4 h-4" />
                        Novo Terreno
                    </button>
                </div>
            </div>

            {/* Tab Content */}
            <div className="min-h-[500px]">
                {activeTab === 'dashboard' && (
                    <div className="animate-fade-in">
                        <TerrenoList
                            lotes={lotes}
                            onAddNew={onAddNew}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onViewDetails={onViewDetails}
                            onViewCorretor={onViewCorretor}
                            title="Todos os Terrenos"
                        />
                    </div>
                )}

                {activeTab === 'analise' && (
                    <div className="animate-fade-in">
                        <GeneralDashboard lotes={terrenos} />
                    </div>
                )}

                {activeTab === 'aquisicao' && (
                    <div className="animate-fade-in">
                        <TerrenoList
                            lotes={lotes}
                            onAddNew={onAddNew}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onViewDetails={onViewDetails}
                            onViewCorretor={onViewCorretor}
                            title="Terrenos em Aquisição"
                            filterStatus={['Aquisição']}
                        />
                    </div>
                )}

                {activeTab === 'andamento' && (
                    <div className="animate-fade-in">
                        <TerrenoList
                            lotes={lotes}
                            onAddNew={onAddNew}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onViewDetails={onViewDetails}
                            onViewCorretor={onViewCorretor}
                            title="Terrenos em Andamento"
                            filterStatus={['Em análise', 'Negociando']}
                        />
                    </div>
                )}

                {activeTab === 'arquivados' && (
                    <div className="animate-fade-in">
                        <TerrenoList
                            lotes={lotes}
                            onAddNew={onAddNew}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onViewDetails={onViewDetails}
                            onViewCorretor={onViewCorretor}
                            title="Terrenos Arquivados"
                            filterStatus={['Arquivada']}
                        />
                    </div>
                )}
            </div>
        </div>
    );
};

export default TerrenoPage;
