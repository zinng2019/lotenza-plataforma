import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Lote, View } from '../types';
import { ArrowLeftIcon, BuildingOffice2Icon, LinkIcon, MailIcon, WhatsAppIcon, BriefcaseIcon, PlusIcon, UserCircleIcon, InstagramIcon, EditIcon, CheckBadgeIcon, XCircleIcon, ClipboardIcon } from './ui/Icons';
import QuickAddLotModal from './QuickAddLotModal';

interface IncorporadoraDetailProps {
  incorporadoraNome: string;
  lotes: Lote[];
  setView: React.Dispatch<React.SetStateAction<View>>;
  onUpdate?: (newData: Partial<Lote>) => void;
  onUpdateLote?: (lote: Partial<Lote>) => void;
}

const DetailItem: React.FC<{
  label: string;
  value: React.ReactNode;
  editable?: boolean;
  onChange?: (val: string) => void;
}> = ({ label, value, editable, onChange }) => (
  <div>
    <p className="text-[#ffffff]/60 text-xs font-semibold uppercase tracking-wider mb-1">{label}</p>
    {editable && onChange ? (
      <input
        type="text"
        value={String(value || '')}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-xl px-3 py-2 text-[#ffffff] text-sm focus:outline-none focus:border-emerald-500 transition-colors"
      />
    ) : (
      <div className="text-sm text-[#ffffff] break-words">{value || <span className="text-[#ffffff]/40 italic">Não informado</span>}</div>
    )}
  </div>
);

const IncorporadoraDetail: React.FC<IncorporadoraDetailProps> = ({ incorporadoraNome, lotes, setView, onUpdate, onUpdateLote }) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [localLotes, setLocalLotes] = useState(lotes);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const incorporadoraLotes = (localLotes || []).filter(l => l.nomeIncorporadora === incorporadoraNome);
  // Pick the first lot to get generic incorporadora details
  const incorporadoraData = incorporadoraLotes.length > 0 ? incorporadoraLotes[0] : null;

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<Lote> | null>(null);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');

  // Tabs State
  const [activeTab, setActiveTab] = useState<'agendamento' | 'networking' | 'observacoes'>('agendamento');
  
  // Observações State
  const [novaObservacao, setNovaObservacao] = useState('');
  
  // Networking State
  const [novoContato, setNovoContato] = useState<Partial<ContatoNetworking>>({});
  const [isAddingContato, setIsAddingContato] = useState(false);

  // Agendamento State
  const [novoAgendamento, setNovoAgendamento] = useState<Partial<Agendamento>>({});
  const [isAddingAgendamento, setIsAddingAgendamento] = useState(false);

  // Existing Empreendimento Modal
  const [isAddExistingModalOpen, setIsAddExistingModalOpen] = useState(false);
  const [selectedExistingEmp, setSelectedExistingEmp] = useState('');

  const allEmpreendimentos = useMemo(() => {
    return Array.from(new Set(lotes.map(l => l.nomeEmpreendimento).filter(Boolean)));
  }, [lotes]);

  const availableEmpreendimentos = useMemo(() => {
    const nomesAtuais = incorporadoraLotes.map(l => l.nomeEmpreendimento).filter(Boolean);
    return allEmpreendimentos.filter(emp => !nomesAtuais.includes(emp));
  }, [allEmpreendimentos, incorporadoraLotes]);

  const handleAddExistingEmpreendimento = () => {
    if (!selectedExistingEmp) return;
    
    const lotesToUpdate = lotes.filter(l => l.nomeEmpreendimento === selectedExistingEmp);
    
    const updatedLocal = localLotes.map(l => {
      if (l.nomeEmpreendimento === selectedExistingEmp) {
        return { ...l, nomeIncorporadora: incorporadoraNome };
      }
      return l;
    });
    setLocalLotes(updatedLocal);

    if (onUpdateLote) {
      lotesToUpdate.forEach(lote => {
        onUpdateLote({ ...lote, nomeIncorporadora: incorporadoraNome });
      });
    }

    setIsAddExistingModalOpen(false);
    setSelectedExistingEmp('');
  };

  useEffect(() => {
    setLocalLotes(lotes);
  }, [lotes]);

  const handleSaveIncorporadoraField = (field: keyof Lote, value: any) => {
    const updatedLotes = localLotes.map(lote => {
      if (lote.nomeIncorporadora === incorporadoraNome) {
        return { ...lote, [field]: value };
      }
      return lote;
    });
    setLocalLotes(updatedLotes);
    if (onUpdate) onUpdate({ [field]: value, nomeIncorporadora: incorporadoraNome });
  };

  const handleAddObservacao = () => {
    if (!novaObservacao.trim() || !incorporadoraData) return;
    const nova = {
      id: String(Date.now()),
      data: new Date().toISOString(),
      texto: novaObservacao.trim(),
    };
    const novasObs = [...(incorporadoraData.observacoesIncorporadora || []), nova];
    handleSaveIncorporadoraField('observacoesIncorporadora', novasObs);
    setNovaObservacao('');
  };

  const handleAddContato = () => {
    if (!novoContato.nome || !incorporadoraData) return;
    const novo = {
      ...novoContato,
      id: String(Date.now()),
      criadoEm: new Date().toISOString(),
      categoria: novoContato.categoria || 'Parceiro',
    } as ContatoNetworking;
    const novosContatos = [...(incorporadoraData.networkingIncorporadora || []), novo];
    handleSaveIncorporadoraField('networkingIncorporadora', novosContatos);
    setNovoContato({});
    setIsAddingContato(false);
  };

  const handleAddAgendamento = () => {
    if (!novoAgendamento.dataHora || !novoAgendamento.assunto || !incorporadoraData) return;
    const novo = {
      ...novoAgendamento,
      id: String(Date.now()),
      loteId: 'incorporadora', // special identifier
      nomeEmpreendimento: incorporadoraNome,
    } as Agendamento;
    const novosAgendamentos = [...(incorporadoraData.agendamentosIncorporadora || []), novo];
    handleSaveIncorporadoraField('agendamentosIncorporadora', novosAgendamentos);
    setNovoAgendamento({});
    setIsAddingAgendamento(false);
  };

  useEffect(() => {
    if (incorporadoraData && isEditing && !formData) {
      setFormData({
        nomeIncorporadora: incorporadoraData.nomeIncorporadora,
        cnpjIncorporadora: incorporadoraData.cnpjIncorporadora,
        enderecoIncorporadora: incorporadoraData.enderecoIncorporadora,
        siteIncorporadora: incorporadoraData.siteIncorporadora,
        emailIncorporadora: incorporadoraData.emailIncorporadora,
        whatsappIncorporadora: incorporadoraData.whatsappIncorporadora,
        logoIncorporadora: incorporadoraData.logoIncorporadora,
      });
    }
  }, [isEditing, incorporadoraData, formData]);

  const handleFieldChange = (field: keyof Lote, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    if (formData && incorporadoraData) {
      const updatedLotes = localLotes.map(lote => {
        if (lote.nomeIncorporadora === incorporadoraNome) {
          return { ...lote, ...formData };
        }
        return lote;
      });
      setLocalLotes(updatedLotes);
      if (onUpdate) onUpdate(formData);
      setIsEditing(false);
      setFormData(null);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData(null);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        handleFieldChange('logoIncorporadora', reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const processPastedText = () => {
    if (!pasteText.trim()) return;

    const lines = pasteText.split('\n');
    const updates: Partial<Lote> = {};

    lines.forEach(line => {
      const [key, ...rest] = line.split(':');
      if (key && rest.length > 0) {
        const val = rest.join(':').trim();
        const k = key.trim().toLowerCase();
        
        if (k.includes('cnpj')) updates.cnpjIncorporadora = val;
        if (k.includes('endereço') || k.includes('endereco')) updates.enderecoIncorporadora = val;
        if (k.includes('site') || k.includes('website')) updates.siteIncorporadora = val;
        if (k.includes('email') || k.includes('e-mail')) updates.emailIncorporadora = val;
        if (k.includes('whatsapp') || k.includes('telefone')) updates.whatsappIncorporadora = val;
        if (k === 'nome' || k === 'incorporadora' || k === 'nome da incorporadora') updates.nomeIncorporadora = val;
      }
    });

    setFormData(prev => ({ ...prev, ...updates }));
    setIsPasteModalOpen(false);
    setPasteText('');
  };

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
    const updatedLotes = [...localLotes, newLot];
    setLocalLotes(updatedLotes);
    if (onUpdate) onUpdate(updatedLotes);
    if (onUpdateLote) onUpdateLote(newLot);
  };

  if (!incorporadoraData && !isEditing) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-12 text-[#ffffff]">
        <BriefcaseIcon className="w-16 h-16 text-[#ffffff]/20 mb-4" />
        <h2 className="text-xl font-bold mb-2">Incorporadora não encontrada</h2>
        <button onClick={() => setView({ type: 'list-incorporadoras' })} className="mt-4 px-6 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors font-medium">Voltar para a Lista</button>
      </div>
    );
  }

  const handleLinkEmpreendimentoFromModal = (nomeEmp: string) => {
    if (!nomeEmp) return;
    
    const lotesToUpdate = lotes.filter(l => l.nomeEmpreendimento === nomeEmp);
    
    const updatedLocal = localLotes.map(l => {
      if (l.nomeEmpreendimento === nomeEmp) {
        return { ...l, nomeIncorporadora: incorporadoraNome };
      }
      return l;
    });
    setLocalLotes(updatedLocal);

    if (onUpdateLote) {
      lotesToUpdate.forEach(lote => {
        onUpdateLote({ ...lote, nomeIncorporadora: incorporadoraNome });
      });
    }
  };

  const data = isEditing && formData ? formData : incorporadoraData || {} as Partial<Lote>;

  return (
    <div className="space-y-6">
      <QuickAddLotModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSaveLot}
        onLinkEmpreendimento={handleLinkEmpreendimentoFromModal}
        incorporadoraNome={incorporadoraNome}
        existingEmpreendimentos={allEmpreendimentos}
      />

      {/* Top Header Section */}
      <div className="flex items-center justify-between bg-[#151720] border border-[rgba(255,255,255,0.05)] rounded-2xl p-4 shadow-lg shadow-black/20">
        <button onClick={() => setView({ type: 'list-incorporadoras' })} className="flex items-center gap-2 text-sm font-medium text-[#ffffff]/70 hover:text-[#ffffff] transition-colors bg-[#1a1d27] px-4 py-2 rounded-xl border border-[rgba(255,255,255,0.05)] hover:border-[rgba(255,255,255,0.1)]">
          <ArrowLeftIcon className="w-4 h-4" />
          Voltar para Lista
        </button>
        
        <div className="flex items-center gap-3">
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 bg-[#1a1d27] hover:bg-[#202430] text-emerald-400 px-5 py-2 rounded-xl font-medium transition-all shadow-md border border-emerald-500/20 hover:border-emerald-500/40"
              >
                <EditIcon className="w-4 h-4" /> Editar
              </button>
            ) : (
              <>
                <button
                  onClick={() => setIsPasteModalOpen(true)}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl font-medium transition-all shadow-lg text-sm"
                  title="Cole dados em massa para a incorporadora"
                >
                  <ClipboardIcon className="w-4 h-4" /> Colar Texto
                </button>
                <button
                  onClick={handleCancel}
                  className="flex items-center gap-2 bg-[#1a1d27] hover:bg-[#202430] text-white px-4 py-2 rounded-xl font-medium transition-all border border-[rgba(255,255,255,0.1)] text-sm"
                >
                  <XCircleIcon className="w-4 h-4" /> Cancelar
                </button>
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl font-medium transition-all shadow-lg shadow-emerald-900/30 text-sm"
                >
                  <CheckBadgeIcon className="w-4 h-4" /> Salvar
                </button>
              </>
            )}

            {!isEditing && (
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl font-medium transition-all shadow-lg shadow-emerald-900/30 hover:shadow-emerald-900/50 hover:-translate-y-0.5 ml-2"
              >
                <PlusIcon className="w-5 h-5" /> Adicionar Empreendimentos
              </button>
            )}
            {isEditing && (
              <button
                onClick={() => setIsAddExistingModalOpen(true)}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl font-medium transition-all shadow-lg shadow-emerald-900/30 ml-2 text-sm"
              >
                <PlusIcon className="w-4 h-4" /> Adicionar Empreendimento Existente
              </button>
            )}
        </div>
      </div>

      {/* Modal Adicionar Empreendimento Existente */}
      {isAddExistingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setIsAddExistingModalOpen(false)}></div>
            <div className="relative bg-[#1a1d27] rounded-xl shadow-2xl w-full max-w-md border border-[rgba(255,255,255,0.1)] z-10 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Vincular Empreendimento Existente</h3>
                
                <div className="space-y-4">
                  {availableEmpreendimentos.length > 0 ? (
                    <div>
                      <label className="block text-sm font-medium text-white/70 mb-2">Selecione o Empreendimento</label>
                      <select 
                        value={selectedExistingEmp} 
                        onChange={e => setSelectedExistingEmp(e.target.value)}
                        className="w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                      >
                        <option value="">Selecione...</option>
                        {availableEmpreendimentos.map(emp => (
                          <option key={emp} value={emp}>{emp}</option>
                        ))}
                      </select>
                      <p className="text-xs text-emerald-400 mt-2">
                        Todos os lotes deste empreendimento serão vinculados a esta incorporadora.
                      </p>
                    </div>
                  ) : (
                    <p className="text-white/40 text-sm py-4 text-center border border-dashed border-white/10 rounded-lg">
                      Nenhum empreendimento não vinculado encontrado.
                    </p>
                  )}

                  <div className="flex justify-end gap-3 pt-4 mt-2">
                      <button
                          onClick={() => setIsAddExistingModalOpen(false)}
                          className="px-4 py-2 rounded-lg text-white/70 hover:bg-[#202430] hover:text-white transition-colors"
                      >
                          Cancelar
                      </button>
                      <button
                          onClick={handleAddExistingEmpreendimento}
                          disabled={!selectedExistingEmp}
                          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-medium transition-colors"
                      >
                          Vincular
                      </button>
                  </div>
                </div>
            </div>
        </div>
      )}

      {/* Main Incorporadora Header Card */}
      <div className="bg-[#151720] border border-[rgba(255,255,255,0.05)] rounded-2xl p-8 shadow-xl relative overflow-hidden">
        {/* Decorative Background Element */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-start gap-8 w-full">
          {/* Logo Container */}
          <div className="relative group shrink-0">
              <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handleLogoUpload} />
              <div className={`w-[240px] h-[160px] rounded-2xl ${isEditing ? 'bg-[#1a1d27] border border-emerald-500 border-dashed cursor-pointer' : 'bg-transparent'} flex items-center justify-center text-emerald-500 overflow-hidden relative`}
                   onClick={() => isEditing && photoInputRef.current?.click()}>
                {data.logoIncorporadora && typeof data.logoIncorporadora === 'string' ? (
                   <img src={data.logoIncorporadora} alt="Logo" className="w-full h-full object-contain object-left" />
                ) : (
                  <div className="bg-[#1a1d27] w-full h-full flex items-center justify-center border border-[rgba(255,255,255,0.1)] rounded-2xl">
                    <BriefcaseIcon className="w-10 h-10" />
                  </div>
                )}
                {isEditing && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl">
                        <span className="text-white text-[10px] uppercase font-bold text-center px-1">Alterar Foto</span>
                    </div>
                )}
              </div>
          </div>

          {/* Info Column (Middle) */}
          <div className="flex flex-col min-w-[250px] flex-1 mt-2">
             <p className="text-xs text-[#ffffff]/60 uppercase tracking-widest font-semibold mb-1">Incorporadora</p>
             {isEditing ? (
               <input
                   type="text"
                   value={data.nomeIncorporadora || ''}
                   onChange={(e) => handleFieldChange('nomeIncorporadora', e.target.value)}
                   className="text-3xl font-black text-emerald-400 bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-lg px-3 py-1 focus:outline-none focus:border-emerald-500 w-full mb-3"
                   placeholder="Nome da Incorporadora"
               />
             ) : (
               <h2 className="text-3xl font-black text-emerald-400 tracking-tight mb-3">{data.nomeIncorporadora}</h2>
             )}

             <div className="space-y-3">
               {isEditing ? (
                 <div className="flex items-center gap-2">
                   <span className="text-sm font-mono text-[#ffffff]/60 w-20">CNPJ:</span>
                   <input
                       type="text"
                       value={data.cnpjIncorporadora || ''}
                       onChange={(e) => handleFieldChange('cnpjIncorporadora', e.target.value)}
                       className="text-sm font-mono text-[#ffffff] bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-md px-3 py-2 focus:outline-none focus:border-emerald-500 w-full"
                       placeholder="00.000.000/0000-00"
                   />
                 </div>
               ) : (
                 data.cnpjIncorporadora && (
                   <div className="flex items-center gap-2">
                     <span className="text-sm font-mono text-[#ffffff]/60 w-16">CNPJ:</span>
                     <span className="text-sm font-mono text-[#ffffff]">{data.cnpjIncorporadora}</span>
                   </div>
                 )
               )}

               {isEditing ? (
                 <div className="flex items-center gap-2">
                   <span className="text-sm font-mono text-[#ffffff]/60 w-20">Endereço:</span>
                   <input
                       type="text"
                       value={data.enderecoIncorporadora || ''}
                       onChange={(e) => handleFieldChange('enderecoIncorporadora', e.target.value)}
                       className="text-sm text-[#ffffff] bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-md px-3 py-2 focus:outline-none focus:border-emerald-500 w-full"
                       placeholder="Endereço da Incorporadora"
                   />
                 </div>
               ) : (
                 data.enderecoIncorporadora && (
                   <div className="flex items-start gap-2">
                     <span className="text-sm font-mono text-[#ffffff]/60 w-16 mt-0.5">Local:</span>
                     <span className="text-sm text-[#ffffff] leading-relaxed flex-1">{data.enderecoIncorporadora}</span>
                   </div>
                 )
               )}
             </div>
          </div>
          
          {/* Actions Column (Right) */}
          <div className="flex flex-col gap-3 w-full md:w-auto min-w-[220px] shrink-0">
            {isEditing ? (
               <div className="bg-[#1a1d27] rounded-xl p-5 border border-[rgba(255,255,255,0.05)] w-full shadow-inner space-y-4">
                  <DetailItem 
                    label="E-mail" 
                    value={data.emailIncorporadora} 
                    editable={isEditing} 
                    onChange={(v) => handleFieldChange('emailIncorporadora', v)} 
                  />
                  <DetailItem 
                    label="WhatsApp" 
                    value={data.whatsappIncorporadora} 
                    editable={isEditing} 
                    onChange={(v) => handleFieldChange('whatsappIncorporadora', v)} 
                  />
                  <DetailItem 
                    label="Website" 
                    value={data.siteIncorporadora} 
                    editable={isEditing} 
                    onChange={(v) => handleFieldChange('siteIncorporadora', v)} 
                  />
               </div>
            ) : (
               <div className="flex flex-row md:flex-col gap-3 flex-wrap md:flex-nowrap">
                  {data.emailIncorporadora && (
                    <a href={`mailto:${data.emailIncorporadora}`} className="flex-1 flex items-center justify-center gap-3 px-5 py-3 bg-[#1a1d27] hover:bg-[#202430] border border-[rgba(255,255,255,0.05)] hover:border-emerald-500/30 rounded-xl text-[#ffffff] font-medium transition-all shadow-md group">
                      <MailIcon className="w-5 h-5 text-[#ffffff]/60 group-hover:text-emerald-400 transition-colors" /> 
                      <span className="hidden md:inline">Enviar E-mail</span>
                    </a>
                  )}
                  {data.whatsappIncorporadora && (
                    <a href={`https://wa.me/${data.whatsappIncorporadora.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-3 px-5 py-3 bg-emerald-900/20 hover:bg-emerald-900/40 border border-emerald-500/20 hover:border-emerald-500/40 rounded-xl text-emerald-400 font-medium transition-all shadow-md group">
                      <WhatsAppIcon className="w-5 h-5 text-emerald-500 group-hover:text-emerald-400 transition-colors" /> 
                      <span className="hidden md:inline">WhatsApp</span>
                    </a>
                  )}
                  {data.siteIncorporadora && (
                    <a href={data.siteIncorporadora} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-3 px-5 py-3 bg-[#1a1d27] hover:bg-[#202430] border border-[rgba(255,255,255,0.05)] hover:border-blue-500/30 rounded-xl text-[#ffffff] font-medium transition-all shadow-md group">
                      <LinkIcon className="w-5 h-5 text-[#ffffff]/60 group-hover:text-blue-400 transition-colors" /> 
                      <span className="hidden md:inline">Acessar Site</span>
                    </a>
                  )}
               </div>
            )}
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
                    <tr key={lote.id} className="hover:bg-[#1a1d27]/50 transition-colors group">
                      <td
                        className="px-4 py-3 font-medium text-emerald-400 group-hover:text-emerald-800 hover:underline cursor-pointer"
                        onClick={() => setView({ type: 'detail-empreendimento', empreendimentoNome: lote.nomeEmpreendimento })}
                      >
                        {lote.nomeEmpreendimento}
                      </td>
                      <td className="px-4 py-3 group-hover:text-black transition-colors">{lote.numero || '-'}</td>
                      <td className="px-4 py-3 text-[#59dda9] group-hover:text-emerald-800 font-medium transition-colors">{formatCurrency(lote.valorAVista)}</td>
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
                <UserCircleIcon className="w-5 h-5 text-amber-400" /> Parceiros
              </h3>
              <span className="text-xs font-bold text-[#0f172a] bg-amber-400 px-2 py-0.5 rounded-full">{corretoresVinculados.length}</span>
            </div>

            {corretoresVinculados.length > 0 ? (
              <div className="flex flex-col gap-3">
                {corretoresVinculados.map(({ data: broker, empreendimentos }) => (
                  <div
                    key={broker.nomeCorretor}
                    onClick={() => setView({ type: 'detail-corretor', corretorNome: broker.nomeCorretor })}
                    className="bg-[#1a1d27] border border-[rgba(255,255,255,0.05)] rounded-xl p-3 hover:border-[#fbbf24]/50 hover:bg-[#202430] transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-[#0e1018] border border-[rgba(255,255,255,0.1)] group-hover:border-[#fbbf24] transition-colors flex-shrink-0">
                        {broker.fotoCorretor && typeof broker.fotoCorretor === 'string' ? (
                          <img src={broker.fotoCorretor} alt={broker.nomeCorretor} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#ffffff]/40">
                            <UserCircleIcon className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-[#ffffff] truncate group-hover:text-[#fbbf24] transition-colors text-sm">{broker.nomeCorretor}</h4>
                        <p className="text-[10px] text-[#ffffff]/60 mt-0.5">CRECI: {broker.creci || '-'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-[#ffffff]/60 border border-dashed border-[rgba(255,255,255,0.1)] rounded-xl text-sm">
                Nenhum parceiro vinculado.
              </div>
            )}
          </div>

          {/* TABS SECTION (COMPACT) */}
          <div className="bg-[#151720] border border-[rgba(255,255,255,0.05)] rounded-2xl shadow-xl overflow-hidden">
            <div className="flex border-b border-[rgba(255,255,255,0.05)] bg-[#1a1d27]">
              <button
                className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${activeTab === 'agendamento' ? 'text-emerald-400 border-b-2 border-emerald-500 bg-[#1a1d27]' : 'text-[#ffffff]/50 hover:text-[#ffffff] hover:bg-[#202430]'}`}
                onClick={() => setActiveTab('agendamento')}
              >
                Agenda
              </button>
              <button
                className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${activeTab === 'networking' ? 'text-emerald-400 border-b-2 border-emerald-500 bg-[#1a1d27]' : 'text-[#ffffff]/50 hover:text-[#ffffff] hover:bg-[#202430]'}`}
                onClick={() => setActiveTab('networking')}
              >
                Network
              </button>
              <button
                className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${activeTab === 'observacoes' ? 'text-emerald-400 border-b-2 border-emerald-500 bg-[#1a1d27]' : 'text-[#ffffff]/50 hover:text-[#ffffff] hover:bg-[#202430]'}`}
                onClick={() => setActiveTab('observacoes')}
              >
                Obs
              </button>
            </div>

            <div className="p-4">
              {activeTab === 'agendamento' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-[#ffffff]">Próximos Agendamentos</h3>
                    {!isAddingAgendamento && (
                      <button onClick={() => setIsAddingAgendamento(true)} className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-[#ffffff] px-2 py-1.5 rounded-lg text-xs font-medium transition-colors">
                        <PlusIcon className="w-3 h-3" /> Adicionar
                      </button>
                    )}
                  </div>

                  {isAddingAgendamento && (
                    <div className="bg-[#1a1d27] p-3 rounded-lg border border-[rgba(255,255,255,0.05)] space-y-3 text-xs">
                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <label className="block font-semibold text-[#ffffff]/60 mb-1">Data/Hora</label>
                          <input type="datetime-local" value={novoAgendamento.dataHora || ''} onChange={e => setNovoAgendamento({ ...novoAgendamento, dataHora: e.target.value })} className="w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-lg px-2 py-1.5 text-[#ffffff] [color-scheme:dark]" />
                        </div>
                        <div>
                          <label className="block font-semibold text-[#ffffff]/60 mb-1">Assunto</label>
                          <input type="text" value={novoAgendamento.assunto || ''} onChange={e => setNovoAgendamento({ ...novoAgendamento, assunto: e.target.value })} className="w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-lg px-2 py-1.5 text-[#ffffff]" placeholder="Ex: Reunião..." />
                        </div>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#ffffff]/60 mb-1">Notas</label>
                        <textarea value={novoAgendamento.notas || ''} onChange={e => setNovoAgendamento({ ...novoAgendamento, notas: e.target.value })} className="w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-lg px-2 py-1.5 text-[#ffffff] h-12 resize-none" />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setIsAddingAgendamento(false)} className="px-3 py-1.5 text-[#ffffff]/60 hover:text-[#ffffff] transition-colors">Cancelar</button>
                        <button onClick={handleAddAgendamento} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-[#ffffff] rounded-lg transition-colors">Salvar</button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {incorporadoraData.agendamentosIncorporadora && incorporadoraData.agendamentosIncorporadora.length > 0 ? (
                      incorporadoraData.agendamentosIncorporadora.map(ag => (
                        <div key={ag.id} className="bg-[#1a1d27] border border-[rgba(255,255,255,0.05)] rounded-lg p-3 group">
                          <div className="flex justify-between items-start gap-2 mb-1">
                            <p className="text-emerald-400 font-bold text-xs">{ag.assunto}</p>
                            <p className="text-[10px] font-mono text-[#ffffff]/80 whitespace-nowrap">{new Date(ag.dataHora).toLocaleString('pt-BR').replace(/:\d{2}$/, '')}</p>
                          </div>
                          <p className="text-xs text-[#ffffff]/60 line-clamp-2">{ag.notas}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-[#ffffff]/40 py-4 text-xs">Nenhum agendamento.</p>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'networking' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-[#ffffff]">Contatos (Networking)</h3>
                    {!isAddingContato && (
                      <button onClick={() => setIsAddingContato(true)} className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-[#ffffff] px-2 py-1.5 rounded-lg text-xs font-medium transition-colors">
                        <PlusIcon className="w-3 h-3" /> Adicionar
                      </button>
                    )}
                  </div>

                  {isAddingContato && (
                    <div className="bg-[#1a1d27] p-3 rounded-lg border border-[rgba(255,255,255,0.05)] space-y-3 text-xs">
                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <label className="block font-semibold text-[#ffffff]/60 mb-1">Nome *</label>
                          <input type="text" value={novoContato.nome || ''} onChange={e => setNovoContato({ ...novoContato, nome: e.target.value })} className="w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-lg px-2 py-1.5 text-[#ffffff]" />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block font-semibold text-[#ffffff]/60 mb-1">Cargo</label>
                            <input type="text" value={novoContato.cargo || ''} onChange={e => setNovoContato({ ...novoContato, cargo: e.target.value })} className="w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-lg px-2 py-1.5 text-[#ffffff]" />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#ffffff]/60 mb-1">Cat.</label>
                            <select value={novoContato.categoria || 'Parceiro'} onChange={e => setNovoContato({ ...novoContato, categoria: e.target.value as any })} className="w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-lg px-2 py-1.5 text-[#ffffff]">
                              <option value="Parceiro">Parceiro</option>
                              <option value="Serviço">Serviço</option>
                              <option value="Produto">Produto</option>
                              <option value="Outro">Outro</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block font-semibold text-[#ffffff]/60 mb-1">WhatsApp</label>
                          <input type="text" value={novoContato.whatsapp || ''} onChange={e => setNovoContato({ ...novoContato, whatsapp: e.target.value })} className="w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-lg px-2 py-1.5 text-[#ffffff]" />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 mt-2">
                        <button onClick={() => setIsAddingContato(false)} className="px-3 py-1.5 text-[#ffffff]/60 hover:text-[#ffffff] transition-colors">Cancelar</button>
                        <button onClick={handleAddContato} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-[#ffffff] rounded-lg transition-colors">Salvar</button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {incorporadoraData.networkingIncorporadora && incorporadoraData.networkingIncorporadora.length > 0 ? (
                      incorporadoraData.networkingIncorporadora.map(ct => (
                        <div key={ct.id} className="bg-[#1a1d27] border border-[rgba(255,255,255,0.05)] rounded-lg p-2.5 flex gap-3 items-center">
                          <div className="w-8 h-8 rounded-full bg-[#0e1018] flex items-center justify-center text-xs font-bold text-[#ffffff]/50 border border-[#ffffff]/10 shrink-0">
                             {ct.nome[0].toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-[#ffffff] text-xs truncate">{ct.nome}</p>
                            <p className="text-[10px] text-[#ffffff]/60 truncate">{ct.cargo} • {ct.categoria}</p>
                            {ct.whatsapp && <p className="text-[10px] text-emerald-400 mt-0.5 truncate">{ct.whatsapp}</p>}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-4 text-center text-[#ffffff]/40 text-xs border border-dashed border-[#ffffff]/10 rounded-lg">
                        Nenhum contato adicionado.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'observacoes' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-[#ffffff]">Diário</h3>
                  </div>
                  
                  <div className="bg-[#1a1d27] p-1 rounded-lg border border-[rgba(255,255,255,0.05)] flex items-end gap-1">
                    <textarea 
                      value={novaObservacao} 
                      onChange={e => setNovaObservacao(e.target.value)} 
                      placeholder="Nova observação..."
                      className="w-full bg-transparent p-2 text-xs text-[#ffffff] resize-none focus:outline-none h-10"
                    />
                    <button 
                      onClick={handleAddObservacao}
                      disabled={!novaObservacao.trim()}
                      className="m-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-[#ffffff] rounded-md text-xs font-bold transition-colors"
                    >
                      Ok
                    </button>
                  </div>

                  <div className="space-y-3 mt-4 relative before:absolute before:inset-y-0 before:left-[11px] before:w-px before:bg-[rgba(255,255,255,0.1)] max-h-[300px] overflow-y-auto pr-1">
                    {incorporadoraData.observacoesIncorporadora && incorporadoraData.observacoesIncorporadora.length > 0 ? (
                      [...incorporadoraData.observacoesIncorporadora].reverse().map(obs => (
                        <div key={obs.id} className="relative pl-7">
                          <div className="absolute left-[8px] top-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 ring-2 ring-[#151720]"></div>
                          <div className="bg-[#1a1d27] p-3 rounded-lg border border-[rgba(255,255,255,0.05)] shadow-sm">
                            <p className="text-[10px] text-[#ffffff]/40 font-mono mb-1">{new Date(obs.data).toLocaleString('pt-BR').replace(/:\d{2}$/, '')}</p>
                            <p className="text-xs text-[#ffffff]/80 whitespace-pre-wrap">{obs.texto}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="pl-7 text-xs text-[#ffffff]/40 py-2">Diário vazio.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>



      {isPasteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#151720] border border-[rgba(255,255,255,0.1)] rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <h3 className="text-xl font-bold text-[#ffffff] mb-2 flex items-center gap-2">
              <ClipboardIcon className="w-6 h-6 text-emerald-400" />
              Colar Dados da Incorporadora
            </h3>
            <p className="text-sm text-[#ffffff]/60 mb-4">
              Cole abaixo as informações no formato "Campo: Valor". Exemplo:<br />
              CNPJ: 12.345.678/0001-90<br />
              Email: contato@empresa.com
            </p>
            <textarea
              className="w-full h-40 bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-xl p-4 text-[#ffffff] text-sm focus:outline-none focus:border-emerald-500 transition-colors mb-4 resize-none"
              placeholder="Cole o texto aqui..."
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setIsPasteModalOpen(false);
                  setPasteText('');
                }}
                className="px-4 py-2 rounded-xl text-[#ffffff] bg-[#1a1d27] hover:bg-[#202430] border border-[rgba(255,255,255,0.1)] transition-colors text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={processPastedText}
                className="px-5 py-2 rounded-xl text-white bg-emerald-600 hover:bg-emerald-500 transition-colors text-sm font-medium shadow-lg shadow-emerald-900/30 flex items-center gap-2"
              >
                <CheckBadgeIcon className="w-4 h-4" />
                Extrair Dados
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IncorporadoraDetail;