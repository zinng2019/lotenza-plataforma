import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Lote, View } from '../types';
import { ArrowLeftIcon, PlusIcon, DeleteIcon, TrendingUpIcon } from './ui/Icons';

// --- Market Benchmark Component ---
const MarketBenchmarkCard = () => {
    const [marketData, setMarketData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch Selic from BCB
                const selicRes = await fetch('https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json');
                const selicData = await selicRes.json();
                const selic = selicData[0]?.valor ? parseFloat(selicData[0].valor) : 10.5;

                // Fetch Poupanca from BCB
                const poupRes = await fetch('https://api.bcb.gov.br/dados/serie/bcdata.sgs.195/dados/ultimos/1?formato=json');
                const poupData = await poupRes.json();
                const poupMensal = poupData[0]?.valor ? parseFloat(poupData[0].valor) : 0.5;
                const poupAnual = (Math.pow(1 + poupMensal/100, 12) - 1) * 100;

                // Fetch HG Brasil for IBOVESPA and IFIX
                let ibov = 1.2, ifix = 0.5;
                try {
                    const hgRes = await fetch('https://api.hgbrasil.com/finance?format=json-cors');
                    const hgData = await hgRes.json();
                    if (hgData?.results?.stocks) {
                        ibov = hgData.results.stocks.IBOVESPA?.variation || 1.2;
                        ifix = hgData.results.stocks.IFIX?.variation || 0.5;
                    }
                } catch (e) { console.log('HG API failed, using fallback'); }

                setMarketData({ selic, poupAnual, ibov, ifix });
            } catch (err) {
                console.error("Error fetching market data", err);
                // Fallback realistic data
                setMarketData({ selic: 10.5, poupAnual: 6.17, ibov: 1.2, ifix: 0.5 });
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    return (
        <div className="rounded-2xl border p-5 shadow-xl mt-4" style={{ background: '#151720', borderColor: 'rgba(255,255,255,0.07)' }}>
            <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-500/20 rounded-lg">
                    <span className="text-xl">📊</span>
                </div>
                <div>
                    <h3 className="font-bold text-sm" style={{ color: '#ffffff' }}>Mercado (Ao Vivo)</h3>
                    <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.5)' }}>Benchmarking de Oportunidade</p>
                </div>
            </div>
            
            {loading ? (
                <div className="text-center py-4 text-xs" style={{ color: 'rgba(255,255,255,0.5)' }}>Carregando dados...</div>
            ) : (
                <div className="grid grid-cols-2 gap-3">
                    <div className="p-2 rounded-xl" style={{ backgroundColor: 'rgba(255,255,255,0.03)' }}>
                        <p className="text-[10px] uppercase font-bold mb-1" style={{ color: 'rgba(255,255,255,0.5)' }}>Poupança (a.a)</p>
                        <p className="font-black text-sm" style={{ color: '#38bdf8' }}>+{marketData.poupAnual.toFixed(2)}%</p>
                    </div>
                    <div className="p-2 rounded-xl" style={{ backgroundColor: 'rgba(255,255,255,0.03)' }}>
                        <p className="text-[10px] uppercase font-bold mb-1" style={{ color: 'rgba(255,255,255,0.5)' }}>Selic / CDI (a.a)</p>
                        <p className="font-black text-sm" style={{ color: '#818cf8' }}>+{marketData.selic.toFixed(2)}%</p>
                    </div>
                    <div className="p-2 rounded-xl" style={{ backgroundColor: 'rgba(255,255,255,0.03)' }}>
                        <p className="text-[10px] uppercase font-bold mb-1" style={{ color: 'rgba(255,255,255,0.5)' }}>IBOVESPA (Hoje)</p>
                        <p className="font-black text-sm" style={{ color: marketData.ibov >= 0 ? '#34d399' : '#f87171' }}>
                            {marketData.ibov >= 0 ? '+' : ''}{marketData.ibov.toFixed(2)}%
                        </p>
                    </div>
                    <div className="p-2 rounded-xl" style={{ backgroundColor: 'rgba(255,255,255,0.03)' }}>
                        <p className="text-[10px] uppercase font-bold mb-1" style={{ color: 'rgba(255,255,255,0.5)' }}>IFIX (Hoje)</p>
                        <p className="font-black text-sm" style={{ color: marketData.ifix >= 0 ? '#34d399' : '#f87171' }}>
                            {marketData.ifix >= 0 ? '+' : ''}{marketData.ifix.toFixed(2)}%
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};
// ----------------------------------------

interface Props { lotes: Lote[]; setView: (v: View) => void; }

interface Projecao {
    id: string; loteId: string; hipoteseTitulo: string;
    custoTerreno: number; custoConstrucao: number; custoInfra: number; custoLegal: number; custoMarketing: number; custoOutros: number;
    vgv: number; unidades: number; precoMedioUnidade: number;
    prazoMeses: number; criadoEm: string;
}

const fmtBRL = (v: number) => v >= 1_000_000 ? `R$ ${(v / 1_000_000).toFixed(2)}M` : `R$ ${v.toLocaleString('pt-BR')}`;
const pct = (part: number, total: number) => total > 0 ? `${((part / total) * 100).toFixed(1)}%` : '—';

const EMPTY: Omit<Projecao, 'id' | 'criadoEm'> = { loteId: '', hipoteseTitulo: '', custoTerreno: 0, custoConstrucao: 0, custoInfra: 0, custoLegal: 0, custoMarketing: 0, custoOutros: 0, vgv: 0, unidades: 0, precoMedioUnidade: 0, prazoMeses: 24 };

const ProjecoesDashboard: React.FC<Props> = ({ lotes, setView }) => {
    const aqLotes = lotes.filter(l => l.status === 'Aquisição' || l.status === 'Negociando' || l.status === 'Em análise' || l.status === 'analisado');
    const [projecoes, setProjecoes] = useState<Projecao[]>(() => { try { return JSON.parse(localStorage.getItem('lotenza_projecoes') || '[]'); } catch { return []; } });
    const [form, setForm] = useState<Omit<Projecao, 'id' | 'criadoEm'>>(EMPTY);
    const [showForm, setShowForm] = useState(false);
    const [selected, setSelected] = useState<string | null>(null);

    const save = (list: Projecao[]) => { setProjecoes(list); localStorage.setItem('lotenza_projecoes', JSON.stringify(list)); };
    const n = (v: any) => Number(v) || 0;

    const addProjecao = () => {
        if (!form.loteId) return;
        const p: Projecao = { ...form, id: Date.now().toString(), criadoEm: new Date().toISOString() };
        save([...projecoes, p]);
        setForm(EMPTY); setShowForm(false);
    };

    const del = (id: string) => { save(projecoes.filter(p => p.id !== id)); if (selected === id) setSelected(null); };

    const calcProj = (p: Projecao) => {
        const capex = n(p.custoTerreno) + n(p.custoConstrucao) + n(p.custoInfra) + n(p.custoLegal) + n(p.custoMarketing) + n(p.custoOutros);
        const vgv = n(p.vgv) || n(p.unidades) * n(p.precoMedioUnidade);
        const lucro = vgv - capex;
        const margem = vgv > 0 ? (lucro / vgv) * 100 : 0;
        const roi = capex > 0 ? (lucro / capex) * 100 : 0;
        return { capex, vgv, lucro, margem, roi };
    };

    // Global Metrics
    const globCapex = projecoes.reduce((acc, p) => acc + calcProj(p).capex, 0);
    const globVgv = projecoes.reduce((acc, p) => acc + calcProj(p).vgv, 0);
    const globLucro = globVgv - globCapex;
    const globMargem = globVgv > 0 ? (globLucro / globVgv) * 100 : 0;
    const globRoi = globCapex > 0 ? (globLucro / globCapex) * 100 : 0;

    // Top Projections for Chart
    const topProjs = [...projecoes].map(p => ({ ...p, ...calcProj(p), lote: lotes.find(l => l.id === p.loteId) })).sort((a, b) => b.lucro - a.lucro).slice(0, 5);
    const maxChartVal = Math.max(...topProjs.map(p => Math.max(p.vgv, p.capex, p.lucro)), 1);

    return (
        <div className="space-y-6 p-2 sm:p-4 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={() => setView({ type: 'painel' })} className="p-2 rounded-lg bg-[#151720] border hover:bg-[#1e202d] transition-colors" style={{ borderColor: 'rgba(255,255,255,0.07)', color: '#ffffff' }}>
                        <ArrowLeftIcon className="w-5 h-5" />
                    </button>
                    <div>
                        <h2 className="text-2xl font-black flex items-center gap-3" style={{ color: '#0f172a' }}>
                            Dashboard de Projeções
                        </h2>
                        <p className="text-sm font-semibold mt-0.5" style={{ color: '#334155' }}>Análise global de VGV, CAPEX e Lucro Projetado</p>
                    </div>
                </div>
                <button onClick={() => setShowForm(s => !s)} className="flex items-center gap-2 px-4 py-2.5 bg-[#5203d5] hover:bg-[#5203d5]/80 font-bold rounded-xl transition-colors text-sm" style={{ color: '#ffffff' }}>
                    <PlusIcon className="w-4 h-4" /> Nova Projeção
                </button>
            </div>

            {/* Global Aggregation Dashboard */}
            {projecoes.length > 0 && (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    {/* Global KPIs */}
                    <div className="xl:col-span-1 space-y-4">
                        <div className="rounded-2xl border p-5 shadow-xl" style={{ background: '#151720', borderColor: 'rgba(255,255,255,0.07)' }}>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-purple-500/20 rounded-lg">
                                    <TrendingUpIcon className="w-5 h-5 text-purple-400" />
                                </div>
                                <h3 className="font-bold text-lg" style={{ color: '#ffffff' }}>Total Consolidado</h3>
                            </div>
                            
                            <div className="space-y-4">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>VGV Potencial</p>
                                    <p className="text-3xl font-black" style={{ color: '#10b981' }}>{fmtBRL(globVgv)}</p>
                                </div>
                                <div className="flex gap-4">
                                    <div className="flex-1">
                                        <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>CAPEX Total</p>
                                        <p className="text-xl font-bold" style={{ color: '#fb7185' }}>{fmtBRL(globCapex)}</p>
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>Lucro Projetado</p>
                                        <p className="text-xl font-bold" style={{ color: '#a78bfa' }}>{fmtBRL(globLucro)}</p>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="mt-5 pt-5 border-t flex justify-between items-center" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: 'rgba(255,255,255,0.6)' }}>Margem Média</p>
                                    <p className="text-lg font-bold" style={{ color: globMargem >= 20 ? '#34d399' : globMargem >= 10 ? '#fbbf24' : '#f87171' }}>{globMargem.toFixed(1)}%</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: 'rgba(255,255,255,0.6)' }}>ROI Médio</p>
                                    <p className="text-lg font-bold" style={{ color: '#60a5fa' }}>{globRoi.toFixed(1)}%</p>
                                </div>
                            </div>
                        </div>
                        
                        {/* Market Benchmark Card */}
                        <MarketBenchmarkCard />
                    </div>

                    {/* Visual Chart: Top Projections */}
                    <div className="xl:col-span-2 rounded-2xl border p-5 shadow-xl flex flex-col" style={{ background: '#151720', borderColor: 'rgba(255,255,255,0.07)' }}>
                        <h3 className="font-bold text-base mb-5" style={{ color: '#ffffff' }}>Top {topProjs.length} Projeções por Lucro</h3>
                        <div className="flex-1 min-h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={topProjs.map(p => ({
                                        name: p.hipoteseTitulo || 'S/ Título',
                                        VGV: p.vgv,
                                        CAPEX: p.capex,
                                        Lucro: p.lucro
                                    }))}
                                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                                    <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" tick={{fill: 'rgba(255,255,255,0.5)', fontSize: 12}} />
                                    <YAxis 
                                        stroke="rgba(255,255,255,0.5)" 
                                        tick={{fill: 'rgba(255,255,255,0.5)', fontSize: 12}} 
                                        tickFormatter={(value) => value >= 1000000 ? `${(value/1000000).toFixed(1)}M` : value >= 1000 ? `${(value/1000).toFixed(0)}K` : value}
                                    />
                                    <Tooltip 
                                        formatter={(value: number) => fmtBRL(value)}
                                        contentStyle={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px' }}
                                        itemStyle={{ fontWeight: 'bold' }}
                                    />
                                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                                    <Bar dataKey="VGV" fill="#10b981" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="CAPEX" fill="#fb7185" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="Lucro" fill="#a78bfa" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            )}

            {/* Form */}
            {showForm && (
                <div className="rounded-2xl border p-5 space-y-4 shadow-xl" style={{ background: '#0e1018', borderColor: 'rgba(139, 92, 246, 0.3)' }}>
                    <p className="text-sm font-bold uppercase tracking-wider" style={{ color: '#c4b5fd' }}>Nova Projeção</p>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                            <label className="text-xs mb-1 block" style={{ color: '#ffffff' }}>Lote</label>
                            <select value={form.loteId} onChange={e => setForm(f => ({ ...f, loteId: e.target.value }))} className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }}>
                                <option value="">Selecione…</option>
                                {aqLotes.map(l => <option key={l.id} value={l.id}>{l.nomeEmpreendimento} — {l.cidade}/{l.estado}</option>)}
                            </select>
                        </div>
                        <div className="col-span-2">
                            <input value={form.hipoteseTitulo} onChange={e => setForm(f => ({ ...f, hipoteseTitulo: e.target.value }))} placeholder="Título da hipótese / produto" className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }} />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: '#fda4af' }}>CAPEX — Custos</p>
                            <div className="grid grid-cols-2 gap-2">
                                {[['custoTerreno', 'Terreno (R$)'], ['custoConstrucao', 'Construção (R$)'], ['custoInfra', 'Infraestrutura (R$)'], ['custoLegal', 'Jurídico/Legal (R$)'], ['custoMarketing', 'Marketing/Vendas (R$)'], ['custoOutros', 'Outros (R$)']].map(([k, label]) => (
                                    <div key={k}>
                                        <label className="text-[10px] mb-0.5 block" style={{ color: 'rgba(255,255,255,0.8)' }}>{label}</label>
                                        <input type="number" value={(form as any)[k] || ''} onChange={e => setForm(f => ({ ...f, [k]: Number(e.target.value) }))} className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="0" />
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: '#6ee7b7' }}>Receita — VGV</p>
                            <div className="grid grid-cols-2 gap-2">
                                {[['vgv', 'VGV Total (R$)'], ['unidades', 'Nº Unidades'], ['precoMedioUnidade', 'Preço Médio/Un (R$)']].map(([k, label]) => (
                                    <div key={k}>
                                        <label className="text-[10px] mb-0.5 block" style={{ color: 'rgba(255,255,255,0.8)' }}>{label}</label>
                                        <input type="number" value={(form as any)[k] || ''} onChange={e => setForm(f => ({ ...f, [k]: Number(e.target.value) }))} className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }} placeholder="0" />
                                    </div>
                                ))}
                            </div>
                            <div className="mt-3">
                                <label className="text-[10px] mb-0.5 block" style={{ color: 'rgba(255,255,255,0.8)' }}>Prazo do projeto (meses)</label>
                                <input type="number" value={form.prazoMeses} onChange={e => setForm(f => ({ ...f, prazoMeses: Number(e.target.value) }))} className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }} />
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex gap-2 pt-2 border-t mt-4" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                        <button onClick={addProjecao} className="flex-1 py-2.5 bg-[#5203d5] hover:bg-[#5203d5]/80 font-bold rounded-xl text-sm transition-colors mt-2" style={{ color: '#ffffff' }}>+ Criar Projeção</button>
                        <button onClick={() => setShowForm(false)} className="px-6 py-2.5 font-bold rounded-xl text-sm transition-colors mt-2" style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }}>Cancelar</button>
                    </div>
                </div>
            )}

            {/* Lista de projeções (Cards) */}
            <div className="pt-2 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                <h3 className="text-lg font-black mb-4" style={{ color: '#ffffff' }}>Todas as Projeções ({projecoes.length})</h3>
                {projecoes.length === 0 ? (
                    <div className="text-center py-16 rounded-2xl border" style={{ backgroundColor: '#151720', borderColor: 'rgba(255,255,255,0.07)' }}>
                        <p style={{ color: 'rgba(255,255,255,0.6)' }}>Nenhuma projeção criada. Clique em "Nova Projeção" para começar.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {projecoes.map(p => {
                            const c = calcProj(p);
                            const lote = lotes.find(l => l.id === p.loteId);
                            const isSelected = selected === p.id;
                            return (
                                <div key={p.id} onClick={() => setSelected(isSelected ? null : p.id)} className={`rounded-2xl border cursor-pointer transition-all hover:scale-[1.01] shadow-xl`} style={{ backgroundColor: isSelected ? 'rgba(82, 3, 213, 0.05)' : '#151720', borderColor: isSelected ? 'rgba(82, 3, 213, 0.5)' : 'rgba(255,255,255,0.07)' }}>
                                    <div className="p-5">
                                        <div className="flex items-start justify-between mb-3">
                                            <div className="flex-1 min-w-0">
                                                <p className="font-bold text-base truncate" style={{ color: '#ffffff' }}>{p.hipoteseTitulo || 'Projeção sem título'}</p>
                                                <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.6)' }}>{lote?.nomeEmpreendimento || '—'} · {lote?.cidade}/{lote?.estado}</p>
                                            </div>
                                            <button onClick={e => { e.stopPropagation(); del(p.id); }} className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors ml-2 flex-shrink-0" style={{ color: '#f87171' }}>
                                                <DeleteIcon className="w-4 h-4" />
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-3 gap-3 mt-4">
                                            <div className="rounded-xl p-3 text-center border" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(255,255,255,0.05)' }}>
                                                <div className="text-sm md:text-base font-black" style={{ color: '#fb7185' }}>{fmtBRL(c.capex)}</div>
                                                <div className="text-[10px] mt-0.5 uppercase font-bold" style={{ color: 'rgba(255,255,255,0.6)' }}>CAPEX Total</div>
                                            </div>
                                            <div className="rounded-xl p-3 text-center border" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(255,255,255,0.05)' }}>
                                                <div className="text-sm md:text-base font-black" style={{ color: '#10b981' }}>{fmtBRL(c.vgv)}</div>
                                                <div className="text-[10px] mt-0.5 uppercase font-bold" style={{ color: 'rgba(255,255,255,0.6)' }}>VGV Total</div>
                                            </div>
                                            <div className="rounded-xl p-3 text-center border" style={{ backgroundColor: '#0e1018', borderColor: 'rgba(255,255,255,0.05)' }}>
                                                <div className="text-sm md:text-base font-black" style={{ color: c.lucro >= 0 ? '#a78bfa' : '#f87171' }}>{fmtBRL(c.lucro)}</div>
                                                <div className="text-[10px] mt-0.5 uppercase font-bold" style={{ color: 'rgba(255,255,255,0.6)' }}>Lucro Projetado</div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4 mt-4">
                                            <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
                                                <div className="h-2 rounded-full" style={{ width: `${Math.min(100, Math.max(0, c.margem))}%`, backgroundColor: c.margem >= 20 ? '#10b981' : c.margem >= 10 ? '#fbbf24' : '#ef4444' }} />
                                            </div>
                                            <span className="text-sm font-black flex-shrink-0" style={{ color: c.margem >= 20 ? '#34d399' : c.margem >= 10 ? '#fbbf24' : '#f87171' }}>Margem {c.margem.toFixed(1)}%</span>
                                            <span className="text-xs flex-shrink-0" style={{ color: '#ffffff' }}>ROI {c.roi.toFixed(1)}%</span>
                                            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold flex-shrink-0" style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff' }}>{p.prazoMeses}m</span>
                                        </div>

                                        {isSelected && (
                                            <div className="mt-5 pt-4 border-t grid grid-cols-2 gap-x-6 gap-y-2" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                                                {[['Terreno', p.custoTerreno], ['Construção', p.custoConstrucao], ['Infraestrutura', p.custoInfra], ['Jurídico/Legal', p.custoLegal], ['Marketing', p.custoMarketing], ['Outros', p.custoOutros]].map(([label, val]) => n(val) > 0 && (
                                                    <div key={label as string} className="flex justify-between items-center text-xs">
                                                        <span style={{ color: 'rgba(255,255,255,0.7)' }}>{label}</span>
                                                        <div className="text-right">
                                                            <span className="font-bold" style={{ color: '#ffffff' }}>{fmtBRL(n(val))}</span>
                                                            <span className="text-[10px] ml-1" style={{ color: 'rgba(255,255,255,0.5)' }}>({pct(n(val), c.capex)})</span>
                                                        </div>
                                                    </div>
                                                ))}
                                                {p.unidades > 0 && (
                                                    <div className="col-span-2 pt-2 border-t mt-1 flex justify-between items-center text-xs" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                                                        <span style={{ color: 'rgba(255,255,255,0.7)' }}>{p.unidades} unid. × {fmtBRL(p.precoMedioUnidade)}</span>
                                                        <span className="font-bold" style={{ color: '#10b981' }}>= {fmtBRL(n(p.unidades) * n(p.precoMedioUnidade))}</span>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProjecoesDashboard;
