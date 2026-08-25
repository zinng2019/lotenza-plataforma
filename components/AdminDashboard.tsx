import React, { useState } from 'react';
import { User } from '../types';
import { ArrowLeftIcon } from './ui/Icons';
import UserManagement from './UserManagement';

interface AdminDashboardProps {
  onBack: () => void;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  currentUser: string;
  onSaveUser: (user: User) => Promise<void>;
  onDeleteUser: (id: string) => Promise<void>;
  municipiosDiretorio?: any[];
  onSaveMunicipio?: (m: any) => Promise<void>;
  onDeleteMunicipio?: (id: string) => Promise<void>;
}

type AdminTab = 'users' | 'settings';

const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBack, users, setUsers, currentUser, onSaveUser, onDeleteUser,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('users');

  const tabs = [
    { key: 'users' as const,    label: 'Usuários',      color: 'emerald' },
    { key: 'settings' as const, label: 'Configurações', color: 'slate' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-white">
          <ArrowLeftIcon className="w-6 h-6" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white">Área Administrativa</h1>
          <p className="text-base text-white">Gerencie usuários e configurações do sistema</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-2">
          {tabs.map(t => {
            const active = activeTab === t.key;
            const colorMap: Record<string, string> = {
              emerald: active ? 'bg-emerald-600/10 border-emerald-500 text-white' : 'bg-slate-800/50 border-slate-700 text-white hover:border-slate-500',
              slate:   active ? 'bg-slate-600/20 border-slate-400 text-white'     : 'bg-slate-800/50 border-slate-700 text-white hover:border-slate-500',
            };
            return (
              <button key={t.key} onClick={() => setActiveTab(t.key)}
                className={`w-full px-4 py-3 rounded-xl border transition-all text-left font-bold text-base ${colorMap[t.color]}`}>
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-3">
          {activeTab === 'users' && (
            <UserManagement
              users={users} setUsers={setUsers} currentUser={currentUser}
              onClose={onBack} onSaveUser={onSaveUser} onDeleteUser={onDeleteUser}
            />
          )}
          {activeTab === 'settings' && (
            <div className="bg-slate-800 p-8 rounded-xl border border-slate-700 text-center">
              <h3 className="text-xl font-bold text-white">Configurações do Sistema</h3>
              <p className="text-white mt-2">Módulo em desenvolvimento.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
