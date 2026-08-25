const fs = require('fs');
const path = '/Users/teka/Downloads/analise/components/IncorporadoraDetail.tsx';
let content = fs.readFileSync(path, 'utf8');

// I will completely replace the content of IncorporadoraDetail.tsx with a new modern design

const newContent = `import React, { useMemo, useState } from 'react';
import { Lote, View } from '../types';
import { ArrowLeftIcon, BuildingOffice2Icon, LinkIcon, MailIcon, WhatsAppIcon, BriefcaseIcon, PlusIcon, UserCircleIcon, InstagramIcon } from './ui/Icons';
import QuickAddLotModal from './QuickAddLotModal';

interface IncorporadoraDetailProps {
  incorporadoraNome: string;
  lotes: Lote[];
  setView: React.Dispatch<React.SetStateAction<View>>;
}

const DetailItem: React.FC<{ label: string; value: React.ReactNode; }> = ({ label, value }) => (
  <div>
    <p className="text-xs text-[#ffffff]/60 font-medium uppercase tracking-wider">{label}</p>
    <div className="mt-1 text-sm text-[#ffffff] break-words">{value || <span className="text-[#ffffff]/40">Não informado</span>}</div>
  </div>
);

const IncorporadoraDetail: React.FC<IncorporadoraDetailProps> = ({ incorporadoraNome, lotes, setView }) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [localLotes, setLocalLotes] = useState(lotes);

  const incorporadoraLotes = (localLotes || []).filter(l => l.nomeIncorporadora === incorporadoraNome);
  // Pick the first lot to get generic incorporadora details
  const incorporadoraData = incorporadoraLotes.length > 0 ? incorporadoraLotes[0] : null;

  const empreendimentos = useMemo(() => {
    const unique = new Set<string>();
    (incorporadoraLotes || []).forEach(l => {
      if (l.nomeEmpreendimento) unique.add(l.nomeEmpreendimento);
    });
    return Array.from(unique);
  }, [incorporadoraLotes]);

  const corretoresVinculados = useMemo(() => {
    const map = new Map<string, { data: Lote; empreendimentos: Set<string> }>();
    (incorporadoraLotes || [])
      .filter(l => l.nomeCorretor)
      .forEach(l => {
        const existing = map.get(l.nomeCorretor);
        if (existing) {
          existing.empreendimentos.add(l.nomeEmpreendimento);
        } else {
          map.set(l.nomeCorretor, { data: l, empreendimentos: new Set([l.nomeEmpreendimento]) });
        }
      });
    return Array.from(map.values()).sort((a, b) => a.data.nomeCorretor.localeCompare(b.data.nomeCorretor));
  }, [incorporadoraLotes]);

  const formatCurrency = (value: number) => value ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value) : '-';

  const handleSaveLot = (newLotData: Partial<Lote>) => {
    const newLot: Lote = {
      ...newLotData as Lote,
      id: String(Date.now()),
    };
    setLocalLotes(prev => [...prev, newLot]);
  };

  if (!incorporadoraData) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-12 text-[#ffffff]">
        <BriefcaseIcon className="w-16 h-16 text-[#ffffff]/20 mb-4" />
        <h2 className="text-xl font-bold mb-2">Incorporadora não encontrada</h2>
        <button onClick={() => setView({ type: 'list-incorporadoras' })} className="mt-4 px-6 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors font-medium">Voltar para a Lista</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <QuickAddLotModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSaveLot}
        incorporadoraNome={incorporadoraNome}
        existingEmpreendimentos={empreendimentos}
      />

      {/* Top Header Section */}
      <div className="flex items-center justify-between bg-[#151720] border border-[rgba(255,255,255,0.05)] rounded-2xl p-4 shadow-lg shadow-black/20">
        <button onClick={() => setView({ type: 'list-incorporadoras' })} className="flex items-center gap-2 text-sm font-medium text-[#ffffff]/70 hover:text-[#ffffff] transition-colors bg-[#1a1d27] px-4 py-2 rounded-xl border border-[rgba(255,255,255,0.05)] hover:border-[rgba(255,255,255,0.1)]">
          <ArrowLeftIcon className="w-4 h-4" />
          Voltar para Lista
        </button>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl font-medium transition-all shadow-lg shadow-emerald-900/30 hover:shadow-emerald-900/50 hover:-translate-y-0.5"
        >
          <PlusIcon className="w-5 h-5" /> Adicionar Lote
        </button>
      </div>

      {/* Main Incorporadora Header Card */}
      <div className="bg-[#151720] border border-[rgba(255,255,255,0.05)] rounded-2xl p-8 shadow-xl relative overflow-hidden">
        {/* Decorative Background Element */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-start justify-between gap-8">
          <div className="flex-1 flex flex-col">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-2xl bg-[#1a1d27] border border-[rgba(255,255,255,0.1)] flex items-center justify-center text-emerald-500 shadow-inner overflow-hidden flex-shrink-0">
                {incorporadoraData.logoIncorporadora && typeof incorporadoraData.logoIncorporadora === 'string' ? (
                   <img src={incorporadoraData.logoIncorporadora} alt="Logo" className="w-full h-full object-contain p-2" />
                ) : (
                  <BriefcaseIcon className="w-8 h-8" />
                )}
              </div>
              <div>
                <p className="text-xs text-[#ffffff]/60 uppercase tracking-widest font-semibold mb-1">Incorporadora</p>
                <h2 className="text-3xl font-black text-emerald-400 tracking-tight">{incorporadoraData.nomeIncorporadora}</h2>
              </div>
            </div>
            
            {incorporadoraData.cnpjIncorporadora && (
              <div className="inline-flex items-center px-3 py-1 bg-[#1a1d27] border border-[rgba(255,255,255,0.1)] rounded-lg text-sm font-mono text-[#ffffff] w-max">
                CNPJ: {incorporadoraData.cnpjIncorporadora}
              </div>
            )}
          </div>
          
          <div className="flex flex-col gap-6 w-full md:w-auto min-w-[300px]">
             <div className="bg-[#1a1d27] rounded-xl p-5 border border-[rgba(255,255,255,0.05)] shadow-inner">
               <h4 className="text-[#ffffff]/60 text-xs font-semibold uppercase tracking-wider mb-4">Informações de Contato</h4>
               <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#0e1018] flex items-center justify-center flex-shrink-0 text-[#ffffff]/60">
                       <BuildingOffice2Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[#ffffff] text-sm leading-relaxed">{incorporadoraData.enderecoIncorporadora || 'Endereço não informado'}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    {incorporadoraData.emailIncorporadora && (
                      <a href={\`mailto:\${incorporadoraData.emailIncorporadora}\`} className="flex-1 flex items-center justify-center gap-2 py-2 bg-[#0e1018] hover:bg-[#202430] border border-[rgba(255,255,255,0.05)] rounded-lg text-[#ffffff] text-xs font-medium transition-colors">
                        <MailIcon className="w-4 h-4" /> E-mail
                      </a>
                    )}
                    {incorporadoraData.whatsappIncorporadora && (
                      <a href={\`https://wa.me/\${incorporadoraData.whatsappIncorporadora.replace(/\\D/g, '')}\`} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 py-2 bg-emerald-900/20 hover:bg-emerald-900/40 border border-emerald-500/20 hover:border-emerald-500/40 rounded-lg text-emerald-400 text-xs font-medium transition-colors">
                        <WhatsAppIcon className="w-4 h-4" /> WhatsApp
                      </a>
                    )}
                    {incorporadoraData.siteIncorporadora && (
                      <a href={incorporadoraData.siteIncorporadora} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 py-2 bg-[#0e1018] hover:bg-[#202430] border border-[rgba(255,255,255,0.05)] rounded-lg text-[#ffffff] text-xs font-medium transition-colors">
                        <LinkIcon className="w-4 h-4" /> Website
                      </a>
                    )}
                  </div>
               </div>
             </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Empreendimentos */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#151720] border border-[rgba(255,255,255,0.05)] rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-[#ffffff] flex items-center gap-2">
                <BuildingOffice2Icon className="w-5 h-5 text-emerald-500" /> Empreendimentos ({empreendimentos.length})
              </h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {empreendimentos.length > 0 ? (
                 empreendimentos.map(emp => {
                   const count = incorporadoraLotes.filter(l => l.nomeEmpreendimento === emp).length;
                   return (
                     <button
                       key={emp}
                       onClick={() => setView({ type: 'detail-empreendimento', empreendimentoNome: emp })}
                       className="flex items-center justify-between bg-[#1a1d27] hover:bg-[#202430] border border-[rgba(255,255,255,0.05)] hover:border-[rgba(255,255,255,0.1)] rounded-xl p-4 text-left transition-all group"
                     >
                       <span className="font-bold text-emerald-400 group-hover:text-emerald-300 transition-colors">{emp}</span>
                       <span className="text-xs font-medium text-[#ffffff]/50 bg-[#0e1018] px-2 py-1 rounded-md">{count} lotes</span>
                     </button>
                   );
                 })
              ) : (
                <div className="col-span-full py-8 text-center border border-dashed border-[rgba(255,255,255,0.1)] rounded-xl">
                  <p className="text-[#ffffff]/60 text-sm">Nenhum empreendimento vinculado.</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#151720] border border-[rgba(255,255,255,0.05)] rounded-2xl p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#ffffff] flex items-center gap-2 mb-6">
              <BriefcaseIcon className="w-5 h-5 text-emerald-500" /> Inventário de Lotes Recentes
            </h3>

            <div className="overflow-x-auto rounded-xl border border-[rgba(255,255,255,0.05)]">
              <table className="w-full text-left text-sm text-[#ffffff]">
                <thead className="bg-[#1a1d27] text-xs uppercase font-semibold text-[#ffffff]/60">
                  <tr>
                    <th className="px-4 py-4 border-b border-[rgba(255,255,255,0.05)]">Empreendimento</th>
                    <th className="px-4 py-4 border-b border-[rgba(255,255,255,0.05)]">Lote Nº</th>
                    <th className="px-4 py-4 border-b border-[rgba(255,255,255,0.05)]">Valor à Vista</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(255,255,255,0.05)]">
                  {incorporadoraLotes.slice(0, 10).map((lote) => (
                    <tr key={lote.id} className="hover:bg-[#1a1d27]/50 transition-colors">
                      <td
                        className="px-4 py-3 font-medium text-emerald-400 hover:text-emerald-300 hover:underline cursor-pointer"
                        onClick={() => setView({ type: 'detail-empreendimento', empreendimentoNome: lote.nomeEmpreendimento })}
                      >
                        {lote.nomeEmpreendimento}
                      </td>
                      <td className="px-4 py-3">{lote.numero || '-'}</td>
                      <td className="px-4 py-3 text-[#59dda9] font-medium">{formatCurrency(lote.valorAVista)}</td>
                    </tr>
                  ))}
                  {incorporadoraLotes.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-[#ffffff]/60 text-sm">
                        Nenhum lote cadastrado para esta incorporadora.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {incorporadoraLotes.length > 10 && (
              <div className="mt-4 text-center">
                <p className="text-xs text-[#ffffff]/50">Mostrando os 10 primeiros lotes. Navegue pelos empreendimentos para ver todos.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Corretores */}
        <div className="space-y-6">
          <div className="bg-[#151720] border border-[rgba(255,255,255,0.05)] rounded-2xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-[#ffffff] flex items-center gap-2">
                <UserCircleIcon className="w-5 h-5 text-amber-400" /> Corretores Parceiros
              </h3>
              <span className="text-xs font-bold text-[#0f172a] bg-amber-400 px-2 py-0.5 rounded-full">{corretoresVinculados.length}</span>
            </div>

            {corretoresVinculados.length > 0 ? (
              <div className="flex flex-col gap-3">
                {corretoresVinculados.map(({ data, empreendimentos }) => (
                  <div
                    key={data.nomeCorretor}
                    onClick={() => setView({ type: 'detail-corretor', corretorNome: data.nomeCorretor })}
                    className="bg-[#1a1d27] border border-[rgba(255,255,255,0.05)] rounded-xl p-3 hover:border-[#fbbf24]/50 hover:bg-[#202430] transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-[#0e1018] border border-[rgba(255,255,255,0.1)] group-hover:border-[#fbbf24] transition-colors flex-shrink-0">
                        {data.fotoCorretor && typeof data.fotoCorretor === 'string' ? (
                          <img src={data.fotoCorretor} alt={data.nomeCorretor} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#ffffff]/40">
                            <UserCircleIcon className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-[#ffffff] truncate group-hover:text-[#fbbf24] transition-colors text-sm">{data.nomeCorretor}</h4>
                        <p className="text-[10px] text-[#ffffff]/60 mt-0.5">CRECI: {data.creci || '-'}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-[rgba(255,255,255,0.05)]">
                      <span className="text-[10px] font-medium text-emerald-400 bg-emerald-900/20 px-2 py-0.5 rounded-md">{empreendimentos.size} proj.</span>
                      <div className="flex gap-2">
                        {data.whatsappCorretor && (
                          <a href={\`https://wa.me/\${data.whatsappCorretor.replace(/\\D/g, '')}\`} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="text-green-400 hover:text-green-300 bg-[#0e1018] p-1.5 rounded-lg">
                            <WhatsAppIcon className="w-3 h-3" />
                          </a>
                        )}
                        {data.instagramCorretor && (
                          <a href={data.instagramCorretor} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="text-purple-400 hover:text-purple-300 bg-[#0e1018] p-1.5 rounded-lg">
                            <InstagramIcon className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-[#ffffff]/60 border border-dashed border-[rgba(255,255,255,0.1)] rounded-xl text-sm">
                Nenhum corretor parceiro vinculado.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default IncorporadoraDetail;
`;

fs.writeFileSync('/Users/teka/Downloads/analise/scratch/update_inc_detail.cjs', `const fs = require('fs');\nfs.writeFileSync('${path}', \`${newContent.replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`);`);
