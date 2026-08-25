import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { PlusIcon, DeleteIcon, ArrowLeftIcon, EditIcon, PhotoIcon } from './ui/Icons';
import { uploadFile } from '../services/firebaseService';

interface UserManagementProps {
    onClose: () => void;
    currentUser: string;
    users: User[];
    setUsers: React.Dispatch<React.SetStateAction<User[]>>;
    onSaveUser: (user: User) => Promise<void>;
    onDeleteUser: (id: string) => Promise<void>;
}

const UserManagement: React.FC<UserManagementProps> = ({ onClose, currentUser, users, setUsers, onSaveUser, onDeleteUser }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [email, setEmail] = useState('');
    const [whatsapp, setWhatsapp] = useState('');
    const [foto, setFoto] = useState<File | string | undefined>(undefined);
    const [authProvider, setAuthProvider] = useState<'password' | 'google'>('password');
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [error, setError] = useState('');
    const [role, setRole] = useState<UserRole>('captador');

    useEffect(() => {
        if (editingUser) {
            setUsername(editingUser.username);
            setRole(editingUser.role);
            setEmail(editingUser.email || '');
            setWhatsapp(editingUser.whatsapp || '');
            setFoto(editingUser.foto);
            setAuthProvider(editingUser.authProvider || 'password');
            setPassword(''); // Clear password field for security
        } else {
            setUsername('');
            setRole('captador');
            setEmail('');
            setWhatsapp('');
            setFoto(undefined);
            setAuthProvider('password');
            setPassword('');
        }
    }, [editingUser]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!username.trim()) {
            setError('O nome de usuário é obrigatório.');
            return;
        }
        if (!editingUser && authProvider === 'password' && !password.trim()) {
            setError('A senha é obrigatória para novos usuários com login/senha.');
            return;
        }
        if (users.some(user => user.username === username && user.id !== editingUser?.id)) {
            setError('Este nome de usuário já existe.');
            return;
        }

        try {
            let fotoUrl = typeof foto === 'string' ? foto : '';
            if (foto instanceof File) {
                fotoUrl = await uploadFile(foto, `users/${Date.now()}_${foto.name}`);
            }

            const userData: User = {
                id: editingUser ? editingUser.id : '',
                username,
                role,
                email,
                whatsapp,
                foto: fotoUrl,
                authProvider,
                password: authProvider === 'password'
                    ? (password.trim() ? password : (editingUser?.password || ''))
                    : ''
            };

            await onSaveUser(userData);
            handleCancelEdit();
        } catch (err: any) {
            setError('Erro ao salvar usuário: ' + (err?.message || 'Tente novamente.'));
        }
    };

    const handleEditClick = (user: User) => {
        setEditingUser(user);
        setError('');
    };

    const handleCancelEdit = () => {
        setEditingUser(null);
        setUsername('');
        setRole('captador');
        setPassword('');
        setError('');
    };

    const getRoleLabel = (r: UserRole) => {
        switch (r) {
            case 'super_admin': return 'Super Admin';
            case 'investidor': return 'Investidor';
            case 'captador': return 'Captador';
            case 'corretor': return 'Corretor';
            case 'arquiteto': return 'Arquiteto';
            case 'engenheiro': return 'Engenheiro';
            case 'juridico': return 'Jurídico';
            default: return r;
        }
    };

    return (
        <div className="bg-slate-800/80 backdrop-blur-md p-6 sm:p-8 rounded-lg shadow-lg border border-slate-700 max-w-4xl mx-auto glass-card">
             <div className="flex justify-between items-center mb-6">
                <div>
                     <button onClick={onClose} className="flex items-center gap-2 text-sm font-semibold text-white hover:text-emerald-400 mb-2 transition-colors">
                        <ArrowLeftIcon />
                        Voltar para o Painel
                    </button>
                    <h2 className="text-2xl font-bold text-white tracking-tight">Gerenciamento de Usuários</h2>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Add/Edit User Form */}
                <div className="bg-slate-900/40 p-6 rounded-lg border border-slate-700/50">
                    <h3 className="text-lg font-semibold text-slate-200 mb-4">
                        {editingUser ? 'Editar Usuário' : 'Adicionar Novo Usuário'}
                    </h3>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="username" className="block text-sm font-medium text-white">Nome de Usuário</label>
                            <input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="mt-1 block w-full px-3 py-2 bg-slate-800/50 text-white border border-slate-700 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm transition-all"
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="role" className="block text-sm font-medium text-white">Tipo de Usuário (Cargo)</label>
                            <select
                                id="role"
                                value={role}
                                onChange={(e) => setRole(e.target.value as UserRole)}
                                className="mt-1 block w-full px-3 py-2 bg-slate-800/50 text-white border border-slate-700 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm transition-all"
                            >
                                <option value="super_admin">Super Admin (Acesso Total)</option>
                                <option value="investidor">Investidor (Área de Aquisições)</option>
                                <option value="captador">Captador (Gestão de Lotes)</option>
                                <option value="corretor">Corretor (Meus Lotes)</option>
                                <option value="arquiteto">Arquiteto (Projetos)</option>
                                <option value="engenheiro">Engenheiro (Obras/Eng)</option>
                                <option value="juridico">Jurídico (Doc/Legal)</option>
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-white">Email (Gmail para Google Login)</label>
                                <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="mt-1 block w-full px-3 py-2 bg-slate-800/50 text-white border border-slate-700 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm transition-all"
                                    placeholder="email@gmail.com"
                                />
                            </div>
                            <div>
                                <label htmlFor="whatsapp" className="block text-sm font-medium text-white">WhatsApp</label>
                                <input
                                    id="whatsapp"
                                    type="text"
                                    value={whatsapp}
                                    onChange={(e) => setWhatsapp(e.target.value)}
                                    className="mt-1 block w-full px-3 py-2 bg-slate-800/50 text-white border border-slate-700 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm transition-all"
                                    placeholder="(00) 00000-0000"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-white mb-2">Método de Acesso</label>
                            <div className="flex gap-4">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="radio" checked={authProvider === 'password'} onChange={() => setAuthProvider('password')} className="text-emerald-500 focus:ring-emerald-500" />
                                    <span className="text-sm text-white">Login/Senha</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="radio" checked={authProvider === 'google'} onChange={() => setAuthProvider('google')} className="text-emerald-500 focus:ring-emerald-500" />
                                    <span className="text-sm text-white">Gmail (Google)</span>
                                </label>
                            </div>
                        </div>

                        {authProvider === 'password' && (
                            <div>
                                <label htmlFor="password" className="block text-sm font-medium text-white">
                                    Senha {editingUser && '(Deixe em branco para não alterar)'}
                                </label>
                                <input
                                    id="password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="mt-1 block w-full px-3 py-2 bg-slate-800/50 text-white border border-slate-700 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm transition-all"
                                    required={!editingUser}
                                />
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-white mb-1">Foto do Usuário</label>
                            <div className="flex items-center gap-4">
                                <div className="h-12 w-12 rounded-full bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center">
                                    {foto ? (
                                        <img src={typeof foto === 'string' ? foto : URL.createObjectURL(foto)} alt="Preview" className="h-full w-full object-cover" />
                                    ) : (
                                        <PhotoIcon className="text-slate-100" />
                                    )}
                                </div>
                                <input
                                    type="file"
                                    onChange={(e) => setFoto(e.target.files?.[0])}
                                    className="text-xs text-white file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-slate-700 file:text-white hover:file:bg-slate-600 cursor-pointer"
                                    accept="image/*"
                                />
                            </div>
                        </div>
                        {error && <p className="text-red-400 text-sm">{error}</p>}
                        <div className="flex flex-col sm:flex-row gap-2">
                             {editingUser && (
                                <button type="button" onClick={handleCancelEdit} className="w-full justify-center bg-slate-700 text-white px-4 py-2 rounded-md hover:bg-slate-600 transition duration-300 shadow">
                                    Cancelar
                                </button>
                            )}
                            <button type="submit" className="w-full flex justify-center items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-md hover:bg-emerald-500 transition duration-300 shadow-lg shadow-emerald-900/20">
                                {editingUser ? 'Salvar Alterações' : <><PlusIcon /> Adicionar Usuário</>}
                            </button>
                        </div>
                    </form>
                </div>

                {/* User List */}
                <div className="bg-slate-900/40 p-6 rounded-lg border border-slate-700/50">
                    <h3 className="text-lg font-semibold text-slate-200 mb-4">Usuários Cadastrados</h3>
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                        {users.length > 0 ? (users || []).map(user => (
                            <div key={user.id} className="flex justify-between items-center bg-slate-800/60 p-3 rounded-md border border-slate-700/50">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-full bg-slate-700 border border-slate-600 overflow-hidden flex items-center justify-center flex-shrink-0">
                                        {user.foto ? (
                                            <img src={typeof user.foto === 'string' ? user.foto : '#'} alt={user.username} className="h-full w-full object-cover" />
                                        ) : (
                                            <span className="text-white font-bold">{user.username[0].toUpperCase()}</span>
                                        )}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-slate-100 font-bold">{user.username}</span>
                                        <span className="text-[9px] text-emerald-400 uppercase tracking-wider font-bold">{getRoleLabel(user.role)} • {user.authProvider}</span>
                                        <span className="text-[10px] text-white">{user.email || 'Sem email'}</span>
                                    </div>
                                </div>
                                {user.username !== currentUser ? (
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => handleEditClick(user)}
                                            className="text-emerald-500 hover:text-emerald-400 transition-colors"
                                            title="Editar Usuário"
                                        >
                                            <EditIcon className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => onDeleteUser(user.id)}
                                            className="text-red-500 hover:text-red-400 transition-colors"
                                            title="Excluir Usuário"
                                        >
                                            <DeleteIcon className="w-4 h-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <span className="text-[10px] px-2 py-1 bg-slate-700 text-white rounded border border-slate-600 italic">Você</span>
                                )}
                            </div>
                        )) : (
                            <p className="text-white text-center py-4">Nenhum usuário cadastrado.</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UserManagement;