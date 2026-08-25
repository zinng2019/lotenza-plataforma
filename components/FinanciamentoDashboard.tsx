import React, { useMemo, useState } from 'react';
import { Lote, View } from '../types';
import { BanknotesIcon, CalendarDaysIcon, CheckBadgeIcon, ExclamationTriangleIcon, EyeIcon, ChartBarIcon } from './ui/Icons';

interface FinanciamentoDashboardProps {
  lotes: Lote[];
  onViewDetails: (id: string) => void;
}

const fmt = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const fmtCompact = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 }).format(v);

const fmtDate = (d: string) => {
  if (!d) return '--';
  try { return new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }); }
  catch { return d; }
};

const statusBadge: Record<string, string> = {
  PAGO: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'A VENCER': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  ATRASADO: 'bg-red-500/20 text-red-400 border-red-500/30',
};

const FinanciamentoDashboard: React.FC<FinanciamentoDashboardProps> = ({ lotes, onViewDetails }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Only show lots in Aquisição status
  const aquisicaoLotes = useMemo(() =>
    (lotes || []).filter(l => l.status === 'Aquisição'),
    [lotes]
  );

  const stats = useMemo(() => {
    let totalInvestido = 0;
    let totalPago = 0;
    let totalParcelas = 0;
    let parcelasPagas = 0;
    let atrasadas = 0;
    const proximosVenc: { data: string; valor: number; nome: string }[] = [];

    for (const l of aquisicaoLotes) {
      totalInvestido += l.valorAVista || 0;
      const fin = l.financiamento || [];
      totalParcelas += fin.length;
      for (const r of fin) {
        if (r.status === 'PAGO') { parcelasPagas++; totalPago += r.valor; }
        if (r.status === 'ATRASADO') atrasadas++;
        if (r.status === 'A VENCER') {
          proximosVenc.push({ data: r.data, valor: r.valor, nome: l.nomeEmpreendimento });
        }
      }
      // Fallback: if no financiamento records, use proximoVencimento
      if (!fin.length && (l.diaVencimento || l.proximoVencimento)) {
        proximosVenc.push({
          data: l.proximoVencimento || '',
          valor: l.valorParcela || 0,
          nome: l.nomeEmpreendimento,
        });
      }
    }

    proximosVenc.sort((a, b) => a.data.localeCompare(b.data));
    const totalRestante = totalInvestido - totalPago;

    return { totalInvestido, totalPago, totalRestante, totalParcelas, parcelasPagas, atrasadas, proximosVenc };
  }, [aquisicaoLotes]);

  const getLoteStats = (l: Lote) => {
    const fin = l.financiamento || [];
    const pagas = fin.filter(r => r.status === 'PAGO').length;
    const atrasadas = fin.filter(r => r.status === 'ATRASADO').length;
    const valorPago = fin.filter(r => r.status === 'PAGO').reduce((a, r) => a + r.valor, 0);
    const total = l.valorAVista || 0;
    const progress = total > 0 ? Math.min(100, Math.round((valorPago / total) * 100)) : 0;
    const next = fin.filter(r => r.status === 'A VENCER').sort((a, b) => a.data.localeCompare(b.data))[0];
    const nextDate = next?.data || l.proximoVencimento || '';
    const nextVal = next?.valor || l.valorParcela || 0;
    return { pagas, total: fin.length, atrasadas, valorPago, progress, nextDate, nextVal };
  };

  const kpis = [
    {
      label: 'Total Investido',
      value: fmtCompact(stats.totalInvestido),
      sub: `em ${aquisicaoLotes.length} ativo${aquisicaoLotes.length !== 1 ? 's' : ''}`,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
      icon: <BanknotesIcon className="w-5 h-5 text-emerald-400" />,
    },
    {
      label: 'Total Pago',
      value: fmtCompact(stats.totalPago),
      sub: `${stats.parcelasPagas} parcelas`,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10 border-blue-500/20',
      icon: <CheckBadgeIcon className="w-5 h-5 text-blue-400" />,
    },
    {
      label: 'Saldo Restante',
      value: fmtCompact(stats.totalRestante),
      sub: `${stats.totalParcelas - stats.parcelasPagas} parcelas restantes`,
      color: 'text-white',
      bg: 'bg-slate-500/10 border-slate-500/20',
      icon: <ChartBarIcon className="w-5 h-5 text-white" />,
    },
    {
      label: 'Em Atraso',
      value: stats.atrasadas.toString(),
      sub: stats.atrasadas > 0 ? 'Atenção necessária' : 'Tudo em dia',
      color: stats.atrasadas > 0 ? 'text-red-400' : 'text-emerald-400',
      bg: stats.atrasadas > 0 ? 'bg-red-500/10 border-red-500/20' : 'bg-emerald-500/10 border-emerald-500/20',
      icon: <ExclamationTriangleIcon className="w-5 h-5 text-red-400" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <BanknotesIcon className="w-5 h-5 text-emerald-400" />
          Painel Financeiro
        </h2>
        <p className="text-sm text-white mt-0.5">Acompanhamento de parcelas e controle financeiro dos seus ativos</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(k => (
          <div key={k.label} className={`rounded-xl border p-4 ${k.bg}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-white font-medium uppercase tracking-wide">{k.label}</span>
              {k.icon}
            </div>
            <div className={`text-2xl font-black ${k.color}`}>{k.value}</div>
            <div className="text-xs text-white mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lots Table */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wide">Ativos em Aquisição</h3>
          {aquisicaoLotes.length === 0 ? (
            <div className="bg-slate-800 rounded-xl border border-slate-700 p-12 text-center">
              <BanknotesIcon className="w-10 h-10 text-slate-100 mx-auto mb-2" />
              <p className="text-white">Nenhum ativo em aquisição.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {aquisicaoLotes.map(l => {
                const s = getLoteStats(l);
                const isExpanded = expandedId === l.id;
                return (
                  <div key={l.id} className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
                    {/* Row */}
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="min-w-0">
                          <h4 className="font-bold text-white text-sm truncate">{l.nomeEmpreendimento}</h4>
                          <p className="text-xs text-white">{l.cidade} – {l.estado}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            onClick={() => onViewDetails(l.id)}
                            className="p-1.5 rounded-lg bg-emerald-600/10 border border-emerald-600/20 text-emerald-400 hover:bg-emerald-600/20 transition-colors"
                            title="Ver detalhes"
                          >
                            <EyeIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : l.id)}
                            className="p-1.5 rounded-lg bg-slate-700 border border-slate-600 text-white hover:bg-slate-600 transition-colors text-xs font-bold"
                          >
                            {isExpanded ? '▲' : '▼'}
                          </button>
                        </div>
                      </div>

                      {/* Stats row */}
                      <div className="grid grid-cols-4 gap-2 mb-3">
                        <div className="text-center">
                          <div className="text-xs text-white mb-0.5">Valor Total</div>
                          <div className="text-xs font-bold text-white">{fmtCompact(l.valorAVista || 0)}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-white mb-0.5">Pago</div>
                          <div className="text-xs font-bold text-emerald-400">{fmtCompact(s.valorPago)}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-white mb-0.5">Parcelas</div>
                          <div className="text-xs font-bold text-white">{s.pagas}/{s.total || l.numeroParcelas || '–'}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-white mb-0.5">Próx. Venc.</div>
                          <div className="text-xs font-bold text-blue-400">{s.nextDate ? fmtDate(s.nextDate) : '--'}</div>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-white">
                          <span>Progresso de quitação</span>
                          <span>{s.progress}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${s.atrasadas > 0 ? 'bg-red-500' : 'bg-emerald-500'}`}
                            style={{ width: `${s.progress}%` }}
                          />
                        </div>
                        {s.atrasadas > 0 && (
                          <p className="text-[10px] text-red-400 font-bold">⚠ {s.atrasadas} parcela{s.atrasadas > 1 ? 's' : ''} em atraso</p>
                        )}
                      </div>
                    </div>

                    {/* Expanded: financiamento records */}
                    {isExpanded && (l.financiamento || []).length > 0 && (
                      <div className="border-t border-slate-700 bg-slate-900/50">
                        <div className="p-3 overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="text-white uppercase text-[10px]">
                                <th className="text-left pb-2 pl-2">Parcela</th>
                                <th className="text-left pb-2">Vencimento</th>
                                <th className="text-right pb-2">Valor</th>
                                <th className="text-center pb-2 pr-2">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800">
                              {[...(l.financiamento || [])].sort((a, b) => a.data.localeCompare(b.data)).map(r => (
                                <tr key={r.id} className="hover:bg-slate-800/50">
                                  <td className="py-1.5 pl-2 font-medium text-white">{r.parcela}</td>
                                  <td className="py-1.5 text-white">{fmtDate(r.data)}</td>
                                  <td className="py-1.5 text-right font-bold text-white">{fmt(r.valor)}</td>
                                  <td className="py-1.5 pr-2 text-center">
                                    <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${statusBadge[r.status] || 'bg-slate-700 text-white border-slate-600'}`}>
                                      {r.status}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                    {isExpanded && !(l.financiamento || []).length && (
                      <div className="border-t border-slate-700 bg-slate-900/50 p-4 text-center text-xs text-white">
                        Nenhum registro de financiamento cadastrado.
                        {l.valorParcela ? ` Parcela mensal prevista: ${fmt(l.valorParcela)}` : ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar: Upcoming payments */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2">
            <CalendarDaysIcon className="w-4 h-4 text-emerald-400" />
            Próximos Vencimentos
          </h3>
          <div className="bg-slate-800 rounded-xl border border-slate-700 divide-y divide-slate-700 overflow-hidden">
            {stats.proximosVenc.length === 0 ? (
              <div className="p-6 text-center text-xs text-white">Nenhum vencimento pendente.</div>
            ) : (
              stats.proximosVenc.slice(0, 8).map((p, i) => {
                const isOverdue = p.data && new Date(p.data) < new Date();
                return (
                  <div key={i} className="flex items-center justify-between p-3 hover:bg-slate-700/30 transition-colors">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{p.nome}</p>
                      <p className={`text-[11px] font-medium ${isOverdue ? 'text-red-400' : 'text-white'}`}>
                        {p.data ? fmtDate(p.data) : '--'}
                        {isOverdue ? ' · Atrasado' : ''}
                      </p>
                    </div>
                    <span className="text-xs font-black text-emerald-400 flex-shrink-0 ml-2">{fmt(p.valor)}</span>
                  </div>
                );
              })
            )}
          </div>

          {/* Summary card */}
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wide">Resumo Geral</h4>
            <div className="space-y-2">
              {[
                { label: 'Total investido', value: fmt(stats.totalInvestido), color: 'text-white' },
                { label: 'Valor pago', value: fmt(stats.totalPago), color: 'text-emerald-400' },
                { label: 'Saldo restante', value: fmt(stats.totalRestante), color: 'text-blue-400' },
              ].map(r => (
                <div key={r.label} className="flex justify-between items-center text-xs">
                  <span className="text-white">{r.label}</span>
                  <span className={`font-bold ${r.color}`}>{r.value}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-700">
                {stats.totalInvestido > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-white">
                      <span>Quitação geral</span>
                      <span>{Math.round((stats.totalPago / stats.totalInvestido) * 100)}%</span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full"
                        style={{ width: `${Math.min(100, Math.round((stats.totalPago / stats.totalInvestido) * 100))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinanciamentoDashboard;
