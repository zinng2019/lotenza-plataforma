import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  subscribeToLotes,
  saveLoteToFirebase,
  deleteLoteFromFirebase,
  getFirebaseUsers,
  saveUserToFirebase,
  deleteUserFromFirebase,
  uploadFile,
  loginWithGoogle,
  loginWithEmailAndPassword,
  logoutFromFirebase,
  onAuthChange,
  subscribeToCorretores,
  saveCorretorToFirebase,
  deleteCorretorFromFirebase,
  subscribeToProprietarios,
  saveProprietarioProfile,
  deleteProprietarioProfile,
  subscribeToMunicipiosDiretorio,
  saveMunicipioDiretorio,
  deleteMunicipioDiretorio
} from './services/firebaseService';
import { Lote, View, User, UserRole, Agendamento, CorretorProfile, ProprietarioProfile, MunicipioDir } from './types';
import { mockLotes } from './data/mockData';
import LotList from './components/LotList';
import LotForm from './components/LotForm';
import SimpleLotForm from './components/SimpleLotForm';
import LotDetailView from './components/LotDetailView';
import AddLotChoiceModal from './components/AddLotChoiceModal';
import IncorporadoraFinderModal from './components/IncorporadoraFinderModal';
import QuickLotForm from './components/QuickLotForm';
import { MemoryRouter, Routes, Route, Navigate } from 'react-router-dom';
import { isLoteCompleto } from './utils/validation';
import Login from './components/Login';
import DashboardLayout from './components/DashboardLayout';
import UserManagement from './components/UserManagement';
import AdminDashboard from './components/AdminDashboard';
import EmpreendimentoList from './components/EmpreendimentoList';
import IncorporadoraList from './components/IncorporadoraList';
import CorretorList from './components/CorretorList';
import TerrenoList from './components/TerrenoList';
import TerrenoPage from './components/TerrenoPage';
import ProprietarioList from './components/ProprietarioList';
import EmpreendimentoDetail from './components/EmpreendimentoDetail';
import IncorporadoraDetail from './components/IncorporadoraDetail';
import CorretorDetail from './components/CorretorDetail';
import ProprietarioDetail from './components/ProprietarioDetail';
import LegalDashboard from './components/LegalDashboard';
import EngineeringDashboard from './components/EngineeringDashboard';
import ArchitectureDashboard from './components/ArchitectureDashboard';
import MarketDashboard from './components/MarketDashboard';
import ArchivedDashboard from './components/ArchivedDashboard';
import AcquisitionDashboard from './components/AcquisitionDashboard';
import MapModal from './components/MapModal';
import ErrorBoundary from './components/ErrorBoundary';
import GeneralDashboard from './components/GeneralDashboard';
import PainelDashboard from './components/PainelDashboard';
import FinanciamentoDashboard from './components/FinanciamentoDashboard';
import { PDFViewerProvider } from './components/ui/PDFViewerModal';
import FinanceiroDashboard from './components/FinanceiroDashboard';
import LotesVencerDashboard from './components/LotesVencerDashboard';
import ContasPagarDashboard from './components/ContasPagarDashboard';
import HipotesesDashboard from './components/HipotesesDashboard';
import ProjecoesDashboard from './components/ProjecoesDashboard';
import ReferenciasDashboard from './components/ReferenciasDashboard';
import MunicipioDiretorioPage from './components/MunicipioDiretorioPage';
import NetworkingPage from './components/NetworkingPage';
import OverviewDashboard from './components/OverviewDashboard';




