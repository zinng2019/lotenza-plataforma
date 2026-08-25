import React, { useState, useMemo } from 'react';
import { ArrowLeftIcon, PlusIcon, DeleteIcon, DocumentTextIcon } from './ui/Icons';

export interface OrcamentoItem {
    id: string; secao: string; descricao: string;
    quantidade: number; unidade: string; custoUnitario: number;
}
export interface OrcamentoConfig { vgv: number; impostosPct: number; comissaoPct: number; }

interface Props {
    hipoteseTitulo: string; loteNome: string;
    orcamento: OrcamentoItem[]; config: OrcamentoConfig;
    onUpdate: (items: OrcamentoItem[], config: OrcamentoConfig) => void;
    onBack: () => void;
}

const fmtBRL = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pctOf = (v: number, total: number) => total > 0 ? `${((v / total) * 100).toFixed(1)}%` : '—';

const SECOES: { nome: string; cor: string; bg: string; border: string }[] = [
    { nome: 'Terreno',                cor: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30' },
    { nome: 'Projetos e Aprovações',  cor: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/30' },
    { nome: 'Construção Civil',       cor: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
    { nome: 'Infraestrutura',         cor: 'text-cyan-400',    bg: 'bg-cyan-500/10',    border: 'border-cyan-500/30' },
    { nome: 'Incorporação e Legal',   cor: 'text-purple-400',  bg: 'bg-purple-500/10',  border: 'border-purple-500/30' },
    { nome: 'Marketing e Vendas',     cor: 'text-pink-400',    bg: 'bg-pink-500/10',    border: 'border-pink-500/30' },
    { nome: 'BDI / Contingência',     cor: 'text-white',   bg: 'bg-slate-500/10',   border: 'border-slate-500/30' },
];

const SUGESTOES: Record<string, Array<{ descricao: string; unidade: string }>> = {
    'Terreno':               [{ descricao: 'Aquisição do Terreno', unidade: 'vb' }, { descricao: 'Corretagem (terreno)', unidade: 'vb' }, { descricao: 'ITBI', unidade: 'vb' }, { descricao: 'Cartório e Registro', unidade: 'vb' }, { descricao: 'Due Diligence Jurídica', unidade: 'vb' }],
    'Projetos e Aprovações': [{ descricao: 'Projeto de Arquitetura', unidade: 'vb' }, { descricao: 'Projeto Estrutural', unidade: 'vb' }, { descricao: 'Projeto Elétrico', unidade: 'vb' }, { descricao: 'Projeto Hidrossanitário', unidade: 'vb' }, { descricao: 'Projeto de Incêndio (AVCB)', unidade: 'vb' }, { descricao: 'Aprovação na Prefeitura', unidade: 'vb' }, { descricao: 'INSS/CEI', unidade: 'vb' }, { descricao: 'Licença Ambiental', unidade: 'vb' }],
    'Construção Civil':      [{ descricao: 'Serviços Preliminares', unidade: 'm²' }, { descricao: 'Fundação', unidade: 'm²' }, { descricao: 'Estrutura de Concreto', unidade: 'm²' }, { descricao: 'Alvenaria / Vedação', unidade: 'm²' }, { descricao: 'Cobertura', unidade: 'm²' }, { descricao: 'Instalações Elétricas', unidade: 'm²' }, { descricao: 'Instalações Hidráulicas', unidade: 'm²' }, { descricao: 'Esquadrias e Vidros', unidade: 'm²' }, { descricao: 'Revestimentos e Acabamentos', unidade: 'm²' }, { descricao: 'Pintura', unidade: 'm²' }, { descricao: 'Elevadores', unidade: 'un' }, { descricao: 'Ar Condicionado', unidade: 'vb' }, { descricao: 'Automação e Segurança', unidade: 'vb' }],
    'Infraestrutura':        [{ descricao: 'Terraplanagem', unidade: 'm²' }, { descricao: 'Pavimentação Interna', unidade: 'm²' }, { descricao: 'Redes de Água e Esgoto', unidade: 'vb' }, { descricao: 'Rede Elétrica / Iluminação Externa', unidade: 'vb' }, { descricao: 'Paisagismo e Áreas Verdes', unidade: 'm²' }, { descricao: 'Guarita / Portaria', unidade: 'vb' }, { descricao: 'CFTV e Interfone', unidade: 'vb' }],
    'Incorporação e Legal':  [{ descricao: 'Constituição da SPE', unidade: 'vb' }, { descricao: 'Registro de Incorporação (CRI)', unidade: 'vb' }, { descricao: 'INSS sobre Mão de Obra (20%)', unidade: 'vb' }, { descricao: 'Assessoria Jurídica', unidade: 'vb' }, { descricao: 'Certidões e Diligências', unidade: 'vb' }, { descricao: 'ITBI (comprador)', unidade: 'vb' }],
    'Marketing e Vendas':    [{ descricao: 'Comissão de Corretagem (vendas)', unidade: 'vb' }, { descricao: 'Plantão de Vendas', unidade: 'vb' }, { descricao: 'Material Gráfico e Maquete', unidade: 'vb' }, { descricao: 'Publicidade Digital', unidade: 'vb' }, { descricao: 'Renders e Vídeos', unidade: 'vb' }, { descricao: 'Decorado / Piloto', unidade: 'vb' }],
    'BDI / Contingência':    [{ descricao: 'BDI (Bonificações e Desp. Indiretas)', unidade: 'vb' }, { descricao: 'Contingência (5–10%)', unidade: 'vb' }, { descricao: 'Custo Financeiro (juros)', unidade: 'vb' }, { descricao: 'Administração do Empreendimento', unidade: 'vb' }],
};

const UNIDADES = ['vb', 'm²', 'un', 'm', 'm³', 'kg', 'h', '%'];

const OrcamentoHipotesePage: React.FC<Props> = ({ hipoteseTitulo, loteNome, orcamento, config, onUpdate, onBack }) => {
    const [items, setItems] = useState<OrcamentoItem[]>(orcamento);
    const [cfg, setCfg] = useState<OrcamentoConfig>(config);
    const [openSec, setOpenSec] = useState<string | null>('Construção Civil');
    const [addingSec, setAddingSec] = useState<string | null>(null);
    const [newItem, setNewItem] = useState({ descricao: '', quantidade: '', unidade: 'vb', custoUnitario: '' });
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editForm, setEditForm] = useState<OrcamentoItem | null>(null);

    const persist = (newItems: OrcamentoItem[], newCfg: OrcamentoConfig = cfg) => {
        setItems(newItems); onUpdate(newItems, newCfg);
    };

    const totaisPorSecao = useMemo(() => {
        const map: Record<string, number> = {};
        for (const s of SECOES) {
            map[s.nome] = items.filter(i => i.secao === s.nome).reduce((sum, i) => sum + i.quantidade * i.custoUnitario, 0);
        }
        return map;
    }, [items]);

    const totalCapex = Object.values(totaisPorSecao).reduce((s, v) => s + v, 0);
    const vgv = cfg.vgv || 0;
    const impostos = vgv * (cfg.impostosPct / 100);
    const comissao = vgv * (cfg.comissaoPct / 100);
    const lucroLiq = vgv - totalCapex - impostos - comissao;
    const margemBruta = vgv > 0 ? ((vgv - totalCapex) / vgv) * 100 : 0;
    const margemLiq = vgv > 0 ? (lucroLiq / vgv) * 100 : 0;
    const roi = totalCapex > 0 ? (lucroLiq / totalCapex) * 100 : 0;

    const addItem = (secao: string) => {
        if (!newItem.descricao || !newItem.custoUnitario) return;
        const item: OrcamentoItem = { id: Date.now().toString(), secao, descricao: newItem.descricao, quantidade: Number(newItem.quantidade) || 1, unidade: newItem.unidade, custoUnitario: Number(newItem.custoUnitario.toString().replace(',', '.')) || 0 };
        persist([...items, item]);
        setNewItem({ descricao: '', quantidade: '', unidade: 'vb', custoUnitario: '' });
        setAddingSec(null);
    };

    const addSugestao = (secao: string, sug: { descricao: string; unidade: string }) => {
        const item: OrcamentoItem = { id: Date.now().toString(), secao, descricao: sug.descricao, quantidade: 1, unidade: sug.unidade, custoUnitario: 0 };
        persist([...items, item]);
    };

    const delItem = (id: string) => persist(items.filter(i => i.id !== id));

    const startEdit = (item: OrcamentoItem) => { setEditingId(item.id); setEditForm({ ...item }); };
    const saveEdit = () => { if (!editForm) return; persist(items.map(i => i.id === editingId ? editForm : i)); setEditingId(null); setEditForm(null); };

    const updateConfig = (key: keyof OrcamentoConfig, val: number) => {
        const newCfg = { ...cfg, [key]: val };
        setCfg(newCfg); onUpdate(items, newCfg);
    };

    const printOrcamento = () => {
        const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/><title>Orçamento – ${hipoteseTitulo}</title>
<style>body{font-family:'Segoe UI',sans-serif;padding:32px;color:#1e293b;font-size:13px}h1{font-size:20px;margin:0}h2{font-size:14px;margin:16px 0 6px;padding:6px 12px;background:#f1f5f9;border-left:4px solid #3b82f6}table{width:100%;border-collapse:collapse;margin-bottom:12px}th{background:#1e293b;color:#fff;padding:6px 10px;text-align:left;font-size:12px}td{padding:5px 10px;border-bottom:1px solid #e2e8f0}tr:nth-child(even){background:#f8fafc}.sub{font-weight:700;background:#e0f2fe;text-align:right}.total{font-weight:900;font-size:16px;background:#0f172a;color:#fff;padding:8px 12px;text-align:right}.green{color:#16a34a}.red{color:#dc2626}@media print{body{padding:16px}}@page{size:A4;margin:20mm}</style></head><body>
<h1>Orçamento Preliminar — ${hipoteseTitulo}</h1><p style="color:#64748b">${loteNome}</p><hr style="margin:12px 0"/>
${SECOES.map(s => {
    const secItems = items.filter(i => i.secao === s.nome);
    if (!secItems.length) return '';
    const sub = secItems.reduce((sum, i) => sum + i.quantidade * i.custoUnitario, 0);
    return `<h2>${s.nome}</h2><table><thead><tr><th>Descrição</th><th>Qtd</th><th>Un</th><th>Preço Unit.</th><th>Total</th><th>%</th></tr></thead><tbody>${secItems.map(i => `<tr><td>${i.descricao}</td><td>${i.quantidade}</td><td>${i.unidade}</td><td>R$ ${i.custoUnitario.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td><td>R$ ${(i.quantidade * i.custoUnitario).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td><td>${pctOf(i.quantidade * i.custoUnitario, totalCapex)}</td></tr>`).join('')}<tr class="sub"><td colspan="4">Subtotal ${s.nome}</td><td>R$ ${sub.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td><td>${pctOf(sub, totalCapex)}</td></tr></tbody></table>`;
}).join('')}
<div class="total">CAPEX TOTAL: R$ ${totalCapex.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
${vgv > 0 ? `<table style="margin-top:16px"><thead><tr><th colspan="2">Análise de Viabilidade</th></tr></thead><tbody><tr><td>VGV</td><td>R$ ${vgv.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td></tr><tr><td>CAPEX Total</td><td>R$ ${totalCapex.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td></tr><tr><td>Margem Bruta</td><td class="${margemBruta >= 20 ? 'green' : 'red'}">${margemBruta.toFixed(1)}%</td></tr><tr><td>Lucro Líquido</td><td class="${lucroLiq >= 0 ? 'green' : 'red'}">R$ ${lucroLiq.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td></tr><tr><td>Margem Líquida</td><td class="${margemLiq >= 15 ? 'green' : 'red'}">${margemLiq.toFixed(1)}%</td></tr><tr><td>ROI</td><td>${roi.toFixed(1)}%</td></tr></tbody></table>` : ''}
<script>window.onload=()=>window.print()</script></body></html>`;
        const w = window.open('', '_blank');
        if (w) { w.document.write(html); w.document.close(); }
    };

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white transition-colors"><ArrowLeftIcon className="w-5 h-5" /></button>
                    <div>
                        <h2 className="text-2xl font-black text-white flex items-center gap-2">💰 Orçamento</h2>
                        <p className="text-white text-sm mt-0.5">{hipoteseTitulo} · <span className="text-white">{loteNome}</span></p>
                    </div>
                </div>
                <button onClick={printOrcamento} className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-sm transition-colors">
                    <DocumentTextIcon className="w-4 h-4" /> Exportar PDF
                </button>
            </div>

            {/* VGV + Config */}
            <div className="bg-slate-800/60 rounded-2xl border border-slate-700 p-5">
                <p className="text-xs font-bold text-white uppercase tracking-wider mb-3">Parâmetros de Viabilidade</p>
                <div className="grid grid-cols-3 gap-4">
                    <div>
                        <label className="text-xs text-white mb-1 block">VGV Total (R$)</label>
                        <input type="number" value={cfg.vgv || ''} onChange={e => updateConfig('vgv', Number(e.target.value))} placeholder="0" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-emerald-400" />
                    </div>
                    <div>
                        <label className="text-xs text-white mb-1 block">Impostos (%)</label>
                        <input type="number" value={cfg.impostosPct || ''} onChange={e => updateConfig('impostosPct', Number(e.target.value))} placeholder="6" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-emerald-400" />
                    </div>
                    <div>
                        <label className="text-xs text-white mb-1 block">Comissão de Venda (%)</label>
                        <input type="number" value={cfg.comissaoPct || ''} onChange={e => updateConfig('comissaoPct', Number(e.target.value))} placeholder="6" className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-emerald-400" />
                    </div>
                </div>
            </div>

            {/* Summary cards */}
            {(totalCapex > 0 || vgv > 0) && (
                <div className="grid grid-cols-5 gap-3">
                    {[
                        { l: 'CAPEX Total', v: fmtBRL(totalCapex), c: 'text-rose-400', b: 'border-rose-500/30 bg-rose-500/10' },
                        { l: 'VGV', v: fmtBRL(vgv), c: 'text-emerald-400', b: 'border-emerald-500/30 bg-emerald-500/10' },
                        { l: 'Margem Bruta', v: `${margemBruta.toFixed(1)}%`, c: margemBruta >= 20 ? 'text-green-400' : margemBruta >= 10 ? 'text-yellow-400' : 'text-red-400', b: 'border-slate-600 bg-slate-800/60' },
                        { l: 'Lucro Líquido', v: fmtBRL(lucroLiq), c: lucroLiq >= 0 ? 'text-violet-400' : 'text-red-400', b: 'border-violet-500/30 bg-violet-500/10' },
                        { l: 'ROI', v: `${roi.toFixed(1)}%`, c: roi >= 20 ? 'text-green-400' : roi >= 10 ? 'text-yellow-400' : 'text-red-400', b: 'border-slate-600 bg-slate-800/60' },
                    ].map(k => (
                        <div key={k.l} className={`rounded-2xl border p-4 text-center ${k.b}`}>
                            <div className={`text-2xl font-black ${k.c}`}>{k.v}</div>
                            <div className="text-xs text-white mt-1">{k.l}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Sections */}
            <div className="space-y-3">
                {SECOES.map(sec => {
                    const secItems = items.filter(i => i.secao === sec.nome);
                    const subTotal = totaisPorSecao[sec.nome] || 0;
                    const isOpen = openSec === sec.nome;

                    return (
                        <div key={sec.nome} className={`rounded-2xl border overflow-hidden ${sec.border} ${sec.bg}`}>
                            {/* Section header */}
                            <button className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors" onClick={() => setOpenSec(isOpen ? null : sec.nome)}>
                                <div className="flex items-center gap-3">
                                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${sec.cor.replace('text-', 'bg-')}`} />
                                    <span className={`font-bold text-sm ${sec.cor}`}>{sec.nome}</span>
                                    <span className="text-xs text-white">{secItems.length} item{secItems.length !== 1 ? 's' : ''}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    {subTotal > 0 && <span className="text-sm font-black text-white">{fmtBRL(subTotal)}</span>}
                                    {totalCapex > 0 && subTotal > 0 && <span className="text-xs text-white">{pctOf(subTotal, totalCapex)}</span>}
                                    <span className={`text-white transition-transform ${isOpen ? 'rotate-180' : ''}`}>▼</span>
                                </div>
                            </button>

                            {isOpen && (
                                <div className="border-t border-white/10">
                                    {/* Items table */}
                                    {secItems.length > 0 && (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="text-left text-[10px] text-white uppercase tracking-wider border-b border-white/10">
                                                        <th className="px-5 py-2">Descrição</th>
                                                        <th className="px-3 py-2 w-20">Qtd</th>
                                                        <th className="px-3 py-2 w-16">Un</th>
                                                        <th className="px-3 py-2 w-32 text-right">Preço Unit.</th>
                                                        <th className="px-3 py-2 w-32 text-right">Total</th>
                                                        <th className="px-3 py-2 w-14 text-right">%</th>
                                                        <th className="px-2 py-2 w-10" />
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-white/5">
                                                    {secItems.map(item => (
                                                        <tr key={item.id} className="hover:bg-white/5 transition-colors group">
                                                            {editingId === item.id && editForm ? (
                                                                <>
                                                                    <td className="px-3 py-2"><input value={editForm.descricao} onChange={e => setEditForm(f => f ? { ...f, descricao: e.target.value } : f)} className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-500 rounded-lg focus:outline-none focus:border-blue-400" /></td>
                                                                    <td className="px-2 py-2"><input type="number" value={editForm.quantidade} onChange={e => setEditForm(f => f ? { ...f, quantidade: Number(e.target.value) } : f)} className="w-16 px-2 py-1 text-xs bg-slate-700 text-white border border-slate-500 rounded-lg focus:outline-none focus:border-blue-400" /></td>
                                                                    <td className="px-2 py-2"><select value={editForm.unidade} onChange={e => setEditForm(f => f ? { ...f, unidade: e.target.value } : f)} className="w-14 px-1 py-1 text-xs bg-slate-700 text-white border border-slate-500 rounded-lg focus:outline-none">{UNIDADES.map(u => <option key={u}>{u}</option>)}</select></td>
                                                                    <td className="px-2 py-2"><input type="number" value={editForm.custoUnitario} onChange={e => setEditForm(f => f ? { ...f, custoUnitario: Number(e.target.value) } : f)} className="w-28 px-2 py-1 text-xs bg-slate-700 text-white border border-slate-500 rounded-lg focus:outline-none focus:border-blue-400" /></td>
                                                                    <td className="px-3 py-2 text-right text-xs font-bold text-white">{fmtBRL(editForm.quantidade * editForm.custoUnitario)}</td>
                                                                    <td className="px-3 py-2 text-right text-xs text-white">{pctOf(editForm.quantidade * editForm.custoUnitario, totalCapex)}</td>
                                                                    <td className="px-2 py-2 flex gap-1"><button onClick={saveEdit} className="px-2 py-1 bg-blue-600 text-white rounded text-[10px] font-bold">✓</button><button onClick={() => setEditingId(null)} className="px-2 py-1 bg-slate-600 text-white rounded text-[10px]">✕</button></td>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <td className="px-5 py-2.5 text-white text-sm">{item.descricao}</td>
                                                                    <td className="px-3 py-2.5 text-white text-sm">{item.quantidade}</td>
                                                                    <td className="px-3 py-2.5 text-white text-sm">{item.unidade}</td>
                                                                    <td className="px-3 py-2.5 text-right text-white text-sm">{item.custoUnitario > 0 ? fmtBRL(item.custoUnitario) : <span className="text-slate-100">—</span>}</td>
                                                                    <td className="px-3 py-2.5 text-right font-bold text-white text-sm">{item.custoUnitario > 0 ? fmtBRL(item.quantidade * item.custoUnitario) : <span className="text-slate-100">—</span>}</td>
                                                                    <td className="px-3 py-2.5 text-right text-xs text-white">{pctOf(item.quantidade * item.custoUnitario, totalCapex)}</td>
                                                                    <td className="px-2 py-2.5 opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5">
                                                                        <button onClick={() => startEdit(item)} className="p-1 text-white hover:text-blue-400 rounded hover:bg-blue-400/10 transition-colors">✏</button>
                                                                        <button onClick={() => delItem(item.id)} className="p-1 text-white hover:text-red-400 rounded hover:bg-red-400/10 transition-colors"><DeleteIcon className="w-3 h-3" /></button>
                                                                    </td>
                                                                </>
                                                            )}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                                {secItems.length > 0 && (
                                                    <tfoot>
                                                        <tr className="border-t border-white/20 bg-white/5">
                                                            <td colSpan={4} className="px-5 py-2 text-xs font-bold text-white text-right">Subtotal {sec.nome}</td>
                                                            <td className={`px-3 py-2 text-right text-sm font-black ${sec.cor}`}>{fmtBRL(subTotal)}</td>
                                                            <td className="px-3 py-2 text-right text-xs text-white">{pctOf(subTotal, totalCapex)}</td>
                                                            <td />
                                                        </tr>
                                                    </tfoot>
                                                )}
                                            </table>
                                        </div>
                                    )}

                                    {/* Add item form */}
                                    {addingSec === sec.nome ? (
                                        <div className="px-5 py-3 border-t border-white/10 space-y-2">
                                            <div className="flex gap-2 flex-wrap">
                                                <input value={newItem.descricao} onChange={e => setNewItem(f => ({ ...f, descricao: e.target.value }))} placeholder="Descrição do item" className="flex-1 min-w-40 px-3 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-blue-400" />
                                                <input type="number" value={newItem.quantidade} onChange={e => setNewItem(f => ({ ...f, quantidade: e.target.value }))} placeholder="Qtd" className="w-20 px-3 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-blue-400" />
                                                <select value={newItem.unidade} onChange={e => setNewItem(f => ({ ...f, unidade: e.target.value }))} className="w-20 px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none">
                                                    {UNIDADES.map(u => <option key={u}>{u}</option>)}
                                                </select>
                                                <input type="number" value={newItem.custoUnitario} onChange={e => setNewItem(f => ({ ...f, custoUnitario: e.target.value }))} placeholder="Preço unitário" className="w-36 px-3 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-blue-400" />
                                                <button onClick={() => addItem(sec.nome)} className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm transition-colors">+ Adicionar</button>
                                                <button onClick={() => setAddingSec(null)} className="px-3 py-1.5 bg-slate-700 text-white rounded-xl text-sm transition-colors">✕</button>
                                            </div>
                                            {/* Sugestões rápidas */}
                                            <div className="flex flex-wrap gap-1.5">
                                                {(SUGESTOES[sec.nome] || []).filter(s => !items.some(i => i.secao === sec.nome && i.descricao === s.descricao)).slice(0, 8).map(sug => (
                                                    <button key={sug.descricao} onClick={() => addSugestao(sec.nome, sug)} className="text-[10px] px-2 py-1 bg-slate-700/60 hover:bg-slate-600 text-white rounded-lg transition-colors border border-slate-600/50">
                                                        + {sug.descricao}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="px-5 py-2 border-t border-white/10">
                                            <button onClick={() => { setAddingSec(sec.nome); setNewItem({ descricao: '', quantidade: '', unidade: 'vb', custoUnitario: '' }); }} className="flex items-center gap-1.5 text-xs text-white hover:text-white transition-colors py-1">
                                                <PlusIcon className="w-3.5 h-3.5" /> Adicionar item à {sec.nome}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Total */}
            {totalCapex > 0 && (
                <div className="bg-slate-900 rounded-2xl border border-slate-600 p-5 flex items-center justify-between">
                    <div>
                        <p className="text-white text-sm">CAPEX Total do Empreendimento</p>
                        <p className="text-4xl font-black text-white mt-1">{fmtBRL(totalCapex)}</p>
                    </div>
                    {vgv > 0 && (
                        <div className="text-right">
                            <p className="text-white text-sm">Margem Líquida</p>
                            <p className={`text-3xl font-black mt-1 ${margemLiq >= 15 ? 'text-emerald-400' : margemLiq >= 8 ? 'text-yellow-400' : 'text-red-400'}`}>{margemLiq.toFixed(1)}%</p>
                            <p className="text-xs text-white mt-0.5">ROI: {roi.toFixed(1)}%</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default OrcamentoHipotesePage;
