import React, { useState } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import {
    CalendarIcon,
    DocumentTextIcon,
    TrashIcon
} from './ui/Icons';

interface SchedulingSectionProps {
    corretorNome: string;
}

const SchedulingSection: React.FC<SchedulingSectionProps> = ({ corretorNome }) => {
    const [notes, setNotes] = useLocalStorage<string>(`broker_notes_${corretorNome}`, '');
    const [appointments, setAppointments] = useLocalStorage<{ date: string, desc: string }[]>(`broker_appointments_${corretorNome}`, []);

    // Simple state for new appointment input
    const [newAppDate, setNewAppDate] = useState('');
    const [newAppDesc, setNewAppDesc] = useState('');

    const addAppointment = () => {
        if (!newAppDate || !newAppDesc) return;
        const newApp = { date: newAppDate, desc: newAppDesc };
        setAppointments([...appointments, newApp].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
        setNewAppDate('');
        setNewAppDesc('');
    };

    const removeAppointment = (index: number) => {
        const newApps = [...appointments];
        newApps.splice(index, 1);
        setAppointments(newApps);
    }

    return (
        <div className="space-y-6">
            {/* Observações */}
            <div className="bg-slate-800 rounded-lg shadow-md border border-slate-700 p-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <DocumentTextIcon className="w-6 h-6" /> Observações
                </h2>
                <textarea
                    value={notes || ''}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Digite observações importantes sobre este corretor..."
                    className="w-full h-32 bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                />
            </div>

            {/* Agendamento */}
            <div className="bg-slate-800 rounded-lg shadow-md border border-slate-700 p-6 transition-all">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <CalendarIcon className="w-6 h-6" /> Agendamentos
                </h2>

                {/* Form */}
                <div className="flex flex-col sm:flex-row gap-2 mb-4">
                    <input
                        type="datetime-local"
                        value={newAppDate}
                        onChange={(e) => setNewAppDate(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                    />
                    <input
                        type="text"
                        placeholder="Descrição do agendamento..."
                        value={newAppDesc}
                        onChange={(e) => setNewAppDesc(e.target.value)}
                        className="flex-grow bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                    />
                    <button
                        onClick={addAppointment}
                        disabled={!newAppDate || !newAppDesc}
                        className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 disabled:text-white text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                    >
                        Adicionar
                    </button>
                </div>

                {/* List */}
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                    {Array.isArray(appointments) && appointments.length > 0 ? (appointments || []).map((app, idx) => (
                        <div key={idx} className="flex justify-between items-start bg-slate-700/30 p-3 rounded-md border border-slate-700/50 group">
                            <div>
                                <div className="text-emerald-400 font-medium text-sm">
                                    {new Date(app.date).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                                </div>
                                <div className="text-white text-sm mt-0.5">{app.desc}</div>
                            </div>
                            <button
                                onClick={() => removeAppointment(idx)}
                                className="text-white hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <TrashIcon className="w-4 h-4" />
                            </button>
                        </div>
                    )) : (
                        <p className="text-center text-white py-4 text-sm">Nenhum agendamento registrado.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SchedulingSection;
