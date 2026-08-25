import React, { useState, useRef, useEffect } from 'react';
import { Lote, Agendamento, ContactPerson, FinanciamentoRecord, MunicipioDir } from '../types';
import {
  ArrowLeftIcon, EditIcon, DollarSignIcon, WrenchScrewdriverIcon,
  CheckBadgeIcon, DocumentTextIcon, WhatsAppIcon, InstagramIcon, PhoneIcon, MailIcon, UserCircleIcon, LinkIcon, BuildingOffice2Icon, ChatBubbleIcon, CalendarDaysIcon, DeleteIcon, ArrowsPointingOutIcon, ChartBarIcon, UsersIcon, PlusIcon, MapPinIcon, PencilIcon, ChevronDownIcon, TrashIcon, PhotoIcon, VideoCameraIcon,
  XMarkIcon, ChevronLeftIcon, ChevronRightIcon
} from './ui/Icons';
import DocumentacaoTab from './DocumentacaoTab';
import MunicipioAutoFill from './MunicipioAutoFill';
import DueDiligenceTab from './DueDiligenceTab';
import EngenhariaTab from './EngenhariaTab';
import ArquiteturaTab from './ArquiteturaTab';
import MercadologicaTab from './MercadologicaTab';
import GeneralAnalysisTab from './GeneralAnalysisTab';
import CurrencyInput from './CurrencyInput';
import { uploadFile } from '../services/firebaseService';
import { User } from '../types';
import { usePDFViewer } from './ui/PDFViewerModal';


interface LotDetailViewProps {
  lote: Lote;
  currentUser?: User | null;
  onBack: () => void;
  onEdit: (id: string) => void;
  onSaveAgendamento: (agendamento: Omit<Agendamento, 'id'>) => void;
  onDeleteAgendamento: (loteId: string, agendamentoId: string) => void;
  setView?: (view: any) => void;
  onUpdateLote?: (lote: Lote) => void;
  municipiosDiretorio?: MunicipioDir[];
}

const DetailCard: React.FC<{ title: string; children: React.ReactNode; className?: string, icon?: React.ReactNode, onEdit?: () => void }> = ({ title, children, className, icon, onEdit }) => (
  <div style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)' }} className={`dark-surface rounded-xl shadow-md p-6 ${className || ''}`}>
    <h3 style={{ color: '#f1f5f9', borderBottom: '1px solid rgba(255,255,255,0.08)' }} className="text-lg font-semibold pb-3 mb-4 flex items-center justify-between gap-2">
      <span className="flex items-center gap-2">{icon}{title}</span>
      {onEdit && (
        <button
          onClick={onEdit}
          style={{ color: 'rgba(255,255,255,0.5)' }}
          className="p-1.5 hover:text-emerald-400 rounded transition-colors"
          title="Editar"
        >
          <PencilIcon className="w-4 h-4" />
        </button>
      )}
    </h3>
    <div>{children}</div>
  </div>
);

const DetailItem: React.FC<{ label: string; value: React.ReactNode; className?: string }> = ({ label, value, className = '' }) => (
  <div className={className}>
    <p style={{ color: 'rgba(255,255,255,0.5)' }} className="text-sm font-medium">{label}</p>
    <div style={{ color: '#f1f5f9' }} className="mt-1 text-base break-words">{value || <span style={{ color: 'rgba(255,255,255,0.3)' }}>Não informado</span>}</div>
  </div>
);

const HighlightItem: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode; }> = ({ icon, label, value }) => (
  <div className="flex items-center gap-3 py-2">
    <div className="flex-shrink-0" style={{ color: '#34d399' }}>
      {React.isValidElement(icon) ? React.cloneElement(icon as any, { className: 'w-5 h-5' }) : icon}
    </div>
    <div className="min-w-0 flex-1">
      <p style={{ color: 'rgba(255,255,255,0.5)' }} className="text-[10px] uppercase font-bold tracking-wider mb-0.5 leading-none">{label}</p>
      <p style={{ color: '#f1f5f9' }} className="text-sm font-semibold truncate leading-tight">{value || <span style={{ color: 'rgba(255,255,255,0.3)' }}>N/A</span>}</p>
    </div>
  </div>
);

