import React, { useState, useMemo } from 'react';
import { ArrowLeftIcon, PlusIcon, DeleteIcon, PencilIcon } from './ui/Icons';

export interface CronogramaTask {
    id: string; fase: string; descricao: string;
    inicio: number; duracao: number;
    progresso: number; status: 'planejado' | 'em-andamento' | 'concluido' | 'atrasado';
}

interface Props {
    hipoteseTitulo: string; loteNome: string;
    cronograma: CronogramaTask[];
    onUpdate: (tasks: CronogramaTask[]) => void;
    onBack: () => void;
}

const FASES: { nome: string; cor: string; bg: string; dot: string }[] = [
    { nome: 'Pré-Construção',  cor: 'text-blue-300',    bg: 'bg-blue-500',    dot: 'bg-blue-400' },
    { nome: 'Construção',      cor: 'text-emerald-300', bg: 'bg-emerald-500', dot: 'bg-emerald-400' },
    { nome: 'Comercialização', cor: 'text-amber-300',   bg: 'bg-amber-500',   dot: 'bg-amber-400' },
    { nome: 'Entrega',         cor: 'text-violet-300',  bg: 'bg-violet-500',  dot: 'bg-violet-400' },
];

const STATUS_META: Record<CronogramaTask['status'], { label: string; color: string; dot: string }> = {
    'planejado':    { label: 'Planejado',    color: 'text-white', dot: 'bg-slate-500' },
    'em-andamento': { label: 'Em andamento', color: 'text-blue-400',  dot: 'bg-blue-400' },
    'concluido':    { label: 'Concluído',    color: 'text-green-400', dot: 'bg-green-400' },
    'atrasado':     { label: 'Atrasado',     color: 'text-red-400',   dot: 'bg-red-400' },
};

const FASE_COLOR_BAR: Record<string, string> = {
    'Pré-Construção':  'bg-blue-500',
    'Construção':      'bg-emerald-500',
    'Comercialização': 'bg-amber-500',
    'Entrega':         'bg-violet-500',
};

const SUGESTOES_TAREFAS: Record<string, Array<{ descricao: string; duracao: number; inicio: number }>> = {
    'Pré-Construção':  [
        { descricao: 'Aquisição do Terreno', duracao: 2, inicio: 0 },
        { descricao: 'Due Diligence Jurídica', duracao: 2, inicio: 0 },
        { descricao: 'Projetos de Arquitetura', duracao: 4, inicio: 2 },
        { descricao: 'Projetos de Engenharia', duracao: 3, inicio: 3 },
        { descricao: 'Aprovação na Prefeitura', duracao: 3, inicio: 5 },
        { descricao: 'Licença Ambiental', duracao: 2, inicio: 4 },
        { descricao: 'Registro de Incorporação', duracao: 2, inicio: 6 },
    ],
    'Construção': [
        { descricao: 'Serviços Preliminares / Canteiro', duracao: 1, inicio: 8 },
        { descricao: 'Fundação', duracao: 3, inicio: 9 },
        { descricao: 'Estrutura de Concreto', duracao: 6, inicio: 12 },
        { descricao: 'Alvenaria e Vedação', duracao: 3, inicio: 16 },
        { descricao: 'Cobertura', duracao: 2, inicio: 17 },
        { descricao: 'Instalações Elétricas e Hidráulicas', duracao: 4, inicio: 18 },
        { descricao: 'Esquadrias e Vidros', duracao: 2, inicio: 20 },
        { descricao: 'Revestimentos e Acabamentos', duracao: 4, inicio: 20 },
        { descricao: 'Pintura', duracao: 2, inicio: 23 },
        { descricao: 'Áreas Externas e Paisagismo', duracao: 2, inicio: 24 },
    ],
    'Comercialização': [
        { descricao: 'Pré-lançamento / Captação', duracao: 3, inicio: 6 },
        { descricao: 'Lançamento Oficial', duracao: 1, inicio: 8 },
        { descricao: 'Vendas e Contratos', duracao: 18, inicio: 8 },
        { descricao: 'Repasse Financeiro (banco)', duracao: 4, inicio: 24 },
    ],
    'Entrega': [
        { descricao: 'Vistoria e Testes', duracao: 1, inicio: 25 },
        { descricao: 'Habite-se', duracao: 1, inicio: 25 },
        { descricao: 'Entrega das Chaves', duracao: 2, inicio: 26 },
        { descricao: 'Assistência Técnica (pós-obra)', duracao: 6, inicio: 27 },
    ],
};

