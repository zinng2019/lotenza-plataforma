import React, { useState } from 'react';
import { View } from '../types';
import { ArrowLeftIcon, DocumentTextIcon, PlusIcon, DeleteIcon } from './ui/Icons';

interface Props { setView: (v: View) => void; }

interface Conta { id: string; descricao: string; valor: number; vencimento: string; categoria: string; status: 'pendente' | 'pago' | 'vencido'; }

const CATEGORIAS = ['Cartório', 'Assessoria Jurídica', 'Topografia', 'Licenças', 'Taxas Municipais', 'Engenharia', 'Outros'];

const fmtBRL = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

const ContasPagarDashboard: React.FC<Props> = ({ setView }) => {
    const [contas, setContas] = useState<Conta[]>(() => {
        try { return JSON.parse(localStorage.getItem('lotenza_contas_pagar') || '[]'); } catch { return []; }
    });
    const [form, setForm] = useState({ descricao: '', valor: '', vencimento: '', categoria: 'Outros' });
    const [showForm, setShowForm] = useState(false);

    const save = (list: Conta[]) => { setContas(list); localStorage.setItem('lotenza_contas_pagar', JSON.stringify(list)); };

    const addConta = () => {
        if (!form.descricao || !form.valor) return;
        const hoje = new Date();
        const venc = form.vencimento ? new Date(form.vencimento) : null;
        const status: Conta['status'] = venc && venc < hoje ? 'vencido' : 'pendente';
        save([...contas, { id: Date.now().toString(), descricao: form.descricao, valor: parseFloat(form.valor.replace(',', '.')), vencimento: form.vencimento, categoria: form.categoria, status }]);
        setForm({ descricao: '', valor: '', vencimento: '', categoria: 'Outros' });
        setShowForm(false);
    };

    const togglePago = (id: string) => save(contas.map(c => c.id === id ? { ...c, status: c.status === 'pago' ? 'pendente' : 'pago' } : c));
    const deletar = (id: string) => save(contas.filter(c => c.id !== id));

    const pendentes = contas.filter(c => c.status !== 'pago');
    const pagas = contas.filter(c => c.status === 'pago');
    const totalPendente = pendentes.reduce((s, c) => s + c.valor, 0);
    const totalPago = pagas.reduce((s, c) => s + c.valor, 0);

    const catColors: Record<string, string> = {
        'Cartório': 'bg-blue-500/20 text-blue-300', 'Assessoria Jurídica': 'bg-purple-500/20 text-purple-300',
        'Topografia': 'bg-cyan-500/20 text-cyan-300', 'Licenças': 'bg-amber-500/20 text-amber-300',
        'Taxas Municipais': 'bg-rose-500/20 text-rose-300', 'Engenharia': 'bg-emerald-500/20 text-emerald-300',
        'Outros': 'bg-slate-500/20 text-white',
    };

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={() => setView({ type: 'painel' })} className="p-2 rounded-lg bg-[#151720] hover:bg-[#1e202d] transition-colors border" style={{ borderColor: 'rgba(255,255,255,0.07)', color: '#ffffff' }}>
                        <ArrowLeftIcon className="w-5 h-5" />
                    </button>
                    <div>
                        <h2 className="text-2xl font-black flex items-center gap-3" style={{ color: '#0f172a' }}>
                            Contas a Pagar
                        </h2>
                        <p className="text-sm font-semibold mt-0.5" style={{ color: '#334155' }}>Gestão de contas e despesas gerais</p>
                    </div>
                </div>
                <button onClick={() => setShowForm(s => !s)} className="flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition-colors text-sm">
                    <PlusIcon className="w-4 h-4" /> Nova Conta
                </button>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-3 gap-4">
                <div className="rounded-2xl p-5 text-center shadow-xl border" style={{ backgroundColor: '#151720', borderColor: 'rgba(244, 63, 94, 0.3)' }}>
                    <div className="text-3xl font-black text-rose-400">{fmtBRL(totalPendente)}</div>
                    <div className="text-sm text-rose-300 mt-1 font-bold">A Pagar</div>
                </div>
                <div className="rounded-2xl p-5 text-center shadow-xl border" style={{ backgroundColor: '#151720', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
                    <div className="text-3xl font-black text-emerald-400">{fmtBRL(totalPago)}</div>
                    <div className="text-sm text-emerald-300 mt-1 font-bold">Já Pago</div>
                </div>
                <div className="rounded-2xl p-5 text-center shadow-xl border" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)' }}>
                    <div className="text-3xl font-black text-white">{contas.length}</div>
                    <div className="text-sm mt-1 font-bold" style={{ color: 'rgba(255,255,255,0.6)' }}>Total de Contas</div>
                </div>
            </div>

            {/* Form */}
            {showForm && (
                <div className="bg-slate-800/80 rounded-2xl border border-rose-500/30 p-5 space-y-3">
                    <p className="text-sm font-bold text-rose-300 uppercase tracking-wider">Nova Conta</p>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                            <input value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} placeholder="Descrição da conta" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-rose-400" />
                        </div>
                        <input value={form.valor} onChange={e => setForm(f => ({ ...f, valor: e.target.value }))} placeholder="Valor (R$)" className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-rose-400" />
                        <input type="date" value={form.vencimento} onChange={e => setForm(f => ({ ...f, vencimento: e.target.value }))} className="px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-rose-400" />
                        <select value={form.categoria} onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))} className="col-span-2 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-rose-400">
                            {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
                        </select>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={addConta} className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-sm transition-colors">+ Adicionar</button>
                        <button onClick={() => setShowForm(false)} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-xl text-sm transition-colors">Cancelar</button>
                    </div>
                </div>
            )}

            {/* Lista */}
            <div className="rounded-2xl overflow-hidden shadow-xl" style={{ backgroundColor: '#151720', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: 'rgba(255,255,255,0.05)', backgroundColor: '#0e1018' }}>
                    <h3 className="text-base font-bold text-white">Contas Pendentes ({pendentes.length})</h3>
                </div>
                {pendentes.length === 0 ? (
                    <p className="text-center py-10 text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>Nenhuma conta pendente.</p>
                ) : (
                    <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                        {pendentes.map(c => {
                            const isVencida = c.status === 'vencido';
                            return (
                                <div key={c.id} className={`flex items-center gap-4 px-6 py-4 hover:bg-slate-700/20 transition-colors ${isVencida ? 'bg-red-500/5' : ''}`}>
                                    <button onClick={() => togglePago(c.id)} className={`w-5 h-5 rounded-full border-2 flex-shrink-0 transition-colors ${isVencida ? 'border-red-400' : 'border-slate-500 hover:border-emerald-400'}`} />
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-white text-sm">{c.descricao}</p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${catColors[c.categoria] || catColors['Outros']}`}>{c.categoria}</span>
                                            {c.vencimento && <span className={`text-xs ${isVencida ? 'text-red-400 font-bold' : 'text-white'}`}>{isVencida ? '⚠ Vencida · ' : ''}{new Date(c.vencimento).toLocaleDateString('pt-BR')}</span>}
                                        </div>
                                    </div>
                                    <p className="font-black text-white text-sm flex-shrink-0">{fmtBRL(c.valor)}</p>
                                    <button onClick={() => deletar(c.id)} className="p-1.5 text-white hover:text-red-400 rounded-lg hover:bg-red-400/10 transition-colors">
                                        <DeleteIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {pagas.length > 0 && (
                <div className="rounded-2xl overflow-hidden shadow-xl mt-4" style={{ backgroundColor: '#151720', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div className="px-6 py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)', backgroundColor: '#0e1018' }}>
                        <h3 className="text-sm font-bold text-white">Contas Pagas ({pagas.length})</h3>
                    </div>
                    <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                        {pagas.map(c => (
                            <div key={c.id} className="flex items-center gap-4 px-6 py-3 opacity-60">
                                <button onClick={() => togglePago(c.id)} className="w-5 h-5 rounded-full bg-emerald-500 border-2 border-emerald-400 flex-shrink-0" />
                                <p className="flex-1 text-white text-sm line-through">{c.descricao}</p>
                                <p className="text-white text-sm">{fmtBRL(c.valor)}</p>
                                <button onClick={() => deletar(c.id)} className="p-1.5 text-slate-100 hover:text-red-400 rounded-lg transition-colors"><DeleteIcon className="w-4 h-4" /></button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ContasPagarDashboard;
