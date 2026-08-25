import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Lote, View } from '../types';
import {
  ArrowLeftIcon, BuildingOffice2Icon, LinkIcon, MailIcon,
  WhatsAppIcon, BriefcaseIcon, PlusIcon, PhotoIcon, TrophyIcon,
  DocumentTextIcon, EditIcon, CheckBadgeIcon, XCircleIcon, TrashIcon,
  VideoCameraIcon, MapIcon, IdentificationIcon, GlobeAltIcon, ChartBarIcon
} from './ui/Icons';
import {
  calculateEngineeringScore, calculateLegalScore,
  calculateArchitectureScore, calculateMarketScore
} from '../utils/scoring';
import EmpreendimentoAnalysis from './EmpreendimentoAnalysis';

interface EmpreendimentoDetailProps {
  empreendimentoNome: string;
  lotes: Lote[];
  setView: React.Dispatch<React.SetStateAction<View>>;
  onUpdate?: (data: Partial<Lote>) => void;
}

interface DocFile {
  name: string;
  type?: string;
  file?: File;
  url?: string;
  category: 'contrato_social' | 'contrato_aquisicao' | 'licenca' | 'topografia' | 'outros';
}

const DetailCard: React.FC<{
  title: string | React.ReactNode;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string,
  onClick?: () => void,
  action?: React.ReactNode
}> = ({ title, children, icon, className, onClick, action }) => (
  <div className={`bg-[#151720] rounded-2xl shadow-md border border-[rgba(255,255,255,0.05)] p-6 ${className || ''} ${onClick ? 'cursor-pointer hover:border-emerald-500 transition-colors' : ''}`} onClick={onClick}>
    <div className="flex justify-between items-center border-b border-[rgba(255,255,255,0.05)] pb-3 mb-4">
      <h3 className="text-lg font-semibold text-[#ffffff] flex items-center gap-3">
        {icon} {title}
      </h3>
      {action}
    </div>
    <div>{children}</div>
  </div>
);