const BooleanBadge: React.FC<{ value?: boolean }> = ({ value }) => (
  <span className={`px-2.5 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full ${value ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
    {value ? 'Sim' : 'Não'}
  </span>
);

type TabType = 'geral' | 'propriedade' | 'documentacao' | 'juridica' | 'engenharia' | 'arquitetura' | 'mercadologica' | 'financiamento';

const TabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    style={{
      borderBottom: active ? '2px solid #34d399' : '2px solid transparent',
      background: active ? 'rgba(52,211,153,0.12)' : 'transparent',
    }}
    className={`flex-shrink-0 px-4 py-3 font-semibold text-sm whitespace-nowrap transition-all text-white-force-hover ${
      active ? 'text-white-force' : 'text-white-force-muted'
    }`}
  >
    {children}
  </button>
);

const NetworkingTable: React.FC<{ contacts: ContactPerson[], title: string, onAdd: () => void, onEdit: (c: ContactPerson) => void, onDelete: (c: ContactPerson) => void }> = ({ contacts, title, onAdd, onEdit, onDelete }) => (
  <div className="bg-slate-700/30 rounded-lg p-4 border border-slate-600 mb-4">
    <div className="flex justify-between items-center mb-3">
      <h4 className="text-white font-bold text-sm uppercase tracking-wider">{title}</h4>
      <button onClick={onAdd} className="text-xs flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white-force px-2 py-1 rounded transition-colors">
        <PlusIcon /> Adicionar
      </button>
    </div>
    {contacts && contacts.length > 0 ? (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-white">
          <thead className="text-xs uppercase bg-slate-700/50 text-white">
            <tr>
              <th className="px-3 py-2">Nome</th>
              <th className="px-3 py-2">Cargo</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Tel/Whats</th>
              <th className="px-3 py-2 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {(contacts || []).map((contact, idx) => (
              <tr key={idx} className="hover:bg-slate-700/50">
                <td className="px-3 py-2 font-medium text-white">{contact.nome}</td>
                <td className="px-3 py-2">{contact.cargo || '-'}</td>
                <td className="px-3 py-2 text-emerald-400 hover:underline"><a href={`mailto:${contact.email}`}>{contact.email}</a></td>
                <td className="px-3 py-2">
                  <div className="flex gap-2">
                    {contact.telefone && <a href={`tel:${contact.telefone}`} title="Ligar" className="hover:text-white"><PhoneIcon /></a>}
                    {contact.whatsapp && <a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" title="WhatsApp" className="text-green-500 hover:text-green-400"><WhatsAppIcon /></a>}
                  </div>
                </td>
                <td className="px-3 py-2 text-right">
                  <button onClick={() => onEdit(contact)} className="text-white hover:text-emerald-400 mr-2"><EditIcon /></button>
                  <button onClick={() => onDelete(contact)} className="text-white hover:text-red-400"><DeleteIcon /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <p className="text-white text-sm italic py-2">Nenhum contato cadastrado.</p>
    )}
  </div>
);

const TabPlaceholder: React.FC<{ title: string }> = ({ title }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div className="text-6xl mb-4">📋</div>
    <h3 className="text-2xl font-bold text-white mb-2">{title}</h3>
    <p className="text-slate-200 max-w-md">
      Conteúdo em desenvolvimento. As informações desta seção serão adicionadas em breve.
    </p>
  </div>
);

const LotDetailView: React.FC<LotDetailViewProps> = ({ lote, currentUser, onBack, onEdit, onSaveAgendamento, onDeleteAgendamento, setView, onUpdateLote, municipiosDiretorio = [] }) => {
  const { openPDF } = usePDFViewer();
  const [activeTab, setActiveTab] = useState<TabType | 'geral_analise'>('geral');
  const [autoFillDismissed, setAutoFillDismissed] = useState(false);

  // Verificar se o município do lote está no diretório
  const municipioDir = React.useMemo(() => {
    if (!lote.cidade || autoFillDismissed) return null;
    const cidade = lote.cidade.toLowerCase().trim();
    const estado = (lote.estado || '').toLowerCase().trim();
    return municipiosDiretorio.find(m =>
      m.municipio.toLowerCase().trim() === cidade &&
      (!estado || m.estado.toLowerCase().trim() === estado) &&
      m.docs.length > 0
    ) || null;
  }, [lote.cidade, lote.estado, municipiosDiretorio, autoFillDismissed]);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [editingHighlights, setEditingHighlights] = useState(false);
  const [highlightsData, setHighlightsData] = useState({
    metragem: lote.metragem,
    unidadeArea: lote.unidadeArea || 'm²',
    tipoDocumento: lote.tipoDocumento,
    quadra: lote.quadra || '',
    numero: lote.numero || '',
    pdfComercial: lote.pdfComercial || undefined,
    urlImagemMatricula: lote.urlImagemMatricula || undefined,
    finalidade: lote.finalidade || ''
  });

  const [onBackClicked, setOnBackClicked] = useState(false);
  const [editingDoc, setEditingDoc] = useState(false);
  const [editingJuridica, setEditingJuridica] = useState(false);
  const [editingEngenharia, setEditingEngenharia] = useState(false);
  const [editingArquitetura, setEditingArquitetura] = useState(false);
  const [showScoring, setShowScoring] = useState(false);
  const [editingMercado, setEditingMercado] = useState(false);
  const [editingGeneral, setEditingGeneral] = useState(false);

  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const statusOptions = [
    { value: 'Em análise',  color: '', style: { background: '#78350f', color: '#fef3c7', borderColor: '#92400e' } },
    { value: 'Negociando',  color: '', style: { background: '#064e3b', color: '#d1fae5', borderColor: '#065f46' } },
    { value: 'Aquisição',   color: '', style: { background: '#14532d', color: '#bbf7d0', borderColor: '#166534' } },
    { value: 'Arquivada',   color: '', style: { background: '#1e293b', color: '#94a3b8',  borderColor: '#334155' } },
    { value: 'pendente',    label: 'Pendente', color: '', style: { background: '#1e293b', color: '#94a3b8', borderColor: '#334155' } },
    { value: 'analisado',   label: 'Analisado', color: '', style: { background: '#3b0764', color: '#e9d5ff', borderColor: '#4c1d95' } },
  ];

  const currentStatus = statusOptions.find(s => s.value === lote.status) || statusOptions[3];

  const handleStatusChange = (newStatus: any) => {
    if (onUpdateLote) {
      onUpdateLote({ ...lote, status: newStatus });
    }
    setIsStatusOpen(false);
  };
  const [editingValues, setEditingValues] = useState(false);
  const [valuesData, setValuesData] = useState({
    condicaoPagamento: lote.valorParcelado && lote.valorParcelado > 0 ? 'Parcelado com Proprietário' : 'À Vista',
    valorAVista: lote.valorAVista,
    valorParcelado: lote.valorParcelado,
    valorEntrada: lote.valorEntrada,
    numeroParcelas: lote.numeroParcelas,
    valorParcela: lote.valorParcela,
    diaVencimento: lote.diaVencimento,
    proximoVencimento: lote.proximoVencimento,
    obsCondicoesPagamento: lote.obsCondicoesPagamento,
    aceitaProposta: lote.aceitaProposta,
    tipoPermuta: lote.tipoPermuta || 'Nenhuma',
    descricaoPermuta: lote.descricaoPermuta
  });

  const [editingOwner, setEditingOwner] = useState(false);
  const [ownerData, setOwnerData] = useState({
    tipoProprietario: lote.tipoProprietario || 'Particular',
    nomeProprietario: lote.nomeProprietario,
    cpfProprietario: lote.cpfProprietario,
    telefoneProprietario: lote.telefoneProprietario,
    emailProprietario: lote.emailProprietario,
    whatsappProprietario: lote.whatsappProprietario,
    nomeIncorporadora: lote.nomeIncorporadora,
    cnpjIncorporadora: lote.cnpjIncorporadora,
    enderecoIncorporadora: lote.enderecoIncorporadora,
    siteIncorporadora: lote.siteIncorporadora,
    emailIncorporadora: lote.emailIncorporadora,
    whatsappIncorporadora: lote.whatsappIncorporadora,
    telefoneIncorporadora: lote.telefoneIncorporadora,
    logoIncorporadora: lote.logoIncorporadora as string | undefined
  });
  const logoIncorporadoraRef = useRef<HTMLInputElement>(null);
  const [showAgendamentosModal, setShowAgendamentosModal] = useState(false);
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [newAgendamento, setNewAgendamento] = useState({ dataHora: '', assunto: '', participantes: '', notas: '' });
  const [mediaTab, setMediaTab] = useState<'imagens' | 'mapa' | 'videos' | 'planta' | 'financiamento'>('imagens');
  const [isUploadingPlanta, setIsUploadingPlanta] = useState(false);
  const [selectedPlantaIndex, setSelectedPlantaIndex] = useState<number | null>(null);
  const plantaInputRef = useRef<HTMLInputElement>(null);

  const plantasLote = React.useMemo(() => {
    const list: (string | File)[] = [];
    if (lote.mapasLote && Array.isArray(lote.mapasLote)) {
      list.push(...lote.mapasLote);
    } else if (lote.mapaLote) {
      list.push(lote.mapaLote);
    }
    return list;
  }, [lote.mapasLote, lote.mapaLote]);

  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  
  // Videos state
  const [isUploadingVideos, setIsUploadingVideos] = useState(false);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [selectedVideoIndex, setSelectedVideoIndex] = useState<number | null>(null);
  const [isAddingVideoLink, setIsAddingVideoLink] = useState(false);
  const [newVideoLink, setNewVideoLink] = useState('');

  const [editingMap, setEditingMap] = useState(false);
  const [mapLink, setMapLink] = useState(lote.linkGoogleMaps || lote.linkKML || '');
  const [showMapModal, setShowMapModal] = useState(false);

  // Financiamento state
  const [financeTab, setFinanceTab] = useState<'painel' | 'parcelas' | 'planejamento'>('painel');
  const [isUploadingCarne, setIsUploadingCarne] = useState(false);
  const [condicoesConstruirVal, setCondicoesConstruirVal] = useState(lote.condicoesConstruir || '');

  useEffect(() => {
    setCondicoesConstruirVal(lote.condicoesConstruir || '');
  }, [lote.condicoesConstruir]);
  const [isAddingFinance, setIsAddingFinance] = useState(false);
  const [editingFinanceId, setEditingFinanceId] = useState<string | null>(null);
  const [financeForm, setFinanceForm] = useState<Partial<FinanciamentoRecord>>({
    tipo: 'SINAL',
    data: '',
    parcela: '',
    valor: 0,
    status: 'A VENCER',
    boleto: undefined,
    comprovante: undefined
  });

  const handleAgendamentoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setNewAgendamento({ ...newAgendamento, [e.target.name]: e.target.value });
  };

  const handleAgendamentoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgendamento.dataHora || !newAgendamento.assunto) {
      alert('Data, hora e assunto são obrigatórios.');
      return;
    }
    onSaveAgendamento({
      ...newAgendamento,
      loteId: lote.id,
      nomeEmpreendimento: lote.nomeEmpreendimento
    });
    setNewAgendamento({ dataHora: '', assunto: '', participantes: '', notas: '' }); // Reset form
  };

  const handleSaveFinance = async (e: React.FormEvent) => {
    e.preventDefault();
    const records = lote.financiamento || [];
    let updatedRecords;
    
    // Upload files if present
    const financeToSave = { ...financeForm };
    
    if (financeToSave.boleto instanceof File) {
      const path = `lotes/${lote.id}/financiamento/boleto_${Date.now()}_${financeToSave.boleto.name}`;
      financeToSave.boleto = await uploadFile(financeToSave.boleto, path);
    }
    
    if (financeToSave.comprovante instanceof File) {
      const path = `lotes/${lote.id}/financiamento/comprovante_${Date.now()}_${financeToSave.comprovante.name}`;
      financeToSave.comprovante = await uploadFile(financeToSave.comprovante, path);
    }
    
    if (editingFinanceId) {
      updatedRecords = (records || []).map(r => r.id === editingFinanceId ? { ...r, ...financeToSave } : r);
    } else {
      const newRecord = { ...financeToSave, id: Date.now().toString() } as FinanciamentoRecord;
      updatedRecords = [...records, newRecord];
    }
    
    lote.financiamento = updatedRecords;
    if (onUpdateLote) onUpdateLote({ ...lote });
    setIsAddingFinance(false);
    setEditingFinanceId(null);
    setFinanceForm({ tipo: 'SINAL', data: '', parcela: '', valor: 0, status: 'A VENCER', boleto: undefined, comprovante: undefined });
  };

  const handleDeleteFinance = (id: string) => {
    if (window.confirm('Deseja excluir este registro de financiamento?')) {
      lote.financiamento = (lote.financiamento || []).filter(r => r.id !== id);
      if (onUpdateLote) onUpdateLote({ ...lote });
    }
  };

  const handleTransferToVencer = (id: string) => {
    const records = lote.financiamento || [];
    const updated = records.map(r => r.id === id ? { ...r, showInVencer: true } : r);
    lote.financiamento = updated;
    if (onUpdateLote) onUpdateLote({ ...lote });
    setFinanceTab('parcelas');
  };

  const getMapEmbedUrl = (url: string) => {
    if (!url) return null;
    try {
      if (url.includes('<iframe')) {
        const srcMatch = url.match(/src="([^"]+)"/);
        return srcMatch ? srcMatch[1] : null;
      }
      if (url.includes('google.com/maps/embed') || url.includes('google.com/maps/d/embed')) {
        return url;
      }
      return null;
    } catch { return null; }
  };

  // Returns a navigable (clickable) URL from the stored map value
  const getMapDirectUrl = (url: string): string => {
    if (!url) return '';
    try {
      // If it's an iframe embed code, extract the src (handles both " and ')
      if (url.includes('<iframe')) {
        const srcMatch = url.match(/src=["']([^"']+)["']/);
        if (srcMatch && srcMatch[1].startsWith('http')) {
          return srcMatch[1].replace('/maps/embed?', '/maps?').replace('/maps/d/embed?', '/maps/d/viewer?');
        }
        return '';
      }
      // If it's already an embed URL, convert to navigable
      if (url.includes('google.com/maps/embed')) {
        return url.replace('/maps/embed?', '/maps?');
      }
      // Direct URL — must start with http
      if (url.startsWith('http')) return url;
      return '';
    } catch { return ''; }
  };

  const handleSaveMap = () => {
    if (onUpdateLote) onUpdateLote({ ...lote, linkGoogleMaps: mapLink });
    setEditingMap(false);
  };

  const handleAddPhotos = async (files: FileList | null) => {
    if (!onUpdateLote || !files || !files.length) return;
    setIsUploadingPhotos(true);
    try {
      const newUrls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadFile(file, `lotes/${lote.id}/fotos/${Date.now()}_${file.name}`);
        newUrls.push(url);
      }
      onUpdateLote({ ...lote, fotos: [...(lote.fotos || []), ...newUrls] });
    } catch (err) {
      console.error('Erro ao fazer upload:', err);
    } finally {
      setIsUploadingPhotos(false);
    }
  };

  const handleDeletePhoto = (index: number) => {
    if (!onUpdateLote) return;
    const newFotos = (lote.fotos || []).filter((_, i) => i !== index);
    const deleted = (lote.fotos || [])[index];
    const newCover = lote.fotoLote === deleted ? (newFotos[0] as string | undefined) : lote.fotoLote;
    onUpdateLote({ ...lote, fotos: newFotos, fotoLote: newCover });
  };

  const handleAddVideos = async (files: FileList | null) => {
    if (!onUpdateLote || !files || !files.length) return;
    setIsUploadingVideos(true);
    try {
      const newUrls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadFile(file, `lotes/${lote.id}/videos/${Date.now()}_${file.name}`);
        newUrls.push(url);
      }
      onUpdateLote({ ...lote, videoFiles: [...(lote.videoFiles || []), ...newUrls] });
    } catch (err) {
      console.error('Erro ao fazer upload de vídeos:', err);
    } finally {
      setIsUploadingVideos(false);
    }
  };

  const handleDeleteVideo = (index: number) => {
    if (!onUpdateLote) return;
    const newVideos = (lote.videoFiles || []).filter((_, i) => i !== index);
    onUpdateLote({ ...lote, videoFiles: newVideos });
  };

  const handleAddVideoLink = () => {
    if (!onUpdateLote || !newVideoLink.trim()) return;
    onUpdateLote({ ...lote, videos: [...(lote.videos || []), newVideoLink.trim()] });
    setNewVideoLink('');
    setIsAddingVideoLink(false);
  };

  const handleDeleteVideoLink = (urlToRemove: string) => {
    if (!onUpdateLote) return;
    const newVideos = (lote.videos || []).filter(v => v !== urlToRemove);
    onUpdateLote({ ...lote, videos: newVideos });
  };

  const handleUploadPlantaLote = async (files: FileList | null) => {
    if (!onUpdateLote || !files || !files.length) return;
    setIsUploadingPlanta(true);
    try {
      const newUrls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadFile(file, `lotes/${lote.id}/planta/${Date.now()}_${file.name}`);
        newUrls.push(url);
      }
      onUpdateLote({
        ...lote,
        mapasLote: [...plantasLote.filter((p): p is string => typeof p === 'string'), ...newUrls],
        mapaLote: undefined
      });
    } catch (err) {
      console.error('Erro ao enviar planta do lote:', err);
      alert('Erro ao enviar planta.');
    } finally {
      setIsUploadingPlanta(false);
    }
  };

  const handleDeletePlantaLote = (index: number) => {
    if (!onUpdateLote) return;
    if (window.confirm('Tem certeza que deseja excluir esta planta?')) {
      const updatedList = plantasLote.filter((_, i) => i !== index).filter((p): p is string => typeof p === 'string');
      onUpdateLote({
        ...lote,
        mapasLote: updatedList,
        mapaLote: undefined
      });
    }
  };

  const handleUploadCarne = async (files: FileList | null) => {
    if (!onUpdateLote || !files || !files.length) return;
    setIsUploadingCarne(true);
    try {
      const file = files[0];
      const url = await uploadFile(file, `lotes/${lote.id}/carne/${Date.now()}_${file.name}`);
      onUpdateLote({ ...lote, carneFinanciamento: url });
    } catch (err) {
      console.error('Erro ao enviar carnê:', err);
      alert('Erro ao enviar carnê.');
    } finally {
      setIsUploadingCarne(false);
    }
  };

  const handleDeleteCarne = () => {
    if (!onUpdateLote) return;
    if (window.confirm('Tem certeza que deseja excluir o carnê?')) {
      onUpdateLote({ ...lote, carneFinanciamento: undefined });
    }
  };

  const handleSaveCondicoesConstruir = () => {
    if (!onUpdateLote) return;
    onUpdateLote({ ...lote, condicoesConstruir: condicoesConstruirVal });
    alert('Condições salvas com sucesso!');
  };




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
    return '';
  };

  const getYouTubeEmbedUrl = (url: string) => {
    try {
      const isYouTube = url.includes('youtube.com') || url.includes('youtu.be');
      if (!isYouTube) return null;

      let videoId = '';
      if (url.includes('youtu.be/')) {
        videoId = url.split('youtu.be/')[1]?.split('?')[0];
      } else {
        const urlParams = new URLSearchParams(new URL(url).search);
        videoId = urlParams.get('v') || '';
      }
      return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
    } catch { return null; }
  };

  const allVideosForSlide = React.useMemo(() => {
    const links = (lote.videos || []).filter(v => v).map(v => ({ type: getYouTubeEmbedUrl(v) ? 'youtube' : 'link', url: v }));
    const files = (lote.videoFiles || []).map(v => ({ type: 'file', url: safeCreateObjectURL(v), original: v }));
    return [...links, ...files];
  }, [lote.videos, lote.videoFiles]);

  const formatCurrency = (value: number) => value ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value) : null;
  const formatDate = (dateString: string) => dateString ? new Date(dateString).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : null;
  const formatDateTime = (dateString: string) => dateString ? new Date(dateString).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : 'Data inválida';

  const parcelasValue = lote.numeroParcelas > 0 && lote.valorParcela > 0 ? `${lote.numeroParcelas}x de ${formatCurrency(lote.valorParcela)}` : null;
  const sortedAgendamentos = [...(lote.agendamentos || [])].sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime());

  const tabs = [
    { id: 'geral' as TabType, label: 'Informações Gerais' },
    { id: 'propriedade' as TabType, label: 'Propriedade' },
    { id: 'documentacao' as TabType, label: 'Documentação' },
    { id: 'juridica' as TabType, label: 'Due Diligence Jurídica' },
    { id: 'engenharia' as TabType, label: 'Engenharia' },
    { id: 'arquitetura' as TabType, label: 'Arquitetura' },
    { id: 'mercadologica' as TabType, label: 'Análise Mercadológica' }
  ].filter(tab => {
    if (!currentUser) return false;
    const role = currentUser.role;
    if (role === 'super_admin' || role === 'captador') return true;
    if (role === 'investidor') return true;
    if (role === 'corretor') return ['geral', 'documentacao'].includes(tab.id);
    if (role === 'arquiteto') return ['geral', 'documentacao', 'arquitetura'].includes(tab.id);
    if (role === 'engenheiro') return ['geral', 'documentacao', 'engenharia'].includes(tab.id);
    if (role === 'juridico') return ['geral', 'juridica'].includes(tab.id);
    return false;
  });

  // Dummy handlers for Networking actions (just for UI demo)
  const handleAddContact = () => alert("Funcionalidade de adicionar contato");
  const handleEditContact = (c: ContactPerson) => alert(`Editar contato: ${c.nome}`);
  const handleDeleteContact = (c: ContactPerson) => alert(`Excluir contato: ${c.nome}`);

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Map Modal */}
      {showMapModal && (() => {
        const activeMapLink = lote.linkGoogleMaps || lote.linkKML || '';
        const embedUrl = getMapEmbedUrl(activeMapLink);
        return (
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.85)' }}
            onClick={(e) => { if (e.target === e.currentTarget) setShowMapModal(false); }}
          >
            <div className="relative w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl" style={{ background: '#0a1628', border: '1px solid rgba(255,255,255,0.1)' }}>
              {/* Modal Header */}
              <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', background: '#111c2e' }}>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-sky-400" style={{ fontSize: '20px' }}>map</span>
                  <span style={{ color: '#ffffff' }} className="font-bold text-sm">Localização — {lote.nomeEmpreendimento}</span>
                </div>
                <div className="flex items-center gap-2">
                  {activeMapLink && (
                    <a
                      href={activeMapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs text-emerald-400 hover:text-white bg-emerald-500/10 hover:bg-emerald-500 px-3 py-1.5 rounded transition-colors"
                    >
                      <span>Abrir em Nova Aba ↗</span>
                    </a>
                  )}
                  <button
                    onClick={() => setShowMapModal(false)}
                    className="p-1.5 rounded-lg transition-colors hover:bg-white/10"
                    style={{ color: 'rgba(255,255,255,0.6)' }}
                    title="Fechar"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>close</span>
                  </button>
                </div>
              </div>
              {/* Modal Content */}
              <div style={{ height: '70vh' }}>
                {embedUrl ? (
                  <iframe
                    src={embedUrl}
                    width="100%"
                    height="100%"
                    style={{ border: 0, display: 'block' }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center gap-4" style={{ background: '#0a1628' }}>
                    <span className="material-symbols-outlined text-sky-400" style={{ fontSize: '64px' }}>map</span>
                    <p style={{ color: '#ffffff' }} className="font-semibold text-lg">Mapa Cadastrado</p>
                    <p style={{ color: 'rgba(255,255,255,0.5)' }} className="text-sm text-center max-w-sm">
                      Este link não suporta incorporação direta. Clique abaixo para abrir no Google Maps.
                    </p>
                    <a
                      href={activeMapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-lg font-semibold transition-colors shadow-lg"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>open_in_new</span>
                      Abrir no Google Maps
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex justify-between items-center">
          <div>
            <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-white hover:text-slate-100 mb-2">
              <ArrowLeftIcon />
              Voltar
            </button>
            <h2 className="text-2xl font-bold text-white uppercase">{lote.nomeEmpreendimento}</h2>
            <p className="text-md text-slate-200">{`${lote.bairro}, ${lote.cidade} - ${lote.estado}`}</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Status Selector */}
            <div className="relative">
              <button
                onClick={() => setIsStatusOpen(!isStatusOpen)}
                style={{ ...currentStatus.style, border: `1px solid ${currentStatus.style.borderColor}` }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full font-medium text-sm transition-all hover:opacity-80"
              >
                <div className="w-2 h-2 rounded-full bg-current" />
                {currentStatus.label || currentStatus.value}
                <ChevronDownIcon />
              </button>

              {isStatusOpen && (
                <div className="absolute right-0 top-full mt-2 w-40 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50 overflow-hidden">
                  {(statusOptions || []).filter(s => ['Em análise', 'Negociando', 'Aquisição', 'Arquivada'].includes(s.value)).map(option => (
                    <button
                      key={option.value}
                      onClick={() => handleStatusChange(option.value)}
                      style={{ color: option.style.color }}
                      className="w-full text-left px-4 py-2 text-sm hover:bg-slate-700 flex items-center gap-2"
                    >
                      <div className="w-2 h-2 rounded-full" style={{ background: option.style.color }} />
                      {option.value}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Discreet Edit Button */}
            {['super_admin', 'captador', 'corretor'].includes(currentUser?.role || '') && (
              <button
                onClick={() => onEdit(lote.id)}
                className="p-2 text-white hover:text-white hover:bg-slate-700/50 rounded-full transition-colors"
                title="Editar Detalhes"
              >
                <PencilIcon className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>


      {/* Tabs Navigation */}
      <div style={{ background: '#0f172a', borderBottom: '1px solid rgba(255,255,255,0.08)' }} className="sticky top-0 z-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0 flex overflow-x-auto scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-slate-800">
            {(tabs || []).map(tab => (
              <TabButton
                key={tab.id}
                active={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </TabButton>
            ))}
          </div>

          <div className="flex items-center">
            {/* General Analysis Button */}
            {['super_admin', 'captador', 'investidor'].includes(currentUser?.role || '') && (
              <button
                onClick={() => setActiveTab('geral_analise')}
                style={{
                  background: activeTab === 'geral_analise' ? 'rgba(147,51,234,0.3)' : 'rgba(15,23,42,0.9)',
                  color: '#ffffff',
                  border: '1px solid rgba(147,51,234,0.35)',
                }}
                className="flex items-center gap-2 px-4 py-2 m-2 rounded-lg transition-opacity shadow-md font-medium text-sm whitespace-nowrap hover:opacity-80"
              >
                <ChartBarIcon className="w-5 h-5 flex-shrink-0" />
                <span>Análise Geral</span>
              </button>
            )}

            {/* Contacts Icon Button */}
            {['super_admin', 'captador', 'corretor'].includes(currentUser?.role || '') && (
              <button
                onClick={() => setShowContactsModal(true)}
                style={{ background: 'rgba(15,23,42,0.9)', color: '#ffffff', border: '1px solid rgba(52,211,153,0.35)' }}
                className="flex items-center justify-center w-10 h-10 m-2 rounded-lg transition-opacity shadow-md hover:opacity-80"
                title="Contatos & Networking"
              >
                <UsersIcon />
              </button>
            )}

            {/* Calendar Icon Button */}
            {['super_admin', 'captador', 'investidor'].includes(currentUser?.role || '') && (
              <button
                onClick={() => setShowAgendamentosModal(true)}
                style={{ background: 'rgba(15,23,42,0.9)', color: '#ffffff', border: '1px solid rgba(52,211,153,0.35)' }}
                className="flex items-center justify-center w-10 h-10 m-2 rounded-lg transition-opacity shadow-md hover:opacity-80"
                title="Agendamentos"
              >
                <CalendarDaysIcon />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-6">
        {activeTab === 'geral' && (
          <div className="space-y-6">
            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* Left Column */}
              <div className="lg:col-span-2 space-y-6">
                <DetailCard
                  title={`Destaques do ${lote.tipoAtivo === 'Terreno' ? 'Terreno' : 'Lote'}`}
                  onEdit={() => {
                    if (!editingHighlights) {
                      setHighlightsData({
                        metragem: lote.metragem,
                        unidadeArea: lote.unidadeArea || 'm²',
                        tipoDocumento: lote.tipoDocumento,
                        quadra: lote.quadra || '',
                        numero: lote.numero || '',
                        pdfComercial: lote.pdfComercial || undefined,
                        finalidade: lote.finalidade || ''
                      });
                    }
                    setEditingHighlights(!editingHighlights);
                  }}
                >
                  {!editingHighlights ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-2">
                      <HighlightItem
                        icon={<ArrowsPointingOutIcon />}
                        label={lote.tipoAtivo === 'Terreno' ? 'Tamanho' : 'Área'}
                        value={lote.metragem ? `${lote.metragem.toLocaleString('pt-BR')} ${lote.unidadeArea || 'm²'}` : 'Não informado'}
                      />
                      <HighlightItem
                        icon={<DocumentTextIcon />}
                        label="Registro"
                        value={
                          <span className="flex items-center gap-2">
                            <span>{lote.tipoDocumento || 'Não informado'}</span>
                            {lote.urlImagemMatricula && typeof lote.urlImagemMatricula === 'string' && (
                              <button
                                onClick={() => openPDF(lote.urlImagemMatricula as string, lote.tipoDocumento || 'Documento')}
                                className="inline-flex p-1 text-emerald-400 hover:text-white bg-emerald-500/10 hover:bg-emerald-500 rounded border border-emerald-500/20 transition-all"
                                title="Visualizar Documento"
                              >
                                <DocumentTextIcon className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </span>
                        }
                      />
                      <HighlightItem
                        icon={<BuildingOffice2Icon />}
                        label="Finalidade"
                        value={lote.finalidade}
                      />
                      {lote.quadra && (
                        <HighlightItem
                          icon={<MapPinIcon />}
                          accept="image/*,.pdf"
                          label="Quadra"
                          value={lote.quadra}
                        />
                      )}
                      {lote.numero && (
                        <HighlightItem
                          icon={<CheckBadgeIcon />}
                          label="Lote Nº"
                          value={lote.numero}
                        />
                      )}
                      <div className="flex items-center gap-3 py-2">
                        <div className="flex-shrink-0" style={{ color: '#34d399' }}>
                          <DocumentTextIcon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p style={{ color: '#ffffff' }} className="text-[10px] uppercase font-bold tracking-wider mb-1 leading-none">Apresentação</p>
                          {lote.pdfComercial && typeof lote.pdfComercial === 'string' ? (
                            <button
                              onClick={() => openPDF(lote.pdfComercial as string, 'Apresentação Comercial')}
                              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white-force px-2.5 py-1 rounded text-xs font-semibold transition-colors shadow-sm"
                            >
                              <span>Visualizar PDF</span>
                              <span className="material-symbols-outlined text-xs leading-none">visibility</span>
                            </button>
                          ) : (
                            <span style={{ color: 'rgba(255,255,255,0.3)' }} className="text-xs italic font-semibold">Indisponível</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-white-force mb-2">Unidade</label>
                          <select
                            value={highlightsData.unidadeArea}
                            onChange={(e) => setHighlightsData({ ...highlightsData, unidadeArea: e.target.value as 'm²' | 'ha' })}
                            className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          >
                            <option value="m²">m²</option>
                            <option value="ha">ha</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-white-force mb-2">
                            Metragem {highlightsData.unidadeArea === 'ha' ? '(hectares)' : '(m²)'}
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={highlightsData.metragem || ''}
                            onChange={(e) => setHighlightsData({ ...highlightsData, metragem: parseFloat(e.target.value) || 0 })}
                            className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                            placeholder={highlightsData.unidadeArea === 'ha' ? 'Ex: 107' : 'Ex: 1070000'}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-white-force mb-2">Tipo de Registro</label>
                        <select
                          value={highlightsData.tipoDocumento}
                          onChange={(e) => setHighlightsData({ ...highlightsData, tipoDocumento: e.target.value as any })}
                          className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                        >
                          <option value="Matrícula">Matrícula</option>
                          <option value="Contrato de Compra e Venda">Contrato de Compra e Venda</option>
                          <option value="Escritura">Escritura</option>
                          <option value="Promessa de Compra e Venda">Promessa de Compra e Venda</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-white-force mb-2">Finalidade</label>
                        <select
                          value={highlightsData.finalidade}
                          onChange={(e) => setHighlightsData({ ...highlightsData, finalidade: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                        >
                          <option value="">Selecione...</option>
                          {['Residência', 'Casa Litoral', 'Chalé', 'Chácara', 'Comercial', 'Industrial', 'Vertical', 'Multifamiliar', 'Resort', 'Condomínio Industrial'].map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-white-force mb-2">Quadra</label>
                          <input
                            type="text"
                            value={highlightsData.quadra}
                            onChange={(e) => setHighlightsData({ ...highlightsData, quadra: e.target.value })}
                            className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                            placeholder="Ex: A"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-white-force mb-2">Lote Nº</label>
                          <input
                            type="text"
                            value={highlightsData.numero}
                            onChange={(e) => setHighlightsData({ ...highlightsData, numero: e.target.value })}
                            className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                            placeholder="Ex: 15"
                          />
                        </div>
                      </div>
                      <div className="mt-4 border-t border-slate-700/50 pt-3">
                        <label className="block text-sm font-medium text-white-force mb-2">PDF Comercial / Apresentação</label>
                        <div className="flex items-center gap-3">
                          <label className="cursor-pointer bg-slate-600 hover:bg-slate-500 py-1.5 px-3 border border-slate-500 rounded text-xs font-semibold text-slate-200 transition-colors">
                            <span>{highlightsData.pdfComercial ? 'Alterar PDF' : 'Selecionar PDF'}</span>
                            <input
                              type="file"
                              accept=".pdf"
                              className="sr-only"
                              onChange={(e) => {
                                const files = e.target.files;
                                if (files && files.length > 0) {
                                  setHighlightsData({ ...highlightsData, pdfComercial: files[0] });
                                }
                              }}
                            />
                          </label>
                          {highlightsData.pdfComercial && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-white-force truncate max-w-[200px]">
                                {typeof highlightsData.pdfComercial === 'string' ? 'PDF Existente' : highlightsData.pdfComercial.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => setHighlightsData({ ...highlightsData, pdfComercial: undefined })}
                                className="text-white-force hover:text-red-300 text-xs font-semibold"
                              >
                                Remover
                              </button>
                            </div>
                          )}
                          {!highlightsData.pdfComercial && (
                            <span className="text-xs text-white-force-muted">Nenhum PDF selecionado</span>
                          )}
                        </div>
                      </div>
                      <div className="mt-4 border-t border-slate-700/50 pt-3">
                        <label className="block text-sm font-medium text-white-force mb-2">Arquivo do Registro (Matrícula / Contrato em PDF)</label>
                        <div className="flex items-center gap-3">
                          <label className="cursor-pointer bg-slate-600 hover:bg-slate-500 py-1.5 px-3 border border-slate-500 rounded text-xs font-semibold text-slate-200 transition-colors">
                            <span>{highlightsData.urlImagemMatricula ? 'Alterar PDF' : 'Selecionar PDF'}</span>
                            <input
                              type="file"
                              accept=".pdf"
                              className="sr-only"
                              onChange={(e) => {
                                const files = e.target.files;
                                if (files && files.length > 0) {
                                  setHighlightsData({ ...highlightsData, urlImagemMatricula: files[0] });
                                }
                              }}
                            />
                          </label>
                          {highlightsData.urlImagemMatricula && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-white-force truncate max-w-[200px]">
                                {typeof highlightsData.urlImagemMatricula === 'string' ? 'PDF Existente' : highlightsData.urlImagemMatricula.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => setHighlightsData({ ...highlightsData, urlImagemMatricula: undefined })}
                                className="text-white-force hover:text-red-300 text-xs font-semibold"
                              >
                                Remover
                              </button>
                            </div>
                          )}
                          {!highlightsData.urlImagemMatricula && (
                            <span className="text-xs text-white-force-muted">Nenhum PDF selecionado</span>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          onClick={() => {
                            setHighlightsData({
                              metragem: lote.metragem,
                              unidadeArea: lote.unidadeArea || 'm²',
                              tipoDocumento: lote.tipoDocumento,
                              quadra: lote.quadra || '',
                              numero: lote.numero || '',
                              pdfComercial: lote.pdfComercial || undefined,
                              urlImagemMatricula: lote.urlImagemMatricula || undefined,
                              finalidade: lote.finalidade || ''
                            });
                            setEditingHighlights(false);
                          }}
                          className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors text-sm"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={() => {
                            const updatedLote = {
                              ...lote,
                              metragem: highlightsData.metragem,
                              unidadeArea: highlightsData.unidadeArea,
                              tipoDocumento: highlightsData.tipoDocumento,
                              quadra: highlightsData.quadra,
                              numero: highlightsData.numero,
                              pdfComercial: highlightsData.pdfComercial,
                              urlImagemMatricula: highlightsData.urlImagemMatricula,
                              finalidade: highlightsData.finalidade
                            };

                            if (onUpdateLote) onUpdateLote(updatedLote);
                            setEditingHighlights(false);
                          }}
                          className="px-4 py-2 bg-emerald-600 text-white-force rounded-md hover:bg-emerald-700 transition-colors text-sm"
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  )}
                </DetailCard>




                {/* Valores e Condições */}
                <DetailCard
                  title="Valores e Condições"
                  onEdit={() => setEditingValues(!editingValues)}
                >
                  {!editingValues ? (
                    <div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {/* Valor à Vista */}
                        <div style={{ background: 'rgba(89,221,169,0.08)', borderColor: 'rgba(89,221,169,0.35)' }} className="p-3 rounded-xl border flex flex-col justify-between">
                          <span style={{ color: '#59dda9' }} className="text-[10px] font-bold uppercase tracking-wider">Valor à Vista</span>
                          <span style={{ color: '#59dda9' }} className="text-lg font-black mt-1">{formatCurrency(lote.valorAVista) || '—'}</span>
                        </div>

                        {/* Valor Parcelado */}
                        <div style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.1)' }} className="p-3 rounded-xl border flex flex-col justify-between">
                          <span style={{ color: 'rgba(255,255,255,0.5)' }} className="text-[10px] font-bold uppercase tracking-wider">Valor Parcelado</span>
                          <span style={{ color: '#f1f5f9' }} className="text-base font-extrabold mt-1">{(lote.valorParcelado || 0) > 0 ? formatCurrency(lote.valorParcelado) : '—'}</span>
                        </div>

                        {/* Entrada */}
                        <div style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.1)' }} className="p-3 rounded-xl border flex flex-col justify-between">
                          <span style={{ color: 'rgba(255,255,255,0.5)' }} className="text-[10px] font-bold uppercase tracking-wider">Entrada</span>
                          <span style={{ color: '#f1f5f9' }} className="text-base font-extrabold mt-1">{(lote.valorEntrada || 0) > 0 ? formatCurrency(lote.valorEntrada) : '—'}</span>
                        </div>

                        {/* Parcelas */}
                        <div style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.1)' }} className="p-3 rounded-xl border flex flex-col justify-between">
                          <span style={{ color: 'rgba(255,255,255,0.5)' }} className="text-[10px] font-bold uppercase tracking-wider">Parcelas</span>
                          <span style={{ color: '#f1f5f9' }} className="text-base font-extrabold mt-1">{parcelasValue || '—'}</span>
                        </div>

                        {/* Aceita Proposta */}
                        <div style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.1)' }} className="p-3 rounded-xl border flex flex-col justify-between">
                          <span style={{ color: 'rgba(255,255,255,0.5)' }} className="text-[10px] font-bold uppercase tracking-wider">Aceita Proposta</span>
                          <span style={{ color: '#f1f5f9' }} className="text-base font-extrabold mt-1">{lote.aceitaProposta ? 'Sim' : 'Não'}</span>
                        </div>

                        {/* Permuta */}
                        <div style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.1)' }} className="p-3 rounded-xl border flex flex-col justify-between relative group">
                          <span style={{ color: 'rgba(255,255,255,0.5)' }} className="text-[10px] font-bold uppercase tracking-wider">Permuta</span>
                          <span style={{ color: '#f1f5f9' }} className={`text-base font-extrabold mt-1 ${lote.tipoPermuta === 'Permuta Parcial' ? "cursor-help underline decoration-dotted decoration-slate-500 underline-offset-4" : ""}`}>
                            {lote.tipoPermuta || 'Nenhuma'}
                          </span>
                          {lote.tipoPermuta === 'Permuta Parcial' && lote.descricaoPermuta && (
                            <div className="absolute z-10 invisible group-hover:visible bg-slate-900 text-white text-xs rounded p-2 shadow-xl border border-slate-700 w-64 bottom-full left-0 mb-2">
                              <p className="font-semibold mb-1 text-white">Condições:</p>
                              <p>{lote.descricaoPermuta}</p>
                              <div className="absolute top-full left-4 -mt-1 border-4 border-transparent border-t-slate-900"></div>
                            </div>
                          )}
                        </div>
                      </div>

                      {lote.obsCondicoesPagamento && (
                        <div className="mt-3 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10 text-xs text-slate-300 flex items-start gap-2">
                          <span className="material-symbols-outlined text-[16px] text-[#59dda9] flex-shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                          <p>{lote.obsCondicoesPagamento}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Todos os campos em uma linha */}
                      <div className="grid grid-cols-6 gap-2 items-end">
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">Condição</label>
                          <select
                            value={valuesData.condicaoPagamento}
                            onChange={(e) => setValuesData({ ...valuesData, condicaoPagamento: e.target.value as any })}
                            className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          >
                            <option value="À Vista">À Vista</option>
                            <option value="Financiamento">Financiamento</option>
                            <option value="Parcelado com Proprietário">Parcelado</option>
                          </select>
                        </div>

                        {valuesData.condicaoPagamento === 'À Vista' && (
                          <div>
                            <label className="block text-xs font-medium text-white mb-1">Valor</label>
                            <input
                              type="text"
                              value={valuesData.valorAVista || ''}
                              onChange={(e) => setValuesData({ ...valuesData, valorAVista: parseFloat(e.target.value.replace(/[^\d]/g, '') || '0') })}
                              className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                              placeholder="6500000"
                            />
                          </div>
                        )}

                        {valuesData.condicaoPagamento === 'Financiamento' && (
                          <div>
                            <label className="block text-xs font-medium text-white mb-1">Valor</label>
                            <input
                              type="text"
                              value={valuesData.valorAVista || ''}
                              onChange={(e) => setValuesData({ ...valuesData, valorAVista: parseFloat(e.target.value.replace(/[^\d]/g, '') || '0') })}
                              className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                              placeholder="6500000"
                            />
                          </div>
                        )}

                        {valuesData.condicaoPagamento === 'Parcelado com Proprietário' && (
                          <>
                            <div>
                              <label className="block text-xs font-medium text-white mb-1">Valor Total</label>
                              <input
                                type="text"
                                value={valuesData.valorParcelado || ''}
                                onChange={(e) => setValuesData({ ...valuesData, valorParcelado: parseFloat(e.target.value.replace(/[^\d]/g, '') || '0') })}
                                className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                                placeholder="6500000"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-white mb-1">Entrada</label>
                              <input
                                type="text"
                                value={valuesData.valorEntrada || ''}
                                onChange={(e) => setValuesData({ ...valuesData, valorEntrada: parseFloat(e.target.value.replace(/[^\d]/g, '') || '0') })}
                                className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                                placeholder="500000"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-white mb-1">Parcelas</label>
                              <input
                                type="text"
                                value={valuesData.numeroParcelas || ''}
                                onChange={(e) => setValuesData({ ...valuesData, numeroParcelas: parseInt(e.target.value) || 0 })}
                                className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                                placeholder="12"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-white mb-1">Dia de Vencimento</label>
                              <input
                                type="number"
                                min="1"
                                max="31"
                                value={valuesData.diaVencimento || ''}
                                onChange={(e) => {
                                  const dia = parseInt(e.target.value) || undefined;
                                  let proximoVenc = valuesData.proximoVencimento;
                                  if (dia && dia >= 1 && dia <= 31) {
                                    const hoje = new Date();
                                    let proxData = new Date(hoje.getFullYear(), hoje.getMonth(), dia);
                                    if (proxData <= hoje) proxData = new Date(hoje.getFullYear(), hoje.getMonth() + 1, dia);
                                    proximoVenc = proxData.toISOString().split('T')[0];
                                  }
                                  setValuesData({ ...valuesData, diaVencimento: dia, proximoVencimento: proximoVenc });
                                }}
                                className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                                placeholder="Ex: 10"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-white mb-1">Próximo Vencimento</label>
                              <input
                                type="date"
                                value={valuesData.proximoVencimento || ''}
                                onChange={(e) => setValuesData({ ...valuesData, proximoVencimento: e.target.value })}
                                className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                              />
                            </div>
                          </>
                        )}

                        <div className="flex items-center gap-1">
                          <input
                            id="aceitaProposta"
                            type="checkbox"
                            checked={valuesData.aceitaProposta || false}
                            onChange={(e) => setValuesData({ ...valuesData, aceitaProposta: e.target.checked })}
                            className="h-3 w-3 text-emerald-600 bg-slate-700 border-slate-600 rounded focus:ring-emerald-500"
                          />
                          <label htmlFor="aceitaProposta" className="text-xs text-slate-200">
                            Proposta
                          </label>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-white mb-1">Permuta</label>
                          <select
                            value={valuesData.tipoPermuta}
                            onChange={(e) => setValuesData({ ...valuesData, tipoPermuta: e.target.value as any })}
                            className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          >
                            <option value="Nenhuma">Não</option>
                            <option value="Permuta 100%">100%</option>
                            <option value="Permuta Parcial">Parcial</option>
                          </select>
                        </div>

                        {valuesData.tipoPermuta === 'Permuta Parcial' && (
                          <div>
                            <label className="block text-xs font-medium text-white mb-1">Desc. Permuta</label>
                            <input
                              type="text"
                              value={valuesData.descricaoPermuta || ''}
                              onChange={(e) => setValuesData({ ...valuesData, descricaoPermuta: e.target.value })}
                              className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                              placeholder="Descrição..."
                            />
                          </div>
                        )}
                      </div>

                      {/* Observações em linha separada */}
                      <div>
                        <label className="block text-xs font-medium text-white mb-1">Observações</label>
                        <input
                          type="text"
                          value={valuesData.obsCondicoesPagamento || ''}
                          onChange={(e) => setValuesData({ ...valuesData, obsCondicoesPagamento: e.target.value })}
                          className="w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          placeholder="Observações de pagamento..."
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => {
                            setValuesData({
                              condicaoPagamento: lote.valorParcelado && lote.valorParcelado > 0 ? 'Parcelado com Proprietário' : 'À Vista',
                              valorAVista: lote.valorAVista,
                              valorParcelado: lote.valorParcelado,
                              valorEntrada: lote.valorEntrada,
                              numeroParcelas: lote.numeroParcelas,
                              valorParcela: lote.valorParcela,
                              diaVencimento: lote.diaVencimento,
                              proximoVencimento: lote.proximoVencimento,
                              obsCondicoesPagamento: lote.obsCondicoesPagamento,
                              aceitaProposta: lote.aceitaProposta,
                              tipoPermuta: lote.tipoPermuta || 'Nenhuma',
                              descricaoPermuta: lote.descricaoPermuta
                            });
                            setEditingValues(false);
                          }}
                          className="px-3 py-1 bg-slate-600 text-white rounded text-xs hover:bg-slate-500 transition-colors"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={() => {
                            // Cria um novo objeto para evitar mutação de props
                            const updatedLote = {
                              ...lote,
                              valorAVista: valuesData.valorAVista,
                              valorParcelado: valuesData.valorParcelado,
                              valorEntrada: valuesData.valorEntrada,
                              numeroParcelas: valuesData.numeroParcelas,
                              valorParcela: valuesData.valorParcela,
                              diaVencimento: valuesData.diaVencimento,
                              proximoVencimento: valuesData.proximoVencimento,
                              obsCondicoesPagamento: valuesData.obsCondicoesPagamento,
                              aceitaProposta: valuesData.aceitaProposta,
                              tipoPermuta: valuesData.tipoPermuta,
                              descricaoPermuta: valuesData.descricaoPermuta
                            };

                            if (onUpdateLote) onUpdateLote(updatedLote);
                            setEditingValues(false);
                          }}
                          className="px-3 py-1 bg-emerald-600 text-white-force rounded text-xs hover:bg-emerald-700 transition-colors"
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  )}
                </DetailCard>



                {/* Mídia movida para coluna direita com tabs */}
              </div >

              {/* Right Column */}
              < div className="lg:col-span-1 space-y-6" >

                {/* Mídia com Tabs */}
                <DetailCard title="Mídia">
                  {/* Tabs */}
                  <div className="flex gap-2 mb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    <button
                      onClick={() => setMediaTab('imagens')}
                      style={mediaTab === 'imagens' ? { color: '#ffffff', borderBottomColor: '#34d399' } : { color: '#ffffff', borderBottomColor: 'transparent' }}
                      className="px-4 py-2 text-sm font-medium transition-colors border-b-2"
                    >
                      Imagens
                    </button>
                    <button
                      onClick={() => setMediaTab('mapa')}
                      style={mediaTab === 'mapa' ? { color: '#ffffff', borderBottomColor: '#34d399' } : { color: '#ffffff', borderBottomColor: 'transparent' }}
                      className="px-4 py-2 text-sm font-medium transition-colors border-b-2"
                    >
                      Mapa
                    </button>
                    <button
                      onClick={() => setMediaTab('videos')}
                      style={mediaTab === 'videos' ? { color: '#ffffff', borderBottomColor: '#34d399' } : { color: '#ffffff', borderBottomColor: 'transparent' }}
                      className="px-4 py-2 text-sm font-medium transition-colors border-b-2"
                    >
                      Vídeos
                    </button>
                    <button
                      onClick={() => setMediaTab('planta')}
                      style={mediaTab === 'planta' ? { color: '#ffffff', borderBottomColor: '#34d399' } : { color: '#ffffff', borderBottomColor: 'transparent' }}
                      className="px-4 py-2 text-sm font-medium transition-colors border-b-2"
                    >
                      Planta Lote
                    </button>
                  </div>

                  {mediaTab === 'imagens' ? (
                    <div className="space-y-4">
                      {/* Toolbar: add button + upload input */}
                      <div className="flex items-center justify-between">
                        <span style={{ color: 'rgba(255,255,255,0.5)' }} className="text-xs">
                          {(lote.fotos || []).length} foto{(lote.fotos || []).length !== 1 ? 's' : ''}
                        </span>
                        {onUpdateLote && (
                          <>
                            <input
                              ref={photoInputRef}
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={e => handleAddPhotos(e.target.files)}
                            />
                            <button
                              onClick={() => photoInputRef.current?.click()}
                              disabled={isUploadingPhotos}
                              style={{ background: '#14532d', border: '1px solid #166534', color: '#bbf7d0' }}
                              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity disabled:opacity-50"
                            >
                              {isUploadingPhotos ? (
                                <span className="animate-spin w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full inline-block" />
                              ) : (
                                <PlusIcon className="w-3.5 h-3.5" />
                              )}
                              {isUploadingPhotos ? 'Enviando...' : 'Adicionar Fotos'}
                            </button>
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {lote.fotos && lote.fotos.length > 0 ? (
                          (lote.fotos || []).map((foto, i) => {
                            const isCover = typeof foto === 'string' && typeof lote.fotoLote === 'string'
                              ? foto === lote.fotoLote
                              : i === 0 && !lote.fotoLote;
                            return (
                            <div
                              key={i}
                              onClick={() => setSelectedImageIndex(i)}
                              className={`aspect-square rounded-lg border overflow-hidden transition-all cursor-pointer group relative ${
                                isCover
                                  ? 'border-emerald-500 ring-2 ring-emerald-500/40'
                                  : 'border-slate-600 hover:border-emerald-500/60'
                              }`}
                              style={{ background: 'rgba(255,255,255,0.05)' }}
                            >
                              <img
                                src={safeCreateObjectURL(foto)}
                                alt={`Foto ${i + 1}`}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                              />

                              {/* Badge: capa */}
                              {isCover && (
                                <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 bg-emerald-600 text-white-force text-xs font-bold rounded-full shadow-lg pointer-events-none">
                                  ⭐ Capa
                                </div>
                              )}

                              {/* Delete button — always visible top-right */}
                              {onUpdateLote && (
                                <button
                                  onClick={e => { e.stopPropagation(); handleDeletePhoto(i); }}
                                  className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-full bg-red-600 hover:bg-red-500 text-white-force shadow-lg z-10"
                                  title="Excluir foto"
                                >
                                  <TrashIcon className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Set cover overlay — hover, only for non-cover */}
                              {!isCover && onUpdateLote && (
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-3 px-2">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onUpdateLote({ ...lote, fotoLote: foto });
                                    }}
                                    className="w-full px-2 py-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white-force text-xs font-bold rounded-lg shadow-lg transition-all"
                                  >
                                    ⭐ Definir como Capa
                                  </button>
                                </div>
                              )}
                            </div>
                            );
                          })
                        ) : (
                          <div className="col-span-full py-12 text-center rounded-xl" style={{ border: '2px dashed rgba(255,255,255,0.15)' }}>
                            <div className="w-12 h-12 mx-auto mb-2" style={{ color: 'rgba(255,255,255,0.3)' }}><PhotoIcon className="w-full h-full" /></div>
                            <p style={{ color: 'rgba(255,255,255,0.5)' }} className="text-sm">Nenhuma foto cadastrada.</p>
                            {onUpdateLote && (
                              <button
                                onClick={() => photoInputRef.current?.click()}
                                style={{ color: '#34d399' }}
                                className="mt-3 hover:opacity-80 text-xs font-medium"
                              >
                                + Adicionar Fotos
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : mediaTab === 'mapa' ? (
                    <div className="space-y-4 animate-fade-in">
                      {/* Mapa */}
                      <div className="space-y-4">
                        {/* Mapa Editável */}
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="text-sm font-medium text-white">Localização</h4>
                          <div className="flex items-center gap-2">
                            {(lote.linkGoogleMaps || lote.linkKML) && (() => {
                               const _directUrl = getMapDirectUrl(lote.linkGoogleMaps || lote.linkKML || '');
                               if (!_directUrl) return null;
                               return (
                                 <button
                                   type="button"
                                   onClick={(e) => {
                                     e.preventDefault();
                                     e.stopPropagation();
                                     window.open(_directUrl, '_blank', 'noopener,noreferrer');
                                   }}
                                   className="flex items-center gap-1.5 text-xs text-sky-400 hover:text-white bg-sky-500/10 hover:bg-sky-500 px-2.5 py-1 rounded transition-colors"
                                   title="Abrir no Google Maps"
                                 >
                                   <MapPinIcon className="w-3.5 h-3.5" />
                                   <span>Ver Mapa</span>
                                 </button>
                               );
                             })()}
                            <button
                              onClick={() => setEditingMap(!editingMap)}
                              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                            >
                              <PencilIcon className="w-3 h-3" /> {editingMap ? 'Cancelar' : ((lote.linkGoogleMaps || lote.linkKML) ? 'Editar Link' : 'Adicionar Link')}
                            </button>
                          </div>
                        </div>

                        {editingMap ? (
                          <div className="bg-slate-700/50 p-4 rounded-lg border border-slate-600">
                            <label className="block text-xs font-medium text-white mb-2">
                              Link do Google Maps (Embed/Iframe) ou Link KML
                              <span className="block text-white font-normal mt-0.5">Cole o link "Incorporar um mapa" do Google Maps, ou um link direto do Maps/Earth.</span>
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={mapLink}
                                onChange={(e) => setMapLink(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveMap();
                                }}
                                placeholder='<iframe src="https://www.google.com/maps/embed?..." ...'
                                className="flex-1 bg-slate-800 text-white border border-slate-600 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                              <button
                                onClick={handleSaveMap}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white-force px-4 py-2 rounded text-sm font-medium transition-colors"
                              >
                                Salvar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {(() => {
                              const activeMapLink = lote.linkGoogleMaps || lote.linkKML || '';
                              
                              if (activeMapLink) {
                                const _directUrl = getMapDirectUrl(activeMapLink) || activeMapLink;
                                return (
                                  <div className="bg-slate-700/30 rounded-lg py-12 text-center border-2 border-slate-600/50 flex flex-col items-center justify-center">
                                    <button
                                      onClick={() => window.open(_directUrl, '_blank', 'noopener,noreferrer')}
                                      className="inline-flex flex-col items-center justify-center gap-3 group p-4 rounded-2xl hover:bg-slate-800/50 transition-all"
                                    >
                                      <div className="w-16 h-16 bg-sky-500/10 group-hover:bg-sky-500/20 text-sky-400 rounded-full flex items-center justify-center transition-all shadow-[0_0_15px_rgba(56,189,248,0.2)]">
                                        <MapPinIcon className="w-8 h-8" />
                                      </div>
                                      <span className="text-white font-medium group-hover:text-sky-300 transition-colors">Abrir no Google Maps ↗</span>
                                    </button>
                                  </div>
                                );
                              } else {
                                return (
                                  <div className="bg-slate-700/30 rounded-lg p-8 text-center border-2 border-dashed border-slate-600/50">
                                    <MapPinIcon className="w-12 h-12 mx-auto mb-3 text-white opacity-30" />
                                    <p className="text-white text-sm">Nenhum link de mapa cadastrado.</p>
                                    <button
                                      onClick={() => setEditingMap(true)}
                                      className="mt-4 text-emerald-400 hover:text-emerald-300 text-sm font-medium underline underline-offset-4"
                                    >
                                      Adicionar Link do Google Maps
                                    </button>
                                  </div>
                                );
                              }
                            })()}

                            <div className="border-t border-slate-700 pt-4 mt-2">
                              <p className="text-white text-xs font-medium mb-1">Endereço Cadastrado:</p>
                              <p className="text-white text-sm">{lote.endereco || `${lote.bairro}, ${lote.cidade} - ${lote.estado}`}</p>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ) : mediaTab === 'videos' ? (
                    <div className="space-y-4 animate-fade-in">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <span style={{ color: 'rgba(255,255,255,0.5)' }} className="text-xs">
                          {allVideosForSlide.length} vídeo{allVideosForSlide.length !== 1 ? 's' : ''}
                        </span>
                        {onUpdateLote && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => setIsAddingVideoLink(!isAddingVideoLink)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-slate-700 hover:bg-slate-600 border border-slate-600 transition-colors"
                            >
                              <LinkIcon className="w-3.5 h-3.5" /> Link YouTube
                            </button>

                            <input
                              ref={videoInputRef}
                              type="file"
                              accept="video/*"
                              multiple
                              className="hidden"
                              onChange={e => handleAddVideos(e.target.files)}
                            />
                            <button
                              onClick={() => videoInputRef.current?.click()}
                              disabled={isUploadingVideos}
                              style={{ background: '#14532d', border: '1px solid #166534', color: '#bbf7d0' }}
                              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity disabled:opacity-50"
                            >
                              {isUploadingVideos ? (
                                <span className="animate-spin w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full inline-block" />
                              ) : (
                                <PlusIcon className="w-3.5 h-3.5" />
                              )}
                              {isUploadingVideos ? 'Enviando...' : 'Adicionar Vídeos'}
                            </button>
                          </div>
                        )}
                      </div>

                      {isAddingVideoLink && (
                        <div className="bg-slate-700/50 p-4 rounded-lg border border-slate-600 animate-in fade-in slide-in-from-top-2">
                          <label className="block text-xs font-medium text-white mb-2">
                            Colar link do YouTube ou Externo
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={newVideoLink}
                              onChange={(e) => setNewVideoLink(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleAddVideoLink();
                              }}
                              placeholder="https://www.youtube.com/watch?v=..."
                              className="flex-1 bg-slate-800 text-white border border-slate-600 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
                            />
                            <button
                              onClick={handleAddVideoLink}
                              className="bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
                            >
                              Salvar
                            </button>
                          </div>
                        </div>
                      )}

                      {allVideosForSlide.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                          {allVideosForSlide.map((video, index) => {
                            const isUploadedFile = video.type === 'file';
                            const fileIndexOffset = (lote.videos || []).filter(v => v).length;
                            const fileIndex = index - fileIndexOffset;

                            return (
                              <div
                                key={index}
                                onClick={() => setSelectedVideoIndex(index)}
                                className="aspect-square rounded-lg border border-slate-600 hover:border-emerald-500/60 overflow-hidden transition-all cursor-pointer group relative bg-black flex items-center justify-center"
                              >
                                {video.type === 'youtube' ? (
                                  <div className="w-full h-full relative">
                                    <img 
                                      src={`https://img.youtube.com/vi/${video.url.split('v=')[1]?.split('&')[0] || video.url.split('youtu.be/')[1]?.split('?')[0]}/hqdefault.jpg`} 
                                      className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" 
                                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                      alt="YouTube Thumbnail"
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center">
                                      <div className="w-10 h-10 bg-red-600/80 rounded-full flex items-center justify-center text-white backdrop-blur-sm">
                                        <svg className="w-5 h-5 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                      </div>
                                    </div>
                                  </div>
                                ) : video.type === 'link' ? (
                                  <div className="flex flex-col items-center justify-center gap-2 p-4 text-center w-full h-full bg-slate-800">
                                    <LinkIcon className="w-8 h-8 text-sky-400" />
                                    <span className="text-[10px] font-medium text-slate-300 break-all line-clamp-2">{video.url}</span>
                                  </div>
                                ) : (
                                  <div className="w-full h-full relative">
                                    <video
                                      src={video.url}
                                      className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity"
                                      preload="metadata"
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                      <div className="w-10 h-10 bg-black/50 rounded-full flex items-center justify-center text-white backdrop-blur-sm">
                                        <svg className="w-5 h-5 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Delete button */}
                                {onUpdateLote && (
                                  <button
                                    onClick={e => {
                                      e.stopPropagation();
                                      if (isUploadedFile) {
                                        handleDeleteVideo(fileIndex);
                                      } else {
                                        handleDeleteVideoLink(video.url);
                                      }
                                    }}
                                    className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-full bg-red-600 hover:bg-red-500 text-white-force shadow-lg z-10"
                                    title="Excluir vídeo"
                                  >
                                    <TrashIcon className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="bg-slate-700/30 rounded-lg p-8 text-center border-2 border-dashed border-slate-600/50">
                          <svg className="w-12 h-12 mx-auto mb-3 text-white opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                          <p className="text-white text-sm">Nenhum vídeo cadastrado.</p>
                          {onUpdateLote && (
                            <button
                              onClick={() => videoInputRef.current?.click()}
                              style={{ color: '#34d399' }}
                              className="mt-3 hover:opacity-80 text-xs font-medium"
                            >
                              + Adicionar Vídeos
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ) : mediaTab === 'planta' ? (
                    <div className="space-y-4 animate-fade-in">
                      {onUpdateLote && (
                        <input
                          ref={plantaInputRef}
                          type="file"
                          accept="image/*,.pdf"
                          multiple
                          className="hidden"
                          onChange={e => handleUploadPlantaLote(e.target.files)}
                        />
                      )}
                      
                      {/* Toolbar: count and add button */}
                      <div className="flex items-center justify-between">
                        <span style={{ color: 'rgba(255,255,255,0.5)' }} className="text-xs">
                          {plantasLote.length} planta{plantasLote.length !== 1 ? 's' : ''}
                        </span>
                        {onUpdateLote && (
                          <button
                            onClick={() => plantaInputRef.current?.click()}
                            disabled={isUploadingPlanta}
                            style={{ background: '#10b981', color: '#ffffff' }}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity disabled:opacity-50"
                          >
                            {isUploadingPlanta ? (
                              <span className="animate-spin w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full inline-block" />
                            ) : (
                              <PlusIcon className="w-3.5 h-3.5" />
                            )}
                            {isUploadingPlanta ? 'Enviando...' : 'Adicionar Planta Lote'}
                          </button>
                        )}
                      </div>

                      {plantasLote.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                          {plantasLote.map((planta, i) => {
                            const isPdf = typeof planta === 'string' && (
                              planta.split('?')[0].toLowerCase().endsWith('.pdf') || 
                              planta.toLowerCase().includes('.pdf')
                            );
                            
                            return (
                              <div
                                key={i}
                                onClick={() => {
                                  setSelectedPlantaIndex(i);
                                }}
                                className="aspect-square rounded-lg border border-slate-600 hover:border-emerald-500/60 overflow-hidden transition-all cursor-pointer group relative flex flex-col items-center justify-center bg-slate-800/40"
                              >
                                {isPdf ? (
                                  <div className="flex flex-col items-center justify-center gap-1.5 p-2 text-center">
                                    <DocumentTextIcon className="w-8 h-8 text-emerald-400" />
                                    <span className="text-[10px] font-bold text-white uppercase tracking-wider">Ver PDF</span>
                                  </div>
                                ) : (
                                  <img
                                    src={planta as string}
                                    alt={`Planta Lote ${i + 1}`}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                  />
                                )}

                                {/* Delete button */}
                                {onUpdateLote && (
                                  <button
                                    onClick={e => {
                                      e.stopPropagation();
                                      handleDeletePlantaLote(i);
                                    }}
                                    className="absolute top-1.5 right-1.5 w-6 h-6 flex items-center justify-center rounded-full bg-red-600 hover:bg-red-500 text-white shadow-lg z-10"
                                    title="Excluir planta"
                                  >
                                    <TrashIcon className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="bg-slate-700/30 rounded-lg p-8 text-center border-2 border-dashed border-slate-600/50">
                          <PhotoIcon className="w-12 h-12 mx-auto mb-3 text-white" />
                          <p className="text-white text-sm">Nenhuma planta do lote cadastrada.</p>
                          {onUpdateLote && (
                            <div className="mt-4">
                              <button
                                onClick={() => plantaInputRef.current?.click()}
                                disabled={isUploadingPlanta}
                                style={{ background: '#10b981', color: '#ffffff' }}
                                className="px-4 py-2 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
                              >
                                {isUploadingPlanta ? 'Enviando...' : 'Adicionar Planta Lote'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : null}
                </DetailCard>


                <DetailCard title="Corretor">
                  <div className="flex items-center gap-4 text-sm">
                    {/* Foto + nome clicáveis → página do corretor */}
                    <button
                      onClick={() => lote.nomeCorretor && setView && setView({ type: 'detail-corretor', corretorNome: lote.nomeCorretor })}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left group/corretor hover:opacity-80 transition-opacity"
                    >
                      <div className="flex-shrink-0 h-12 w-12">
                        {lote.fotoCorretor ? (
                          <img
                            src={safeCreateObjectURL(lote.fotoCorretor)}
                            alt={`Foto de ${lote.nomeCorretor}`}
                            className="h-full w-full rounded-full object-cover shadow-sm transition-colors"
                            style={{ border: '1px solid rgba(255,255,255,0.2)' }}
                          />
                        ) : (
                          <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', color: '#f1f5f9' }} className="h-full w-full rounded-full flex items-center justify-center">
                            <UserCircleIcon className="w-7 h-7" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p style={{ color: '#ffffff' }} className="font-bold leading-tight group-hover/corretor:text-amber-400 transition-colors">{lote.nomeCorretor || 'Corretor não informado'}</p>
                        {lote.creci && (
                          <p style={{ color: '#ffffff' }} className="text-xs mt-0.5">CRECI: {lote.creci}</p>
                        )}
                      </div>
                    </button>

                    {/* Ícones de contato — light green */}
                    <div className="flex items-center gap-3 flex-shrink-0">
                      {lote.telefoneCorretor && (
                        <a href={`tel:${lote.telefoneCorretor}`} title={`Ligar: ${lote.telefoneCorretor}`} style={{ color: '#34d399' }} className="hover:text-white transition-colors">
                          <PhoneIcon className="w-4 h-4" />
                        </a>
                      )}
                      {lote.whatsappCorretor && (
                        <a href={`https://wa.me/${lote.whatsappCorretor.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" title="WhatsApp" style={{ color: '#34d399' }} className="hover:text-white transition-colors">
                          <WhatsAppIcon className="w-4 h-4" />
                        </a>
                      )}
                      {lote.emailCorretor && (
                        <a href={`mailto:${lote.emailCorretor}`} title={`E-mail: ${lote.emailCorretor}`} style={{ color: '#34d399' }} className="hover:text-white transition-colors">
                          <MailIcon className="w-4 h-4" />
                        </a>
                      )}
                      {lote.linkWhatsappCorretor && (
                        <a href={lote.linkWhatsappCorretor} target="_blank" rel="noopener noreferrer" title="Conversa Específica" style={{ color: '#34d399' }} className="hover:text-white transition-colors">
                          <ChatBubbleIcon className="w-4 h-4" />
                        </a>
                      )}
                      {lote.instagramCorretor && (
                        <a href={lote.instagramCorretor} target="_blank" rel="noopener noreferrer" title="Instagram" style={{ color: '#34d399' }} className="hover:text-purple-400 transition-colors">
                          <InstagramIcon className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </DetailCard>

              </div>

              {lote.status === 'Aquisição' && (
                <div className="lg:col-span-3">
                  <DetailCard title="💰 Controle de Financiamento">
                    {/* Tabs */}
                    <div className="flex mb-6 -mt-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                      <button
                        onClick={() => setFinanceTab('painel')}
                        style={financeTab === 'painel' ? { color: '#34d399', borderBottomColor: '#34d399' } : { color: 'rgba(255,255,255,0.9)', borderBottomColor: 'transparent' }}
                        className="px-5 py-2.5 text-sm font-bold transition-all border-b-2"
                      >
                        Painel Geral
                      </button>
                      <button
                        onClick={() => setFinanceTab('parcelas')}
                        style={financeTab === 'parcelas' ? { color: '#fbbf24', borderBottomColor: '#fbbf24' } : { color: 'rgba(255,255,255,0.9)', borderBottomColor: 'transparent' }}
                        className="px-5 py-2.5 text-sm font-bold transition-all border-b-2"
                      >
                        Parcelas a Vencer
                        {(() => {
                          const pendentes = (lote.financiamento || []).filter(r => r.showInVencer && r.status !== 'PAGO').length;
                          return pendentes > 0 ? <span className="ml-2 px-1.5 py-0.5 text-[10px] bg-amber-500 text-black rounded-full font-black">{pendentes}</span> : null;
                        })()}
                      </button>
                      <button
                        onClick={() => setFinanceTab('planejamento')}
                        style={financeTab === 'planejamento' ? { color: '#60a5fa', borderBottomColor: '#60a5fa' } : { color: 'rgba(255,255,255,0.9)', borderBottomColor: 'transparent' }}
                        className="px-5 py-2.5 text-sm font-bold transition-all border-b-2"
                      >
                        Planejamento do Financiamento
                      </button>
                    </div>

                    {/* Summary panel — always visible across all tabs */}
                    {(() => {
                      const _records = lote.financiamento || [];
                      const _pagos = _records.filter(r => r.status === 'PAGO');
                      const _totalPago = _pagos.reduce((s, r) => s + (r.valor || 0), 0);
                      // Parcela a Vencer: only records manually transferred (showInVencer) and not paid
                      const _vencer = _records.filter(r => r.showInVencer === true && r.status !== 'PAGO');
                      const _totalVencer = _vencer.reduce((s, r) => s + (r.valor || 0), 0);
                      // Último Pagamento: most recent PAGO by date
                      const _ultimoPago = [..._pagos].sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())[0];
                      // Próximo Pagamento: earliest non-PAGO record
                      const _pendentes = _records.filter(r => r.status !== 'PAGO');
                      const _proximo = [..._pendentes].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime())[0];
                      const _totalGeral = _records.reduce((s, r) => s + (r.valor || 0), 0);
                      const _pct = _totalGeral > 0 ? Math.round((_totalPago / _totalGeral) * 100) : 0;
                      return (
                        <div className="mb-6 space-y-3">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {/* Card 1: Total Pago */}
                            <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }} className="rounded-xl p-4">
                              <p style={{ color: '#ffffff' }} className="text-[11px] uppercase font-bold mb-1">Total Pago</p>
                              <p style={{ color: '#34d399' }} className="text-lg font-black">{formatCurrency(_totalPago)}</p>
                              <p style={{ color: 'rgba(255,255,255,0.35)' }} className="text-[10px] mt-1">{_pagos.length} parcela{_pagos.length !== 1 ? 's' : ''}</p>
                            </div>
                            {/* Card 2: Parcela a Vencer (showInVencer only) */}
                            <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }} className="rounded-xl p-4">
                              <p style={{ color: '#ffffff' }} className="text-[11px] uppercase font-bold mb-1">Parcela a Vencer</p>
                              <p style={{ color: '#fbbf24' }} className="text-lg font-black">{formatCurrency(_totalVencer)}</p>
                              <p style={{ color: 'rgba(255,255,255,0.35)' }} className="text-[10px] mt-1">{_vencer.length} parcela{_vencer.length !== 1 ? 's' : ''}</p>
                            </div>
                            {/* Card 3: Último Pagamento */}
                            <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }} className="rounded-xl p-4">
                              <p style={{ color: '#ffffff' }} className="text-[11px] uppercase font-bold mb-1">Último Pagamento</p>
                              {_ultimoPago ? (
                                <>
                                  <p style={{ color: '#34d399' }} className="text-base font-black">{formatCurrency(_ultimoPago.valor)}</p>
                                  <p style={{ color: 'rgba(255,255,255,0.35)' }} className="text-[10px] mt-1">{formatDate(_ultimoPago.data)} — {_ultimoPago.parcela}</p>
                                </>
                              ) : <p style={{ color: 'rgba(255,255,255,0.3)' }} className="text-base font-black">—</p>}
                            </div>
                            {/* Card 4: Próximo Pagamento */}
                            <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }} className="rounded-xl p-4">
                              <p style={{ color: '#ffffff' }} className="text-[11px] uppercase font-bold mb-1">Próximo Pagamento</p>
                              {_proximo ? (
                                <>
                                  <p style={{ color: '#f1f5f9' }} className="text-base font-black">{formatDate(_proximo.data) || '-'}</p>
                                  <p style={{ color: '#fbbf24' }} className="text-[10px] mt-1">{formatCurrency(_proximo.valor)} — {_proximo.parcela}</p>
                                </>
                              ) : <p style={{ color: 'rgba(255,255,255,0.3)' }} className="text-base font-black">—</p>}
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span style={{ color: '#ffffff' }}>Progresso de pagamento</span>
                              <span style={{ color: '#34d399' }} className="font-bold">{_pct}%</span>
                            </div>
                            <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.1)' }}>
                              <div className="h-full bg-emerald-400 rounded-full transition-all duration-700" style={{ width: `${_pct}%` }} />
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* TAB 1 — Painel Geral: só registros PAGOS */}
                    {financeTab === 'painel' && (() => {
                      const records = lote.financiamento || [];
                      const pagos = [...records.filter(r => r.status === 'PAGO')].sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
                      return (
                        <div className="space-y-5">
                          {/* Tabela somente PAGOS */}
                          {pagos.length > 0 ? (
                            <div className="overflow-x-auto rounded-xl shadow-xl" style={{ border: '1px solid rgba(255,255,255,0.08)', background: '#0a1628' }}>
                              <table className="w-full border-collapse finance-table">
                                <thead>
                                  <tr style={{ background: '#111c2e', borderBottom: '1px solid rgba(255,255,255,0.1)' }} className="text-xs uppercase font-bold">
                                    <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Tipo</th>
                                    <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Data</th>
                                    <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Parcela</th>
                                    <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Valor</th>
                                    <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Status</th>
                                    <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Boleto</th>
                                    <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Comprovante</th>
                                    <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Ações</th>
                                  </tr>
                                </thead>
                                <tbody style={{ background: '#0a1628' }}>
                                  {pagos.map(record => (
                                    <tr key={record.id} className="dark-table-row text-sm transition-colors" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: '#0a1628' }}
                                      onMouseEnter={e => (e.currentTarget.style.background = '#111c2e')}
                                      onMouseLeave={e => (e.currentTarget.style.background = '#0a1628')}>
                                      <td style={{ color: '#34d399', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border font-bold">{record.tipo}</td>
                                      <td style={{ color: '#f1f5f9', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border">{formatDate(record.data) || '-'}</td>
                                      <td style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border font-medium">{record.parcela}</td>
                                      <td style={{ color: '#f1f5f9', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border font-bold">{formatCurrency(record.valor)}</td>
                                      <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                        <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-500 text-white-force">PAGO</span>
                                      </td>
                                      <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                        {record.boleto && typeof record.boleto === 'string' ? <button onClick={() => openPDF(record.boleto as string, `Boleto – ${record.tipo} ${record.parcela || ''}`)} className="inline-flex p-1.5 text-emerald-400 hover:text-white bg-emerald-500/10 hover:bg-emerald-500 rounded border border-emerald-500/20 transition-all"><DocumentTextIcon className="w-4 h-4" /></button> : <span style={{ color: 'rgba(255,255,255,0.3)' }}>-</span>}
                                      </td>
                                      <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                        {record.comprovante && typeof record.comprovante === 'string' ? <button onClick={() => openPDF(record.comprovante as string, `Comprovante – ${record.tipo} ${record.parcela || ''}`)} className="inline-flex p-1.5 text-blue-400 hover:text-white bg-blue-500/10 hover:bg-blue-500 rounded border border-blue-500/20 transition-all"><DocumentTextIcon className="w-4 h-4" /></button> : <span style={{ color: 'rgba(255,255,255,0.3)' }}>-</span>}
                                      </td>
                                      <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                        <div className="flex items-center justify-center gap-1.5">
                                          <button onClick={() => { setEditingFinanceId(record.id); setFinanceForm(record); setFinanceTab('parcelas'); }} className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 rounded transition-colors" title="Editar"><PencilIcon className="w-3.5 h-3.5" /></button>
                                          <button onClick={() => handleDeleteFinance(record.id)} className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors" title="Excluir"><TrashIcon className="w-3.5 h-3.5" /></button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <div style={{ border: '1px dashed rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.4)' }} className="py-12 text-center rounded-xl">
                              <p className="text-3xl mb-2">💸</p>
                              <p className="text-sm">Nenhuma parcela paga ainda.</p>
                              <button onClick={() => setFinanceTab('parcelas')} className="mt-2 text-emerald-400 hover:text-emerald-300 text-xs underline">Ir para Parcelas a Vencer</button>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* TAB 2 — Parcelas a Vencer: cadastro + só A VENCER/ATRASADO, sem comprovante */}
                    {financeTab === 'parcelas' && (() => {
                      const pendentes = [...(lote.financiamento || [])].filter(r => r.showInVencer === true && r.status !== 'PAGO').sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());
                      return (
                        <div className="space-y-5">
                          <div className="flex justify-between items-center">
                            <p style={{ color: 'rgba(255,255,255,0.95)' }} className="text-sm">Cadastre os boletos — quando pagar, edite e mude para PAGO com o comprovante.</p>
                            {!isAddingFinance && !editingFinanceId && (
                              <button onClick={() => setIsAddingFinance(true)}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white-force px-4 py-2 rounded-lg transition-colors flex items-center gap-2 font-medium text-sm">
                                <PlusIcon className="w-4 h-4" /> Adicionar Parcela
                              </button>
                            )}
                          </div>

                          {(isAddingFinance || editingFinanceId) && (
                            <form onSubmit={handleSaveFinance} className="bg-slate-800 p-6 rounded-xl border border-slate-700 space-y-4">
                              <h4 className="text-lg font-semibold text-white border-b border-slate-700 pb-3 mb-4">{editingFinanceId ? 'Editar Registro' : 'Nova Parcela'}</h4>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Tipo</label>
                                  <select value={financeForm.tipo} onChange={e => setFinanceForm({ ...financeForm, tipo: e.target.value })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none">
                                    <option value="SINAL">SINAL</option>
                                    <option value="ENTRADA">ENTRADA</option>
                                    <option value="CORRETOR">CORRETOR</option>
                                    <option value="PARCELAS">PARCELAS</option>
                                    <option value="BALÃO">BALÃO</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Data de Vencimento</label>
                                  <input type="date" value={financeForm.data} onChange={e => setFinanceForm({ ...financeForm, data: e.target.value })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none" />
                                </div>
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Parcela / Ref.</label>
                                  <input type="text" value={financeForm.parcela} onChange={e => setFinanceForm({ ...financeForm, parcela: e.target.value })}
                                    placeholder="ex: 1/240" className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none" />
                                </div>
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Valor (R$)</label>
                                  <input type="number" value={financeForm.valor} onChange={e => setFinanceForm({ ...financeForm, valor: Number(e.target.value) })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none" />
                                </div>
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Status</label>
                                  <select value={financeForm.status} onChange={e => setFinanceForm({ ...financeForm, status: e.target.value as any })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none">
                                    <option value="A VENCER">A VENCER</option>
                                    <option value="ATRASADO">ATRASADO</option>
                                    <option value="PAGO">PAGO</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Upload Boleto</label>
                                  <input type="file" onChange={e => setFinanceForm({ ...financeForm, boleto: e.target.files?.[0] })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-2 focus:ring-emerald-500 outline-none file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-500" />
                                </div>
                                {/* Comprovante só aparece ao editar (quando for pagar) */}
                                {editingFinanceId && (
                                  <div>
                                    <label className="block text-xs uppercase font-bold text-white mb-1">Upload Comprovante</label>
                                    <input type="file" onChange={e => setFinanceForm({ ...financeForm, comprovante: e.target.files?.[0] })}
                                      className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-2 focus:ring-emerald-500 outline-none file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-500" />
                                  </div>
                                )}
                              </div>
                              <div className="flex justify-end gap-3 pt-2 border-t border-slate-700">
                                <button type="button" onClick={() => { setIsAddingFinance(false); setEditingFinanceId(null); setFinanceForm({ tipo: 'SINAL', data: '', parcela: '', valor: 0, status: 'A VENCER', boleto: undefined, comprovante: undefined }); }}
                                  className="px-4 py-2 text-sm text-white hover:text-white transition-colors">Cancelar</button>
                                <button type="submit" className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white-force rounded-lg font-semibold text-sm shadow-lg transition-colors">
                                  {editingFinanceId ? 'Salvar Pagamento' : 'Adicionar'}
                                </button>
                              </div>
                            </form>
                          )}

                          <div className="overflow-x-auto rounded-xl shadow-xl" style={{ border: '1px solid rgba(255,255,255,0.08)', background: '#0a1628' }}>
                            <table className="w-full border-collapse finance-table">
                              <thead>
                                <tr style={{ background: '#111c2e', borderBottom: '1px solid rgba(255,255,255,0.1)' }} className="text-xs uppercase font-bold">
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Tipo</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Vencimento</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Parcela</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Valor</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Status</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Boleto</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Ações</th>
                                </tr>
                              </thead>
                              <tbody style={{ background: '#0a1628' }}>
                                {pendentes.length > 0 ? pendentes.map(record => (
                                  <tr key={record.id} className="dark-table-row text-sm transition-colors" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: '#0a1628' }}
                                    onMouseEnter={e => (e.currentTarget.style.background = '#111c2e')}
                                    onMouseLeave={e => (e.currentTarget.style.background = '#0a1628')}>
                                    <td style={{ color: '#f1f5f9', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border font-bold">{record.tipo}</td>
                                    <td style={{ color: '#f1f5f9', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border whitespace-nowrap">
                                      {formatDate(record.data) || '-'}
                                      {record.data && (() => {
                                        const [y, m, d] = record.data.split('-').map(Number);
                                        const due = Date.UTC(y, m - 1, d);
                                        const todayUTC = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
                                        const diff = Math.ceil((due - todayUTC) / 86400000);
                                        if (diff < 0) return <span className="block text-[10px] text-red-400 font-bold mt-0.5 animate-pulse">ATRASADO</span>;
                                        if (diff <= 7) return <span className="block text-[10px] text-amber-400 font-bold mt-0.5">Vence em {diff}d</span>;
                                        return null;
                                      })()}
                                    </td>
                                    <td style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border font-medium">{record.parcela}</td>
                                    <td style={{ color: '#f1f5f9', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border font-bold">{formatCurrency(record.valor)}</td>
                                    <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                      <span className={`px-3 py-1 rounded-full text-xs font-black ${record.status === 'A VENCER' ? 'bg-amber-400 text-black' : 'bg-red-500 text-white'}`}>{record.status}</span>
                                    </td>
                                    <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                      {record.boleto && typeof record.boleto === 'string' ? <button onClick={() => openPDF(record.boleto as string, `Boleto – ${record.tipo} ${record.parcela || ''}`)} className="inline-flex p-1.5 text-emerald-400 hover:text-white bg-emerald-500/10 hover:bg-emerald-500 rounded border border-emerald-500/20 transition-all"><DocumentTextIcon className="w-4 h-4" /></button> : <span style={{ color: 'rgba(255,255,255,0.3)' }}>-</span>}
                                    </td>
                                    <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                      <div className="flex items-center justify-center gap-1.5">
                                        <button onClick={() => { setEditingFinanceId(record.id); setFinanceForm(record); }} className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 rounded transition-colors" title="Editar / Registrar Pagamento"><PencilIcon className="w-3.5 h-3.5" /></button>
                                        <button onClick={() => handleDeleteFinance(record.id)} className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors" title="Excluir"><TrashIcon className="w-3.5 h-3.5" /></button>
                                      </div>
                                    </td>
                                  </tr>
                                )) : (
                                  <tr><td colSpan={7} className="px-4 py-16 text-center text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
                                    <div className="flex flex-col items-center gap-2"><span className="text-4xl">✅</span><p>Nenhuma parcela pendente!</p></div>
                                  </td></tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}

                    {/* TAB 3 — Planejamento do Financiamento: all records (paid & unpaid), sorted chronologically */}
                    {financeTab === 'planejamento' && (() => {
                      const allRecords = [...(lote.financiamento || [])].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());
                      return (
                        <div className="space-y-5">
                          <div className="flex flex-col xl:flex-row gap-4 justify-between xl:items-center pb-4 border-b border-slate-700/60">
                            <p style={{ color: '#ffffff' }} className="text-sm font-semibold whitespace-nowrap">Cronograma de parcelas.</p>
                            
                            <div className="flex flex-wrap items-center gap-3">
                              {/* Carnê Inteiro Section */}
                              <div className="flex items-center gap-2 p-1.5 rounded-lg border" style={{ backgroundColor: '#1e293b', borderColor: 'rgba(255,255,255,0.1)' }}>
                                <span className="text-xs text-white-force font-bold px-1 whitespace-nowrap">Carnê Inteiro (PDF):</span>
                                {lote.carneFinanciamento ? (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openPDF(lote.carneFinanciamento as string, 'Carnê Inteiro')}
                                      className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white-force px-2.5 py-1 rounded text-xs font-semibold transition-colors shadow-sm"
                                    >
                                      <span className="material-symbols-outlined text-xs leading-none">visibility</span>
                                      <span>Visualizar Carnê</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleDeleteCarne}
                                      className="p-1.5 bg-red-600 hover:bg-red-500 text-white-force rounded transition-colors shadow-sm"
                                      title="Remover Carnê"
                                    >
                                      <TrashIcon className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <label 
                                    className="cursor-pointer text-white-force text-xs px-2.5 py-1 rounded font-semibold transition-colors flex items-center gap-1"
                                    style={{ backgroundColor: '#334155', border: '1px solid #475569' }}
                                  >
                                    {isUploadingCarne ? (
                                      <>
                                        <svg className="animate-spin h-3.5 w-3.5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        <span>Enviando...</span>
                                      </>
                                    ) : (
                                      <>
                                        <DocumentTextIcon className="w-3.5 h-3.5 text-emerald-400" />
                                        <span>Upload Carnê</span>
                                      </>
                                    )}
                                    <input
                                      type="file"
                                      accept=".pdf"
                                      className="sr-only"
                                      onChange={e => handleUploadCarne(e.target.files)}
                                      disabled={isUploadingCarne}
                                    />
                                  </label>
                                )}
                              </div>

                              {/* Condições para Construir Section */}
                              <div className="flex items-center gap-2 p-1.5 rounded-lg border" style={{ backgroundColor: '#1e293b', borderColor: 'rgba(255,255,255,0.1)', minWidth: '380px', maxWidth: '520px' }}>
                                <span className="text-xs text-white-force font-bold px-1 whitespace-nowrap">Condições para Construir:</span>
                                <input
                                  type="text"
                                  placeholder="Descreva as condições..."
                                  value={condicoesConstruirVal}
                                  onChange={e => setCondicoesConstruirVal(e.target.value)}
                                  style={{ color: '#ffffff', backgroundColor: '#334155', border: '1px solid #475569' }}
                                  className="flex-1 text-white-force rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                                <button
                                  type="button"
                                  onClick={handleSaveCondicoesConstruir}
                                  className="bg-emerald-600 hover:bg-emerald-500 text-white-force px-2.5 py-1 rounded text-xs font-semibold transition-colors shadow-sm"
                                >
                                  Salvar
                                </button>
                              </div>

                              {/* Adicionar Registro Button */}
                              {!isAddingFinance && !editingFinanceId && (
                                <button onClick={() => setIsAddingFinance(true)}
                                  className="bg-emerald-600 hover:bg-emerald-500 text-white-force px-3.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 font-medium text-xs whitespace-nowrap">
                                  <PlusIcon className="w-3.5 h-3.5" /> Adicionar Registro
                                </button>
                              )}
                            </div>
                          </div>

                          {(isAddingFinance || editingFinanceId) && (
                            <form onSubmit={handleSaveFinance} className="bg-slate-800 p-6 rounded-xl border border-slate-700 space-y-4">
                              <h4 className="text-lg font-semibold text-white border-b border-slate-700 pb-3 mb-4">{editingFinanceId ? 'Editar Registro' : 'Nova Parcela'}</h4>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Tipo</label>
                                  <select value={financeForm.tipo} onChange={e => setFinanceForm({ ...financeForm, tipo: e.target.value })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none">
                                    <option value="SINAL">SINAL</option>
                                    <option value="ENTRADA">ENTRADA</option>
                                    <option value="CORRETOR">CORRETOR</option>
                                    <option value="PARCELAS">PARCELAS</option>
                                    <option value="BALÃO">BALÃO</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Data de Vencimento</label>
                                  <input type="date" value={financeForm.data} onChange={e => setFinanceForm({ ...financeForm, data: e.target.value })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none" />
                                </div>
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Parcela / Ref.</label>
                                  <input type="text" value={financeForm.parcela} onChange={e => setFinanceForm({ ...financeForm, parcela: e.target.value })}
                                    placeholder="ex: 1/240" className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none" />
                                </div>
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Valor (R$)</label>
                                  <input type="number" value={financeForm.valor} onChange={e => setFinanceForm({ ...financeForm, valor: Number(e.target.value) })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none" />
                                </div>
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Status</label>
                                  <select value={financeForm.status} onChange={e => setFinanceForm({ ...financeForm, status: e.target.value as any })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none">
                                    <option value="A VENCER">A VENCER</option>
                                    <option value="ATRASADO">ATRASADO</option>
                                    <option value="PAGO">PAGO</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs uppercase font-bold text-white mb-1">Upload Boleto</label>
                                  <input type="file" onChange={e => setFinanceForm({ ...financeForm, boleto: e.target.files?.[0] })}
                                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-2 focus:ring-emerald-500 outline-none file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-500" />
                                </div>
                                {editingFinanceId && (
                                  <div>
                                    <label className="block text-xs uppercase font-bold text-white mb-1">Upload Comprovante</label>
                                    <input type="file" onChange={e => setFinanceForm({ ...financeForm, comprovante: e.target.files?.[0] })}
                                      className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-2 focus:ring-emerald-500 outline-none file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-500" />
                                  </div>
                                )}
                              </div>
                              <div className="flex justify-end gap-3 pt-2 border-t border-slate-700">
                                <button type="button" onClick={() => { setIsAddingFinance(false); setEditingFinanceId(null); setFinanceForm({ tipo: 'SINAL', data: '', parcela: '', valor: 0, status: 'A VENCER', boleto: undefined, comprovante: undefined }); }}
                                  className="px-4 py-2 text-sm text-white hover:text-white transition-colors">Cancelar</button>
                                <button type="submit" className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white-force rounded-lg font-semibold text-sm shadow-lg transition-colors">
                                  {editingFinanceId ? 'Salvar Alterações' : 'Adicionar'}
                                </button>
                              </div>
                            </form>
                          )}

                          <div className="overflow-x-auto rounded-xl shadow-xl" style={{ border: '1px solid rgba(255,255,255,0.08)', background: '#0a1628' }}>
                            <table className="w-full border-collapse finance-table">
                              <thead>
                                <tr style={{ background: '#111c2e', borderBottom: '1px solid rgba(255,255,255,0.1)' }} className="text-xs uppercase font-bold">
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Tipo</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Vencimento</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Parcela</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-left border">Valor</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Status</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Boleto</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Comprovante</th>
                                  <th style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 text-center border">Ações</th>
                                </tr>
                              </thead>
                              <tbody style={{ background: '#0a1628' }}>
                                {allRecords.length > 0 ? allRecords.map(record => (
                                  <tr key={record.id} className="dark-table-row text-sm transition-colors" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: '#0a1628' }}
                                    onMouseEnter={e => (e.currentTarget.style.background = '#111c2e')}
                                    onMouseLeave={e => (e.currentTarget.style.background = '#0a1628')}>
                                    <td style={{ color: record.status === 'PAGO' ? '#34d399' : '#f1f5f9', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border font-bold">{record.tipo}</td>
                                    <td style={{ color: '#f1f5f9', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border whitespace-nowrap">
                                      {formatDate(record.data) || '-'}
                                      {record.status !== 'PAGO' && record.data && (() => {
                                        const [y, m, d] = record.data.split('-').map(Number);
                                        const due = Date.UTC(y, m - 1, d);
                                        const todayUTC = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
                                        const diff = Math.ceil((due - todayUTC) / 86400000);
                                        if (diff < 0) return <span className="block text-[10px] text-red-400 font-bold mt-0.5 animate-pulse">ATRASADO</span>;
                                        if (diff <= 7) return <span className="block text-[10px] text-amber-400 font-bold mt-0.5">Vence em {diff}d</span>;
                                        return null;
                                      })()}
                                    </td>
                                    <td style={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border font-medium">{record.parcela}</td>
                                    <td style={{ color: '#f1f5f9', borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border font-bold">{formatCurrency(record.valor)}</td>
                                    <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                      <span className={`px-3 py-1 rounded-full text-xs font-black ${
                                        record.status === 'PAGO' ? 'bg-emerald-500 text-white-force' :
                                        record.status === 'A VENCER' ? 'bg-amber-400 text-black' :
                                        'bg-red-500 text-white'
                                      }`}>{record.status}</span>
                                    </td>
                                    <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                      {record.boleto && typeof record.boleto === 'string' ? <button onClick={() => openPDF(record.boleto as string, `Boleto – ${record.tipo} ${record.parcela || ''}`)} className="inline-flex p-1.5 text-emerald-400 hover:text-white bg-emerald-500/10 hover:bg-emerald-500 rounded border border-emerald-500/20 transition-all"><DocumentTextIcon className="w-4 h-4" /></button> : <span style={{ color: 'rgba(255,255,255,0.3)' }}>-</span>}
                                    </td>
                                    <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                      {record.comprovante && typeof record.comprovante === 'string' ? <button onClick={() => openPDF(record.comprovante as string, `Comprovante – ${record.tipo} ${record.parcela || ''}`)} className="inline-flex p-1.5 text-blue-400 hover:text-white bg-blue-500/10 hover:bg-blue-500 rounded border border-blue-500/20 transition-all"><DocumentTextIcon className="w-4 h-4" /></button> : <span style={{ color: 'rgba(255,255,255,0.3)' }}>-</span>}
                                    </td>
                                    <td style={{ borderColor: 'rgba(255,255,255,0.08)' }} className="px-4 py-3 border text-center">
                                      <div className="flex items-center justify-center gap-1.5">
                                        <button onClick={() => { setEditingFinanceId(record.id); setFinanceForm(record); }} className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 rounded transition-colors" title="Editar"><PencilIcon className="w-3.5 h-3.5" /></button>
                                        <button onClick={() => handleDeleteFinance(record.id)} className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors" title="Excluir"><TrashIcon className="w-3.5 h-3.5" /></button>
                                        {record.status !== 'PAGO' && (
                                          <button
                                            onClick={() => handleTransferToVencer(record.id)}
                                            className="p-1.5 hover:bg-sky-500 rounded transition-colors"
                                            style={{ color: record.showInVencer ? '#34d399' : '#ffffff' }}
                                            title={record.showInVencer ? 'Já em Parcelas a Vencer' : 'Transferir para Parcelas a Vencer'}
                                          >
                                            <span className="material-symbols-outlined" style={{ fontSize: '14px', lineHeight: 1, color: record.showInVencer ? '#34d399' : '#ffffff' }}>
                                              {record.showInVencer ? 'check_circle' : 'arrow_forward'}
                                            </span>
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                )) : (
                                  <tr><td colSpan={8} className="px-4 py-16 text-center text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
                                    <div className="flex flex-col items-center gap-2"><span className="text-4xl">🗓️</span><p>Nenhum registro planejado!</p></div>
                                  </td></tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}
                  </DetailCard>
                </div>
              )}
            </div>
          </div >
        )}


        {activeTab === 'propriedade' && (
          <div className="space-y-6">
            {/* Incorporadora / Proprietário */}
            <DetailCard title={lote.tipoProprietario === 'Particular' ? "Proprietário" : "Incorporadora"} onEdit={() => setEditingOwner(!editingOwner)}>
              {!editingOwner ? (
                <div className="text-sm">
                  {lote.tipoProprietario === 'Particular' ? (
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-3">
                        <p style={{ color: '#f1f5f9' }} className="font-bold whitespace-nowrap">{lote.nomeProprietario || 'Proprietário não informado'}</p>
                        <p style={{ color: 'rgba(255,255,255,0.5)', borderLeftColor: 'rgba(255,255,255,0.12)' }} className="text-xs border-l pl-3">{lote.cpfProprietario || 'CPF não informado'}</p>
                      </div>
                      <div style={{ borderLeftColor: 'rgba(255,255,255,0.12)' }} className="flex items-center gap-4 border-l pl-4">
                        {lote.telefoneProprietario && (
                          <a href={`tel:${lote.telefoneProprietario}`} title="Ligar" style={{ color: '#34d399' }} className="hover:text-white transition-colors">
                            <PhoneIcon className="w-4 h-4" />
                          </a>
                        )}
                        {lote.whatsappProprietario && (
                          <a href={`https://wa.me/${lote.whatsappProprietario.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" title="WhatsApp" style={{ color: '#34d399' }} className="hover:text-white transition-colors">
                            <WhatsAppIcon className="w-4 h-4" />
                          </a>
                        )}
                        {lote.emailProprietario && (
                          <a href={`mailto:${lote.emailProprietario}`} title="E-mail" style={{ color: '#34d399' }} className="hover:text-white transition-colors">
                            <MailIcon className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-4">
                      {/* Logo */}
                      {lote.logoIncorporadora && typeof lote.logoIncorporadora === 'string' && (
                        <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }} className="flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden">
                          <img src={lote.logoIncorporadora} alt="Logo" className="w-full h-full object-contain p-1" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-3">
                        {/* Nome + CNPJ + link para detalhe */}
                        <div className="flex flex-wrap items-center gap-3">
                          {setView ? (
                            <button
                              onClick={() => setView({ type: 'detail-incorporadora', incorporadoraNome: lote.nomeIncorporadora })}
                              className="font-bold text-emerald-400 hover:text-emerald-300 hover:underline transition-colors text-base"
                            >
                              {lote.nomeIncorporadora || 'Incorporadora não informada'}
                            </button>
                          ) : (
                            <p style={{ color: '#f1f5f9' }} className="font-bold text-base">{lote.nomeIncorporadora || 'Incorporadora não informada'}</p>
                          )}
                          {lote.cnpjIncorporadora && (
                            <span style={{ color: 'rgba(255,255,255,0.6)', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }} className="text-xs px-2 py-0.5 rounded">
                              CNPJ: {lote.cnpjIncorporadora}
                            </span>
                          )}
                        </div>

                        {/* Endereço */}
                        {lote.enderecoIncorporadora && (
                          <p style={{ color: 'rgba(255,255,255,0.6)' }} className="text-xs flex items-center gap-1.5">
                            <MapPinIcon className="w-3.5 h-3.5 flex-shrink-0" />
                            {lote.enderecoIncorporadora}
                          </p>
                        )}

                        {/* Contatos inline */}
                        <div className="flex flex-wrap items-center gap-3">
                          {lote.telefoneIncorporadora && (
                            <a href={`tel:${lote.telefoneIncorporadora}`} style={{ color: '#34d399' }} className="flex items-center gap-1.5 text-xs hover:text-white transition-colors">
                              <PhoneIcon className="w-3.5 h-3.5" />
                              {lote.telefoneIncorporadora}
                            </a>
                          )}
                          {lote.whatsappIncorporadora && (
                            <a href={`https://wa.me/${lote.whatsappIncorporadora.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" style={{ color: '#34d399' }} className="flex items-center gap-1.5 text-xs hover:text-white transition-colors">
                              <WhatsAppIcon className="w-3.5 h-3.5" />
                              {lote.whatsappIncorporadora}
                            </a>
                          )}
                          {lote.emailIncorporadora && (
                            <a href={`mailto:${lote.emailIncorporadora}`} style={{ color: '#34d399' }} className="flex items-center gap-1.5 text-xs hover:text-white transition-colors">
                              <MailIcon className="w-3.5 h-3.5" />
                              {lote.emailIncorporadora}
                            </a>
                          )}
                          {lote.siteIncorporadora && (
                            <a href={lote.siteIncorporadora} target="_blank" rel="noopener noreferrer" style={{ color: '#34d399' }} className="flex items-center gap-1.5 text-xs hover:text-white transition-colors">
                              <LinkIcon className="w-3.5 h-3.5" />
                              {lote.siteIncorporadora}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Tipo de Proprietário */}
                  <div>
                    <label className="block text-xs font-medium text-white mb-1">Tipo</label>
                    <select
                      value={ownerData.tipoProprietario}
                      onChange={(e) => setOwnerData({ ...ownerData, tipoProprietario: e.target.value as any })}
                      className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                    >
                      <option value="Particular">Particular</option>
                      <option value="Incorporadora">Incorporadora</option>
                    </select>
                  </div>

                  {ownerData.tipoProprietario === 'Particular' ? (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-white mb-1">Nome</label>
                        <input
                          type="text"
                          value={ownerData.nomeProprietario || ''}
                          onChange={(e) => setOwnerData({ ...ownerData, nomeProprietario: e.target.value })}
                          className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">CPF/CNPJ</label>
                          <input
                            type="text"
                            value={ownerData.cpfProprietario || ''}
                            onChange={(e) => setOwnerData({ ...ownerData, cpfProprietario: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">Telefone</label>
                          <input
                            type="text"
                            value={ownerData.telefoneProprietario || ''}
                            onChange={(e) => setOwnerData({ ...ownerData, telefoneProprietario: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">Email</label>
                          <input
                            type="text"
                            value={ownerData.emailProprietario || ''}
                            onChange={(e) => setOwnerData({ ...ownerData, emailProprietario: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">WhatsApp</label>
                          <input
                            type="text"
                            value={ownerData.whatsappProprietario || ''}
                            onChange={(e) => setOwnerData({ ...ownerData, whatsappProprietario: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Logo upload */}
                      <div>
                        <label className="block text-xs font-medium text-white mb-1">Logo da Incorporadora</label>
                        <input
                          ref={logoIncorporadoraRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setOwnerData({ ...ownerData, logoIncorporadora: URL.createObjectURL(file) });
                          }}
                        />
                        <div className="flex items-center gap-3">
                          <div
                            className="w-14 h-14 rounded-lg border border-slate-600 bg-slate-700 flex items-center justify-center cursor-pointer hover:border-emerald-500 transition-colors overflow-hidden flex-shrink-0"
                            onClick={() => logoIncorporadoraRef.current?.click()}
                          >
                            {ownerData.logoIncorporadora ? (
                              <img src={ownerData.logoIncorporadora} alt="Logo" className="w-full h-full object-contain p-1" />
                            ) : (
                              <PhotoIcon className="w-6 h-6 text-white" />
                            )}
                          </div>
                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => logoIncorporadoraRef.current?.click()}
                              className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors text-left"
                            >
                              {ownerData.logoIncorporadora ? 'Trocar logo' : 'Enviar logo'}
                            </button>
                            {ownerData.logoIncorporadora && (
                              <button
                                type="button"
                                onClick={() => setOwnerData({ ...ownerData, logoIncorporadora: undefined })}
                                className="text-xs text-red-400 hover:text-red-300 transition-colors text-left"
                              >
                                Remover
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-white mb-1">Nome Incorporadora</label>
                        <input
                          type="text"
                          value={ownerData.nomeIncorporadora || ''}
                          onChange={(e) => setOwnerData({ ...ownerData, nomeIncorporadora: e.target.value })}
                          className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">CNPJ</label>
                          <input
                            type="text"
                            value={ownerData.cnpjIncorporadora || ''}
                            onChange={(e) => setOwnerData({ ...ownerData, cnpjIncorporadora: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">Endereço</label>
                          <input
                            type="text"
                            value={ownerData.enderecoIncorporadora || ''}
                            onChange={(e) => setOwnerData({ ...ownerData, enderecoIncorporadora: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">Telefone</label>
                          <input
                            type="text"
                            value={ownerData.telefoneIncorporadora || ''}
                            onChange={(e) => setOwnerData({ ...ownerData, telefoneIncorporadora: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">WhatsApp</label>
                          <input
                            type="text"
                            value={ownerData.whatsappIncorporadora || ''}
                            onChange={(e) => setOwnerData({ ...ownerData, whatsappIncorporadora: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">Email</label>
                          <input
                            type="text"
                            value={ownerData.emailIncorporadora || ''}
                            onChange={(e) => setOwnerData({ ...ownerData, emailIncorporadora: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-white mb-1">Site</label>
                          <input
                            type="text"
                            value={ownerData.siteIncorporadora || ''}
                            onChange={(e) => setOwnerData({ ...ownerData, siteIncorporadora: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      onClick={() => {
                        setOwnerData({
                          tipoProprietario: lote.tipoProprietario || 'Particular',
                          nomeProprietario: lote.nomeProprietario,
                          cpfProprietario: lote.cpfProprietario,
                          telefoneProprietario: lote.telefoneProprietario,
                          emailProprietario: lote.emailProprietario,
                          whatsappProprietario: lote.whatsappProprietario,
                          nomeIncorporadora: lote.nomeIncorporadora,
                          cnpjIncorporadora: lote.cnpjIncorporadora,
                          enderecoIncorporadora: lote.enderecoIncorporadora,
                          siteIncorporadora: lote.siteIncorporadora,
                          emailIncorporadora: lote.emailIncorporadora,
                          whatsappIncorporadora: lote.whatsappIncorporadora,
                          telefoneIncorporadora: lote.telefoneIncorporadora,
                          logoIncorporadora: typeof lote.logoIncorporadora === 'string' ? lote.logoIncorporadora : undefined
                        });
                        setEditingOwner(false);
                      }}
                      className="px-3 py-1.5 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors text-sm"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={() => {
                        const updatedLote = {
                          ...lote,
                          tipoProprietario: ownerData.tipoProprietario,
                          nomeProprietario: ownerData.nomeProprietario,
                          cpfProprietario: ownerData.cpfProprietario,
                          telefoneProprietario: ownerData.telefoneProprietario,
                          emailProprietario: ownerData.emailProprietario,
                          whatsappProprietario: ownerData.whatsappProprietario,
                          nomeIncorporadora: ownerData.nomeIncorporadora,
                          cnpjIncorporadora: ownerData.cnpjIncorporadora,
                          enderecoIncorporadora: ownerData.enderecoIncorporadora,
                          siteIncorporadora: ownerData.siteIncorporadora,
                          emailIncorporadora: ownerData.emailIncorporadora,
                          whatsappIncorporadora: ownerData.whatsappIncorporadora,
                          telefoneIncorporadora: ownerData.telefoneIncorporadora,
                          logoIncorporadora: ownerData.logoIncorporadora
                        };

                        if (onUpdateLote) onUpdateLote(updatedLote);
                        setEditingOwner(false);
                      }}
                      className="px-3 py-1.5 bg-emerald-600 text-white-force rounded-md hover:bg-emerald-700 transition-colors text-sm"
                    >
                      Salvar
                    </button>
                  </div>
                </div>
              )}
            </DetailCard>

            {/* Empreendimento */}
            <DetailCard title="Empreendimento">
              <div className="flex gap-4">
                {lote.logoEmpreendimento && typeof lote.logoEmpreendimento === 'string' && (
                  <div className="flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <img src={lote.logoEmpreendimento} alt="Logo" className="w-full h-full object-contain p-1" />
                  </div>
                )}
                <div className="flex-1 min-w-0 space-y-3">
                  <p style={{ color: '#f1f5f9' }} className="font-bold text-base">{lote.nomeEmpreendimento || 'Empreendimento não informado'}</p>
                  {lote.enderecoEmpreendimento && (
                    <p style={{ color: 'rgba(255,255,255,0.55)' }} className="text-xs flex items-center gap-1.5">
                      <MapPinIcon className="w-3.5 h-3.5 flex-shrink-0 text-emerald-400" />
                      {lote.enderecoEmpreendimento}
                    </p>
                  )}
                  {lote.entornoEmpreendimento && (
                    <p style={{ color: 'rgba(255,255,255,0.55)' }} className="text-sm">{lote.entornoEmpreendimento}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3">
                    {lote.siteEmpreendimento && (
                      <a href={lote.siteEmpreendimento.startsWith('http') ? lote.siteEmpreendimento : `https://${lote.siteEmpreendimento}`} target="_blank" rel="noopener noreferrer"
                        style={{ color: 'rgba(255,255,255,0.6)' }} className="flex items-center gap-1.5 text-xs hover:text-emerald-400 transition-colors">
                        <LinkIcon className="w-3.5 h-3.5" />{lote.siteEmpreendimento}
                      </a>
                    )}
                    {lote.emailEmpreendimento && (
                      <a href={`mailto:${lote.emailEmpreendimento}`}
                        style={{ color: 'rgba(255,255,255,0.6)' }} className="flex items-center gap-1.5 text-xs hover:text-emerald-400 transition-colors">
                        <MailIcon className="w-3.5 h-3.5" />{lote.emailEmpreendimento}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </DetailCard>
          </div>
        )}

        {activeTab === 'documentacao' && (
          <div className="space-y-4">
            {!editingDoc && (
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowScoring(prev => !prev)}
                  className="flex items-center gap-2 px-4 py-2 btn-dark-solid rounded-lg transition-colors text-sm font-medium shadow-md"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>analytics</span>
                  Análise por Pontuação
                </button>
                <button 
                  onClick={() => setEditingDoc(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white-force rounded-lg hover:bg-emerald-500 transition-colors text-sm font-medium shadow-md"
                >
                  <PencilIcon className="w-4 h-4" /> Editar Documentação
                </button>
              </div>
            )}
            {/* Banner de importação automática do município */}
            {municipioDir && onUpdateLote && (
              <MunicipioAutoFill
                lote={lote}
                municipioDir={municipioDir}
                onApply={async (updates) => {
                  onUpdateLote({ ...lote, ...updates });
                  setAutoFillDismissed(true);
                }}
                onDismiss={() => setAutoFillDismissed(true)}
              />
            )}

            <DocumentacaoTab
              lote={lote}
              isEditing={editingDoc}
              onSave={(data, keepEditing) => {
                if (onUpdateLote) onUpdateLote({ ...lote, ...data });
                if (!keepEditing) setEditingDoc(false);
              }}
              onCancel={() => setEditingDoc(false)}
              onStartEdit={() => setEditingDoc(true)}
              municipiosDiretorio={municipiosDiretorio}
              showScoring={showScoring}
            />
          </div>
        )}
        {activeTab === 'juridica' && (
           <div className="space-y-4">
            {!editingJuridica && (
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowScoring(prev => !prev)}
                  className="flex items-center gap-2 px-4 py-2 btn-dark-solid rounded-lg transition-colors text-sm font-medium shadow-md"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>analytics</span>
                  Análise por Pontuação
                </button>
                <button 
                  onClick={() => setEditingJuridica(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white-force rounded-lg hover:bg-emerald-500 transition-colors text-sm font-medium shadow-md"
                >
                  <PencilIcon className="w-4 h-4" /> Editar Jurídico
                </button>
              </div>
            )}
            <DueDiligenceTab 
              lote={lote} 
              isEditing={editingJuridica}
              onSave={(data, keepEditing) => {
                if (onUpdateLote) onUpdateLote({ ...lote, ...data });
                if (!keepEditing) setEditingJuridica(false);
              }}
              onCancel={() => setEditingJuridica(false)}
              onStartEdit={() => setEditingJuridica(true)}
              showScoring={showScoring}
            />
          </div>
        )}
        {activeTab === 'engenharia' && (
          <div className="space-y-4">
            {!editingEngenharia && (
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowScoring(prev => !prev)}
                  className="flex items-center gap-2 px-4 py-2 btn-dark-solid rounded-lg transition-colors text-sm font-medium shadow-md"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>analytics</span>
                  Análise por Pontuação
                </button>
                <button 
                  onClick={() => setEditingEngenharia(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white-force rounded-lg hover:bg-emerald-500 transition-colors text-sm font-medium shadow-md"
                >
                  <PencilIcon className="w-4 h-4" /> Editar Engenharia
                </button>
              </div>
            )}
            <EngenhariaTab 
              lote={lote} 
              isEditing={editingEngenharia}
              onSave={(data, keepEditing) => {
                if (onUpdateLote) onUpdateLote({ ...lote, ...data });
                if (!keepEditing) setEditingEngenharia(false);
              }}
              onCancel={() => setEditingEngenharia(false)}
              onStartEdit={() => setEditingEngenharia(true)}
              showScoring={showScoring}
            />
          </div>
        )}
        {activeTab === 'arquitetura' && (
          <div className="space-y-4">
            {!editingArquitetura && (
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowScoring(prev => !prev)}
                  className="flex items-center gap-2 px-4 py-2 btn-dark-solid rounded-lg transition-colors text-sm font-medium shadow-md"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>analytics</span>
                  Análise por Pontuação
                </button>
                <button 
                  onClick={() => setEditingArquitetura(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white-force rounded-lg hover:bg-emerald-500 transition-colors text-sm font-medium shadow-md"
                >
                  <PencilIcon className="w-4 h-4" /> Editar Arquitetura
                </button>
              </div>
            )}
            <ArquiteturaTab 
              lote={lote} 
              isEditing={editingArquitetura}
              onSave={(data, keepEditing) => {
                if (onUpdateLote) onUpdateLote({ ...lote, ...data });
                if (!keepEditing) setEditingArquitetura(false);
              }}
              onCancel={() => setEditingArquitetura(false)}
              onStartEdit={() => setEditingArquitetura(true)}
              showScoring={showScoring}
            />
          </div>
        )}
        {activeTab === 'mercadologica' && (
          <div className="space-y-4">
            {!editingMercado && (
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowScoring(prev => !prev)}
                  className="flex items-center gap-2 px-4 py-2 btn-dark-solid rounded-lg transition-colors text-sm font-medium shadow-md"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>analytics</span>
                  Análise por Pontuação
                </button>
                <button 
                  onClick={() => setEditingMercado(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white-force rounded-lg hover:bg-emerald-500 transition-colors text-sm font-medium shadow-md"
                >
                  <PencilIcon className="w-4 h-4" /> Editar Mercado
                </button>
              </div>
            )}
            <MercadologicaTab 
              lote={lote} 
              isEditing={editingMercado}
              onSave={(data, keepEditing) => {
                if (onUpdateLote) onUpdateLote({ ...lote, ...data });
                if (!keepEditing) setEditingMercado(false);
              }}
              onCancel={() => setEditingMercado(false)}
              onStartEdit={() => setEditingMercado(true)}
              showScoring={showScoring}
            />
          </div>
        )}
        {activeTab === 'geral_analise' && (
          <div className="space-y-4">
            {!editingGeneral && (
              <div className="flex justify-end">
                <button 
                  onClick={() => setEditingGeneral(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-500 transition-colors text-sm font-medium shadow-md"
                >
                  <PencilIcon className="w-4 h-4" /> Editar Análise Geral
                </button>
              </div>
            )}
            <GeneralAnalysisTab 
              lote={lote} 
              isEditing={editingGeneral}
              onSave={(data, keepEditing) => {
                if (onUpdateLote) onUpdateLote({ ...lote, ...data });
                if (!keepEditing) setEditingGeneral(false);
              }}
              onCancel={() => setEditingGeneral(false)}
              onStartEdit={() => setEditingGeneral(true)}
            />
          </div>
        )}
      </div >

      {/* Contacts/Networking Modal */}
      {
        showContactsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={() => setShowContactsModal(false)}>
            <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-800 rounded-2xl shadow-2xl overflow-hidden border border-slate-700 m-4" onClick={(e) => e.stopPropagation()}>
              {/* Header with Scheduling Button */}
              <div className="flex items-center justify-between p-6 border-b border-slate-700 bg-slate-900/50">
                <div className="flex items-center gap-3">
                  <UsersIcon />
                  <div>
                    <h3 className="text-2xl font-bold text-white">Contatos & Networking</h3>
                    <p className="text-sm text-white">Gestão de contatos estratégicos do lote</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setShowContactsModal(false); setShowAgendamentosModal(true); }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white-force px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors"
                  >
                    <CalendarDaysIcon className="w-5 h-5" />
                    Agendar Reunião
                  </button>
                  <button onClick={() => setShowContactsModal(false)} className="text-white hover:text-white p-2">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              </div>

              <div className="p-6 overflow-y-auto max-h-[calc(90vh-100px)] space-y-8">

                {/* Empreendimento Contacts */}
                <NetworkingTable
                  title="Empreendimento"
                  contacts={lote.networking?.empreendimento || []}
                  onAdd={handleAddContact} onEdit={handleEditContact} onDelete={handleDeleteContact}
                />

                {/* Incorporadora Contacts */}
                <NetworkingTable
                  title="Incorporadora"
                  contacts={lote.networking?.incorporadora || []}
                  onAdd={handleAddContact} onEdit={handleEditContact} onDelete={handleDeleteContact}
                />

                {/* Corretores Contacts */}
                <NetworkingTable
                  title="Corretores"
                  contacts={lote.networking?.corretores || []}
                  onAdd={handleAddContact} onEdit={handleEditContact} onDelete={handleDeleteContact}
                />

                {/* Prefeitura / City Hall Section */}
                {lote.networking?.prefeitura && (
                  <div className="bg-slate-700/30 rounded-lg p-6 border border-slate-600">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <h4 className="text-white font-bold text-lg uppercase tracking-wider flex items-center gap-2">
                          <BuildingOffice2Icon className="w-5 h-5 text-white" />
                          Dados da Prefeitura
                        </h4>
                        <div className="flex items-center gap-2 mt-2 text-white">
                          <MapPinIcon className="w-4 h-4 text-emerald-400" />
                          <span>{lote.networking.prefeitura.endereco}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      {/* Mayor */}
                      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                        <h5 className="text-emerald-400 text-xs font-bold uppercase mb-3">Prefeito</h5>
                        <div className="space-y-2">
                          <p className="text-white font-semibold text-lg">{lote.networking.prefeitura.prefeito.nome}</p>
                          <div className="space-y-1 text-sm text-white">
                            <div className="flex items-center gap-2"><MailIcon className="w-4 h-4" /> {lote.networking.prefeitura.prefeito.email}</div>
                            <div className="flex items-center gap-2"><PhoneIcon className="w-4 h-4" /> {lote.networking.prefeitura.prefeito.telefone}</div>
                            <div className="flex items-center gap-2"><WhatsAppIcon className="w-4 h-4 text-green-500" /> {lote.networking.prefeitura.prefeito.whatsapp}</div>
                          </div>
                        </div>
                      </div>

                      {/* Sec Infra */}
                      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                        <h5 className="text-purple-400 text-xs font-bold uppercase mb-3">Sec. Infraestrutura</h5>
                        <div className="space-y-2">
                          <p className="text-white font-semibold text-lg">{lote.networking.prefeitura.secretarioInfra.nome}</p>
                          <div className="space-y-1 text-sm text-white">
                            <div className="flex items-center gap-2"><MailIcon className="w-4 h-4" /> {lote.networking.prefeitura.secretarioInfra.email}</div>
                            <div className="flex items-center gap-2"><PhoneIcon className="w-4 h-4" /> {lote.networking.prefeitura.secretarioInfra.telefone}</div>
                            <div className="flex items-center gap-2"><WhatsAppIcon className="w-4 h-4 text-green-500" /> {lote.networking.prefeitura.secretarioInfra.whatsapp}</div>
                          </div>
                        </div>
                      </div>

                      {/* Sec Enviroment */}
                      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                        <h5 className="text-green-400 text-xs font-bold uppercase mb-3">Sec. Meio Ambiente</h5>
                        <div className="space-y-2">
                          <p className="text-white font-semibold text-lg">{lote.networking.prefeitura.secretarioMeioAmbiente.nome}</p>
                          <div className="space-y-1 text-sm text-white">
                            <div className="flex items-center gap-2"><MailIcon className="w-4 h-4" /> {lote.networking.prefeitura.secretarioMeioAmbiente.email}</div>
                            <div className="flex items-center gap-2"><PhoneIcon className="w-4 h-4" /> {lote.networking.prefeitura.secretarioMeioAmbiente.telefone}</div>
                            <div className="flex items-center gap-2"><WhatsAppIcon className="w-4 h-4 text-green-500" /> {lote.networking.prefeitura.secretarioMeioAmbiente.whatsapp}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      }

      {/* Agendamentos Modal */}
      {
        showAgendamentosModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => setShowAgendamentosModal(false)}
          >
            <div
              className="relative w-full max-w-3xl max-h-[90vh] bg-slate-800 rounded-2xl shadow-2xl overflow-hidden border border-slate-700 m-4"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-slate-700 bg-slate-900/50">
                <div className="flex items-center gap-3">
                  <CalendarDaysIcon />
                  <h3 className="text-2xl font-bold text-white">Agendamentos</h3>
                </div>
                <button
                  onClick={() => setShowAgendamentosModal(false)}
                  className="text-white hover:text-white transition-colors p-2 hover:bg-slate-700 rounded-lg"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
                <div className="space-y-6">
                  {/* Form to add new meeting */}
                  <form onSubmit={handleAgendamentoSubmit} className="space-y-4 bg-slate-700/30 p-6 rounded-lg border border-slate-600">
                    <h4 className="font-semibold text-slate-200 text-lg">Adicionar Novo Agendamento</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-white mb-2">Data e Hora</label>
                        <input
                          type="datetime-local"
                          name="dataHora"
                          value={newAgendamento.dataHora}
                          onChange={handleAgendamentoChange}
                          required
                          className="w-full bg-slate-700 text-white border-slate-600 rounded-md text-sm p-3 focus:ring-emerald-500 focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-white mb-2">Assunto</label>
                        <input
                          type="text"
                          name="assunto"
                          placeholder="Assunto da Reunião"
                          value={newAgendamento.assunto}
                          onChange={handleAgendamentoChange}
                          required
                          className="w-full bg-slate-700 text-white border-slate-600 rounded-md text-sm p-3 placeholder-slate-400 focus:ring-emerald-500 focus:border-emerald-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-white mb-2">Participantes</label>
                      <input
                        type="text"
                        name="participantes"
                        placeholder="Nome dos participantes"
                        value={newAgendamento.participantes}
                        onChange={handleAgendamentoChange}
                        className="w-full bg-slate-700 text-white border-slate-600 rounded-md text-sm p-3 placeholder-slate-400 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-white mb-2">Notas Adicionais</label>
                      <textarea
                        name="notas"
                        placeholder="Observações sobre o agendamento"
                        value={newAgendamento.notas}
                        onChange={handleAgendamentoChange}
                        rows={3}
                        className="w-full bg-slate-700 text-white border-slate-600 rounded-md text-sm p-3 placeholder-slate-400 focus:ring-emerald-500 focus:border-emerald-500"
                      ></textarea>
                    </div>
                    <button type="submit" className="w-full bg-emerald-600 text-white px-6 py-3 text-sm font-semibold rounded-md hover:bg-emerald-700 transition">
                      Agendar Reunião
                    </button>
                  </form>

                  {/* List of existing meetings */}
                  <div>
                    <h4 className="font-semibold text-slate-200 text-lg mb-4">Agendamentos Existentes</h4>
                    <div className="space-y-3">
                      {sortedAgendamentos.length > 0 ? (sortedAgendamentos || []).map(ag => (
                        <div key={ag.id} className="bg-slate-700/50 p-4 rounded-lg flex justify-between items-start border border-slate-600 hover:border-slate-500 transition-colors">
                          <div className="flex-1">
                            <p className="font-semibold text-slate-100 text-base">{formatDateTime(ag.dataHora)} - {ag.assunto}</p>
                            <p className="text-sm text-white mt-1">Participantes: {ag.participantes || 'Não informado'}</p>
                            {ag.notas && <p className="text-sm text-white mt-2 italic">Nota: {ag.notas}</p>}
                          </div>
                          <button
                            onClick={() => onDeleteAgendamento(lote.id, ag.id)}
                            className="text-red-500 hover:text-red-400 p-2 hover:bg-red-500/10 rounded transition-colors"
                            title="Excluir agendamento"
                          >
                            <DeleteIcon />
                          </button>
                        </div>
                      )) : (
                        <div className="text-center py-12">
                          <CalendarDaysIcon />
                          <p className="text-white mt-4">Nenhum agendamento para este lote.</p>
                          <p className="text-white text-sm mt-2">Crie um novo agendamento usando o formulário acima.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      }
      {/* Video Lightbox/Gallery */}
      {selectedVideoIndex !== null && allVideosForSlide.length > 0 && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setSelectedVideoIndex(null)}>
          <button 
            onClick={() => setSelectedVideoIndex(null)}
            className="absolute top-6 right-6 p-3 text-white hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-all z-50"
          >
            <XMarkIcon className="w-8 h-8" />
          </button>
          
          <div className="relative w-full max-w-5xl px-4 flex items-center justify-center" onClick={e => e.stopPropagation()}>
            {/* Prev Button */}
            {allVideosForSlide.length > 1 && (
              <button 
                onClick={() => setSelectedVideoIndex(prev => (prev! === 0 ? allVideosForSlide.length - 1 : prev! - 1))}
                className="absolute left-4 md:-left-12 p-3 text-white/50 hover:text-white bg-black/50 hover:bg-black rounded-full transition-all backdrop-blur-sm z-50"
              >
                <ChevronLeftIcon className="w-8 h-8" />
              </button>
            )}

            <div className="w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-white/10 flex items-center justify-center relative">
              {allVideosForSlide[selectedVideoIndex].type === 'youtube' ? (
                <iframe
                  src={getYouTubeEmbedUrl(allVideosForSlide[selectedVideoIndex].url) || ''}
                  className="w-full h-full"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              ) : allVideosForSlide[selectedVideoIndex].type === 'link' ? (
                <div className="text-center p-8">
                  <LinkIcon className="w-16 h-16 text-sky-400 mx-auto mb-4" />
                  <p className="text-white mb-6">Este vídeo é um link externo.</p>
                  <a 
                    href={allVideosForSlide[selectedVideoIndex].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-medium transition-colors inline-flex items-center gap-2"
                  >
                    Abrir em nova aba <ArrowsPointingOutIcon className="w-4 h-4" />
                  </a>
                </div>
              ) : (
                <video
                  src={allVideosForSlide[selectedVideoIndex].url}
                  controls
                  autoPlay
                  className="w-full h-full max-h-[85vh]"
                />
              )}
            </div>

            {/* Next Button */}
            {allVideosForSlide.length > 1 && (
              <button 
                onClick={() => setSelectedVideoIndex(prev => (prev! === allVideosForSlide.length - 1 ? 0 : prev! + 1))}
                className="absolute right-4 md:-right-12 p-3 text-white/50 hover:text-white bg-black/50 hover:bg-black rounded-full transition-all backdrop-blur-sm z-50"
              >
                <ChevronRightIcon className="w-8 h-8" />
              </button>
            )}
          </div>
          
          <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2 px-4" onClick={e => e.stopPropagation()}>
            <div className="bg-black/50 backdrop-blur-md px-4 py-2 rounded-full flex gap-2 overflow-x-auto max-w-full">
              {allVideosForSlide.map((v, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedVideoIndex(idx)}
                  className={`w-12 h-12 flex-shrink-0 rounded-md overflow-hidden transition-all border-2 flex items-center justify-center bg-slate-800 ${
                    selectedVideoIndex === idx ? 'border-emerald-500 scale-110 opacity-100' : 'border-transparent opacity-50 hover:opacity-80'
                  }`}
                >
                  {v.type === 'youtube' ? (
                    <img 
                      src={`https://img.youtube.com/vi/${v.url.split('v=')[1]?.split('&')[0] || v.url.split('youtu.be/')[1]?.split('?')[0]}/hqdefault.jpg`} 
                      className="w-full h-full object-cover" 
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      alt="Thumb"
                    />
                  ) : v.type === 'link' ? (
                    <LinkIcon className="w-5 h-5 text-white" />
                  ) : (
                    <video src={v.url} className="w-full h-full object-cover" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox/Gallery */}
      {selectedImageIndex !== null && lote.fotos && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setSelectedImageIndex(null)}>
          <button 
            onClick={() => setSelectedImageIndex(null)}
            className="absolute top-6 right-6 p-3 text-white hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-all z-50"
          >
            <XMarkIcon className="w-8 h-8" />
          </button>

          {onUpdateLote && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm('Tem certeza que deseja excluir esta foto?')) {
                  const idxToDelete = selectedImageIndex;
                  if (lote.fotos!.length <= 1) {
                    setSelectedImageIndex(null);
                  } else {
                    setSelectedImageIndex((prev) => (prev! === lote.fotos!.length - 1 ? prev! - 1 : prev!));
                  }
                  handleDeletePhoto(idxToDelete);
                }
              }}
              className="absolute top-6 right-24 p-3 text-red-400 hover:text-red-300 bg-white/10 hover:bg-white/20 rounded-full transition-all z-50"
              title="Excluir foto"
            >
              <TrashIcon className="w-8 h-8" />
            </button>
          )}

          {lote.fotos.length > 1 && (
            <>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImageIndex((prev) => (prev! === 0 ? lote.fotos!.length - 1 : prev! - 1));
                }}
                className="absolute left-6 p-4 text-white hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-all z-50"
              >
                <ChevronLeftIcon className="w-10 h-10" />
              </button>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImageIndex((prev) => (prev! === lote.fotos!.length - 1 ? 0 : prev! + 1));
                }}
                className="absolute right-6 p-4 text-white hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-all z-50"
              >
                <ChevronRightIcon className="w-10 h-10" />
              </button>
            </>
          )}

          <div className="relative max-w-4xl max-h-[75vh] flex flex-col items-center gap-6" onClick={(e) => e.stopPropagation()}>
            <img
              src={safeCreateObjectURL(lote.fotos[selectedImageIndex])}
              alt="Preview"
              className="max-w-full max-h-[60vh] object-contain shadow-2xl rounded-xl border border-white/10 animate-in zoom-in-95 duration-300"
            />
            
            {/* Index indicator and thumbnails */}
            <div className="flex flex-col items-center gap-4">
              <span className="text-white font-medium tracking-widest text-sm uppercase">
                {selectedImageIndex + 1} / {lote.fotos.length}
              </span>
              
              <div className="flex gap-2 overflow-x-auto max-w-[80vw] pb-2 hide-scrollbar">
                {lote.fotos.map((foto, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative w-16 h-16 rounded-md overflow-hidden flex-shrink-0 transition-all ${
                      selectedImageIndex === idx 
                        ? 'ring-2 ring-emerald-500 scale-110 z-10' 
                        : 'opacity-40 hover:opacity-100'
                    }`}
                  >
                    <img src={safeCreateObjectURL(foto)} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Planta Lote Lightbox/Gallery */}
      {selectedPlantaIndex !== null && plantasLote.length > 0 && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setSelectedPlantaIndex(null)}>
          <button 
            onClick={() => setSelectedPlantaIndex(null)}
            className="absolute top-6 right-6 p-3 text-white hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-all z-50"
          >
            <XMarkIcon className="w-8 h-8" />
          </button>

          {onUpdateLote && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm('Tem certeza que deseja excluir esta planta?')) {
                  const idxToDelete = selectedPlantaIndex;
                  if (plantasLote.length <= 1) {
                    setSelectedPlantaIndex(null);
                  } else {
                    setSelectedPlantaIndex((prev) => (prev! === plantasLote.length - 1 ? prev! - 1 : prev!));
                  }
                  handleDeletePlantaLote(idxToDelete);
                }
              }}
              className="absolute top-6 right-24 p-3 text-red-400 hover:text-red-300 bg-white/10 hover:bg-white/20 rounded-full transition-all z-50"
              title="Excluir planta"
            >
              <TrashIcon className="w-8 h-8" />
            </button>
          )}

          {plantasLote.length > 1 && (
            <>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPlantaIndex((prev) => (prev! === 0 ? plantasLote.length - 1 : prev! - 1));
                }}
                className="absolute left-6 p-4 text-white hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-all z-50"
              >
                <ChevronLeftIcon className="w-10 h-10" />
              </button>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPlantaIndex((prev) => (prev! === plantasLote.length - 1 ? 0 : prev! + 1));
                }}
                className="absolute right-6 p-4 text-white hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-all z-50"
              >
                <ChevronRightIcon className="w-10 h-10" />
              </button>
            </>
          )}

          <div className="relative max-w-4xl max-h-[75vh] flex flex-col items-center gap-6" onClick={(e) => e.stopPropagation()}>
            {(() => {
              const currentPlanta = plantasLote[selectedPlantaIndex];
              const isPdf = typeof currentPlanta === 'string' && (
                currentPlanta.split('?')[0].toLowerCase().endsWith('.pdf') || 
                currentPlanta.toLowerCase().includes('.pdf')
              );

              if (isPdf) {
                return (
                  <div className="w-[75vw] h-[60vh] max-w-4xl rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shadow-2xl animate-in zoom-in-95 duration-300">
                    <iframe
                      src={currentPlanta as string}
                      title={`Planta PDF ${selectedPlantaIndex + 1}`}
                      className="w-full h-full border-0"
                    />
                  </div>
                );
              }

              return (
                <img
                  src={safeCreateObjectURL(currentPlanta)}
                  alt={`Planta ${selectedPlantaIndex + 1}`}
                  className="max-w-full max-h-[60vh] object-contain shadow-2xl rounded-xl border border-white/10 animate-in zoom-in-95 duration-300"
                />
              );
            })()}
            
            {/* Index indicator and thumbnails */}
            <div className="flex flex-col items-center gap-4">
              <span className="text-white font-medium tracking-widest text-sm uppercase">
                {selectedPlantaIndex + 1} / {plantasLote.length}
              </span>
              
              <div className="flex gap-2 overflow-x-auto max-w-[80vw] pb-2 hide-scrollbar">
                {plantasLote.map((planta, index) => {
                  const isPdf = typeof planta === 'string' && (
                    planta.split('?')[0].toLowerCase().endsWith('.pdf') || 
                    planta.toLowerCase().includes('.pdf')
                  );
                  return (
                    <button
                      key={index}
                      onClick={() => setSelectedPlantaIndex(index)}
                      className={`relative w-16 h-16 rounded-md overflow-hidden flex-shrink-0 transition-all flex items-center justify-center bg-slate-800 ${
                        index === selectedPlantaIndex 
                          ? 'ring-2 ring-emerald-500 scale-110 z-10' 
                          : 'opacity-40 hover:opacity-100'
                      }`}
                    >
                      {isPdf ? (
                        <DocumentTextIcon className="w-8 h-8 text-emerald-400" />
                      ) : (
                        <img src={safeCreateObjectURL(planta)} className="w-full h-full object-cover" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div >
  );
};

export default LotDetailView;