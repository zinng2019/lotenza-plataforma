import React, { useMemo, useState } from 'react';
import { Lote, Agendamento } from '../types';
import { CalendarDaysIcon, ChevronDownIcon } from './ui/Icons';

interface AgendaDashboardProps {
  lotes: Lote[];
  onViewDetails: (loteId: string) => void;
}

const AgendaDashboard: React.FC<AgendaDashboardProps> = ({ lotes, onViewDetails }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const upcomingAgendamentos = useMemo(() => {
    const allAgendamentos: Agendamento[] = [];
    (lotes || []).forEach(lote => {
      if (lote && lote.agendamentos) {
        allAgendamentos.push(...lote.agendamentos);
      }
    });

    const now = new Date();
    return (allAgendamentos || []).filter(ag => new Date(ag.dataHora) > now)
      .sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime());
  }, [lotes]);

  const displayedAgendamentos = isExpanded ? upcomingAgendamentos : upcomingAgendamentos.slice(0, 5);
  
  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const isToday = date.toDateString() === today.toDateString();
    const isTomorrow = date.toDateString() === tomorrow.toDateString();
    
    const time = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    if(isToday) return `Hoje às ${time}`;
    if(isTomorrow) return `Amanhã às ${time}`;
    return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  };


  if (upcomingAgendamentos.length === 0) {
    return null; // Don't render the component if there are no upcoming meetings
  }

  return (
    <div className="p-4 bg-slate-800 rounded-lg shadow-sm border border-slate-700 mb-6">
      <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
        <CalendarDaysIcon /> Próximos Agendamentos
      </h3>
      <div className="space-y-3">
        {(displayedAgendamentos || []).map(ag => (
          <div key={ag.id} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center bg-slate-700/50 p-3 rounded-md">
            <div className="md:col-span-1">
                <p className="font-semibold text-emerald-400">{formatDateTime(ag.dataHora)}</p>
            </div>
            <div className="md:col-span-1">
                <p className="font-medium text-slate-200">{ag.assunto}</p>
                <p className="text-xs text-white">Participantes: {ag.participantes || 'N/A'}</p>
            </div>
            <div className="md:col-span-2">
                 <button 
                    onClick={() => onViewDetails(ag.loteId)} 
                    className="text-sm text-white hover:text-white hover:underline truncate text-left"
                    title={`Ver detalhes do lote em ${ag.nomeEmpreendimento}`}
                 >
                    {ag.nomeEmpreendimento}
                </button>
            </div>
          </div>
        ))}

        {upcomingAgendamentos.length > 5 && (
            <div className="text-center pt-2">
                <button onClick={() => setIsExpanded(!isExpanded)} className="text-sm text-emerald-400 hover:text-emerald-300 flex items-center justify-center w-full">
                    {isExpanded ? 'Mostrar menos' : `Mostrar todos (${upcomingAgendamentos.length})`}
                    <ChevronDownIcon />
                </button>
            </div>
        )}
      </div>
    </div>
  );
};

export default AgendaDashboard;