const DetailItem: React.FC<{
  label: string;
  value: React.ReactNode;
  editable?: boolean;
  onChange?: (val: string) => void;
}> = ({ label, value, editable, onChange }) => (
  <div>
    <p className="text-sm font-medium text-[#ffffff]">{label}</p>
    {editable && onChange ? (
      <input
        type="text"
        value={String(value || '')}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-xl px-2 py-1 text-[#ffffff] focus:outline-none focus:border-emerald-500 transition-colors"
      />
    ) : (
      <div className="mt-1 text-base text-[#ffffff] break-words">{value || <span className="text-[#ffffff]">Não informado</span>}</div>
    )}
  </div>
);

const EmpreendimentoDetail: React.FC<EmpreendimentoDetailProps> = ({ empreendimentoNome, lotes, setView, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'detalhes' | 'incorporadora' | 'documentacao' | 'corretores' | 'videos'>('detalhes');
  const [activeMediaTab, setActiveMediaTab] = useState<'logo' | 'gallery' | 'map'>('gallery');
  const [expandedImage, setExpandedImage] = useState<string | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);

  // Edit Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<any>(null);

  // Local State for Uploads
  const [logo, setLogo] = useState<File | string | null>(null);
  const [gallery, setGallery] = useState<(File | string)[]>([]);
  const [videos, setVideos] = useState<(File | string)[]>([]);
  const [maps, setMaps] = useState<Array<{ title: string; image: File | string }>>([]);
  const [newMapTitle, setNewMapTitle] = useState('');
  const [documents, setDocuments] = useState<DocFile[]>([]);

  /* Helper */
  const safeCreateObjectURL = (file: any): string => {
    if (!file) return '';
    if (typeof file === 'string') return file;
    if (file instanceof File || file instanceof Blob) {
      try {
        return URL.createObjectURL(file);
      } catch (e) {
        console.error("Error creating object URL", e);
        return '';
      }
    }
    return ''; // Handle invalid objects
  };

  // Refs for file inputs
  const logoInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const mapInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const [activeDocCategory, setActiveDocCategory] = useState<DocFile['category'] | null>(null);

  const empreendimentoLotes = useMemo(() => (lotes || []).filter(l => l.nomeEmpreendimento === empreendimentoNome), [lotes, empreendimentoNome]);
  const empreendimentoData = empreendimentoLotes.length > 0 ? empreendimentoLotes[0] : null;

  // Initialize form data
  useEffect(() => {
    if (empreendimentoData) {
      if (!formData) setFormData({ ...empreendimentoData });

      if (gallery.length === 0 && empreendimentoData.fotos && Array.isArray(empreendimentoData.fotos)) {
        const validFotos = (empreendimentoData.fotos || []).filter((f: any) => typeof f === 'string' || f instanceof File).map((f: any) => safeCreateObjectURL(f));
        if (validFotos.length > 0) setGallery(validFotos);
      }
      if (videos.length === 0 && empreendimentoData.videos && Array.isArray(empreendimentoData.videos)) {
        setVideos(empreendimentoData.videos);
      }
      // Initialize maps from empreendimentoData if available
      if (maps.length === 0 && empreendimentoData.maps && Array.isArray(empreendimentoData.maps)) {
        setMaps(empreendimentoData.maps);
      }
      if (!logo && empreendimentoData.logoEmpreendimento) {
        setLogo(empreendimentoData.logoEmpreendimento);
      }
      if (documents.length === 0 && empreendimentoData.documentosEmpreendimento && Array.isArray(empreendimentoData.documentosEmpreendimento)) {
        setDocuments(empreendimentoData.documentosEmpreendimento);
      }
    }
  }, [empreendimentoData]); // removed gallery dependency to avoid loops if needed, or keep check

  // Scoring Calculation
  const scores = useMemo(() => {
    if (!empreendimentoData) return null;
    const eng = calculateEngineeringScore(empreendimentoData);
    const leg = calculateLegalScore(empreendimentoData);
    const arq = calculateArchitectureScore(empreendimentoData);
    const mkt = calculateMarketScore(empreendimentoData);
    return {
      eng, leg, arq, mkt,
      total: Math.round((eng + leg + arq + mkt) / 4)
    };
  }, [empreendimentoData]);

  if (!empreendimentoData) {
    return <div>Empreendimento não encontrado.</div>;
  }

  const data = isEditing && formData ? formData : empreendimentoData;

  const handleFieldChange = (field: string, value: string) => {
    if (formData) {
      setFormData({ ...formData, [field]: value });
    }
  };

  const handleSave = () => {
    if (onUpdate && formData) {
      const updatedData = {
        ...formData,
        fotos: gallery,
        videos: videos,
        maps: maps,
        logoEmpreendimento: logo || undefined,
        documentosEmpreendimento: documents
      };
      onUpdate(updatedData);
      setFormData(null);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({ ...empreendimentoData });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const url = URL.createObjectURL(e.target.files[0]);
      setLogo(url);
    }
  };

  const handleGalleryAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setGallery(prev => [...prev, file]);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleGalleryDelete = (index: number) => {
    setGallery(prev => (prev || []).filter((_, i) => i !== index));
  };

  const handleMapUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && newMapTitle.trim()) {
      const file = e.target.files[0];
      setMaps(prev => [...prev, { title: newMapTitle, image: file }]);
      setNewMapTitle('');
      if (mapInputRef.current) mapInputRef.current.value = '';
    } else if (e.target.files && e.target.files[0] && !newMapTitle.trim()) {
      alert('Por favor, insira um título para o mapa antes de fazer upload.');
    }
  };

  const handleMapDelete = (index: number) => {
    setMaps(prev => (prev || []).filter((_, i) => i !== index));
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && activeDocCategory) {
      const file = e.target.files[0];
      const newDoc: DocFile = {
        name: file.name,
        type: file.type,
        file: file,
        url: URL.createObjectURL(file), // Creating URL for download link
        category: activeDocCategory
      };
      setDocuments(prev => [...prev, newDoc]);
      setActiveDocCategory(null);
    }
  };

  const triggerDocUpload = (category: DocFile['category']) => {
    setActiveDocCategory(category);
    docInputRef.current?.click();
  };

  const getDisplayLogo = () => safeCreateObjectURL(logo);

  return (
    <div className="space-y-6 relative">
      <input type="file" ref={logoInputRef} className="hidden" accept="image/*" onChange={handleLogoUpload} />
      <input type="file" ref={docInputRef} className="hidden" accept=".pdf,.doc,.docx,.jpg,.png" onChange={handleDocUpload} />
      <input type="file" ref={galleryInputRef} className="hidden" accept="image/*" onChange={handleGalleryAdd} />

      {expandedImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 backdrop-blur-sm" onClick={() => setExpandedImage(null)}>
          <button className="absolute top-6 right-6 text-[#ffffff] hover:text-[#ffffff] transition-colors p-2" onClick={() => setExpandedImage(null)}>
            <span className="text-4xl leading-none">&times;</span>
          </button>
          <img src={expandedImage} alt="Ampliada" className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl border border-slate-800" onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      <div className="bg-[#0e1018] border border-[rgba(255,255,255,0.05)] rounded-xl p-4 mb-2">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex-1 min-w-0">
            <button
              onClick={() => setView({ type: 'list-empreendimentos' })}
              className="flex items-center gap-1.5 text-xs font-bold text-[#ffffff] hover:text-emerald-400 transition-colors uppercase tracking-wider mb-2 group"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              Voltar para a Lista
            </button>

            <div className="flex items-center gap-4">
              {getDisplayLogo() && (
                <div className="w-14 h-14 bg-[#151720] rounded-2xl overflow-hidden border border-[rgba(255,255,255,0.05)] flex-shrink-0 shadow-lg">
                  <img src={getDisplayLogo()!} alt="Logo" className="w-full h-full object-cover" />
                </div>
              )}
              <div className="min-w-0">
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={formData?.nomeEmpreendimento || ''}
                      onChange={(e) => handleFieldChange('nomeEmpreendimento', e.target.value)}
                      className="text-2xl font-bold text-[#ffffff] bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-xl px-2 py-1 focus:outline-none focus:border-emerald-500 w-full"
                      placeholder="Nome do Empreendimento"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={formData?.cidade || ''}
                        onChange={(e) => handleFieldChange('cidade', e.target.value)}
                        className="text-base text-[#ffffff] bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-xl px-2 py-1 focus:outline-none focus:border-emerald-500 w-40"
                        placeholder="Cidade"
                      />
                      <input
                        type="text"
                        value={formData?.estado || ''}
                        onChange={(e) => handleFieldChange('estado', e.target.value)}
                        className="text-base text-[#ffffff] bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-xl px-2 py-1 focus:outline-none focus:border-emerald-500 w-16 text-center"
                        placeholder="UF"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <h2 className="text-2xl font-extrabold text-[#ffffff] uppercase tracking-tight truncate">{data.nomeEmpreendimento}</h2>
                    <p className="text-sm font-bold text-[#ffffff] mt-0.5">{`${data.cidade}, ${data.estado}`}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {scores && (
              <div className="flex items-center gap-4 py-1 pr-4 border-r border-[rgba(255,255,255,0.05)]">
                <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl font-black border-[5px] shadow-lg ${scores.total >= 80 ? 'border-green-500/30 text-green-400 bg-green-500/5' : scores.total >= 60 ? 'border-yellow-500/30 text-yellow-400 bg-yellow-500/5' : 'border-red-500/30 text-red-400 bg-red-500/5'}`}>
                  {scores.total}
                </div>
                <div className="hidden sm:block">
                  <p className="text-[10px] text-[#ffffff] font-black uppercase tracking-widest leading-none">Score Geral</p>
                  <div className="flex gap-1.5 mt-1.5 overflow-x-auto pb-0.5">
                    <span className="text-[9px] font-bold text-emerald-300 bg-emerald-900/30 px-1.5 py-0.5 rounded-xl border border-emerald-500/40 whitespace-nowrap">ENG: {scores.eng}</span>
                    <span className="text-[9px] font-bold text-purple-300 bg-purple-900/30 px-1.5 py-0.5 rounded-xl border border-purple-500/40 whitespace-nowrap">JUR: {scores.leg}</span>
                    <span className="text-[9px] font-bold text-orange-300 bg-orange-900/30 px-1.5 py-0.5 rounded-xl border border-orange-500/40 whitespace-nowrap">ARQ: {scores.arq}</span>
                    <span className="text-[9px] font-bold text-green-300 bg-green-900/30 px-1.5 py-0.5 rounded-xl border border-green-500/40 whitespace-nowrap">MKT: {scores.mkt}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-1.5 bg-[#151720] hover:bg-[#1a1d27] text-[#ffffff] px-3 py-1.5 rounded-2xl transition-all text-xs font-bold border border-[rgba(255,255,255,0.1)] shadow-sm"
                >
                  <EditIcon className="w-3.5 h-3.5" /> Editar
                </button>
              ) : (
                <>
                  <button
                    onClick={handleCancel}
                    className="flex items-center gap-1.5 bg-[#151720] hover:bg-[#1a1d27] text-[#ffffff] px-3 py-1.5 rounded-2xl transition-all text-xs font-bold border border-[rgba(255,255,255,0.1)]"
                  >
                    <XCircleIcon className="w-3.5 h-3.5" /> Cancelar
                  </button>
                  <button
                    onClick={handleSave}
                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-[#ffffff] px-3 py-1.5 rounded-2xl transition-all text-xs font-bold shadow-md shadow-emerald-900/20"
                  >
                    <CheckBadgeIcon className="w-3.5 h-3.5" /> Salvar
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#151720] rounded-2xl border border-[rgba(255,255,255,0.05)] mb-8 overflow-hidden shadow-md">
        <div className="flex justify-between items-center p-6 border-b border-[rgba(255,255,255,0.05)]">
          <h3 className="text-xl font-bold text-[#ffffff] flex items-center gap-3">
            <ChartBarIcon className="w-6 h-6 text-emerald-500" />
            Lotes Disponíveis ({empreendimentoLotes.length})
          </h3>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAnalysis(!showAnalysis)}
              className={`text-sm px-4 py-2 rounded-2xl transition-all flex items-center gap-2 font-bold border ${showAnalysis ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30' : 'bg-[#1a1d27] hover:bg-[#2a3040] text-[#ffffff] border-[rgba(255,255,255,0.1)] shadow-lg'}`}
            >
              <ChartBarIcon className="w-4 h-4" />
              {showAnalysis ? 'Ocultar Análise' : 'Análise Geral'}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (empreendimentoData) {
                  // Prepare common data
                  const commonData = {
                    nomeEmpreendimento: empreendimentoData.nomeEmpreendimento,
                    tipoAtivo: empreendimentoData.tipoAtivo || 'Lote',
                    tipoProprietario: empreendimentoData.tipoProprietario,
                    enderecoEmpreendimento: empreendimentoData.enderecoEmpreendimento,
                    bairro: empreendimentoData.bairro,
                    cidade: empreendimentoData.cidade,
                    estado: empreendimentoData.estado,
                    linkGoogleMaps: empreendimentoData.linkGoogleMaps,
                    linkKML: empreendimentoData.linkKML,
                  };

                  // Prepare specific data based on type
                  let specificData = {};
                  if (empreendimentoData.tipoProprietario === 'Particular') {
                    specificData = {
                      nomeProprietario: empreendimentoData.nomeProprietario,
                      cpfProprietario: empreendimentoData.cpfProprietario,
                      emailProprietario: empreendimentoData.emailProprietario,
                      telefoneProprietario: empreendimentoData.telefoneProprietario,
                      whatsappProprietario: empreendimentoData.whatsappProprietario,
                      enderecoProprietario: empreendimentoData.enderecoProprietario,
                      profissaoProprietario: empreendimentoData.profissaoProprietario,
                      estadoCivilProprietario: empreendimentoData.estadoCivilProprietario,
                      conjugeProprietario: empreendimentoData.conjugeProprietario,
                    };
                  } else {
                    specificData = {
                      nomeIncorporadora: empreendimentoData.nomeIncorporadora,
                      cnpjIncorporadora: empreendimentoData.cnpjIncorporadora,
                      enderecoIncorporadora: empreendimentoData.enderecoIncorporadora,
                      emailIncorporadora: empreendimentoData.emailIncorporadora,
                      whatsappIncorporadora: empreendimentoData.whatsappIncorporadora,
                      siteIncorporadora: empreendimentoData.siteIncorporadora,
                    };
                  }

                  const incorporadoraData = { ...commonData, ...specificData };

                  setView({
                    type: 'add-quick',
                    incorporadoraData,
                    empreendimentoNome: empreendimentoData.nomeEmpreendimento
                  });
                }
              }}
              className="text-sm bg-emerald-600 hover:bg-emerald-700 text-[#ffffff] px-4 py-2 rounded-2xl transition-all flex items-center gap-2 font-bold shadow-lg shadow-emerald-900/40"
            >
              <PlusIcon className="w-4 h-4" /> Adicionar Lote
            </button>
          </div>
        </div>

        {showAnalysis && (
          <div className="border-b border-[rgba(255,255,255,0.05)] p-6 bg-[#0e1018]">
            <EmpreendimentoAnalysis
              lotes={empreendimentoLotes}
              empreendimentoNome={empreendimentoNome}
              onClose={() => setShowAnalysis(false)}
            />
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[#ffffff] border-collapse">
          <thead className="text-[10px] uppercase bg-[#0e1018] text-[#ffffff]">
            <tr>
              <th className="px-4 py-3 border-b border-[rgba(255,255,255,0.05)]">Lote</th>
              <th className="py-3 border-b border-[rgba(255,255,255,0.05)]">Metragem</th>
              <th className="py-3 border-b border-[rgba(255,255,255,0.05)]">Valor à Vista</th>
              <th className="py-3 border-b border-[rgba(255,255,255,0.05)]">Valor Parcelado</th>
              <th className="py-3 border-b border-[rgba(255,255,255,0.05)]">Valor/m²</th>
              <th className="py-3 border-b border-[rgba(255,255,255,0.05)]">Corretor</th>
              <th className="py-3 border-b border-[rgba(255,255,255,0.05)] text-center">Imagem</th>
              <th className="py-3 border-b border-[rgba(255,255,255,0.05)] text-center">Mapa</th>
              <th className="py-3 border-b border-[rgba(255,255,255,0.05)] text-center">Earth</th>
              <th className="py-3 text-center border-b border-[rgba(255,255,255,0.05)]">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {(empreendimentoLotes || []).map(lote => {
              const valorPorMetro = (lote.valorAVista && lote.metragem) ? lote.valorAVista / lote.metragem : 0;
              const firstImagePlan = (lote.mapasLote && Array.isArray(lote.mapasLote))
                ? lote.mapasLote.find(p => {
                    const pStr = typeof p === 'string' ? p : p.name;
                    return !(pStr.toLowerCase().endsWith('.pdf') || pStr.toLowerCase().includes('.pdf'));
                  }) || lote.mapasLote[0]
                : lote.mapaLote;
              const lotMapImg = firstImagePlan ? safeCreateObjectURL(firstImagePlan) : null;
              const lotPhotoImg = lote.fotoLote ? safeCreateObjectURL(lote.fotoLote) : null;

              return (
                <tr key={lote.id} className="hover:bg-slate-100 transition-colors group">
                  <td className="px-4 py-3 font-medium text-[#ffffff] group-hover:text-slate-900 transition-colors">
                    <button
                      onClick={() => setView({ type: 'detail-lote', loteId: lote.id })}
                      className="hover:underline hover:text-emerald-400 group-hover:text-slate-900 text-left font-medium transition-colors"
                    >
                      {lote.numero ? lote.numero : `ID: ...${lote.id.slice(-4)}`}
                    </button>
                  </td>
                  <td className="py-3 text-[#ffffff] group-hover:text-slate-900 transition-colors">
                    {lote.metragem ? `${lote.metragem} m²` : '-'}
                  </td>
                  <td className="py-3 text-green-400 group-hover:text-green-700 transition-colors font-medium">
                    {lote.valorAVista ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(lote.valorAVista) : '-'}
                  </td>
                  <td className="py-3 text-emerald-300 group-hover:text-emerald-700 transition-colors font-medium">
                    {lote.valorParcelado ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(lote.valorParcelado) : '-'}
                  </td>
                  <td className="py-3 text-[#ffffff] group-hover:text-slate-900 text-xs text-center transition-colors">
                    {valorPorMetro > 0 ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorPorMetro) : '-'}
                  </td>
                  <td className="py-3">
                    {lote.nomeCorretor ? (
                      <button
                        onClick={() => setView({ type: 'detail-corretor', corretorNome: lote.nomeCorretor })}
                        className="flex items-center gap-2 text-[10px] bg-[#fbbf24] hover:bg-[#fcd34d] border border-[#f59e0b] text-[#0f172a] px-2 py-1 rounded-xl transition-all group shadow-sm shadow-amber-900/20"
                        title={`Ver carteira de ${lote.nomeCorretor}`}
                      >
                        <div className="w-6 h-6 rounded-full overflow-hidden bg-[#0e1018] flex-shrink-0 border border-amber-500 group-hover:border-slate-900 transition-colors">
                          {lote.fotoCorretor ? (
                            <img src={safeCreateObjectURL(lote.fotoCorretor)} className="w-full h-full object-cover" />
                          ) : <IdentificationIcon className="w-full h-full p-1 text-amber-500 group-hover:text-slate-900 transition-colors" />}
                        </div>
                        <span className="font-bold text-slate-900 whitespace-nowrap">
                          {lote.nomeCorretor}
                        </span>
                      </button>
                    ) : '-'}
                  </td>
                  <td className="py-3 text-center">
                    {lotPhotoImg ? (
                      <button
                        onClick={() => setExpandedImage(lotPhotoImg)}
                        className="p-1.5 bg-[#151720] hover:bg-[#1a1d27] border border-[rgba(255,255,255,0.05)] hover:border-emerald-500/50 rounded-xl text-[#ffffff] hover:text-emerald-400 transition-all shadow-sm"
                        title="Ver Imagem do Lote"
                      >
                        <PhotoIcon className="w-4 h-4" />
                      </button>
                    ) : <span className="text-[10px] text-[#ffffff]">N/A</span>}
                  </td>
                  <td className="py-3 text-center">
                    {lotMapImg ? (
                      <button
                        onClick={() => setExpandedImage(lotMapImg)}
                        className="p-1.5 bg-[#151720] hover:bg-[#1a1d27] border border-[rgba(255,255,255,0.05)] hover:border-green-500/50 rounded-xl text-[#ffffff] hover:text-green-400 transition-all shadow-sm"
                        title="Ver Mapa do Lote"
                      >
                        <MapIcon className="w-4 h-4" />
                      </button>
                    ) : <span className="text-[10px] text-[#ffffff]">N/A</span>}
                  </td>
                  <td className="py-3 text-center">
                    {lote.linkGoogleMaps ? (
                      <a
                        href={lote.linkGoogleMaps}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block p-1.5 bg-[#151720] hover:bg-[#1a1d27] border border-[rgba(255,255,255,0.05)] hover:border-emerald-400/50 rounded-xl text-[#ffffff] hover:text-emerald-400 transition-all shadow-sm"
                        title="Ver no Google Earth"
                      >
                        <GlobeAltIcon className="w-4 h-4" />
                      </a>
                    ) : <span className="text-[10px] text-[#ffffff]">N/A</span>}
                  </td>
                  <td className="py-3 text-center px-4">
                    <button
                      onClick={() => setView({ type: 'detail-lote', loteId: lote.id })}
                      className="text-[10px] bg-emerald-700 hover:bg-emerald-600 border border-emerald-600 text-[#ffffff] px-3 py-1.5 rounded-xl transition-all shadow-sm shadow-emerald-900/30 font-bold tracking-wide"
                    >
                      Ver Lote
                    </button>
                  </td>
                </tr>
              );
            })}
            {empreendimentoLotes.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-[#ffffff]">
                  Nenhum lote cadastrado neste empreendimento.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex border-b border-slate-300 space-x-4">
            <button
              onClick={() => setActiveTab('detalhes')}
              className={`px-4 py-2 text-sm font-medium rounded-t-xl transition-colors ${activeTab === 'detalhes' ? 'bg-slate-200 text-slate-900 border-t border-x border-slate-300 cursor-default' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
            >
              Detalhes do Empreendimento
            </button>
            <button
              onClick={() => setActiveTab('incorporadora')}
              className={`px-4 py-2 text-sm font-medium rounded-t-xl transition-colors ${activeTab === 'incorporadora' ? 'bg-slate-200 text-slate-900 border-t border-x border-slate-300 cursor-default' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
            >
              Incorporadora
            </button>
            <button
              onClick={() => setActiveTab('documentacao')}
              className={`px-4 py-2 text-sm font-medium rounded-t-xl transition-colors ${activeTab === 'documentacao' ? 'bg-slate-200 text-slate-900 border-t border-x border-slate-300 cursor-default' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
            >
              Documentação
            </button>
            <button
              onClick={() => setActiveTab('videos')}
              className={`px-4 py-2 text-sm font-medium rounded-t-xl transition-colors ${activeTab === 'videos' ? 'bg-slate-200 text-slate-900 border-t border-x border-slate-300 cursor-default' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
            >
              Vídeos
            </button>
            <button
              onClick={() => setActiveTab('corretores')}
              className={`px-4 py-2 text-sm font-medium rounded-t-xl transition-all bg-[#fbbf24] border-t border-x border-[#f59e0b] ${activeTab === 'corretores' ? 'text-[#0f172a] shadow-[0_-2px_15px_rgba(251,191,36,0.3)] cursor-default' : 'text-[#0f172a]/60 hover:text-[#0f172a] hover:bg-[#fcd34d]'}`}
            >
              Corretores
            </button>
          </div>

          <div className="bg-[#151720] rounded-b-xl rounded-tr-xl min-h-[400px]">
            {activeTab === 'detalhes' && (
              <div className="space-y-6">
                <DetailCard title="Informações Gerais" icon={<BuildingOffice2Icon />} className="border-t-0 rounded-xl-t-none">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                    <DetailItem label="Endereço" value={data.enderecoEmpreendimento} editable={isEditing} onChange={(v) => handleFieldChange('enderecoEmpreendimento', v)} />
                    <DetailItem label="Bairro" value={data.bairro} editable={isEditing} onChange={(v) => handleFieldChange('bairro', v)} />
                    <DetailItem label="Google Maps" value={!isEditing ? <a href={data.linkGoogleMaps} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Ver no Mapa</a> : data.linkGoogleMaps} editable={isEditing} onChange={(v) => handleFieldChange('linkGoogleMaps', v)} />
                    <DetailItem label="Entorno" value={data.entornoEmpreendimento} editable={isEditing} onChange={(v) => handleFieldChange('entornoEmpreendimento', v)} />
                  </div>
                </DetailCard>
              </div>
            )}

            {activeTab === 'incorporadora' && (
              <div className="space-y-6">
                <DetailCard title="Dados da Incorporadora" icon={<BriefcaseIcon />} className="border-t-0 rounded-xl-t-none">
                  <div className="space-y-4">
                    {/* Header: Nome + CNPJ on left, Logo on right */}
                    <div className="flex items-start justify-between pb-6 border-b border-[rgba(255,255,255,0.05)]">
                      <div className="flex flex-col gap-2">
                        <p className="text-xs text-[#ffffff]/60 uppercase tracking-wider font-semibold">Incorporadora</p>
                        {isEditing ? (
                          <div className="flex flex-col gap-3">
                            <DetailItem label="Nome da Incorporadora" value={data.nomeIncorporadora || data.nomeProprietario} editable={isEditing} onChange={(v) => handleFieldChange('nomeIncorporadora', v)} />
                            <DetailItem label="CNPJ" value={data.cnpjIncorporadora || data.cpfProprietario} editable={isEditing} onChange={(v) => handleFieldChange('cnpjIncorporadora', v)} />
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => setView({ type: 'detail-incorporadora', incorporadoraNome: data.nomeIncorporadora || data.nomeProprietario })}
                              className="text-2xl font-bold text-emerald-400 hover:text-emerald-300 hover:underline transition-colors text-left"
                            >
                              {data.nomeIncorporadora || data.nomeProprietario || 'Não informado'}
                            </button>
                            {(data.cnpjIncorporadora || data.cpfProprietario) && (
                              <p className="text-[#ffffff] text-sm font-mono mt-1">CNPJ/CPF: {data.cnpjIncorporadora || data.cpfProprietario}</p>
                            )}
                          </>
                        )}
                      </div>
                      {data.logoIncorporadora && typeof data.logoIncorporadora === 'string' && (
                        <div className="w-24 h-24 rounded-2xl overflow-hidden bg-[#1a1d27] border border-[rgba(255,255,255,0.1)] flex-shrink-0 ml-4 shadow-lg shadow-black/20">
                          <img src={data.logoIncorporadora} alt="Logo" className="w-full h-full object-contain p-2" />
                        </div>
                      )}
                    </div>

                    <div className="py-4 space-y-4">
                      <DetailItem label="Endereço" value={data.enderecoIncorporadora} editable={isEditing} onChange={(v) => handleFieldChange('enderecoIncorporadora', v)} />
                      <DetailItem label="Website" value={!isEditing ? (data.siteIncorporadora && <a href={data.siteIncorporadora} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">{data.siteIncorporadora}</a>) : data.siteIncorporadora} editable={isEditing} onChange={(v) => handleFieldChange('siteIncorporadora', v)} />
                    </div>

                    <div className="py-4 border-t border-[rgba(255,255,255,0.05)]">
                      <h4 className="text-[#ffffff] font-medium mb-3">Contatos</h4>
                      <div className="flex gap-6 flex-wrap">
                        <DetailItem label="Email" value={!isEditing ? (data.emailIncorporadora && <a href={`mailto:${data.emailIncorporadora}`} className="text-[#ffffff] hover:text-emerald-400 flex items-center gap-2"><MailIcon /> {data.emailIncorporadora}</a>) : data.emailIncorporadora} editable={isEditing} onChange={(v) => handleFieldChange('emailIncorporadora', v)} />
                        <DetailItem label="WhatsApp" value={!isEditing ? (data.whatsappIncorporadora && <a href={`https://wa.me/${data.whatsappIncorporadora}`} className="text-[#ffffff] hover:text-green-400 flex items-center gap-2"><WhatsAppIcon /> {data.whatsappIncorporadora}</a>) : data.whatsappIncorporadora} editable={isEditing} onChange={(v) => handleFieldChange('whatsappIncorporadora', v)} />
                      </div>
                    </div>

                    {/* Outros Empreendimentos */}
                    <div className="pt-6 border-t border-[rgba(255,255,255,0.05)]">
                      <h4 className="text-[#ffffff] font-medium mb-4">Outros Empreendimentos desta Incorporadora</h4>
                      {(() => {
                        const outrosEmpreendimentos = Array.from(new Set((lotes || [])
                          .filter(l => l.nomeIncorporadora === data.nomeIncorporadora && l.nomeEmpreendimento && l.nomeEmpreendimento !== data.nomeEmpreendimento)
                          .map(l => l.nomeEmpreendimento)));
                        
                        return outrosEmpreendimentos.length > 0 ? (
                          <div className="flex flex-wrap gap-3">
                            {outrosEmpreendimentos.map(emp => (
                              <button
                                key={emp}
                                onClick={() => setView({ type: 'detail-empreendimento', empreendimentoNome: emp! })}
                                className="px-4 py-2 bg-[#1a1d27] hover:bg-emerald-900/30 border border-[rgba(255,255,255,0.1)] hover:border-emerald-500/50 rounded-xl text-emerald-400 text-sm font-medium transition-all"
                              >
                                {emp}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[#ffffff]/60 text-sm">Nenhum outro empreendimento cadastrado.</p>
                        );
                      })()}
                    </div>
                  </div>
                </DetailCard>
              </div>
            )}

            {activeTab === 'documentacao' && (
              <div className="space-y-6">
                <DetailCard title="Documentos do Empreendimento" icon={<DocumentTextIcon />} className="border-t-0 rounded-xl-t-none">
                  <div className="space-y-6">
                    <p className="text-[#ffffff] text-sm">Gerencie os documentos legais e técnicos do empreendimento.</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {[
                        { id: 'contrato_social', label: 'Contrato Social' },
                        { id: 'contrato_aquisicao', label: 'Contrato de Aquisição' },
                        { id: 'licenca', label: 'Licenças', multi: true },
                        { id: 'topografia', label: 'Topografia' },
                        { id: 'outros', label: 'Outros Documentos', multi: true },
                      ].map((cat) => {
                        const catDocs = (documents || []).filter(d => d.category === cat.id);
                        return (
                          <div key={cat.id} className="bg-[#1a1d27] p-4 rounded-2xl border border-[rgba(255,255,255,0.1)]">
                            <div className="flex justify-between items-center mb-3">
                              <h4 className="text-[#ffffff] font-medium">{cat.label}</h4>
                              <button
                                onClick={() => triggerDocUpload(cat.id as DocFile['category'])}
                                className="text-xs bg-emerald-600 hover:bg-emerald-700 text-[#ffffff] px-2 py-1 rounded-xl flex items-center gap-1"
                              >
                                <PlusIcon /> Adicionar
                              </button>
                            </div>

                            {catDocs.length > 0 ? (
                              <ul className="space-y-2">
                                {(catDocs || []).map((doc, idx) => (
                                  <li key={idx} className="flex justify-between items-center bg-[#151720] p-2 rounded-xl text-sm group">
                                    <span className="text-[#ffffff] truncate max-w-[150px]" title={doc.name}>{doc.name}</span>
                                    <a
                                      href={doc.url}
                                      download={doc.name}
                                      className="text-emerald-400 hover:text-emerald-300"
                                    >
                                      Baixar
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <div className="text-center py-4 border-2 border-dashed border-[rgba(255,255,255,0.1)] rounded-xl">
                                <p className="text-[#ffffff] text-xs">Nenhum documento</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </DetailCard>
              </div>
            )}

            {activeTab === 'videos' && (
              <div className="space-y-6">
                <DetailCard title="Vídeos do Empreendimento" icon={<VideoCameraIcon />} className="border-t-0 rounded-xl-t-none">
                  <div className="space-y-6">
                    <p className="text-[#ffffff] text-sm">Adicione links do YouTube para visualização direta.</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {(videos || []).map((vid, idx) => {
                        const embedUrl = (() => {
                          const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                          const match = vid.match(regExp);
                          return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
                        })();

                        return (
                          <div key={idx} className="bg-[#1a1d27] rounded-2xl p-4 border border-[rgba(255,255,255,0.1)] space-y-4">
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={vid}
                                onChange={(e) => {
                                  const newVideos = [...videos];
                                  newVideos[idx] = e.target.value;
                                  setVideos(newVideos);
                                }}
                                placeholder="URL do Youtube"
                                className="flex-1 bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-xl px-3 py-2 text-sm text-[#ffffff] focus:outline-none focus:border-emerald-500"
                              />
                              <button
                                onClick={() => setVideos((videos || []).filter((_, i) => i !== idx))}
                                className="text-[#ffffff] hover:text-red-400 transition-colors"
                                title="Remover vídeo"
                              >
                                <TrashIcon className="w-5 h-5" />
                              </button>
                            </div>

                            {embedUrl ? (
                              <div className="aspect-video rounded-xl overflow-hidden shadow-inner bg-black">
                                <iframe
                                  src={embedUrl}
                                  className="w-full h-full border-0"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                ></iframe>
                              </div>
                            ) : vid.trim() !== '' ? (
                              <div className="aspect-video rounded-xl flex items-center justify-center bg-[#151720] text-[#ffffff] text-xs text-center px-4">
                                Link inválido do YouTube. Use o formato: youtube.com/watch?v=...
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                      <button
                        onClick={() => setVideos([...videos, ''])}
                        className="aspect-video border-2 border-dashed border-[rgba(255,255,255,0.05)] rounded-2xl text-[#ffffff] hover:border-emerald-500 hover:text-emerald-400 transition-colors text-sm font-medium flex flex-col items-center justify-center gap-2"
                      >
                        <PlusIcon className="w-8 h-8 opacity-50" />
                        Adicionar Novo Vídeo
                      </button>
                    </div>
                  </div>
                </DetailCard>
              </div>
            )}

            {activeTab === 'corretores' && (
              <div className="space-y-6">
                <DetailCard title="Corretores e Administradores" icon={<BriefcaseIcon />} className="border-t-0 rounded-xl-t-none">
                  <div className="space-y-6">
                    <p className="text-[#ffffff] text-sm">Corretores responsáveis pelos lotes deste empreendimento.</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(() => {
                        const uniqueBrokers = Array.from(new Set((empreendimentoLotes || []).map(l => l.nomeCorretor).filter(Boolean)));

                        if (uniqueBrokers.length === 0) {
                          return <div className="col-span-2 text-center py-10 text-[#ffffff]">Nenhum corretor vinculado aos lotes deste empreendimento.</div>;
                        }

                        return uniqueBrokers.map(brokerName => {
                          const brokerLotes = (empreendimentoLotes || []).filter(l => l.nomeCorretor === brokerName);
                          const firstLot = brokerLotes[0]; // For basic info

                          return (
                            <div
                              key={brokerName}
                              onClick={() => setView({ type: 'detail-corretor', corretorNome: brokerName })}
                              className="bg-[#1a1d27] border border-[rgba(255,255,255,0.1)] rounded-2xl p-4 hover:border-amber-500/50 transition-colors cursor-pointer group"
                            >
                              <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-full overflow-hidden bg-[#2a3040] flex-shrink-0 border-2 border-[rgba(255,255,255,0.15)] group-hover:border-amber-500 transition-colors">
                                  {firstLot.fotoCorretor ? (
                                    <img
                                      src={safeCreateObjectURL(firstLot.fotoCorretor)}
                                      alt={brokerName}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[#ffffff]">
                                      <IdentificationIcon />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-[#ffffff] font-semibold truncate group-hover:text-amber-400 transition-colors">{brokerName}</h4>
                                  <p className="text-xs text-[#ffffff] mb-2">CRECI: {firstLot.creci || '-'}</p>
                                  <div className="flex flex-wrap gap-2 mt-1">
                                    <span className="text-[10px] bg-[#151720] text-amber-500 px-2 py-0.5 rounded-xl border border-amber-500/20">
                                      {brokerLotes.length} {brokerLotes.length === 1 ? 'Lote' : 'Lotes'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="mt-4 pt-4 border-t border-[rgba(255,255,255,0.05)] flex justify-between items-center">
                                <div className="flex gap-2">
                                  {firstLot.whatsappCorretor && (
                                    <a
                                      href={`https://wa.me/${firstLot.whatsappCorretor}`}
                                      onClick={(e) => e.stopPropagation()}
                                      className="text-[#ffffff] hover:text-green-400 transition-colors"
                                    >
                                      <WhatsAppIcon className="w-4 h-4" />
                                    </a>
                                  )}
                                  {firstLot.emailCorretor && (
                                    <a
                                      href={`mailto:${firstLot.emailCorretor}`}
                                      onClick={(e) => e.stopPropagation()}
                                      className="text-[#ffffff] hover:text-emerald-400 transition-colors"
                                    >
                                      <MailIcon className="w-4 h-4" />
                                    </a>
                                  )}
                                </div>
                                <button className="text-[10px] text-amber-500 font-medium hover:underline">
                                  Ver Carteira
                                </button>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </DetailCard>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="sticky top-24">
            <div className="bg-[#151720] rounded-2xl shadow-md border border-[rgba(255,255,255,0.05)] overflow-hidden">
              {/* Media Tabs */}
              <div className="flex border-b border-[rgba(255,255,255,0.05)]">
                <button
                  onClick={() => setActiveMediaTab('gallery')}
                  className={`flex-1 py-3 text-xs font-medium flex flex-col items-center gap-1 transition-colors ${activeMediaTab === 'gallery' ? 'bg-[#1a1d27] text-[#ffffff]' : 'text-[#ffffff] hover:bg-[#1a1d27] hover:text-[#ffffff]'}`}
                  title="Galeria"
                >
                  <BuildingOffice2Icon className="w-5 h-5" />
                  Galeria
                </button>
                <button
                  onClick={() => setActiveMediaTab('map')}
                  className={`flex-1 py-3 text-xs font-medium flex flex-col items-center gap-1 transition-colors ${activeMediaTab === 'map' ? 'bg-[#1a1d27] text-[#ffffff]' : 'text-[#ffffff] hover:bg-[#1a1d27] hover:text-[#ffffff]'}`}
                  title="Mapa"
                >
                  <MapIcon className="w-5 h-5" />
                  Mapa
                </button>
                <button
                  onClick={() => setActiveMediaTab('logo')}
                  className={`flex-1 py-3 text-xs font-medium flex flex-col items-center gap-1 transition-colors ${activeMediaTab === 'logo' ? 'bg-[#1a1d27] text-[#ffffff]' : 'text-[#ffffff] hover:bg-[#1a1d27] hover:text-[#ffffff]'}`}
                  title="Logo"
                >
                  <PhotoIcon className="w-5 h-5" />
                  Logo
                </button>
              </div>

              <div className="p-6">
                {/* LOGO TAB */}
                {activeMediaTab === 'logo' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="text-lg font-semibold text-[#ffffff]">Logo do Empreendimento</h3>
                      {getDisplayLogo() && (
                        <button
                          onClick={() => setLogo(null)}
                          className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                        >
                          <TrashIcon className="w-3 h-3" /> Remover
                        </button>
                      )}
                    </div>
                    <div
                      className="aspect-video bg-[#0e1018]/50 rounded-xl flex flex-col items-center justify-center text-[#ffffff] border-2 border-dashed border-[rgba(255,255,255,0.05)] p-4 text-center cursor-pointer hover:border-emerald-500 transition-colors relative group"
                      onClick={() => logoInputRef.current?.click()}
                    >
                      {getDisplayLogo() ? (
                        <img src={getDisplayLogo()!} alt="Logo" className="w-full h-full object-contain" />
                      ) : (
                        <>
                          <PhotoIcon className="w-8 h-8 mb-2 opacity-50" />
                          <span className="text-sm font-medium text-[#ffffff]">Clique para enviar logo</span>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* GALLERY TAB */}
                {activeMediaTab === 'gallery' && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-[#ffffff] mb-2 flex items-center gap-2">
                      Galeria de Fotos
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {Array.from({ length: 6 }).map((_, idx) => {
                        const hasImage = idx < gallery.length;
                        const displaySrc = hasImage ? gallery[idx] : null;

                        return (
                          <div
                            key={idx}
                            className="aspect-square rounded-xl-md overflow-hidden bg-[#0e1018] border border-[rgba(255,255,255,0.05)] relative group"
                          >
                            {displaySrc ? (
                              <>
                                <div onClick={() => setExpandedImage(displaySrc)} className="w-full h-full cursor-pointer hover:opacity-90">
                                  <img src={displaySrc} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                                </div>
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleGalleryDelete(idx); }}
                                  className="absolute top-1 right-1 bg-red-600/80 hover:bg-red-700 text-[#ffffff] p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                  title="Remover foto"
                                >
                                  <TrashIcon className="w-3 h-3" />
                                </button>
                              </>
                            ) : (
                              <div
                                onClick={() => galleryInputRef.current?.click()}
                                className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-[#151720] text-[#ffffff] hover:text-emerald-400 transition-colors"
                              >
                                <PlusIcon className="w-4 h-4 mb-1" />
                                <span className="text-[10px]">Add</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* MAP TAB */}
                {activeMediaTab === 'map' && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-[#ffffff] mb-3">Mapas do Empreendimento</h3>

                    {/* Add New Map Form */}
                    <div className="bg-[#1a1d27] p-4 rounded-2xl border border-[rgba(255,255,255,0.1)] space-y-3">
                      <input
                        type="text"
                        value={newMapTitle}
                        onChange={(e) => setNewMapTitle(e.target.value)}
                        placeholder="Título do mapa (ex: Mapa Geral, Planta Baixa...)"
                        className="w-full bg-[#0e1018] border border-[rgba(255,255,255,0.1)] rounded-xl px-3 py-2 text-sm text-[#ffffff] placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        onClick={() => mapInputRef.current?.click()}
                        disabled={!newMapTitle.trim()}
                        className={`w-full py-2 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 ${newMapTitle.trim()
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-[#ffffff]'
                          : 'bg-[#1a1d27] text-[#ffffff] cursor-not-allowed'
                          }`}
                      >
                        <PlusIcon className="w-4 h-4" />
                        Adicionar Mapa
                      </button>
                      <input type="file" ref={mapInputRef} className="hidden" accept="image/*" onChange={handleMapUpload} />
                    </div>

                    {/* Maps List */}
                    <div className="space-y-2 max-h-[400px] overflow-y-auto">
                      {maps.length > 0 ? (
                        maps.map((map, index) => (
                          <div
                            key={index}
                            className="bg-[#1a1d27] p-3 rounded-2xl border border-[rgba(255,255,255,0.1)] flex items-center justify-between group hover:border-emerald-500/50 transition-colors"
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <button
                                onClick={() => setExpandedImage(map.image)}
                                className="flex-shrink-0 w-10 h-10 bg-[#151720] rounded-xl border border-[rgba(255,255,255,0.1)] hover:border-emerald-500 transition-colors flex items-center justify-center text-emerald-400 hover:text-emerald-300"
                                title="Ver mapa"
                              >
                                <MapIcon className="w-5 h-5" />
                              </button>
                              <span className="text-[#ffffff] text-sm font-medium truncate">{map.title}</span>
                            </div>
                            <button
                              onClick={() => handleMapDelete(index)}
                              className="flex-shrink-0 text-[#ffffff] hover:text-red-400 transition-colors p-1"
                              title="Remover mapa"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-[#ffffff] text-sm">
                          <MapIcon className="w-12 h-12 mx-auto mb-2 opacity-30" />
                          <p>Nenhum mapa adicionado ainda.</p>
                          <p className="text-xs mt-1">Adicione um título e faça upload acima.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>

      </div>
    </div >
  );
};

export default EmpreendimentoDetail;