const CronogramaHipotesePage: React.FC<Props> = ({ hipoteseTitulo, loteNome, cronograma, onUpdate, onBack }) => {
    const [tasks, setTasks] = useState<CronogramaTask[]>(cronograma);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ fase: 'Pré-Construção', descricao: '', inicio: '0', duracao: '1', status: 'planejado' as CronogramaTask['status'] });
    const [editingId, setEditingId] = useState<string | null>(null);

    const persist = (t: CronogramaTask[]) => { setTasks(t); onUpdate(t); };

    const totalMeses = useMemo(() => Math.max(24, ...tasks.map(t => t.inicio + t.duracao), 0), [tasks]);

    const addTask = () => {
        if (!form.descricao) return;
        const t: CronogramaTask = { id: editingId || Date.now().toString(), fase: form.fase, descricao: form.descricao, inicio: Number(form.inicio) || 0, duracao: Number(form.duracao) || 1, progresso: editingId ? (tasks.find(x => x.id === editingId)?.progresso || 0) : 0, status: form.status };
        persist(editingId ? tasks.map(x => x.id === editingId ? t : x) : [...tasks, t]);
        setForm({ fase: 'Pré-Construção', descricao: '', inicio: '0', duracao: '1', status: 'planejado' });
        setShowForm(false); setEditingId(null);
    };

    const startEdit = (t: CronogramaTask) => {
        setEditingId(t.id);
        setForm({ fase: t.fase, descricao: t.descricao, inicio: String(t.inicio), duracao: String(t.duracao), status: t.status });
        setShowForm(true);
    };

    const delTask = (id: string) => persist(tasks.filter(t => t.id !== id));

    const setProgress = (id: string, v: number) => {
        const newTasks = tasks.map(t => t.id === id ? { ...t, progresso: v, status: v === 100 ? 'concluido' : v > 0 ? 'em-andamento' : t.status } : t);
        persist(newTasks);
    };

    const addSugestao = (fase: string, sug: { descricao: string; duracao: number; inicio: number }) => {
        const t: CronogramaTask = { id: Date.now().toString(), fase, descricao: sug.descricao, inicio: sug.inicio, duracao: sug.duracao, progresso: 0, status: 'planejado' };
        persist([...tasks, t]);
    };

    // Months header
    const meses = Array.from({ length: totalMeses }, (_, i) => i + 1);
    const faseSort = FASES.map(f => f.nome);
    const tasksSorted = [...tasks].sort((a, b) => {
        const fa = faseSort.indexOf(a.fase), fb = faseSort.indexOf(b.fase);
        if (fa !== fb) return fa - fb;
        return a.inicio - b.inicio;
    });

    const stats = {
        total: tasks.length,
        concluidos: tasks.filter(t => t.status === 'concluido').length,
        emAndamento: tasks.filter(t => t.status === 'em-andamento').length,
        atrasados: tasks.filter(t => t.status === 'atrasado').length,
        progressoMedio: tasks.length > 0 ? Math.round(tasks.reduce((s, t) => s + t.progresso, 0) / tasks.length) : 0,
        duracaoTotal: tasks.length > 0 ? Math.max(...tasks.map(t => t.inicio + t.duracao)) : 0,
    };

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white transition-colors"><ArrowLeftIcon className="w-5 h-5" /></button>
                    <div>
                        <h2 className="text-2xl font-black text-white flex items-center gap-2">📅 Cronograma</h2>
                        <p className="text-white text-sm mt-0.5">{hipoteseTitulo} · <span className="text-white">{loteNome}</span></p>
                    </div>
                </div>
                <button onClick={() => { setShowForm(s => !s); setEditingId(null); }} className="flex items-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-bold rounded-xl text-sm transition-colors">
                    <PlusIcon className="w-4 h-4" /> Nova Tarefa
                </button>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-5 gap-3">
                {[
                    { l: 'Duração Total', v: `${stats.duracaoTotal} meses`, c: 'text-white' },
                    { l: 'Progresso Médio', v: `${stats.progressoMedio}%`, c: stats.progressoMedio >= 80 ? 'text-green-400' : stats.progressoMedio >= 50 ? 'text-yellow-400' : 'text-blue-400' },
                    { l: 'Concluídas', v: `${stats.concluidos}/${stats.total}`, c: 'text-emerald-400' },
                    { l: 'Em Andamento', v: String(stats.emAndamento), c: 'text-blue-400' },
                    { l: 'Atrasadas', v: String(stats.atrasados), c: stats.atrasados > 0 ? 'text-red-400' : 'text-white' },
                ].map(k => (
                    <div key={k.l} className="bg-slate-800/60 rounded-2xl border border-slate-700 p-4 text-center">
                        <div className={`text-2xl font-black ${k.c}`}>{k.v}</div>
                        <div className="text-xs text-white mt-1">{k.l}</div>
                    </div>
                ))}
            </div>

            {/* Form */}
            {showForm && (
                <div className="bg-slate-800/80 rounded-2xl border border-violet-500/30 p-5 space-y-3">
                    <p className="text-sm font-bold text-violet-300 uppercase tracking-wider">{editingId ? 'Editar Tarefa' : 'Nova Tarefa'}</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="col-span-2">
                            <label className="text-xs text-white mb-1 block">Fase</label>
                            <select value={form.fase} onChange={e => setForm(f => ({ ...f, fase: e.target.value }))} className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-violet-400">
                                {FASES.map(f => <option key={f.nome}>{f.nome}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-white mb-1 block">Início (mês)</label>
                            <input type="number" min="0" value={form.inicio} onChange={e => setForm(f => ({ ...f, inicio: e.target.value }))} className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-violet-400" />
                        </div>
                        <div>
                            <label className="text-xs text-white mb-1 block">Duração (meses)</label>
                            <input type="number" min="1" value={form.duracao} onChange={e => setForm(f => ({ ...f, duracao: e.target.value }))} className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-violet-400" />
                        </div>
                        <div className="col-span-2">
                            <label className="text-xs text-white mb-1 block">Descrição da tarefa</label>
                            <input value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} placeholder="Ex: Aprovação na Prefeitura" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-violet-400" />
                        </div>
                        <div>
                            <label className="text-xs text-white mb-1 block">Status</label>
                            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as CronogramaTask['status'] }))} className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-violet-400">
                                {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                            </select>
                        </div>
                    </div>
                    {/* Quick suggestions */}
                    <div>
                        <p className="text-[10px] text-white mb-1.5 uppercase tracking-wider">Sugestões rápidas para {form.fase}</p>
                        <div className="flex flex-wrap gap-1.5">
                            {(SUGESTOES_TAREFAS[form.fase] || []).filter(s => !tasks.some(t => t.fase === form.fase && t.descricao === s.descricao)).slice(0, 6).map(sug => (
                                <button key={sug.descricao} onClick={() => addSugestao(form.fase, sug)} className="text-[10px] px-2 py-1 bg-slate-700/60 hover:bg-slate-600 text-white rounded-lg transition-colors border border-slate-600/50">+ {sug.descricao}</button>
                            ))}
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={addTask} className="flex-1 py-2 bg-violet-600 hover:bg-violet-500 text-white font-bold rounded-xl text-sm transition-colors">{editingId ? '✓ Salvar' : '+ Adicionar'}</button>
                        <button onClick={() => { setShowForm(false); setEditingId(null); }} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-sm transition-colors">Cancelar</button>
                    </div>
                </div>
            )}

            {tasks.length === 0 ? (
                <div className="text-center py-16 text-white bg-slate-800/40 rounded-2xl border border-slate-700">
                    <p className="text-3xl mb-3">📅</p>
                    <p className="font-bold text-white mb-1">Nenhuma tarefa cadastrada</p>
                    <p className="text-sm">Clique em "Nova Tarefa" ou use as sugestões rápidas para montar o cronograma.</p>
                </div>
            ) : (
                <div className="bg-slate-800/60 rounded-2xl border border-slate-700 overflow-hidden">
                    {/* Gantt header */}
                    <div className="overflow-x-auto">
                        <div style={{ minWidth: `${Math.max(800, 220 + totalMeses * 32)}px` }}>
                            {/* Month labels */}
                            <div className="flex border-b border-slate-700 bg-slate-900/60">
                                <div className="w-56 flex-shrink-0 px-4 py-2 text-xs text-white font-semibold border-r border-slate-700">Tarefa</div>
                                <div className="flex-1 flex">
                                    {meses.map(m => (
                                        <div key={m} className={`flex-none text-center text-[10px] py-2 border-r border-slate-700/40 font-semibold ${m % 3 === 0 ? 'text-white' : 'text-slate-100'}`} style={{ width: 32 }}>
                                            {m % 3 === 0 ? m : ''}
                                        </div>
                                    ))}
                                </div>
                                <div className="w-28 flex-shrink-0 border-l border-slate-700 px-2 py-2 text-xs text-white font-semibold">Progresso</div>
                            </div>

                            {/* Phase groups */}
                            {FASES.map(fase => {
                                const faseTasks = tasksSorted.filter(t => t.fase === fase.nome);
                                if (!faseTasks.length) return null;
                                return (
                                    <div key={fase.nome}>
                                        {/* Phase label row */}
                                        <div className="flex items-center border-b border-slate-700/60 bg-slate-800/80">
                                            <div className="w-56 flex-shrink-0 px-4 py-1.5 border-r border-slate-700 flex items-center gap-2">
                                                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${fase.dot}`} />
                                                <span className={`text-xs font-black uppercase tracking-wider ${fase.cor}`}>{fase.nome}</span>
                                            </div>
                                            <div className="flex-1 h-6 relative">
                                                {/* Phase span indicator */}
                                                {faseTasks.length > 0 && (() => {
                                                    const minI = Math.min(...faseTasks.map(t => t.inicio));
                                                    const maxE = Math.max(...faseTasks.map(t => t.inicio + t.duracao));
                                                    return (
                                                        <div className={`absolute top-1 h-4 rounded-sm opacity-20 ${FASE_COLOR_BAR[fase.nome]}`}
                                                            style={{ left: `${(minI / totalMeses) * 100}%`, width: `${((maxE - minI) / totalMeses) * 100}%` }} />
                                                    );
                                                })()}
                                            </div>
                                            <div className="w-28 flex-shrink-0 border-l border-slate-700" />
                                        </div>

                                        {/* Tasks */}
                                        {faseTasks.map(task => {
                                            const leftPct = (task.inicio / totalMeses) * 100;
                                            const widthPct = (task.duracao / totalMeses) * 100;
                                            const sm = STATUS_META[task.status];
                                            return (
                                                <div key={task.id} className="flex items-center border-b border-slate-700/30 hover:bg-slate-700/20 transition-colors group">
                                                    {/* Task name */}
                                                    <div className="w-56 flex-shrink-0 px-4 py-2 border-r border-slate-700/50 flex items-center justify-between gap-2 min-w-0">
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${sm.dot}`} />
                                                            <span className="text-xs text-white truncate">{task.descricao}</span>
                                                        </div>
                                                        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                                            <button onClick={() => startEdit(task)} className="p-0.5 text-white hover:text-blue-400 transition-colors"><PencilIcon className="w-3 h-3" /></button>
                                                            <button onClick={() => delTask(task.id)} className="p-0.5 text-white hover:text-red-400 transition-colors"><DeleteIcon className="w-3 h-3" /></button>
                                                        </div>
                                                    </div>

                                                    {/* Gantt bar area */}
                                                    <div className="flex-1 relative py-2.5 h-10">
                                                        {/* Grid lines */}
                                                        {meses.filter(m => m % 3 === 0).map(m => (
                                                            <div key={m} className="absolute top-0 bottom-0 border-l border-slate-700/20" style={{ left: `${(m / totalMeses) * 100}%` }} />
                                                        ))}
                                                        {/* Bar */}
                                                        <div className={`absolute top-2 bottom-2 rounded-md overflow-hidden ${FASE_COLOR_BAR[task.fase]} opacity-80`}
                                                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                                            title={`${task.descricao}: mês ${task.inicio + 1} ao ${task.inicio + task.duracao}`}>
                                                            {/* Progress fill */}
                                                            <div className="absolute inset-0 bg-white/30 rounded-md" style={{ width: `${task.progresso}%` }} />
                                                            {/* Label */}
                                                            {widthPct > 8 && <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white/90 px-1 truncate">{task.descricao}</span>}
                                                        </div>
                                                    </div>

                                                    {/* Progress control */}
                                                    <div className="w-28 flex-shrink-0 border-l border-slate-700/50 px-2 py-2 flex items-center gap-2">
                                                        <input type="range" min="0" max="100" step="5" value={task.progresso}
                                                            onChange={e => setProgress(task.id, Number(e.target.value))}
                                                            className="flex-1 h-1.5 accent-emerald-400 cursor-pointer" />
                                                        <span className="text-[10px] text-white w-8 text-right flex-shrink-0">{task.progresso}%</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })}

                            {/* Month scale footer */}
                            <div className="flex border-t border-slate-700 bg-slate-900/40">
                                <div className="w-56 flex-shrink-0 px-4 py-1.5 border-r border-slate-700 text-[10px] text-white">Mês →</div>
                                <div className="flex-1 flex">
                                    {meses.filter((_, i) => (i + 1) % 3 === 0).map(m => (
                                        <div key={m} className="text-[10px] text-white py-1.5 text-center" style={{ width: `${(3 / totalMeses) * 100 * (totalMeses / 32) * 0.97}%`, minWidth: 96 }}>
                                            Mês {m}
                                        </div>
                                    ))}
                                </div>
                                <div className="w-28 flex-shrink-0 border-l border-slate-700 px-2 py-1.5 text-[10px] text-white">Status</div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-1">
                <p className="text-xs text-white font-semibold uppercase tracking-wider">Fases:</p>
                {FASES.map(f => <span key={f.nome} className="flex items-center gap-1.5 text-xs text-white"><span className={`w-3 h-2 rounded-sm ${FASE_COLOR_BAR[f.nome]}`} />{f.nome}</span>)}
                <span className="mx-2 text-slate-700">|</span>
                <p className="text-xs text-white font-semibold uppercase tracking-wider">Status:</p>
                {Object.entries(STATUS_META).map(([k, v]) => <span key={k} className="flex items-center gap-1.5 text-xs text-white"><span className={`w-2 h-2 rounded-full ${v.dot}`} />{v.label}</span>)}
            </div>
        </div>
    );
};

export default CronogramaHipotesePage;
