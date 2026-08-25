import React, { useMemo, useState } from 'react';
import { Lote, View } from '../types';
import { BanknotesIcon, ArrowLeftIcon, DocumentTextIcon } from './ui/Icons';
import { uploadFile } from '../services/firebaseService';
import { CalculadoraModal } from './CalculadoraModal';
import { ExportModal } from './ExportModal';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface Props { lotes: Lote[]; setView: (v: View) => void; onViewDetails: (id: string) => void; initialQuickFilter?: string; onUpdateLote?: (lote: Lote) => void; }

const fmtBRL = (v: any) => {
    const num = Number(v);
    if (isNaN(num)) return 'R$ 0,00';
    return num >= 1_000_000 ? `R$ ${(num / 1_000_000).toFixed(2)}M` : num >= 1_000 ? `R$ ${(num / 1_000).toFixed(1)}K` : `R$ ${num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
const fmtExactBRL = (v: any) => {
    const num = Number(v);
    if (isNaN(num)) return 'R$ 0,00';
    return `R$ ${num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
const fmtDate = (d: string) => {
    if (!d) return '--';
    try { return new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
    catch { return d; }
};

const FinanceiroDashboard: React.FC<Props> = ({ lotes, setView, onViewDetails, initialQuickFilter, onUpdateLote }) => {
    const [tipoFilter, setTipoFilter] = useState('');
    const [quickFilter, setQuickFilter] = useState(initialQuickFilter || 'MES');
    const [isAddingCost, setIsAddingCost] = useState(false);
    const [selectedLoteId, setSelectedLoteId] = useState('');
    const [form, setForm] = useState({
        nomeCusto: '',
        data: '',
        valor: '',
        categoria: 'Corretagem',
        novaCategoria: '',
        isPlanejado: false,
    });
    const [isSaving, setIsSaving] = useState(false);
    const [isCalculadoraOpen, setIsCalculadoraOpen] = useState(false);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [fileDocumento, setFileDocumento] = useState<File | null>(null);
    const [fileNotaFiscal, setFileNotaFiscal] = useState<File | null>(null);
    const [fileComprovante, setFileComprovante] = useState<File | null>(null);

    const handleAddCostSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedLoteId) {
            alert('Selecione um loteamento/lote.');
            return;
        }
        if (!form.valor || !form.data || !form.nomeCusto) {
            alert('Nome do Custo, Data e Valor são obrigatórios.');
            return;
        }

        const finalCategory = form.categoria === '[NOVA]' ? form.novaCategoria.trim() : form.categoria;
        if (!finalCategory) {
            alert('Por favor, informe a categoria.');
            return;
        }

        setIsSaving(true);
        try {
            let boletoUrl = '';
            let comprovanteUrl = '';
            let notaFiscalUrl = '';

            if (fileDocumento) {
                boletoUrl = await uploadFile(fileDocumento, `lotes/custos/documentos/${Date.now()}_${fileDocumento.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
            }
            if (fileNotaFiscal) {
                notaFiscalUrl = await uploadFile(fileNotaFiscal, `lotes/custos/notas_fiscais/${Date.now()}_${fileNotaFiscal.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
            }
            if (fileComprovante) {
                comprovanteUrl = await uploadFile(fileComprovante, `lotes/custos/comprovantes/${Date.now()}_${fileComprovante.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
            }

            const newRecord = {
                id: Date.now().toString(),
                tipo: `Custo - ${finalCategory}`,
                data: form.data,
                parcela: form.nomeCusto,
                valor: Number(form.valor),
                status: form.isPlanejado ? 'A VENCER' : 'PAGO' as const,
                boleto: boletoUrl || undefined,
                comprovante: comprovanteUrl || undefined,
                notaFiscal: notaFiscalUrl || undefined,
            };

            let targetLote = lotes.find(l => l.id === selectedLoteId);
            if (!targetLote && selectedLoteId === 'geral') {
                targetLote = {
                    id: 'geral',
                    nomeEmpreendimento: 'Gerais',
                    nomeIncorporadora: '',
                    bairro: 'Geral',
                    cidade: 'Geral',
                    estado: 'UF',
                    status: 'Aquisição',
                    financiamento: [],
                    tipoAtivo: 'Lote',
                    tipoProprietario: 'Incorporadora',
                    linkGoogleMaps: '',
                    valorAVista: 0,
                    valorParcelado: 0,
                    valorEntrada: 0,
                    numeroParcelas: 0,
                    valorParcela: 0,
                    descontoMultiplosLotes: false,
                    loteEstrategico: false,
                    conjuntoLotes: false,
                    statusInfraestrutura: 'Não iniciada' as any,
                    descricaoInfraestrutura: '',
                    prazoEntregaInfra: '',
                    dataLiberacaoConstrucao: '',
                    regrasConstrucao: '',
                    tipoConstrucaoPermitida: '',
                    limitePavimentos: 0,
                    taxaOcupacao: 0,
                    topografia: 'Plano' as any,
                    levantamentoTopografico: false,
                    matriculaIndividual: false,
                    tipoDocumento: 'Matrícula' as any,
                    nomeCorretor: '',
                    creci: '',
                    telefoneCorretor: '',
                    emailCorretor: '',
                } as Lote;
            }

            if (targetLote) {
                const updatedFinanciamento = [...(targetLote.financiamento || []), newRecord];
                const updatedLote = {
                    ...targetLote,
                    financiamento: updatedFinanciamento
                };
                if (onUpdateLote) {
                    onUpdateLote(updatedLote);
                }
            }
            
            setIsAddingCost(false);
            setForm({ nomeCusto: '', data: '', valor: '', categoria: 'Corretagem', novaCategoria: '', isPlanejado: false });
            setFileDocumento(null);
            setFileNotaFiscal(null);
            setFileComprovante(null);
        } catch (err) {
            console.error(err);
            alert('Erro ao salvar custo.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleMarkAsPaid = (loteId: string, financiamentoId: string) => {
        if (!onUpdateLote) return;
        const targetLote = lotes.find(l => l.id === loteId);
        if (!targetLote || !targetLote.financiamento) return;
        
        const updatedFinanciamento = targetLote.financiamento.map(f => {
            if (f.id === financiamentoId) {
                return { ...f, status: 'PAGO' };
            }
            return f;
        });

        onUpdateLote({
            ...targetLote,
            financiamento: updatedFinanciamento
        });
    };


    const d = useMemo(() => {
        const aq = lotes.filter(l => l.status === 'Aquisição' || l.status === 'Negociando' || l.status === 'Em análise');
        
        let totalValorLotes = 0;
        const allRecords: any[] = [];
        
        aq.forEach(lote => {
            totalValorLotes += (lote.valorAVista > 0 ? lote.valorAVista : (lote.valorParcelado || 0));
            
            if (lote.financiamento) {
                lote.financiamento.forEach(f => {
                    allRecords.push({
                        id: f.id || Math.random().toString(),
                        loteId: lote.id,
                        nomeEmpreendimento: lote.nomeEmpreendimento,
                        tipo: f.tipo || 'Outros',
                        data: f.data,
                        valor: f.valor,
                        status: f.status,
                        boleto: f.boleto,
                        comprovante: f.comprovante,
                        notaFiscal: f.notaFiscal,
                        parcela: f.parcela
                    });
                });
            }
        });
        allRecords.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());

        const numLotes = aq.filter(l => l.id !== 'geral').length;
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const parcelasMes = 2150; // hardcoded as requested by user
        const pagoLotes = allRecords.filter(r => r.status === 'PAGO' && !r.tipo.toUpperCase().includes('CUSTO')).reduce((s, r) => s + (r.valor || 0), 0);
        const totalCustos = allRecords.filter(r => r.tipo.toUpperCase().includes('CUSTO')).reduce((s, r) => s + (r.valor || 0), 0);
        const totalInvestido = allRecords.filter(r => r.status === 'PAGO').reduce((s, r) => s + (r.valor || 0), 0);

        return { aq, numLotes, totalValorLotes, parcelasMes, pagoLotes, totalCustos, totalInvestido, allRecords };
    }, [lotes]);

    const categories = useMemo(() => {
        const set = new Set<string>(['Corretagem', 'Imposto', 'Infraestrutura', 'Projetos', 'Taxas Cartorárias', 'Outros']);
        d.allRecords.forEach(r => {
            if (r.tipo.toUpperCase().startsWith('CUSTO - ')) {
                const cat = r.tipo.substring(8);
                if (cat) set.add(cat);
            }
        });
        return Array.from(set);
    }, [d.allRecords]);

    const getFilteredRecords = (qFilter: string) => {
        let base = d.allRecords;
        if (tipoFilter) {
            if (tipoFilter === 'Custos Gerais') {
                base = base.filter(r => r.tipo.toUpperCase().includes('CUSTO'));
            } else if (tipoFilter === 'Parcelas') {
                base = base.filter(r => r.tipo.toUpperCase().includes('PARCELA'));
            } else {
                base = base.filter(r => r.tipo.toLowerCase().includes(tipoFilter.toLowerCase()));
            }
        }

        if (qFilter === 'MES') {
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();
            base = base.filter(r => {
                if (!r.data) return false;
                const rd = new Date(r.data + 'T12:00:00');
                return rd.getMonth() === currentMonth && rd.getFullYear() === currentYear;
            });
        } else if (qFilter === 'TODAS') {
            base = base.filter(r => r.status === 'PAGO');
        } else if (qFilter === 'PAGAS') {
            base = base.filter(r => r.status === 'PAGO' && !r.tipo.toUpperCase().includes('CUSTO'));
        } else if (qFilter === 'A_VENCER') {
            const now = new Date();
            const nextMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
            const targetMonth = nextMonthDate.getMonth();
            const targetYear = nextMonthDate.getFullYear();
            base = base.filter(r => {
                if (r.status === 'PAGO' || r.tipo.toUpperCase().includes('CUSTO')) return false;
                if (!r.data) return false;
                const rd = new Date(r.data + 'T12:00:00');
                return rd.getMonth() === targetMonth && rd.getFullYear() === targetYear;
            });
        } else if (qFilter === 'CUSTOS') {
            base = base.filter(r => r.tipo.toUpperCase().includes('CUSTO') && r.status === 'PAGO');
        } else if (qFilter === 'CUSTOS_FUTUROS') {
            base = base.filter(r => r.tipo.toUpperCase().includes('CUSTO') && r.status !== 'PAGO');
        }
        return base;
    };

    const filteredRecords = useMemo(() => {
        return getFilteredRecords(quickFilter);
    }, [d.allRecords, tipoFilter, quickFilter]);

    const totalPlanilha = filteredRecords.reduce((sum, r) => sum + r.valor, 0);

    const executeExport = (filterStr: string, format: 'CSV' | 'PDF') => {
        const recordsToExport = getFilteredRecords(filterStr);
        const rows = [
            ['TÍTULO', 'CATEGORIA', 'DATA', 'DOC', 'NF', 'COMP', 'VALOR (R$)']
        ];
        let totalValor = 0;

        recordsToExport.forEach(r => {
            const titulo = r.tipo.toUpperCase().includes('CUSTO') ? (r.parcela || 'Custo Geral') : (r.nomeEmpreendimento || '');
            const categoria = r.tipo.toUpperCase().startsWith('CUSTO - ') ? r.tipo.substring(8) : r.tipo;
            const data = fmtDate(r.data);
            const doc = r.boleto ? 'Sim' : 'Não';
            const nf = r.notaFiscal ? 'Sim' : 'Não';
            const comp = r.comprovante ? 'Sim' : 'Não';
            const valor = r.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            
            totalValor += r.valor;
            rows.push([titulo, categoria, data, doc, nf, comp, valor]);
        });

        rows.push(['VALOR TOTAL', '', '', '', '', '', totalValor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })]);

        if (format === 'CSV') {
            const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.map(item => `"${item}"`).join(";")).join("\n");
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", `planilha_${filterStr.toLowerCase()}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } else if (format === 'PDF') {
            const doc = new jsPDF();
            doc.text(`Relatório de Movimentações (${filterStr})`, 14, 15);
            autoTable(doc, {
                head: [rows[0]],
                body: rows.slice(1),
                startY: 20,
            });
            doc.save(`planilha_${filterStr.toLowerCase()}.pdf`);
        }
    };

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center gap-4">
                <button onClick={() => setView({ type: 'painel' })} className="p-2 rounded-lg bg-[#151720] hover:bg-[#1e202d] transition-colors border" style={{ borderColor: 'rgba(255,255,255,0.07)', color: '#ffffff' }}>
                    <ArrowLeftIcon className="w-5 h-5" />
                </button>
                <div>
                    <h2 className="text-2xl font-black flex items-center gap-3" style={{ color: '#0f172a' }}>
                        Painel Financeiro
                    </h2>
                    <p className="text-sm font-semibold mt-0.5" style={{ color: '#334155' }}>Visão geral financeira de todos os lotes em aquisição</p>
                </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                {[
                    { label: 'Número de Lotes', value: '8', bg: 'bg-[#0f172a]' },
                    { label: 'Valor Total dos Lotes', value: fmtExactBRL(d.totalValorLotes), bg: 'bg-[#065f46]' },
                    { label: 'Parcelas Mensais', value: fmtExactBRL(d.parcelasMes), bg: 'bg-[#0369a1]' },
                    { label: 'Valores Já Pagos', value: fmtExactBRL(d.pagoLotes), bg: 'bg-[#b45309]' },
                    { label: 'Total dos Custos', value: fmtExactBRL(d.totalCustos), bg: 'bg-[#581c87]' },
                    { label: 'Total Investido', value: fmtExactBRL(d.totalInvestido), bg: 'bg-[#831843]' },
                ].map(k => (
                    <div key={k.label} className={`rounded-2xl p-4 text-center shadow-xl ${k.bg} flex flex-col justify-center`}>
                        <div className="text-2xl font-black" style={{ color: '#ffffff' }}>{k.value}</div>
                        <div className="text-xs mt-1 font-medium leading-tight px-1" style={{ color: 'rgba(255,255,255,0.9)' }}>{k.label}</div>
                    </div>
                ))}
            </div>



            {/* Planilha Financeira Geral & Botoes Laterais */}
            <div className="flex flex-col lg:flex-row gap-6 items-start">
                {/* Tabela */}
                <div style={{
                    flex: 1,
                    background: '#151720',
                    borderRadius: '14px',
                    border: '1px solid rgba(255,255,255,0.07)',
                    overflow: 'hidden',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.45)',
                    width: '100%',
                }}>
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: '#0e1018', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff' }}>
                            Planilha Financeira Consolidada
                            {tipoFilter === 'PAINEL_LOTES' ? ' | Painel Lotes' : (quickFilter ? ` | ${{
                                'MES': 'Movimentos do Mês',
                                'TODAS': 'Todas as Movimentações',
                                'PAGAS': 'Lotes Pagos',
                                'A_VENCER': 'Lotes a Vencer',
                                'CUSTOS': 'Custos Gerais',
                                'CUSTOS_FUTUROS': 'Custos Planejados'
                            }[quickFilter] || ''}` : '')}
                        </h3>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <button
                                onClick={() => {
                                    setIsAddingCost(true);
                                    setSelectedLoteId('geral');
                                }}
                                style={{ background: '#10b981', color: '#ffffff', border: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, outline: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', transition: 'background-color 0.2s' }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#059669'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#10b981'}
                            >
                                <span>+ Inserir Custo</span>
                            </button>
                            <select
                                value={tipoFilter}
                                onChange={(e) => setTipoFilter(e.target.value)}
                                style={{ background: '#1d1f29', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)', padding: '6px 12px', borderRadius: '8px', fontSize: '13px', outline: 'none', cursor: 'pointer' }}
                            >
                                <option value="">Todos os Tipos</option>
                                <option value="PAINEL_LOTES">Painel Lotes</option>
                                <option value="Entrada">Entrada</option>
                                <option value="Sinal">Sinal</option>
                                <option value="Parcelas">Parcelas</option>
                                <option value="Custos Gerais">Custos Gerais</option>
                            </select>
                        </div>
                    </div>
                    {tipoFilter === 'PAINEL_LOTES' ? (
                        <div className="space-y-4">
                            {d.aq.filter(l => l.id !== 'geral').map(lote => {
                                const _records = lote.financiamento || [];
                                const _pagos = _records.filter(r => r.status === 'PAGO');
                                const _totalPago = _pagos.reduce((s, r) => s + (r.valor || 0), 0);
                                const _vencer = _records.filter(r => r.showInVencer === true && r.status !== 'PAGO');
                                const _totalVencer = _vencer.reduce((s, r) => s + (r.valor || 0), 0);
                                const _ultimoPago = [..._pagos].sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())[0];
                                const _pendentes = _records.filter(r => r.status !== 'PAGO');
                                const _proximo = [..._pendentes].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime())[0];

                                return (
                                    <div key={lote.id} className="bg-[#151720] border border-[rgba(255,255,255,0.07)] rounded-xl p-5 cursor-pointer hover:bg-[#1a1c25] transition-colors shadow-lg" onClick={() => onViewDetails(lote.id)}>
                                        <h4 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                                            <span className="w-2 h-6 bg-emerald-500 rounded-full inline-block"></span>
                                            {lote.nomeEmpreendimento || 'Lote sem nome'}
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                            {/* Card 1: Total Pago */}
                                            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }} className="rounded-xl p-4 transition-all hover:bg-[rgba(255,255,255,0.05)]">
                                              <p style={{ color: '#ffffff' }} className="text-[11px] uppercase font-bold mb-1 tracking-wider">Total Pago</p>
                                              <p style={{ color: '#34d399' }} className="text-xl font-black">{fmtExactBRL(_totalPago)}</p>
                                              <p style={{ color: 'rgba(255,255,255,0.4)' }} className="text-[11px] mt-1.5 font-medium">{_pagos.length} parcela{_pagos.length !== 1 ? 's' : ''}</p>
                                            </div>
                                            {/* Card 2: Parcela a Vencer */}
                                            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }} className="rounded-xl p-4 transition-all hover:bg-[rgba(255,255,255,0.05)]">
                                              <p style={{ color: '#ffffff' }} className="text-[11px] uppercase font-bold mb-1 tracking-wider">Parcela a Vencer</p>
                                              <p style={{ color: '#fbbf24' }} className="text-xl font-black">{fmtExactBRL(_totalVencer)}</p>
                                              <p style={{ color: 'rgba(255,255,255,0.4)' }} className="text-[11px] mt-1.5 font-medium">{_vencer.length} parcela{_vencer.length !== 1 ? 's' : ''}</p>
                                            </div>
                                            {/* Card 3: Último Pagamento */}
                                            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }} className="rounded-xl p-4 transition-all hover:bg-[rgba(255,255,255,0.05)]">
                                              <p style={{ color: '#ffffff' }} className="text-[11px] uppercase font-bold mb-1 tracking-wider">Último Pagamento</p>
                                              {_ultimoPago ? (
                                                <>
                                                  <p style={{ color: '#34d399' }} className="text-xl font-black">{fmtExactBRL(_ultimoPago.valor)}</p>
                                                  <p style={{ color: 'rgba(255,255,255,0.4)' }} className="text-[11px] mt-1.5 font-medium">{fmtDate(_ultimoPago.data)} — {_ultimoPago.parcela}</p>
                                                </>
                                              ) : <p style={{ color: 'rgba(255,255,255,0.3)' }} className="text-xl font-black">—</p>}
                                            </div>
                                            {/* Card 4: Próximo Pagamento */}
                                            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }} className="rounded-xl p-4 transition-all hover:bg-[rgba(255,255,255,0.05)]">
                                              <p style={{ color: '#ffffff' }} className="text-[11px] uppercase font-bold mb-1 tracking-wider">Próximo Pagamento</p>
                                              {_proximo ? (
                                                <>
                                                  <p style={{ color: '#f1f5f9' }} className="text-xl font-black">{fmtDate(_proximo.data) || '-'}</p>
                                                  <p style={{ color: '#fbbf24' }} className="text-[11px] mt-1.5 font-medium">{fmtExactBRL(_proximo.valor)} — {_proximo.parcela}</p>
                                                </>
                                              ) : <p style={{ color: 'rgba(255,255,255,0.3)' }} className="text-xl font-black">—</p>}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : filteredRecords.length === 0 ? (
                        <div className="py-16 text-center text-white">
                            <p>Nenhum registro financeiro encontrado.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
                                <thead style={{ background: '#0e1018' }}>
                                    <tr>
                                        <th style={{ width: '25%', padding: '14px 16px', textAlign: 'left', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#ffffff', whiteSpace: 'nowrap', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>Título</th>
                                        <th style={{ width: '15%', padding: '14px 16px', textAlign: 'left', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#ffffff', whiteSpace: 'nowrap', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>Categoria</th>
                                        <th style={{ width: '15%', padding: '14px 16px', textAlign: 'left', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#ffffff', whiteSpace: 'nowrap', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>Data</th>
                                        <th style={{ width: '10%', padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#ffffff', whiteSpace: 'nowrap', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>Doc.</th>
                                        <th style={{ width: '10%', padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#ffffff', whiteSpace: 'nowrap', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>NF</th>
                                        <th style={{ width: '10%', padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#ffffff', whiteSpace: 'nowrap', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>Comp.</th>
                                        <th style={{ width: '15%', padding: '14px 16px', textAlign: 'right', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#ffffff', whiteSpace: 'nowrap', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>Valor</th>
                                        <th style={{ width: '10%', padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#ffffff', whiteSpace: 'nowrap', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredRecords.map(r => (
                                        <tr key={r.id} onClick={() => r.loteId !== 'geral' && onViewDetails(r.loteId)} className={r.loteId !== 'geral' ? "cursor-pointer group dark-table-row" : "group dark-table-row"} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background-color 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = r.loteId !== 'geral' ? 'rgba(255,255,255,0.02)' : 'transparent'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                                            <td style={{ padding: '12px 16px', fontSize: '14px', color: '#ffffff', fontWeight: 600 }}>
                                                {r.tipo.toUpperCase().includes('CUSTO') ? (
                                                    r.parcela || 'Custo Geral'
                                                ) : (
                                                    r.nomeEmpreendimento || '—'
                                                )}
                                            </td>
                                            <td style={{ padding: '12px 16px', fontSize: '14px', color: '#ffffff' }}>
                                                {r.tipo.toUpperCase().startsWith('CUSTO - ') ? (
                                                    <span style={{ padding: '4px 10px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                                        {r.tipo.substring(8)}
                                                    </span>
                                                ) : (
                                                    <span style={{ padding: '4px 10px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                                        {r.tipo}
                                                    </span>
                                                )}
                                            </td>
                                            <td style={{ padding: '12px 16px', fontSize: '14px', color: '#ffffff' }}>{fmtDate(r.data)}</td>
                                            <td style={{ padding: '12px 16px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                                                {r.boleto && typeof r.boleto === 'string' ? (
                                                    <a href={r.boleto} target="_blank" rel="noopener noreferrer" className="inline-flex p-1.5 text-emerald-400 hover:text-white bg-emerald-500/10 hover:bg-emerald-500 rounded border border-emerald-500/20 transition-all" title="Ver Documento">
                                                        <DocumentTextIcon className="w-4 h-4" />
                                                    </a>
                                                ) : <span style={{ color: 'rgba(255,255,255,0.3)' }}>—</span>}
                                            </td>
                                            <td style={{ padding: '12px 16px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                                                {r.notaFiscal && typeof r.notaFiscal === 'string' ? (
                                                    <a href={r.notaFiscal} target="_blank" rel="noopener noreferrer" className="inline-flex p-1.5 text-purple-400 hover:text-white bg-purple-500/10 hover:bg-purple-500 rounded border border-purple-500/20 transition-all" title="Ver Nota Fiscal">
                                                        <DocumentTextIcon className="w-4 h-4" />
                                                    </a>
                                                ) : <span style={{ color: 'rgba(255,255,255,0.3)' }}>—</span>}
                                            </td>
                                            <td style={{ padding: '12px 16px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                                                {r.comprovante && typeof r.comprovante === 'string' ? (
                                                    <a href={r.comprovante} target="_blank" rel="noopener noreferrer" className="inline-flex p-1.5 text-blue-400 hover:text-white bg-blue-500/10 hover:bg-blue-500 rounded border border-blue-500/20 transition-all" title="Ver Comprovante">
                                                        <DocumentTextIcon className="w-4 h-4" />
                                                    </a>
                                                ) : <span style={{ color: 'rgba(255,255,255,0.3)' }}>—</span>}
                                            </td>
                                            <td style={{ padding: '12px 16px', fontSize: '14px', color: '#59dda9', textAlign: 'right', fontWeight: 700 }}>{fmtExactBRL(r.valor)}</td>
                                            <td style={{ padding: '12px 16px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                                                {r.status === 'A VENCER' ? (
                                                    <button
                                                        onClick={() => handleMarkAsPaid(r.loteId, r.id)}
                                                        className="px-2 py-1 text-[10px] font-bold bg-amber-500/10 text-amber-500 hover:bg-emerald-500 hover:text-white rounded border border-amber-500/20 hover:border-emerald-500 transition-colors uppercase"
                                                        title="Marcar como Pago"
                                                    >
                                                        Pagar
                                                    </button>
                                                ) : (
                                                    <span className="px-2 py-1 text-[10px] font-bold bg-emerald-500/10 text-emerald-500 rounded border border-emerald-500/20 uppercase">
                                                        Pago
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot style={{ background: '#0e1018' }}>
                                    <tr>
                                        <td colSpan={6} style={{ padding: '16px', textAlign: 'right', fontSize: '13px', fontWeight: 700, color: '#ffffff', borderTop: '1px solid rgba(255,255,255,0.06)' }}>VALOR TOTAL</td>
                                        <td colSpan={2} style={{ padding: '16px', textAlign: 'right', fontSize: '16px', fontWeight: 800, color: '#59dda9', borderTop: '1px solid rgba(255,255,255,0.06)' }}>{fmtExactBRL(totalPlanilha)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}
                </div>

                {/* Coluna de Botões Laterais */}
                <div className="w-full lg:w-80 grid grid-cols-2 gap-3 shrink-0">
                    {[
                        { id: 'MES', label: 'MOVIMENTAÇÕES DO MÊS', icon: <svg className="w-6 h-6 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg> },
                        { id: 'TODAS', label: 'TODAS AS MOVIMENTAÇÕES', icon: <svg className="w-6 h-6 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg> },
                        { id: 'PAGAS', label: 'LOTES PAGOS', icon: <svg className="w-6 h-6 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> },
                        { id: 'A_VENCER', label: 'LOTES A VENCER', icon: <svg className="w-6 h-6 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg> },
                        { id: 'CUSTOS', label: 'CUSTOS GERAIS', icon: <svg className="w-6 h-6 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" /></svg> },
                        { id: 'CUSTOS_FUTUROS', label: 'CUSTOS PLANEJADOS', icon: <svg className="w-6 h-6 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> },
                        { id: 'CALC', label: 'CALCULADORA', icon: <svg className="w-6 h-6 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg> },
                        { id: 'EXPORTAR', label: 'EXPORTAR', icon: <svg className="w-6 h-6 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg> },
                    ].map(btn => {
                        const isActive = quickFilter === btn.id;
                        return (
                            <button 
                                key={btn.id}
                                onClick={() => {
                                    if (btn.id === 'CALC') setIsCalculadoraOpen(true);
                                    else if (btn.id === 'EXPORTAR') setIsExportModalOpen(true);
                                    else setQuickFilter(btn.id);
                                }}
                                className="flex flex-col items-center justify-center p-3 rounded-xl transition-colors border text-center"
                                style={{
                                    background: isActive ? '#0e1018' : '#151720',
                                    borderColor: isActive ? '#59dda9' : 'rgba(255,255,255,0.07)',
                                    color: isActive ? '#59dda9' : 'rgba(255,255,255,0.7)',
                                    minHeight: '100px'
                                }}
                            >
                                <div style={{ color: isActive ? '#59dda9' : '#0ea5e9' }}>{btn.icon}</div>
                                <span className="text-[10px] sm:text-[11px] font-bold tracking-wider leading-tight" style={{ color: isActive ? '#ffffff' : 'inherit' }}>{btn.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {isAddingCost && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => {
                        setIsAddingCost(false);
                        setFileDocumento(null);
                        setFileNotaFiscal(null);
                        setFileComprovante(null);
                    }}></div>

                    {/* Modal Content */}
                    <div className="relative bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md border border-slate-700 z-10 overflow-hidden" style={{ background: '#151720', borderColor: 'rgba(255,255,255,0.08)' }}>
                        <div className="flex justify-between items-center p-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)', background: '#0e1018' }}>
                            <h3 className="text-lg font-bold text-white">Inserir Novo Custo Geral</h3>
                            <button onClick={() => {
                                setIsAddingCost(false);
                                setFileDocumento(null);
                                setFileNotaFiscal(null);
                                setFileComprovante(null);
                                setForm({ nomeCusto: '', data: '', valor: '', categoria: 'Corretagem', novaCategoria: '', isPlanejado: false });
                            }} className="text-white hover:text-slate-200" style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '18px' }}>
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleAddCostSubmit} className="p-6 space-y-4">
                            {/* Seleção do Lote */}
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">Loteamento / Lote</label>
                                <select
                                    value={selectedLoteId}
                                    onChange={(e) => setSelectedLoteId(e.target.value)}
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-emerald-500"
                                    style={{ background: '#1d1f29', color: '#ffffff', borderColor: 'rgba(255,255,255,0.1)' }}
                                    required
                                >
                                    <option value="">Selecione...</option>
                                    <option value="geral">Gerais (Custos Gerais / Administrativos)</option>
                                    {d.aq.filter(l => l.id !== 'geral').map(l => {
                                        let displayName = '';
                                        if (l.nomeEmpreendimento && l.nomeEmpreendimento.includes('|')) {
                                            const parts = l.nomeEmpreendimento.split('|');
                                            displayName = parts[parts.length - 1].trim();
                                        }
                                        const suffix = `Q: ${l.quadra || '-'} L: ${l.numero || '-'}`;
                                        const optionText = displayName ? `${displayName} - ${suffix}` : suffix;
                                        return (
                                            <option key={l.id} value={l.id}>{optionText}</option>
                                        );
                                    })}
                                </select>
                            </div>

                            {/* Nome do Custo */}
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">Nome do Custo</label>
                                <input
                                    type="text"
                                    value={form.nomeCusto}
                                    onChange={(e) => setForm({ ...form, nomeCusto: e.target.value })}
                                    placeholder="Ex: Terraplenagem, Sondagem, Imposto de Transmissão..."
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-emerald-500"
                                    style={{ background: '#1d1f29', color: '#ffffff', borderColor: 'rgba(255,255,255,0.1)' }}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                {/* Data */}
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">Data</label>
                                    <input
                                        type="date"
                                        value={form.data}
                                        onChange={(e) => setForm({ ...form, data: e.target.value })}
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-emerald-500"
                                        style={{ background: '#1d1f29', color: '#ffffff', borderColor: 'rgba(255,255,255,0.1)' }}
                                        required
                                    />
                                </div>

                                {/* Valor */}
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">Valor (R$)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={form.valor}
                                        onChange={(e) => setForm({ ...form, valor: e.target.value })}
                                        placeholder="0,00"
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-emerald-500"
                                        style={{ background: '#1d1f29', color: '#ffffff', borderColor: 'rgba(255,255,255,0.1)' }}
                                        required
                                    />
                                </div>
                            </div>

                            {/* Categoria dropdown */}
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">Categoria do Custo</label>
                                <select
                                    value={form.categoria}
                                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-emerald-500"
                                    style={{ background: '#1d1f29', color: '#ffffff', borderColor: 'rgba(255,255,255,0.1)' }}
                                    required
                                >
                                    {categories.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                    <option value="[NOVA]">+ Adicionar Nova Categoria...</option>
                                </select>
                            </div>

                            {form.categoria === '[NOVA]' && (
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">Nova Categoria</label>
                                    <input
                                        type="text"
                                        value={form.novaCategoria}
                                        onChange={(e) => setForm({ ...form, novaCategoria: e.target.value })}
                                        placeholder="Ex: Jardinagem, Demolição, etc."
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-emerald-500"
                                        style={{ background: '#1d1f29', color: '#ffffff', borderColor: 'rgba(255,255,255,0.1)' }}
                                        required
                                    />
                                </div>
                            )}

                            {/* Arquivos do Custo */}
                            <div className="space-y-3 pt-2">
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">Documento (Contrato / Orçamento / Boleto)</label>
                                    <input
                                        type="file"
                                        onChange={(e) => setFileDocumento(e.target.files?.[0] || null)}
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
                                        style={{ background: '#1d1f29', color: '#ffffff', borderColor: 'rgba(255,255,255,0.1)' }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">Nota Fiscal</label>
                                    <input
                                        type="file"
                                        onChange={(e) => setFileNotaFiscal(e.target.files?.[0] || null)}
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
                                        style={{ background: '#1d1f29', color: '#ffffff', borderColor: 'rgba(255,255,255,0.1)' }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">Comprovante</label>
                                    <input
                                        type="file"
                                        onChange={(e) => setFileComprovante(e.target.files?.[0] || null)}
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
                                        style={{ background: '#1d1f29', color: '#ffffff', borderColor: 'rgba(255,255,255,0.1)' }}
                                    />
                                </div>
                            </div>

                            {/* Planejamento Checkbox */}
                            <div className="flex items-center gap-2 pt-2 pb-1">
                                <input
                                    type="checkbox"
                                    id="chkPlanejado"
                                    checked={form.isPlanejado}
                                    onChange={(e) => setForm({ ...form, isPlanejado: e.target.checked })}
                                    className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
                                />
                                <label htmlFor="chkPlanejado" className="text-sm font-semibold text-slate-300 cursor-pointer">
                                    Planejamento (Custo Futuro)
                                </label>
                            </div>

                            {/* Botões do Modal */}
                            <div className="flex justify-end gap-3 pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)', marginTop: '24px' }}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsAddingCost(false);
                                        setFileDocumento(null);
                                        setFileNotaFiscal(null);
                                        setFileComprovante(null);
                                        setForm({ nomeCusto: '', data: '', valor: '', categoria: 'Corretagem', novaCategoria: '', isPlanejado: false });
                                    }}
                                    disabled={isSaving}
                                    className="px-4 py-2 rounded-md text-white hover:bg-slate-700 transition-colors cursor-pointer"
                                    style={{ background: 'transparent', border: 'none' }}
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-md font-bold transition-colors cursor-pointer flex items-center gap-2"
                                    style={{ background: '#10b981', border: 'none' }}
                                >
                                    {isSaving ? (
                                        <>
                                            <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin inline-block" />
                                            Salvando...
                                        </>
                                    ) : 'Salvar Custo'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isCalculadoraOpen && (
                <CalculadoraModal onClose={() => setIsCalculadoraOpen(false)} />
            )}

            {isExportModalOpen && (
                <ExportModal 
                    onClose={() => setIsExportModalOpen(false)} 
                    onExport={(filter, format) => executeExport(filter, format)} 
                />
            )}
        </div>
    );
};

export default FinanceiroDashboard;
