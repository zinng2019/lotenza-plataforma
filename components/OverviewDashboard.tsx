import React, { useState } from 'react';
import { Lote, View } from '../types';
import LegalDashboard from './LegalDashboard';
import EngineeringDashboard from './EngineeringDashboard';
import ArchitectureDashboard from './ArchitectureDashboard';
import MarketDashboard from './MarketDashboard';

interface OverviewDashboardProps {
    lotes: Lote[];
    setView: (view: View) => void;
    onViewDetails: (loteId: string) => void;
}

const OverviewDashboard: React.FC<OverviewDashboardProps> = ({ lotes, setView, onViewDetails }) => {
    const [activeTab, setActiveTab] = useState<'legal' | 'engineering' | 'architecture' | 'market'>('legal');

    return (
        <div className="flex flex-col h-full bg-[#11131c]">
            <div className="flex justify-between items-center px-6 py-4 border-b border-white/5 bg-[#151720]">
                <h1 className="text-2xl font-bold text-white">Visão Geral (Overview)</h1>
            </div>

            <div className="flex px-6 pt-4 space-x-4 border-b border-white/5 overflow-x-auto">
                <button
                    onClick={() => setActiveTab('legal')}
                    className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
                        activeTab === 'legal'
                            ? 'border-purple-500 text-purple-400'
                            : 'border-transparent text-white hover:text-gray-200'
                    }`}
                >
                    Jurídico
                </button>
                <button
                    onClick={() => setActiveTab('engineering')}
                    className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
                        activeTab === 'engineering'
                            ? 'border-blue-500 text-blue-400'
                            : 'border-transparent text-white hover:text-gray-200'
                    }`}
                >
                    Engenharia
                </button>
                <button
                    onClick={() => setActiveTab('architecture')}
                    className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
                        activeTab === 'architecture'
                            ? 'border-emerald-500 text-emerald-400'
                            : 'border-transparent text-white hover:text-gray-200'
                    }`}
                >
                    Arquitetura
                </button>
                <button
                    onClick={() => setActiveTab('market')}
                    className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
                        activeTab === 'market'
                            ? 'border-orange-500 text-orange-400'
                            : 'border-transparent text-white hover:text-gray-200'
                    }`}
                >
                    Mercadológica
                </button>
            </div>

            <div className="flex-1 overflow-auto">
                {activeTab === 'legal' && (
                    <LegalDashboard lotes={lotes} onBack={() => setView({ type: 'list-lotes' })} onViewDetails={onViewDetails} />
                )}
                {activeTab === 'engineering' && (
                    <EngineeringDashboard lotes={lotes} onBack={() => setView({ type: 'list-lotes' })} onViewDetails={onViewDetails} />
                )}
                {activeTab === 'architecture' && (
                    <ArchitectureDashboard lotes={lotes} onBack={() => setView({ type: 'list-lotes' })} onViewDetails={onViewDetails} />
                )}
                {activeTab === 'market' && (
                    <MarketDashboard lotes={lotes} onBack={() => setView({ type: 'list-lotes' })} onViewDetails={onViewDetails} />
                )}
            </div>
        </div>
    );
};

export default OverviewDashboard;