const App: React.FC = () => {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [corretorProfiles, setCorretorProfiles] = useState<CorretorProfile[]>([]);
  const [proprietarioProfiles, setProprietarioProfiles] = useState<ProprietarioProfile[]>([]);
  const [municipiosDiretorio, setMunicipiosDiretorio] = useState<MunicipioDir[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>({ type: 'list-lotes' });
  const [isChoiceModalOpen, setIsChoiceModalOpen] = useState(false);
  const [isIncorporadoraFinderOpen, setIsIncorporadoraFinderOpen] = useState(false);
  const [isFilterBarVisible, setIsFilterBarVisible] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // --- Authentication State ---
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('currentUser') !== null;
  });
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('currentUser');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // --- Theme ---
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
  }, []);

  // --- Sync with Firebase ---
  useEffect(() => {
    let unsubscribeLotes: (() => void) | null = null;
    let unsubscribeCorretores: (() => void) | null = null;
    let unsubscribeProprietarios: (() => void) | null = null;
    let unsubscribeMunicipios: (() => void) | null = null;

    const startAuthenticatedListeners = () => {
      if (!unsubscribeLotes) {
        unsubscribeLotes = subscribeToLotes((updatedLotes) => {
          setLotes(updatedLotes || []);
        });
      }
      if (!unsubscribeCorretores) {
        unsubscribeCorretores = subscribeToCorretores((data) => {
          setCorretorProfiles(data || []);
        });
      }
      if (!unsubscribeProprietarios) {
        unsubscribeProprietarios = subscribeToProprietarios((data) => {
          setProprietarioProfiles(data || []);
        });
      }
      if (!unsubscribeMunicipios) {
        unsubscribeMunicipios = subscribeToMunicipiosDiretorio((data) => {
          setMunicipiosDiretorio(data || []);
        });
      }
    };

    const stopAuthenticatedListeners = () => {
      if (unsubscribeLotes) {
        unsubscribeLotes();
        unsubscribeLotes = null;
      }
      if (unsubscribeCorretores) {
        unsubscribeCorretores();
        unsubscribeCorretores = null;
      }
      if (unsubscribeProprietarios) {
        unsubscribeProprietarios();
        unsubscribeProprietarios = null;
      }
      if (unsubscribeMunicipios) {
        unsubscribeMunicipios();
        unsubscribeMunicipios = null;
      }
    };

    // 1. Sync Users (Allowed publicly in rules to validate login)
    const fetchUsers = async () => {
      const fbUsers = await getFirebaseUsers();
      setUsers(fbUsers || []);
    };
    fetchUsers();

    // 2. Listen to Auth State
    const unsubscribeAuth = onAuthChange(async (firebaseUser) => {
      if (firebaseUser) {
        startAuthenticatedListeners();

        // Login via Google/Password: validation in Firestore
        const fbUsers = await getFirebaseUsers();
        const authEmail = firebaseUser.email?.trim().toLowerCase() || '';
        const byUid = (fbUsers || []).find(u => u.id === firebaseUser.uid);
        const byEmail = (fbUsers || []).find(u => u.email?.trim().toLowerCase() === authEmail);
        const existingUser = byUid || byEmail;

        if (existingUser) {
          setIsAuthenticated(true);
          setCurrentUser(existingUser);
          localStorage.setItem('currentUser', JSON.stringify(existingUser));
          setView(prev => prev.type === 'list-lotes' ? { type: 'painel' } : prev);
        } else {
          // Not found in Firestore — Access Denied
          await logoutFromFirebase();
          alert(`Acesso negado: O e-mail ${authEmail} não possui permissão de acesso à plataforma.`);
          setIsAuthenticated(false);
          setCurrentUser(null);
          localStorage.removeItem('currentUser');
          setView({ type: 'list-lotes' });
          stopAuthenticatedListeners();
        }
      } else {
        setIsAuthenticated(false);
        setCurrentUser(null);
        localStorage.removeItem('currentUser');
        stopAuthenticatedListeners();
      }
      setLoading(false);
    });

    return () => {
      stopAuthenticatedListeners();
      unsubscribeAuth();
    };
  }, []);

  const filteredLotes = useMemo(() => {
    if (!currentUser || !lotes) return [];
    const role = currentUser.role;
    const physicalLotes = lotes.filter(l => l.id !== 'geral');
    if (role === 'super_admin' || role === 'captador' || role === 'investidor') {
      return physicalLotes;
    }
    if (role === 'corretor') {
      return physicalLotes.filter(l => l.createdBy === currentUser.id);
    }
    if (['arquiteto', 'engenheiro', 'juridico'].includes(role)) {
      return physicalLotes.filter(l => l.assignedUserIds?.includes(currentUser.id));
    }
    return [];
  }, [lotes, currentUser]);

  // Handle Login/Logout
  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error("Google Login Error:", err);
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (username: string, password: string) => {
    const email = username.trim().toLowerCase();
    // Perform standard Email/Password sign in on Firebase Auth to get request.auth != null
    await loginWithEmailAndPassword(email, password);
  };

  const handleLogout = async () => {
    localStorage.removeItem('currentUser');
    setIsAuthenticated(false);
    setCurrentUser(null);
    setView({ type: 'list-lotes' });
    await logoutFromFirebase();
  };

  const handleSaveLote = async (loteToSave: Partial<Lote>, isEditing: boolean) => {
    const isCompleto = isLoteCompleto(loteToSave);
    let finalStatus = loteToSave.status;
    if (loteToSave.id === 'geral') {
      finalStatus = 'Aquisição';
    } else if (finalStatus !== 'Aquisição') {
      finalStatus = isCompleto ? 'analisado' : 'pendente';
    }
    
    const lotWithMetadata = { 
      ...loteToSave, 
      status: finalStatus,
      createdBy: loteToSave.createdBy || currentUser?.id
    };

    // Deep clean utility to remove undefined values recursively
    const deepClean = (obj: any): any => {
      if (Array.isArray(obj)) {
        return obj.map(v => (v && typeof v === 'object' && !(v instanceof File) && !(v instanceof Blob)) ? deepClean(v) : v)
                  .filter(v => v !== undefined);
      } else if (obj && typeof obj === 'object' && !(obj instanceof File) && !(obj instanceof Blob)) {
        return Object.fromEntries(
          Object.entries(obj)
            .map(([k, v]) => [k, (v && typeof v === 'object' && !(v instanceof File) && !(v instanceof Blob)) ? deepClean(v) : v])
            .filter(([_, v]) => v !== undefined)
        );
      }
      return obj;
    };

    const cleanLoteData = deepClean(lotWithMetadata);

    try {
      const loteToUpload: any = { ...cleanLoteData };

      // Helper function to handle multiple files
      const processFiles = async (files: (File | string)[], pathPrefix: string) => {
        const urls: string[] = [];
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          if (file instanceof File) {
            const url = await uploadFile(file, `${pathPrefix}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
            urls.push(url);
          } else if (typeof file === 'string') {
            urls.push(file);
          }
        }
        return urls;
      };

      // Handle single files
      const singleFileFields = [
        { key: 'logoEmpreendimento', path: 'empreendimentos/logos' },
        { key: 'fotoLote', path: 'lotes/fotos_principais' },
        { key: 'mapaLotes', path: 'lotes/mapas' },
        { key: 'mapaLote', path: 'lotes/mapas_unidade' },
        { key: 'urlImagemMatricula', path: 'lotes/matriculas' },
        { key: 'fotoCorretor', path: 'corretores' },
        { key: 'pdfComercial', path: 'lotes/pdfs' },
        { key: 'urlArquivoTopografia', path: 'lotes/topografia' },
        { key: 'logoIncorporadora', path: 'incorporadoras/logos' }
      ];

      for (const field of singleFileFields) {
        const fileObj = loteToUpload[field.key];
        if (fileObj instanceof File || fileObj instanceof Blob) {
          const fileName = (fileObj as any).name || `file_${Date.now()}`;
          loteToUpload[field.key] = await uploadFile(
            fileObj instanceof File ? fileObj : new File([fileObj], fileName),
            `${field.path}/${Date.now()}_${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`
          );
        }
      }

      // Handle array of files
      if (loteToUpload.maps && loteToUpload.maps.length > 0) {
        const processedMaps = [];
        for (const mapObj of loteToUpload.maps) {
          if (mapObj.image instanceof File) {
            const url = await uploadFile(mapObj.image, `empreendimentos/mapas/${Date.now()}_${mapObj.image.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
            processedMaps.push({ title: mapObj.title, image: url });
          } else {
            processedMaps.push(mapObj);
          }
        }
        loteToUpload.maps = processedMaps;
      }

      if (loteToUpload.fotos && loteToUpload.fotos.length > 0) {
        loteToUpload.fotos = await processFiles(loteToUpload.fotos, 'lotes/galeria');
      }

      if (loteToUpload.mapasLote && loteToUpload.mapasLote.length > 0) {
        loteToUpload.mapasLote = await processFiles(loteToUpload.mapasLote, 'lotes/plantas');
      }
      
      
      if (loteToUpload.videos && loteToUpload.videos.length > 0) {
        const processedVideos = [];
        for (const vid of loteToUpload.videos) {
          if (vid instanceof File) {
            const url = await uploadFile(vid, `lotes/videos/${Date.now()}_${vid.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
            processedVideos.push(url);
          } else if (typeof vid === 'string') {
            processedVideos.push(vid);
          }
        }
        loteToUpload.videos = processedVideos;
      }

      if (loteToUpload.videoFiles && loteToUpload.videoFiles.length > 0) {
        const uploadedVideos = await processFiles(loteToUpload.videoFiles, 'lotes/videos');
        loteToUpload.videos = [...(loteToUpload.videos || []), ...uploadedVideos];
        delete loteToUpload.videoFiles;
      }

      // Handle documents array
      if (loteToUpload.documentos && loteToUpload.documentos.length > 0) {
        const processedDocs = [];
        for (const doc of loteToUpload.documentos) {
          if (doc.arquivo instanceof File) {
            const url = await uploadFile(doc.arquivo, `lotes/documentos/${Date.now()}_${doc.arquivo.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
            processedDocs.push({
              nome: doc.nome,
              tipo: doc.tipo,
              tamanho: doc.tamanho,
              url: url // Saves URL instead of File
            });
          } else {
            processedDocs.push(doc);
          }
        }
        loteToUpload.documentos = processedDocs;
      }

      await saveLoteToFirebase(loteToUpload as Lote);

      // Propaga dados da incorporadora para todos os lotes do mesmo empreendimento
      if (loteToUpload.nomeIncorporadora && loteToUpload.nomeEmpreendimento) {
        const incorporadoraFields = {
          nomeIncorporadora: loteToUpload.nomeIncorporadora,
          cnpjIncorporadora: loteToUpload.cnpjIncorporadora,
          enderecoIncorporadora: loteToUpload.enderecoIncorporadora,
          emailIncorporadora: loteToUpload.emailIncorporadora,
          whatsappIncorporadora: loteToUpload.whatsappIncorporadora,
          telefoneIncorporadora: loteToUpload.telefoneIncorporadora,
          siteIncorporadora: loteToUpload.siteIncorporadora,
          logoIncorporadora: loteToUpload.logoIncorporadora,
        };
        const lotesDoEmpreendimento = (lotes || []).filter(
          l => l.nomeEmpreendimento === loteToUpload.nomeEmpreendimento && l.id !== loteToUpload.id
        );
        for (const l of lotesDoEmpreendimento) {
          await saveLoteToFirebase({ ...l, ...incorporadoraFields });
        }
      }

      setIsChoiceModalOpen(false);
      
      if (view.type === 'edit' || view.type === 'add' || view.type === 'add-quick') {
        if (isEditing) {
          // Se estiver editando, volta para a visualização apropriada
          if (loteToSave.id) {
            if (loteToSave.tipoAtivo === 'Terreno') {
              setView({ type: 'detail-terreno', loteId: loteToSave.id });
            } else {
              setView({ type: 'detail-lote', loteId: loteToSave.id });
            }
          } else {
            setView({ type: 'list-lotes' });
          }
        } else {
          if (finalStatus === 'Aquisição') {
            setView({ type: 'acquisition-dashboard' });
          } else if (loteToSave.tipoAtivo === 'Terreno') {
            setView({ type: 'list-terrenos' });
          } else {
            setView({ type: 'list-lotes' });
          }
        }
      }
    } catch (error) {
      console.error("Error saving lote:", error);
      alert("Houve um erro ao salvar os dados. Por favor, tente novamente.");
    }
  };

  const handleEditLote = (loteId: string) => {
    const loteToEdit = (lotes || []).find(l => l.id === loteId);
    if (loteToEdit) {
      setView({ type: 'edit', lote: loteToEdit, loteId });
    }
  };

  const handleViewDetails = (loteId: string) => {
    const item = (lotes || []).find(l => l.id === loteId);
    if (item?.tipoAtivo === 'Terreno') {
      setView({ type: 'detail-terreno', loteId });
    } else {
      setView({ type: 'detail-lote', loteId });
    }
  };

  const handleDeleteLote = async (loteId: string) => {
    if (window.confirm('Tem certeza que deseja excluir este item?')) {
      await deleteLoteFromFirebase(loteId);
    }
  };

  const handleAddNew = () => {
    const novoLote: Lote = {
      id: 'temp-' + new Date().getTime().toString(),
      tipoAtivo: 'Lote',
      tipoProprietario: 'Incorporadora',
      nomeEmpreendimento: '',
      bairro: '',
      cidade: '',
      estado: '',
      linkGoogleMaps: '',
      nomeIncorporadora: '',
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
      status: 'pendente'
    };
    setView({ type: 'edit', lote: novoLote, loteId: novoLote.id });
  };

  const handleAddNewTerreno = () => {
    const novoTerreno: Lote = {
      id: 'temp-' + new Date().getTime().toString(),
      tipoAtivo: 'Terreno',
      tipoProprietario: 'Particular',
      nomeEmpreendimento: '',
      bairro: '',
      cidade: '',
      estado: '',
      linkGoogleMaps: '',
      nomeIncorporadora: '',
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
      tipoDocumento: 'Contrato de Compra e Venda' as any,
      nomeCorretor: '',
      creci: '',
      telefoneCorretor: '',
      emailCorretor: '',
      status: 'pendente'
    };
    setView({ type: 'edit', lote: novoTerreno, loteId: novoTerreno.id });
  };

  const handleCancel = () => setView({ type: 'list-lotes' });
  const handleSelectManual = () => {
    setView({ type: 'add', initialData: { tipoAtivo: 'Lote' } });
    setIsChoiceModalOpen(false);
  };
  const handleSelectIncorporadora = () => {
    setIsChoiceModalOpen(false);
    setIsIncorporadoraFinderOpen(true);
  };
  const handleIncorporadoraSelected = (incorporadoraData: Partial<Lote>, empreendimentoNome: string) => {
    setView({ type: 'add-quick', incorporadoraData, empreendimentoNome });
    setIsIncorporadoraFinderOpen(false);
  };

  const handleSaveAgendamento = async (agendamento: Omit<Agendamento, 'id'>) => {
    const lote = (lotes || []).find(l => l.id === agendamento.loteId);
    if (lote) {
      const newAgendamento: Agendamento = { ...agendamento, id: new Date().getTime().toString() };
      const updatedAgendamentos = [...(lote.agendamentos || []), newAgendamento];
      await saveLoteToFirebase({ ...lote, agendamentos: updatedAgendamentos });
    }
  };

  const handleDeleteAgendamento = async (loteId: string, agendamentoId: string) => {
    const lote = (lotes || []).find(l => l.id === loteId);
    if (lote) {
      const updatedAgendamentos = (lote.agendamentos || []).filter(ag => ag.id !== agendamentoId);
      await saveLoteToFirebase({ ...lote, agendamentos: updatedAgendamentos });
    }
  };

  const handleUpdateEmpreendimento = async (oldName: string, newData: Partial<Lote>) => {
    const relatedLotes = (lotes || []).filter(l => l.nomeEmpreendimento === oldName);
    for (const lote of relatedLotes) {
      await saveLoteToFirebase({ ...lote, ...newData });
    }
    if (newData.nomeEmpreendimento && newData.nomeEmpreendimento !== oldName) {
      setView({ type: 'detail-empreendimento', empreendimentoNome: newData.nomeEmpreendimento });
    }
  };

  const handleUpdateCorretor = async (oldName: string, newData: Partial<Lote>) => {
    try {
      if (newData.fotoCorretor instanceof File) {
        const file = newData.fotoCorretor as File;
        const url = await uploadFile(file, `corretores/fotos/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
        newData.fotoCorretor = url;
      }

      const relatedLotes = (lotes || []).filter(l => l.nomeCorretor === oldName);
      for (const lote of relatedLotes) {
        await saveLoteToFirebase({ ...lote, ...newData });
      }
      
      const profile = corretorProfiles.find(p => p.nome === oldName);
      if (profile) {
        await handleSaveCorretorProfile({
          ...profile,
          nome: newData.nomeCorretor || profile.nome,
          creci: newData.creci !== undefined ? newData.creci : profile.creci,
          telefone: newData.telefoneCorretor !== undefined ? newData.telefoneCorretor : profile.telefone,
          email: newData.emailCorretor !== undefined ? newData.emailCorretor : profile.email,
          whatsapp: newData.whatsappCorretor !== undefined ? newData.whatsappCorretor : profile.whatsapp,
          instagram: newData.instagramCorretor !== undefined ? newData.instagramCorretor : profile.instagram,
          foto: (newData.fotoCorretor as string | File) !== undefined ? (newData.fotoCorretor as string | File) : profile.foto,
        });
      } else {
        await handleSaveCorretorProfile({
          id: 'temp-' + Date.now(),
          nome: newData.nomeCorretor || oldName,
          creci: newData.creci || '',
          telefone: newData.telefoneCorretor || '',
          email: newData.emailCorretor || '',
          whatsapp: newData.whatsappCorretor || '',
          instagram: newData.instagramCorretor || '',
          foto: newData.fotoCorretor as string | undefined,
        });
      }

      if (newData.nomeCorretor && newData.nomeCorretor !== oldName) {
        setView({ type: 'detail-corretor', corretorNome: newData.nomeCorretor });
      }
    } catch (err) {
      console.error("Erro ao atualizar corretor:", err);
      throw err;
    }
  };

  const handleUpdateIncorporadora = async (oldName: string, newData: Partial<Lote>) => {
    const relatedLotes = (lotes || []).filter(l => l.nomeIncorporadora === oldName);
    for (const lote of relatedLotes) {
      await saveLoteToFirebase({ ...lote, ...newData });
    }
    if (newData.nomeIncorporadora && newData.nomeIncorporadora !== oldName) {
      setView({ type: 'detail-incorporadora', incorporadoraNome: newData.nomeIncorporadora });
    }
  };

  const handleSaveCorretorProfile = async (corretor: CorretorProfile) => {
    // upload foto if File
    const toSave = { ...corretor };
    if (toSave.foto instanceof File) {
      toSave.foto = await uploadFile(toSave.foto, `corretores/fotos/${Date.now()}_${(corretor.foto as File).name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
    }
    const savedId = await saveCorretorToFirebase(toSave);
    return savedId;
  };

  const handleDeleteCorretorProfile = async (id: string) => {
    if (window.confirm('Excluir este corretor?')) {
      await deleteCorretorFromFirebase(id);
    }
  };

  const handleSaveMunicipioDiretorio = async (municipio: MunicipioDir) => {
    await saveMunicipioDiretorio(municipio);
  };

  const handleSaveProprietarioProfile = async (profile: ProprietarioProfile): Promise<string> => {
    let fotoUrl = profile.foto;
    if (profile.foto && profile.foto instanceof File) {
      const ext = profile.foto.name.split('.').pop();
      const path = `proprietarios/${profile.nome.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.${ext}`;
      fotoUrl = await uploadFile(profile.foto, path);
    }
    return await saveProprietarioProfile({ ...profile, foto: fotoUrl });
  };

  const handleDeleteProprietarioProfile = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este proprietário?')) {
      await deleteProprietarioProfile(id);
    }
  };

  const handleDeleteMunicipio = async (id: string) => {
    await deleteMunicipioDiretorio(id);
  };

  const handleTransferToAquisicao = async (id: string) => {
    const loteToUpdate = lotes.find(l => l.id === id);
    if (loteToUpdate) {
      await saveLoteToFirebase({ ...loteToUpdate, status: 'Aquisição' as const });
    }
  };

  const handleSaveUser = async (user: User) => {
    await saveUserToFirebase(user);
    const updatedUsers = await getFirebaseUsers();
    setUsers(updatedUsers || []);
  };

  const handleDeleteUser = async (id: string) => {
    if (window.confirm('Excluir este usuário?')) {
      await deleteUserFromFirebase(id);
      const updatedUsers = await getFirebaseUsers();
      setUsers(updatedUsers || []);
    }
  };

  const renderContent = () => {
    if (loading) return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-emerald-400">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500 mb-4"></div>
        <p className="font-bold">Sincronizando com a Nuvem...</p>
      </div>
    );

    switch (view.type) {
      case 'add':
        return <LotForm onSave={(lote) => handleSaveLote(lote, false)} onCancel={handleCancel} existingLote={view.initialData} corretores={corretorProfiles} lotes={filteredLotes} />;
      case 'add-quick':
        return <QuickLotForm
          incorporadoraData={view.incorporadoraData}
          empreendimentoNome={view.empreendimentoNome}
          lotes={filteredLotes}
          onSave={(lote) => handleSaveLote(lote, false)}
          onCancel={handleCancel}
        />;
      case 'edit':
        const isNewLote = view.lote?.id?.startsWith('temp-');
        const isTerreno = view.lote?.tipoAtivo === 'Terreno';
        if (isNewLote && !isTerreno) {
          return <SimpleLotForm onSave={handleSaveLote} onCancel={handleCancel} existingLote={view.lote} />;
        } else {
          return <LotForm onSave={handleSaveLote} onCancel={handleCancel} existingLote={view.lote} corretores={corretorProfiles} lotes={filteredLotes} />;
        }
      case 'detail-lote':
        const loteToShow = (lotes || []).find(l => l.id === view.loteId);
        if (loteToShow) {
          return <LotDetailView
            lote={loteToShow}
            currentUser={currentUser}
            onBack={() => setView({ type: 'list-lotes' })}
            onEdit={handleEditLote}
            onSaveAgendamento={handleSaveAgendamento}
            onDeleteAgendamento={handleDeleteAgendamento}
            setView={setView}
            onUpdateLote={(updatedLote) => handleSaveLote(updatedLote, true)}
            municipiosDiretorio={municipiosDiretorio}
          />;
        }
        return <div className="text-center py-20 text-slate-400">Lote não encontrado</div>;
      case 'detail-terreno':
        const terrenoToShow = (lotes || []).find(l => l.id === view.loteId);
        if (terrenoToShow) {
          return <LotDetailView
            lote={terrenoToShow}
            currentUser={currentUser}
            onBack={() => setView({ type: 'list-terrenos' })}
            onEdit={handleEditLote}
            onSaveAgendamento={handleSaveAgendamento}
            onDeleteAgendamento={handleDeleteAgendamento}
            setView={setView}
            onUpdateLote={(updatedLote) => handleSaveLote(updatedLote, true)}
            municipiosDiretorio={municipiosDiretorio}
          />;
        }
        return <div className="text-center py-20 text-slate-400">Terreno não encontrado</div>;
      case 'admin-dashboard':
        return <AdminDashboard
          onBack={() => setView({ type: 'list-lotes' })}
          users={users || []}
          setUsers={setUsers as any}
          onSaveUser={handleSaveUser}
          onDeleteUser={handleDeleteUser}
          currentUser={currentUser?.username || ''}
          municipiosDiretorio={municipiosDiretorio}
          onSaveMunicipio={handleSaveMunicipioDiretorio}
          onDeleteMunicipio={handleDeleteMunicipio}
        />;
      case 'user-management':
        return <UserManagement 
          onClose={() => setView({ type: 'list-lotes' })} 
          currentUser={currentUser?.username || ''} 
          users={users || []} 
          setUsers={setUsers as any}
          onSaveUser={handleSaveUser}
          onDeleteUser={handleDeleteUser}
        />;
      case 'overview-dashboard':
        return <OverviewDashboard lotes={filteredLotes} setView={setView} onViewDetails={handleViewDetails} />;
      case 'archived-dashboard':
        return <ArchivedDashboard lotes={filteredLotes} onBack={() => setView({ type: 'list-lotes' })} onViewDetails={handleViewDetails} onUpdateLote={(lote) => handleSaveLote(lote as any, true)} />;
      case 'acquisition-dashboard':
        return <AcquisitionDashboard lotes={filteredLotes} onBack={() => setView({ type: 'list-lotes' })} onViewDetails={handleViewDetails} />;
      case 'financeiro-dashboard':
        const financeiroLotes = lotes.filter(l => {
          if (l.id === 'geral') return true;
          const role = currentUser?.role;
          if (role === 'super_admin' || role === 'captador' || role === 'investidor') return true;
          if (role === 'corretor') return l.createdBy === currentUser?.id;
          if (['arquiteto', 'engenheiro', 'juridico'].includes(role || '')) return l.assignedUserIds?.includes(currentUser?.id || '');
          return false;
        });
        return <FinanceiroDashboard lotes={financeiroLotes} setView={setView} onViewDetails={handleViewDetails} initialQuickFilter={view.initialQuickFilter} onUpdateLote={(lote) => handleSaveLote(lote as any, true)} />;
      case 'lotes-vencer-dashboard':
        return <LotesVencerDashboard lotes={filteredLotes} setView={setView} onViewDetails={handleViewDetails} />;
      case 'contas-pagar-dashboard':
        return <ContasPagarDashboard setView={setView} />;
      case 'hipoteses-dashboard':
        return <HipotesesDashboard lotes={filteredLotes} setView={setView} onViewDetails={handleViewDetails} />;
      case 'projecoes-dashboard':
        return <ProjecoesDashboard lotes={filteredLotes} setView={setView} />;
      case 'referencias-dashboard':
        return <ReferenciasDashboard setView={setView} />;
      case 'municipios-diretorio':
        return <MunicipioDiretorioPage
          municipios={municipiosDiretorio}
          lotes={filteredLotes}
          onSave={handleSaveMunicipioDiretorio}
          onDelete={handleDeleteMunicipio}
          setView={setView}
        />;
      case 'detail-municipio':
        return <MunicipioDiretorioPage
          municipios={municipiosDiretorio}
          lotes={filteredLotes}
          onSave={handleSaveMunicipioDiretorio}
          onDelete={handleDeleteMunicipio}
          setView={setView}
          detailMunicipioId={view.municipioId}
        />;
      case 'networking-global':
        return <NetworkingPage municipios={municipiosDiretorio} lotes={lotes} setView={setView} />;
      case 'financiamento-investidor':
        return <FinanciamentoDashboard lotes={filteredLotes} onViewDetails={handleViewDetails} />;
      case 'list-lotes':
        return <LotList lotes={filteredLotes} onAddNew={() => setIsChoiceModalOpen(true)} onEdit={handleEditLote} onDelete={handleDeleteLote} onViewDetails={handleViewDetails} showFilterBar={isFilterBarVisible} isReadOnly={currentUser?.role === 'investidor'} onCorretorClick={(nome) => setView({ type: 'detail-corretor', corretorNome: nome })} onTransferToAquisicao={handleTransferToAquisicao} />;
      case 'list-terrenos':
        return <TerrenoList lotes={filteredLotes} onAdd={handleAddNewTerreno} onEdit={handleEditLote} onDelete={handleDeleteLote} onViewDetails={handleViewDetails} isReadOnly={currentUser?.role === 'investidor'} onCorretorClick={(nome) => setView({ type: 'detail-corretor', corretorNome: nome })} />;
      case 'list-empreendimentos':
        return <EmpreendimentoList lotes={filteredLotes} setView={setView} onUpdateEmpreendimento={handleUpdateEmpreendimento} />;
      case 'list-incorporadoras':
        return <IncorporadoraList lotes={filteredLotes} setView={setView} />;
      case 'list-corretores':
        return <CorretorList
          lotes={filteredLotes}
          setView={setView}
          onUpdateCorretor={handleUpdateCorretor}
          onUpdateLote={(loteData) => handleSaveLote(loteData as any, true)}
          corretorProfiles={corretorProfiles}
          onSaveCorretorProfile={handleSaveCorretorProfile}
          onDeleteCorretorProfile={handleDeleteCorretorProfile}
        />;
      case 'list-proprietarios':
          return <ProprietarioList 
            lotes={filteredLotes} 
            setView={setView} 
            proprietarioProfiles={proprietarioProfiles}
            onSaveProprietarioProfile={handleSaveProprietarioProfile}
            onDeleteProprietarioProfile={handleDeleteProprietarioProfile}
            onUpdateLote={async (l) => { await handleSaveLote(l as Lote, false); }}
          />;
        case 'detail-proprietario':
          return <ProprietarioDetail 
            nome={view.proprietarioNome} 
            lotes={filteredLotes} 
            setView={setView}
            proprietarioProfile={proprietarioProfiles.find(p => p.nome === view.proprietarioNome)}
          />;
      case 'detail-empreendimento':
        return <EmpreendimentoDetail empreendimentoNome={view.empreendimentoNome} lotes={filteredLotes} setView={setView} onUpdate={(newData) => handleUpdateEmpreendimento(view.empreendimentoNome, newData)} />;
      case 'detail-incorporadora':
        return <IncorporadoraDetail 
          incorporadoraNome={view.incorporadoraNome} 
          lotes={filteredLotes} 
          setView={setView} 
          onUpdate={(newData) => handleUpdateIncorporadora(view.incorporadoraNome, newData as any)}
          onUpdateLote={(loteData) => handleSaveLote(loteData as any, true)}
        />;
      case 'detail-corretor':
        return (
          <ErrorBoundary>
            <CorretorDetail
              corretorNome={view.corretorNome}
              lotes={filteredLotes}
              setView={setView}
              onUpdateLote={(loteData) => handleSaveLote(loteData as any, true)}
              onUpdateCorretor={(newData) => handleUpdateCorretor(view.corretorNome, newData)}
              corretorProfile={corretorProfiles.find(p => p.nome === view.corretorNome)}
            />
          </ErrorBoundary>
        );
      case 'painel':
      default:
        return <PainelDashboard lotes={filteredLotes} setView={setView} onViewDetails={handleViewDetails} />;
    }
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleGoogleLogin} onPasswordLogin={handlePasswordLogin} isLoading={loading} />;
  }

  // Sidebar nav items
  const sideNavItems = [
    { icon: 'dashboard',    title: 'Painel',           view: 'painel' as const,                  roles: ['super_admin','captador','corretor','arquiteto','engenheiro','juridico','investidor'] },
    { icon: 'map',          title: 'Lotes',            view: 'list-lotes' as const,               roles: ['super_admin','captador','corretor','arquiteto','engenheiro','juridico','investidor'] },
    { icon: 'landscape',    title: 'Terrenos',         view: 'list-terrenos' as const,            roles: ['super_admin','captador','corretor','investidor'] },
    { icon: 'home_work',    title: 'Empreendimentos',  view: 'list-empreendimentos' as const,     roles: ['super_admin','captador'] },
    { icon: 'business',     title: 'Incorporadoras',   view: 'list-incorporadoras' as const,      roles: ['super_admin','captador'] },
    { icon: 'groups',       title: 'Corretores',       view: 'list-corretores' as const,          roles: ['super_admin','captador'] },
    { icon: 'person_pin',   title: 'Proprietários',    view: 'list-proprietarios' as const,       roles: ['super_admin','captador'] },
    { icon: 'visibility',   title: 'Overview',         view: 'overview-dashboard' as const,       roles: ['super_admin','juridico','engenheiro','arquiteto'] },
    { icon: 'inventory_2',  title: 'Arquivados',       view: 'archived-dashboard' as const,       roles: ['super_admin'] },
  ];

  const visibleSideNav = sideNavItems.filter(item => item.roles.includes(currentUser?.role || ''));

  return (
    <PDFViewerProvider>
    <div className="h-screen flex flex-col overflow-hidden bg-[#11131c] text-[#e1e1ef]">

      {/* ── Top Header ─────────────────────────────────────────────── */}
      <header className="flex justify-between items-center w-full px-6 py-3 border-b border-white/5 bg-[#11131c] z-50 flex-shrink-0">
        <div className="flex items-center gap-8">
          <div onClick={() => setView({ type: 'painel' })} className="cursor-pointer">
            <img src="/lotenza-logo.png" alt="Lotenza Logo" className="h-9 w-auto filter drop-shadow-lg" />
          </div>
          <nav className="hidden lg:flex items-center gap-6">
            {currentUser?.role === 'super_admin' && (
              <button onClick={() => setView({ type: 'acquisition-dashboard' })}
                className={`text-sm font-mono font-bold uppercase tracking-widest pb-1 border-b-2 transition-colors ${view.type === 'acquisition-dashboard' ? 'text-white border-white' : 'text-slate-300 border-transparent hover:text-white'}`}>
                Aquisições
              </button>
            )}
            {currentUser?.role === 'super_admin' && (
              <button onClick={() => setView({ type: 'municipios-diretorio' })}
                className={`text-sm font-mono font-bold uppercase tracking-widest pb-1 border-b-2 transition-colors ${view.type === 'municipios-diretorio' ? 'text-white border-white' : 'text-slate-300 border-transparent hover:text-white'}`}>
                Diretório Municípios
              </button>
            )}
            {currentUser?.role === 'super_admin' && (
              <button onClick={() => setView({ type: 'networking-global' })}
                className={`text-sm font-mono font-bold uppercase tracking-widest pb-1 border-b-2 transition-colors ${view.type === 'networking-global' ? 'text-white border-white' : 'text-slate-300 border-transparent hover:text-white'}`}>
                Networking
              </button>
            )}
            {currentUser?.role === 'super_admin' && (
              <button onClick={() => setView({ type: 'admin-dashboard' })}
                className={`text-sm font-mono font-bold uppercase tracking-widest pb-1 border-b-2 transition-colors ${view.type === 'admin-dashboard' ? 'text-white border-white' : 'text-slate-300 border-transparent hover:text-white'}`}>
                Administração
              </button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">

          {/* User dropdown */}
          <div className="relative">
            <button onClick={() => setUserMenuOpen(o => !o)}
              className="bg-[#1d1f29] hover:bg-[#282933] px-3 py-1.5 rounded-xl flex items-center gap-2 transition-all border border-white/5">
              <div className="w-6 h-6 rounded-full bg-[#59dda9]/20 flex items-center justify-center text-[10px] font-bold text-[#59dda9] flex-shrink-0">
                {currentUser?.username?.[0]?.toUpperCase()}
              </div>
              <span className="text-xs font-semibold hidden md:block text-[#e1e1ef]">{currentUser?.username}</span>
              <span className="material-symbols-outlined text-[16px] text-[#bccac0]">expand_more</span>
            </button>
            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-2 w-44 bg-[#1d1f29] border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden">
                  <button onClick={() => { setUserMenuOpen(false); handleLogout(); }}
                    className="w-full px-4 py-3 text-sm font-bold text-[#ffb4ab] hover:bg-[#ffb4ab]/10 transition-colors text-left">
                    Sair da conta
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Avatar */}
          <div className="w-8 h-8 rounded-full bg-[#282933] overflow-hidden border border-white/10 flex-shrink-0 flex items-center justify-center">
            {currentUser?.foto ? (
              <img src={typeof currentUser.foto === 'string' ? currentUser.foto : ''} alt={currentUser.username} className="w-full h-full object-cover" />
            ) : (
              <span className="text-xs font-bold text-[#e1e1ef]">{currentUser?.username?.[0]?.toUpperCase()}</span>
            )}
          </div>
        </div>
      </header>

      {/* ── Body: Sidebar + Main ────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar */}
        <aside className="w-20 flex flex-col items-center py-4 bg-[#0c0e17] border-r border-white/5 z-40 flex-shrink-0">
          <div className="flex flex-col gap-2 items-center w-full overflow-y-auto px-2 flex-1">
            {visibleSideNav.map(item => {
              const isActive = view.type === item.view;
              return (
                <button key={item.view}
                  title={item.title}
                  onClick={() => setView({ type: item.view as any })}
                  className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all hover:scale-105 ${isActive ? 'bg-[#59dda9] text-[#003826] shadow-lg shadow-[#59dda9]/20' : 'text-[#bccac0] hover:bg-white/5'}`}>
                  <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                </button>
              );
            })}
          </div>
          <div className="border-t border-white/5 pt-4 pb-2 w-full flex flex-col items-center">
            <button onClick={() => setIsChoiceModalOpen(true)}
              className="w-10 h-10 bg-[#00a878] text-[#003422] rounded-full flex items-center justify-center shadow-lg hover:rotate-90 transition-transform duration-500">
              <span className="material-symbols-outlined">add</span>
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className={`flex-1 overflow-y-auto p-6 ${theme === 'light' ? 'bg-[#f0f4f8]' : 'bg-[#0f1117]'}`}>
          <div className="max-w-[1400px] mx-auto">
            {renderContent()}
          </div>
        </main>
      </div>

      <AddLotChoiceModal isOpen={isChoiceModalOpen} onClose={() => setIsChoiceModalOpen(false)} onSelectManual={handleSelectManual} onSelectIncorporadora={handleSelectIncorporadora} />
      <IncorporadoraFinderModal isOpen={isIncorporadoraFinderOpen} onClose={() => setIsIncorporadoraFinderOpen(false)} lotes={filteredLotes} onSelect={handleIncorporadoraSelected} />
      <MapModal isOpen={isMapModalOpen} onClose={() => setIsMapModalOpen(false)} lotes={filteredLotes} />
    </div>
    </PDFViewerProvider>
  );
};

export default App;