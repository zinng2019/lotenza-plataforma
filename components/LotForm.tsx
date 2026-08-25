import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Lote, StatusInfraestrutura, Topografia, TipoDocumento, CorretorProfile } from '../types';
import { MinusCircleIcon, PlusIcon, UserIcon, UsersIcon, EditIcon, VideoCameraIcon, TrashIcon, PhotoIcon, DocumentTextIcon } from './ui/Icons';

import FormInput from './FormInput';
import CurrencyInput from './CurrencyInput';

// Helper to parse numbers and currency in Brazilian format
const parseBrCurrencyOrNumber = (valStr: string): number | undefined => {
  let clean = valStr.replace(/[^\d.,-]/g, '').trim();
  if (!clean) return undefined;
  
  if (clean.includes('.') && clean.includes(',')) {
    clean = clean.replace(/\./g, '').replace(',', '.');
  } else if (clean.includes(',')) {
    clean = clean.replace(',', '.');
  } else if (clean.includes('.')) {
    const parts = clean.split('.');
    if (parts.length === 2) {
      if (parts[1].length === 3) {
        clean = clean.replace(/\./g, '');
      }
    } else {
      clean = clean.replace(/\./g, '');
    }
  }
  const val = parseFloat(clean);
  return isNaN(val) ? undefined : val;
};

// Section 1 Labels & Parser
const section1Labels: Record<string, string> = {
  tipoAtivo: 'Tipo de Ativo',
  tipoProprietario: 'Tipo de Proprietário',
  status: 'Status',
  nomeEmpreendimento: 'Nome do Empreendimento/Identificação',
  enderecoEmpreendimento: 'Endereço',
  bairro: 'Bairro',
  cidade: 'Cidade',
  estado: 'Estado (UF)',
  vocacaoLote: 'Vocação',
  metragem: 'Metragem (m²)',
  quadra: 'Quadra',
  numero: 'Lote Nº',
  finalidade: 'Finalidade',
  linkKML: 'Link KML',
  siteEmpreendimento: 'Site',
  emailEmpreendimento: 'E-mail Geral',
  entornoEmpreendimento: 'Entorno/Pontos de Referência',
};

const parseSection1 = (text: string): Partial<Lote> => {
  const data: Partial<Lote> = {};
  const lines = text.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.substring(0, colonIdx).trim().toLowerCase();
    const val = trimmed.substring(colonIdx + 1).trim();
    if (!val) continue;

    if (key.includes('tipo de ativo') || key === 'tipo' || key === 'ativo') {
      if (val.toLowerCase().includes('terreno')) data.tipoAtivo = 'Terreno';
      else if (val.toLowerCase().includes('lote')) data.tipoAtivo = 'Lote';
    }
    else if (key.includes('tipo de proprietário') || key.includes('proprietário') || key.includes('proprietario')) {
      if (val.toLowerCase().includes('particular')) data.tipoProprietario = 'Particular';
      else if (val.toLowerCase().includes('incorporadora')) data.tipoProprietario = 'Incorporadora';
    }
    else if (key.includes('aquisição') || key.includes('aquisicao') || key.includes('pipeline')) {
      const lowerVal = val.toLowerCase();
      if (lowerVal.includes('sim') || lowerVal.includes('yes') || lowerVal.includes('true') || lowerVal.includes('1')) {
        data.status = 'Aquisição';
      } else {
        data.status = 'pendente';
      }
    }
    else if (key.includes('nome') || key.includes('identificação') || key.includes('identificacao') || key.includes('empreendimento')) {
      data.nomeEmpreendimento = val;
    }
    else if (key.includes('endereço') || key.includes('endereco') || key === 'rua' || key === 'av' || key === 'avenida') {
      data.enderecoEmpreendimento = val;
    }
    else if (key.includes('bairro')) {
      data.bairro = val;
    }
    else if (key.includes('cidade') || key.includes('município') || key.includes('municipio')) {
      data.cidade = val;
    }
    else if (key.includes('estado') || key.includes('uf')) {
      data.estado = val;
    }
    else if (key.includes('vocação') || key.includes('vocacao')) {
      const lowerVal = val.toLowerCase();
      if (lowerVal.includes('urbano')) data.vocacaoLote = 'Urbano';
      else if (lowerVal.includes('rural')) data.vocacaoLote = 'Rural';
      else if (lowerVal.includes('turístico') || lowerVal.includes('turistico')) data.vocacaoLote = 'Turístico';
      else if (lowerVal.includes('misto')) data.vocacaoLote = 'Misto';
      else data.vocacaoLote = val as any;
    }
    else if (key.includes('metragem') || key.includes('área') || key.includes('area') || key.includes('tamanho') || key.includes('m²')) {
      const parsed = parseBrCurrencyOrNumber(val);
      if (parsed !== undefined) data.metragem = parsed;
    }
    else if (key.includes('quadra') || key === 'q') {
      data.quadra = val;
    }
    else if (key.includes('lote nº') || key.includes('lote no') || key.includes('lote') || key === 'l' || key === 'nº' || key === 'numero' || key === 'número') {
      data.numero = val;
    }
    else if (key.includes('finalidade') || key.includes('uso')) {
      data.finalidade = val;
    }
    else if (key.includes('kml') || key.includes('link kml')) {
      data.linkKML = val;
    }
    else if (key.includes('site') || key.includes('web')) {
      data.siteEmpreendimento = val;
    }
    else if (key.includes('email') || key.includes('e-mail')) {
      data.emailEmpreendimento = val;
    }
    else if (key.includes('entorno') || key.includes('referência') || key.includes('referencia') || key.includes('pontos de referência')) {
      data.entornoEmpreendimento = val;
    }
  }
  return data;
};

// Section 2 Labels & Parser
const section2Labels: Record<string, string> = {
  nomeIncorporadora: 'Nome da Incorporadora',
  cnpjIncorporadora: 'CNPJ',
  enderecoIncorporadora: 'Endereço da Incorporadora',
  emailIncorporadora: 'E-mail',
  telefoneIncorporadora: 'Telefone',
  whatsappIncorporadora: 'WhatsApp',
  siteIncorporadora: 'Site',
};

const parseSection2 = (text: string): Partial<Lote> => {
  const data: Partial<Lote> = {};
  const lines = text.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.substring(0, colonIdx).trim().toLowerCase();
    const val = trimmed.substring(colonIdx + 1).trim();
    if (!val) continue;

    if (key.includes('nome') || key.includes('incorporadora') || key.includes('empresa') || key.includes('razão') || key.includes('razao')) {
      data.nomeIncorporadora = val;
    }
    else if (key.includes('cnpj')) {
      data.cnpjIncorporadora = val;
    }
    else if (key.includes('endereço') || key.includes('endereco') || key.includes('localização') || key.includes('localizacao')) {
      data.enderecoIncorporadora = val;
    }
    else if (key.includes('email') || key.includes('e-mail')) {
      data.emailIncorporadora = val;
    }
    else if (key.includes('telefone') || key.includes('tel') || key.includes('fone')) {
      data.telefoneIncorporadora = val;
    }
    else if (key.includes('whatsapp') || key.includes('whats') || key.includes('celular') || key.includes('cel')) {
      data.whatsappIncorporadora = val;
    }
    else if (key.includes('site') || key.includes('web') || key.includes('link')) {
      data.siteIncorporadora = val;
    }
  }
  return data;
};

// Section 3 Labels & Parser
const section3Labels: Record<string, string> = {
  nomeProprietario: 'Nome do Proprietário',
  cpfProprietario: 'CPF',
  enderecoProprietario: 'Endereço Completo',
  emailProprietario: 'E-mail',
  telefoneProprietario: 'Telefone',
  whatsappProprietario: 'WhatsApp',
  profissaoProprietario: 'Profissão',
  estadoCivilProprietario: 'Estado Civil',
  conjugeProprietario: 'Cônjuge',
};

const parseSection3 = (text: string): Partial<Lote> => {
  const data: Partial<Lote> = {};
  const lines = text.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.substring(0, colonIdx).trim().toLowerCase();
    const val = trimmed.substring(colonIdx + 1).trim();
    if (!val) continue;

    if (key.includes('nome') || key.includes('proprietário') || key.includes('proprietario') || key.includes('dono')) {
      data.nomeProprietario = val;
    }
    else if (key.includes('cpf') || key.includes('rg') || key.includes('documento')) {
      data.cpfProprietario = val;
    }
    else if (key.includes('endereço') || key.includes('endereco') || key.includes('residência') || key.includes('residencia')) {
      data.enderecoProprietario = val;
    }
    else if (key.includes('email') || key.includes('e-mail')) {
      data.emailProprietario = val;
    }
    else if (key.includes('telefone') || key.includes('tel') || key.includes('fone')) {
      data.telefoneProprietario = val;
    }
    else if (key.includes('whatsapp') || key.includes('whats') || key.includes('celular') || key.includes('cel')) {
      data.whatsappProprietario = val;
    }
    else if (key.includes('profissão') || key.includes('profissao') || key.includes('trabalho') || key.includes('cargo')) {
      data.profissaoProprietario = val;
    }
    else if (key.includes('estado civil') || key.includes('civil') || key.includes('casado') || key.includes('solteiro')) {
      data.estadoCivilProprietario = val;
    }
    else if (key.includes('cônjuge') || key.includes('conjuge') || key.includes('esposa') || key.includes('marido') || key.includes('parceiro')) {
      data.conjugeProprietario = val;
    }
  }
  return data;
};

// Section 4 Labels & Parser
const section4Labels: Record<string, string> = {
  valorAVista: 'Valor à Vista',
  valorParcelado: 'Valor Parcelado',
  valorEntrada: 'Valor de Entrada',
  numeroParcelas: 'Nº de Parcelas',
  valorParcela: 'Valor da Parcela',
  obsCondicoesPagamento: 'Observações de Pagamento',
};

const parseSection4 = (text: string): Partial<Lote> => {
  const data: Partial<Lote> = {};
  const lines = text.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.substring(0, colonIdx).trim().toLowerCase();
    const val = trimmed.substring(colonIdx + 1).trim();
    if (!val) continue;

    if (key.includes('à vista') || key.includes('a vista') || key === 'valor' || key === 'preço' || key === 'preco' || (key.includes('valor') && key.includes('vista'))) {
      const parsed = parseBrCurrencyOrNumber(val);
      if (parsed !== undefined) data.valorAVista = parsed;
    }
    else if (key.includes('parcelado') || (key.includes('valor') && key.includes('parcela') && !key.includes('da parcela'))) {
      const parsed = parseBrCurrencyOrNumber(val);
      if (parsed !== undefined) data.valorParcelado = parsed;
    }
    else if (key.includes('entrada') || key.includes('sinal')) {
      const parsed = parseBrCurrencyOrNumber(val);
      if (parsed !== undefined) data.valorEntrada = parsed;
    }
    else if (key.includes('nº de parcelas') || key.includes('número de parcelas') || key.includes('numero de parcelas') || key.includes('quantidade de parcelas') || key.includes('parcelas') || key.includes('meses')) {
      const parsed = parseBrCurrencyOrNumber(val);
      if (parsed !== undefined) data.numeroParcelas = Math.round(parsed);
    }
    else if (key.includes('valor da parcela') || key.includes('valor parcela') || key.includes('mensalidade') || key.includes('prestação') || key.includes('prestacao')) {
      const parsed = parseBrCurrencyOrNumber(val);
      if (parsed !== undefined) data.valorParcela = parsed;
    }
    else if (key.includes('observação') || key.includes('observacao') || key.includes('obs') || key.includes('condições') || key.includes('condicoes') || key.includes('pagamento')) {
      data.obsCondicoesPagamento = val;
    }
  }
  return data;
};

// Section 5 Labels & Parser
const section5Labels: Record<string, string> = {
  nomeCorretor: 'Nome do Corretor',
  creci: 'CRECI',
  telefoneCorretor: 'Telefone',
  emailCorretor: 'E-mail',
  whatsappCorretor: 'WhatsApp',
  instagramCorretor: 'Instagram (URL)',
  linkWhatsappCorretor: 'Link da Conversa (WhatsApp)',
  obsCorretor: 'Observações',
};

const parseSection5 = (text: string): Partial<Lote> => {
  const data: Partial<Lote> = {};
  const lines = text.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.substring(0, colonIdx).trim().toLowerCase();
    const val = trimmed.substring(colonIdx + 1).trim();
    if (!val) continue;

    if (key.includes('nome') || key.includes('corretor') || key.includes('profissional')) {
      data.nomeCorretor = val;
    }
    else if (key.includes('creci')) {
      data.creci = val;
    }
    else if (key.includes('telefone') || key.includes('tel') || key.includes('fone')) {
      data.telefoneCorretor = val;
    }
    else if (key.includes('email') || key.includes('e-mail')) {
      data.emailCorretor = val;
    }
    else if (key.includes('whatsapp') || key.includes('whats') || key.includes('celular') || key.includes('cel')) {
      data.whatsappCorretor = val;
    }
    else if (key.includes('instagram') || key.includes('insta')) {
      data.instagramCorretor = val;
    }
    else if (key.includes('link') && (key.includes('whatsapp') || key.includes('whats') || key.includes('conversa'))) {
      data.linkWhatsappCorretor = val;
    }
    else if (key.includes('observação') || key.includes('observacao') || key.includes('obs')) {
      data.obsCorretor = val;
    }
  }
  return data;
};

interface LotFormProps {
  onSave: (lote: Partial<Lote>, isEditing: boolean) => void;
  onCancel: () => void;
  existingLote?: Partial<Lote>;
  corretores?: CorretorProfile[];
  lotes?: Lote[];
}

interface FormSectionProps {
  title: string;
  isActive: boolean;
  onToggle: () => void;
  index: number;
  children: React.ReactNode;
  onInsertData?: () => void;
}

const FormSection: React.FC<FormSectionProps> = ({ title, isActive, onToggle, index, children, onInsertData }) => {
  return (
    <div className={`bg-slate-800 rounded-lg border ${isActive ? 'border-emerald-500 shadow-emerald-900/20 shadow-lg' : 'border-slate-700'} overflow-hidden transition-all duration-300`}>
      <div className="flex justify-between items-center p-4 border-b border-slate-700 bg-slate-800/50">
        <h3 className={`text-lg font-bold flex items-center gap-2 ${isActive ? 'text-emerald-400' : 'text-slate-200'}`}>
          <span className="bg-slate-700 w-6 h-6 rounded-full flex items-center justify-center text-xs text-white">{index}</span>
          {title}
        </h3>
        <div className="flex items-center gap-2">
          {onInsertData && !isActive && (
            <button
              type="button"
              onClick={onInsertData}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-1.5 rounded-md font-medium transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] duration-150"
            >
              🤖 Inserir Dados
            </button>
          )}
          <button type="button" onClick={onToggle} className={`${isActive ? 'bg-green-600 hover:bg-green-700' : 'bg-slate-700 hover:bg-slate-600 border border-slate-600'} text-white text-sm px-4 py-1.5 rounded-md font-medium transition-colors flex items-center gap-2`}>
            {isActive ? 'Concluir Seção' : <><EditIcon className="w-4 h-4" /> Editar</>}
          </button>
        </div>
      </div>
      <div className="p-6">
        {children}
      </div>
    </div>
  );
};

const LotForm: React.FC<LotFormProps> = ({ onSave, onCancel, existingLote, corretores = [], lotes = [] }) => {
  const [activeSection, setActiveSection] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isCorretorFinderOpen, setIsCorretorFinderOpen] = useState(false);
  const [isEmpreendimentoFinderOpen, setIsEmpreendimentoFinderOpen] = useState(false);

  const combinedCorretores = useMemo(() => {
    const map = new Map<string, CorretorProfile>();

    // 1. Add from corretorProfiles
    corretores.forEach(c => {
      map.set(c.nome.toLowerCase().trim(), c);
    });

    // 2. Add from existing lotes
    lotes.forEach(l => {
      if (l.nomeCorretor && l.nomeCorretor.trim()) {
        const key = l.nomeCorretor.toLowerCase().trim();
        if (!map.has(key)) {
          map.set(key, {
            id: 'lote-' + l.id,
            nome: l.nomeCorretor,
            creci: l.creci || '',
            telefone: l.telefoneCorretor || '',
            email: l.emailCorretor || '',
            whatsapp: l.whatsappCorretor || '',
            instagram: l.instagramCorretor || '',
            linkWhatsapp: l.linkWhatsappCorretor || '',
            foto: typeof l.fotoCorretor === 'string' ? l.fotoCorretor : undefined,
            observacoes: l.obsCorretor || ''
          });
        }
      }
    });

    return Array.from(map.values()).sort((a, b) => a.nome.localeCompare(b.nome));
  }, [corretores, lotes]);
  const [insertModal, setInsertModal] = useState<{
    isOpen: boolean;
    sectionIndex: number;
    sectionName: string;
    placeholder: string;
    parseFn: (text: string) => Partial<Lote>;
    fieldLabels: Record<string, string>;
  } | null>(null);
  const [lote, setLote] = useState<Partial<Lote>>(() => ({
    id: existingLote?.id || undefined,
    tipoAtivo: existingLote?.tipoAtivo || 'Terreno',
    tipoProprietario: existingLote?.tipoProprietario || 'Particular',
    nomeEmpreendimento: existingLote?.nomeEmpreendimento || '',
    enderecoEmpreendimento: existingLote?.enderecoEmpreendimento || '',
    bairro: existingLote?.bairro || '',
    cidade: existingLote?.cidade || '',
    estado: existingLote?.estado || '',
    siteEmpreendimento: existingLote?.siteEmpreendimento || '',
    emailEmpreendimento: existingLote?.emailEmpreendimento || '',
    entornoEmpreendimento: existingLote?.entornoEmpreendimento || '',
    nomeIncorporadora: existingLote?.nomeIncorporadora || '',
    enderecoIncorporadora: existingLote?.enderecoIncorporadora || '',
    cnpjIncorporadora: existingLote?.cnpjIncorporadora || '',
    emailIncorporadora: existingLote?.emailIncorporadora || '',
    siteIncorporadora: existingLote?.siteIncorporadora || '',
    whatsappIncorporadora: existingLote?.whatsappIncorporadora || '',
    telefoneIncorporadora: existingLote?.telefoneIncorporadora || '',
    logoIncorporadora: existingLote?.logoIncorporadora || undefined,
    nomeProprietario: existingLote?.nomeProprietario || '',
    cpfProprietario: existingLote?.cpfProprietario || '',
    emailProprietario: existingLote?.emailProprietario || '',
    telefoneProprietario: existingLote?.telefoneProprietario || '',
    whatsappProprietario: existingLote?.whatsappProprietario || '',
    enderecoProprietario: existingLote?.enderecoProprietario || '',
    profissaoProprietario: existingLote?.profissaoProprietario || '',
    estadoCivilProprietario: existingLote?.estadoCivilProprietario || '',
    conjugeProprietario: existingLote?.conjugeProprietario || '',
    linkGoogleMaps: existingLote?.linkGoogleMaps || '',
    valorAVista: existingLote?.valorAVista || 0,
    valorParcelado: existingLote?.valorParcelado || 0,
    valorEntrada: existingLote?.valorEntrada || 0,
    numeroParcelas: existingLote?.numeroParcelas || 0,
    valorParcela: existingLote?.valorParcela || 0,
    descontoMultiplosLotes: existingLote?.descontoMultiplosLotes || false,
    loteEstrategico: existingLote?.loteEstrategico || false,
    conjuntoLotes: existingLote?.conjuntoLotes || false,
    statusInfraestrutura: existingLote?.statusInfraestrutura || StatusInfraestrutura.NaoIniciada,
    descricaoInfraestrutura: existingLote?.descricaoInfraestrutura || '',
    prazoEntregaInfra: existingLote?.prazoEntregaInfra || '',
    dataLiberacaoConstrucao: existingLote?.dataLiberacaoConstrucao || '',
    regrasConstrucao: existingLote?.regrasConstrucao || '',
    tipoConstrucaoPermitida: existingLote?.tipoConstrucaoPermitida || '',
    limitePavimentos: existingLote?.limitePavimentos || 0,
    taxaOcupacao: existingLote?.taxaOcupacao || 0,
    topografia: existingLote?.topografia || Topografia.Plano,
    levantamentoTopografico: existingLote?.levantamentoTopografico || false,
    dataTopografia: existingLote?.dataTopografia || '',
    nomeTopografo: existingLote?.nomeTopografo || '',
    emailTopografo: existingLote?.emailTopografo || '',
    whatsappTopografo: existingLote?.whatsappTopografo || '',
    urlArquivoTopografia: existingLote?.urlArquivoTopografia || undefined,
    matriculaIndividual: existingLote?.matriculaIndividual || false,
    tipoDocumento: existingLote?.tipoDocumento || TipoDocumento.ContratoCompraVenda,
    numeroMatricula: existingLote?.numeroMatricula || '',
    urlImagemMatricula: existingLote?.urlImagemMatricula || undefined,
    obsJuridicas: existingLote?.obsJuridicas || '',
    nomeCorretor: existingLote?.nomeCorretor || '',
    creci: existingLote?.creci || '',
    telefoneCorretor: existingLote?.telefoneCorretor || '',
    emailCorretor: existingLote?.emailCorretor || '',
    whatsappCorretor: existingLote?.whatsappCorretor || '',
    instagramCorretor: existingLote?.instagramCorretor || '',
    linkWhatsappCorretor: existingLote?.linkWhatsappCorretor || '',
    fotoCorretor: existingLote?.fotoCorretor || undefined,
    obsCorretor: existingLote?.obsCorretor || '',
    fotos: existingLote?.fotos || [],
    videos: existingLote?.videos || [''],
    pdfComercial: existingLote?.pdfComercial || undefined,
    linkKML: existingLote?.linkKML || '',
    mapaLotes: existingLote?.mapaLotes || undefined,
    obsCondicoesPagamento: existingLote?.obsCondicoesPagamento || '',
    condicoes2Lotes: existingLote?.condicoes2Lotes || '',
    condicoes3MaisLotes: existingLote?.condicoes3MaisLotes || '',
    obsDescontos: existingLote?.obsDescontos || '',
    justificativaEstrategico: existingLote?.justificativaEstrategico || '',
    obsEstrategicas: existingLote?.obsEstrategicas || '',
    vocacaoLote: existingLote?.vocacaoLote || 'Urbano',
    cadeiaDominialRegular: existingLote?.cadeiaDominialRegular ?? true,
    onusOuGravames: existingLote?.onusOuGravames ?? false,
    existePenhoraOuRestricaoJudicial: existingLote?.existePenhoraOuRestricaoJudicial ?? false,
    curvasNivel: existingLote?.curvasNivel ?? false,
    mapaContorno: existingLote?.mapaContorno ?? false,
    analiseSolo: existingLote?.analiseSolo ?? false,
    capacidadeSuporte: existingLote?.capacidadeSuporte ?? true,
    drenagemAdequada: existingLote?.drenagemAdequada ?? true,
    acessoAgua: existingLote?.acessoAgua ?? true,
    acessoEsgoto: existingLote?.acessoEsgoto ?? true,
    acessoEnergia: existingLote?.acessoEnergia ?? true,
    perfilConstrucao: existingLote?.perfilConstrucao || '',
    estudoImplantacao: existingLote?.estudoImplantacao ?? false,
    aproveitamentoTopografia: existingLote?.aproveitamentoTopografia ?? false,
    posicionamentoOtimizado: existingLote?.posicionamentoOtimizado ?? false,
    respeitoAfastamentos: existingLote?.respeitoAfastamentos ?? true,
    localizacaoEstrategica: existingLote?.localizacaoEstrategica || 'Alta',
    infraestruturaConsolidada: existingLote?.infraestruturaConsolidada ?? true,
    crescimentoRegional: existingLote?.crescimentoRegional ?? true,
    acessibilidadeGeral: existingLote?.acessibilidadeGeral || 'Boa',
    qualidadeVias: existingLote?.qualidadeVias || 'Asfaltada',
    viasDuplicadas: existingLote?.viasDuplicadas ?? true,
    demandaImobiliaria: existingLote?.demandaImobiliaria || 'Alta',
    demandaLocacao: existingLote?.demandaLocacao || 'Média',
    demandaRevenda: existingLote?.demandaRevenda || 'Alta',
    velocidadeAbsorcao: existingLote?.velocidadeAbsorcao || 'Rápida',
    fotoLote: existingLote?.fotoLote || undefined,
    mapaLote: undefined,
    mapasLote: existingLote?.mapasLote && Array.isArray(existingLote.mapasLote)
      ? existingLote.mapasLote
      : existingLote?.mapaLote
      ? [existingLote.mapaLote]
      : [],
    metragem: existingLote?.metragem || 0,
    documentos: existingLote?.documentos || [],
    status: existingLote?.status || 'pendente',
  }));

  useEffect(() => {
    if (lote.tipoAtivo === 'Terreno' && !lote.tipoProprietario) {
      setLote(prev => ({ ...prev, tipoProprietario: 'Particular' }));
    } else if (lote.tipoAtivo === 'Lote' && !lote.tipoProprietario) {
      setLote(prev => ({ ...prev, tipoProprietario: 'Incorporadora' }));
    }
  }, [lote.tipoAtivo]);

  const toggleSection = (index: number) => {
    setActiveSection(activeSection === index ? null : index);
  };

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const { checked } = e.target as HTMLInputElement;
      setLote(prev => ({ ...prev, [name]: checked }));
    } else {
      setLote(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) || 0 : value }));
    }
  }, []);

  const handleCurrencyChange = useCallback((name: string, value: number) => {
    setLote(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, files } = e.target;
    if (files && files.length > 0) {
      setLote(prev => ({ ...prev, [name]: files[0] }));
    }
  }, []);

  const handleRemoveFile = useCallback((name: keyof Lote) => {
    setLote(prev => ({ ...prev, [name]: null as any }));
  }, []);

  const handleMultipleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { files } = e.target;
    if (files) {
      setLote(prev => {
        const currentFiles = prev.fotos || [];
        const newFiles = Array.from(files);
        return { ...prev, fotos: [...currentFiles, ...newFiles] };
      });
    }
  }, []);

  const handleDocumentUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { files } = e.target;
    if (files) {
      setLote(prev => {
        const currentDocs = prev.documentos || [];
        const newDocs = (Array.from(files) || []).map(file => ({
          nome: file.name,
          arquivo: file,
          tipo: file.type,
          tamanho: file.size
        }));
        return { ...prev, documentos: [...currentDocs, ...newDocs] };
      });
    }
  }, []);

  const removePhoto = useCallback((indexToRemove: number) => {
    setLote(prev => ({
      ...prev,
      fotos: (prev.fotos || []).filter((_, index) => index !== indexToRemove)
    }));
  }, []);

  const handleMultiplePlantasChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { files } = e.target;
    if (files) {
      setLote(prev => {
        const currentFiles = prev.mapasLote || [];
        const newFiles = Array.from(files);
        return { ...prev, mapasLote: [...currentFiles, ...newFiles] };
      });
    }
  }, []);

  const removePlanta = useCallback((indexToRemove: number) => {
    setLote(prev => ({
      ...prev,
      mapasLote: (prev.mapasLote || []).filter((_, index) => index !== indexToRemove)
    }));
  }, []);

  const removeDocument = useCallback((indexToRemove: number) => {
    setLote(prev => ({
      ...prev,
      documentos: (prev.documentos || []).filter((_, index) => index !== indexToRemove)
    }));
  }, []);

  const handleUrlListChange = (index: number, value: string) => {
    const newList = [...(lote.videos || [])];
    newList[index] = value;
    setLote(prev => ({ ...prev, videos: newList }));
  };

  const addUrlListItem = () => {
    setLote(prev => ({ ...prev, videos: [...(prev.videos || []), ''] }));
  };

  const removeUrlListItem = (index: number) => {
    const newList = [...(lote.videos || [])];
    newList.splice(index, 1);
    setLote(prev => ({ ...prev, videos: newList }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    
    setIsSaving(true);
    try {
      const isEditing = !!existingLote?.id;
      await onSave(lote, isEditing);
    } catch (error) {
      console.error("Error in LotForm handleSubmit:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const fieldClasses = "mt-1 block w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm";
  const labelClasses = "block text-sm font-medium text-white";

  const renderField = useCallback((label: string, name: keyof typeof lote, type = 'text', required = false, options?: any, readOnly = false) => {
    return (
      <FormInput
        label={label}
        name={name}
        type={type}
        value={lote[name as keyof typeof lote] as string | number | boolean}
        onChange={handleChange}
        required={required}
        options={options}
        readOnly={readOnly}
        fieldClasses={fieldClasses}
        labelClasses={labelClasses}
      />
    );
  }, [lote, handleChange, fieldClasses, labelClasses]);

  const renderFileInput = (label: string, name: keyof Lote, accept: string, readOnly = false) => {
    const file = lote[name as keyof Lote] as File | string | null | undefined;
    const isPdf = file ? (typeof file === 'string' ? (file.split('?')[0].toLowerCase().endsWith('.pdf') || file.toLowerCase().includes('.pdf')) : (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))) : false;
    const previewUrl = file ? (typeof file === 'string' ? file : URL.createObjectURL(file)) : null;

    if (readOnly) {
      return (
        <div>
          <label className="block text-sm font-medium text-white">{label}</label>
          <div className="mt-2">
            {previewUrl ? (
              isPdf ? (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-emerald-400 hover:text-emerald-300 bg-slate-800/80 px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-700/50 transition-colors"
                >
                  <DocumentTextIcon className="w-5 h-5 text-emerald-400" />
                  <span>Visualizar PDF ({typeof file === 'string' ? 'Salvo' : file.name})</span>
                </a>
              ) : (
                <div className="relative group max-w-xs overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
                  <img src={previewUrl} alt={label} className="h-28 w-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white text-xs font-medium bg-slate-900/80 px-2 py-1 rounded"
                    >
                      Ver imagem completa
                    </a>
                  </div>
                </div>
              )
            ) : (
              <span className="text-slate-400 italic text-sm">Sem arquivo</span>
            )}
          </div>
        </div>
      );
    }

    return (
      <div>
        <label className={labelClasses}>{label}</label>
        <div className="mt-1 space-y-3">
          <div className="flex items-center">
            <label className="cursor-pointer bg-slate-600 py-2 px-3 border border-slate-500 rounded-md shadow-sm text-sm leading-4 font-medium text-slate-200 hover:bg-slate-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors">
              <span>{file ? 'Alterar arquivo' : 'Selecionar arquivo'}</span>
              <input id={name} name={name} type="file" className="sr-only" onChange={handleFileChange} accept={accept} />
            </label>
            {file && (
              <button
                type="button"
                onClick={() => handleRemoveFile(name)}
                className="ml-3 text-red-400 hover:text-red-300 text-sm flex items-center gap-1 transition-colors"
              >
                <TrashIcon className="w-4 h-4" /> Remover
              </button>
            )}
            {!file && <span className="ml-3 text-xs text-slate-400">Nenhum arquivo selecionado</span>}
          </div>

          {previewUrl && (
            <div className="mt-2">
              {isPdf ? (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs text-emerald-400 hover:text-emerald-300 bg-slate-800/80 px-3 py-1.5 rounded border border-slate-700 hover:bg-slate-700/50 transition-colors"
                >
                  <DocumentTextIcon className="w-4 h-4 text-emerald-400" />
                  <span className="max-w-[200px] truncate">{typeof file === 'string' ? 'Arquivo existente' : file.name}</span>
                </a>
              ) : (
                <div className="relative group max-w-[120px] overflow-hidden rounded border border-slate-700 bg-slate-800 shadow">
                  <img src={previewUrl} alt={label} className="h-16 w-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white text-[10px] font-medium bg-slate-900/80 px-1 py-0.5 rounded"
                    >
                      Ver
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderPhotoUploader = (readOnly = false) => {
    if (readOnly) {
      return (
        <div>
          <label className="block text-sm font-medium text-white">Galeria de Fotos</label>
          {(lote.fotos || []).length > 0 ? (
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {(lote.fotos || []).map((photo, index) => (
                <div key={index} className="relative group">
                  <img
                    src={typeof photo === 'string' ? photo : URL.createObjectURL(photo)}
                    alt={`Foto ${index + 1}`}
                    className="h-24 w-full object-cover rounded-md border border-slate-600"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-md flex items-center justify-center">
                    <span className="text-white text-xs">Foto {index + 1}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-1 text-base text-slate-100 italic">Sem fotos</div>
          )}
        </div>
      );
    }

    return (
      <div>
        <label className={labelClasses}>Galeria de Fotos</label>
        <div className="mt-1 flex items-center">
          <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 py-2 px-4 border border-emerald-500 rounded-md shadow-sm text-sm font-medium text-white transition-colors">
            <span>{(lote.fotos && lote.fotos.length > 0) ? `Adicionar mais fotos (${lote.fotos.length} atual)` : 'Adicionar fotos...'}</span>
            <input id="fotos" name="fotos" type="file" multiple className="sr-only" onChange={handleMultipleFileChange} accept="image/*" />
          </label>
        </div>
        {(lote.fotos || []).length > 0 && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {(lote.fotos || []).map((photo, index) => (
              <div key={index} className="relative group">
                <img
                  src={typeof photo === 'string' ? photo : URL.createObjectURL(photo)}
                  alt={`Preview ${index + 1}`}
                  className="h-32 w-full object-cover rounded-md border-2 border-slate-600"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  className="absolute top-2 right-2 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-700 shadow-lg transition-colors"
                  title="Remover foto"
                >
                  ×
                </button>
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2 rounded-b-md">
                  <span className="text-white text-xs font-medium">Foto {index + 1}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderPlantaUploader = (readOnly = false) => {
    const resolvedPlantas = lote.mapasLote && Array.isArray(lote.mapasLote) && lote.mapasLote.length > 0
      ? lote.mapasLote
      : lote.mapaLote
      ? [lote.mapaLote]
      : [];

    if (readOnly) {
      return (
        <div>
          <label className="block text-sm font-medium text-white">Planta do Lote</label>
          {resolvedPlantas.length > 0 ? (
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {resolvedPlantas.map((planta, index) => {
                const isPdf = typeof planta === 'string'
                  ? (planta.split('?')[0].toLowerCase().endsWith('.pdf') || planta.toLowerCase().includes('.pdf'))
                  : (planta.type === 'application/pdf' || planta.name.toLowerCase().endsWith('.pdf'));
                return (
                  <div key={index} className="relative group aspect-square rounded-lg border border-slate-600 bg-slate-800/40 flex flex-col items-center justify-center overflow-hidden">
                    {isPdf ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 p-2 text-center">
                        <DocumentTextIcon className="w-8 h-8 text-emerald-400" />
                        <span className="text-[10px] font-bold text-white uppercase tracking-wider">Ver PDF</span>
                      </div>
                    ) : (
                      <img
                        src={typeof planta === 'string' ? planta : URL.createObjectURL(planta)}
                        alt={`Planta ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-1 text-base text-slate-100 italic">Sem plantas</div>
          )}
        </div>
      );
    }

    return (
      <div>
        <label className={labelClasses}>Planta do Lote</label>
        <div className="mt-1 flex items-center">
          <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 py-2 px-4 border border-emerald-500 rounded-md shadow-sm text-sm font-medium text-white transition-colors">
            <span>{(resolvedPlantas.length > 0) ? `Adicionar mais plantas (${resolvedPlantas.length} atual)` : 'Adicionar plantas...'}</span>
            <input id="mapasLote" name="mapasLote" type="file" multiple className="sr-only" onChange={handleMultiplePlantasChange} accept="image/*,.pdf" />
          </label>
        </div>
        {resolvedPlantas.length > 0 && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {resolvedPlantas.map((planta, index) => {
              const isPdf = typeof planta === 'string'
                ? (planta.split('?')[0].toLowerCase().endsWith('.pdf') || planta.toLowerCase().includes('.pdf'))
                : (planta.type === 'application/pdf' || planta.name.toLowerCase().endsWith('.pdf'));

              return (
                <div key={index} className="relative group aspect-square rounded-lg border-2 border-slate-600 bg-slate-800/40 flex flex-col items-center justify-center overflow-hidden animate-fade-in">
                  {isPdf ? (
                    <div className="flex flex-col items-center justify-center gap-1.5 p-2 text-center">
                      <DocumentTextIcon className="w-8 h-8 text-emerald-400" />
                      <span className="text-[10px] font-bold text-white uppercase tracking-wider">Ver PDF</span>
                    </div>
                  ) : (
                    <img
                      src={typeof planta === 'string' ? planta : URL.createObjectURL(planta)}
                      alt={`Preview ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => removePlanta(index)}
                    className="absolute top-2 right-2 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-700 shadow-lg transition-colors"
                    title="Remover planta"
                  >
                    ×
                  </button>
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2 rounded-b-md">
                    <span className="text-white text-xs font-medium">Planta {index + 1}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderVideoList = (readOnly = false) => {
    if (readOnly) {
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-white">Vídeos (Links)</label>
            <div className="mt-1 text-base text-white">
              {(lote.videos || []).filter(v => v).length > 0 ? `${(lote.videos || []).filter(v => v).length} vídeo(s)` : <span className="text-slate-100 italic">Sem vídeos</span>}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-white">Vídeos (Arquivos)</label>
            <div className="mt-1 text-base text-white">
              {(lote.videoFiles || []).length > 0 ? `${lote.videoFiles?.length} arquivo(s)` : <span className="text-slate-100 italic">Sem arquivos</span>}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div>
          <label className={labelClasses}>Vídeos (Links do YouTube, etc.)</label>
          {(lote.videos || []).map((url, index) => (
            <div key={index} className="flex items-center gap-2 mt-2">
              <input
                type="url"
                placeholder="https://..."
                value={url}
                onChange={(e) => handleUrlListChange(index, e.target.value)}
                className={`flex-grow ${fieldClasses}`}
              />
              {(lote.videos || []).length > 1 && (
                <button type="button" onClick={() => removeUrlListItem(index)} className="text-red-500 hover:text-red-400">
                  <MinusCircleIcon />
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={addUrlListItem} className="mt-2 flex items-center gap-2 text-sm font-medium text-emerald-400 hover:text-emerald-300">
            <PlusIcon /> Adicionar Link de Vídeo
          </button>
        </div>

        <div className="border-t border-slate-700/50 pt-4">
          <label className={labelClasses}>Vídeos (Upload de Arquivos)</label>
          <div className="mt-1 flex items-center">
            <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 py-2 px-4 border border-emerald-500 rounded-md shadow-sm text-sm font-medium text-white transition-colors">
              <span>{(lote.videoFiles && lote.videoFiles.length > 0) ? `Adicionar mais vídeos (${lote.videoFiles.length} atual)` : 'Adicionar arquivos de vídeo...'}</span>
              <input
                type="file"
                multiple
                accept="video/*"
                className="sr-only"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  setLote(prev => ({ ...prev, videoFiles: [...(prev.videoFiles || []), ...files] }));
                }}
              />
            </label>
          </div>
          {lote.videoFiles && lote.videoFiles.length > 0 && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(lote.videoFiles || []).map((v, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-md border border-slate-600">
                  <div className="flex items-center gap-3">
                    <VideoCameraIcon className="w-5 h-5 text-emerald-400" />
                    <span className="text-sm text-white truncate max-w-[150px]">
                      {typeof v === 'string' ? `Vídeo ${i + 1}` : v.name}
                    </span>
                  </div>
                  <button 
                    type="button"
                    onClick={() => {
                      const newFiles = [...(lote.videoFiles || [])];
                      newFiles.splice(i, 1);
                      setLote(prev => ({ ...prev, videoFiles: newFiles }));
                    }}
                    className="text-red-400 hover:text-red-300"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderDocumentList = (readOnly = false) => {
    const formatFileSize = (bytes: number) => {
      if (bytes < 1024) return bytes + ' B';
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    if (readOnly) {
      return (
        <div>
          <label className="block text-sm font-medium text-white">Outros Documentos</label>
          {(lote.documentos || []).length > 0 ? (
            <div className="mt-2 space-y-2">
              {(lote.documentos || []).map((doc: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-md border border-slate-600">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex-shrink-0 w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{doc.nome}</p>
                      <p className="text-xs text-white">{doc.tamanho ? formatFileSize(doc.tamanho) : 'Tamanho desconhecido'}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-1 text-base text-slate-100 italic">Sem documentos</div>
          )}
        </div>
      );
    }

    return (
      <div>
        <label className={labelClasses}>Outros Documentos</label>
        <div className="mt-1 flex items-center">
          <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 py-2 px-4 border border-emerald-500 rounded-md shadow-sm text-sm font-medium text-white transition-colors">
            <span>{(lote.documentos && lote.documentos.length > 0) ? `Adicionar mais documentos (${lote.documentos.length} atual)` : 'Adicionar documentos...'}</span>
            <input
              type="file"
              multiple
              className="sr-only"
              onChange={handleDocumentUpload}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.zip,.rar"
            />
          </label>
        </div>
        {(lote.documentos || []).length > 0 && (
          <div className="mt-4 space-y-2">
            {(lote.documentos || []).map((doc: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-md border border-slate-600 hover:border-emerald-500/50 transition-colors group">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="flex-shrink-0 w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{doc.nome}</p>
                    <p className="text-xs text-white">{doc.tamanho ? formatFileSize(doc.tamanho) : 'Tamanho desconhecido'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {doc.arquivo && (
                    <button
                      type="button"
                      onClick={() => {
                        const url = URL.createObjectURL(doc.arquivo);
                        window.open(url, '_blank');
                      }}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs rounded-md transition-colors"
                      title="Visualizar documento"
                    >
                      Visualizar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeDocument(index)}
                    className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
                    title="Remover documento"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };


  const readOnly = (index: number) => activeSection !== index;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white uppercase">{existingLote?.id ? 'Editar Terreno/Lote' : 'Novo Cadastro'}</h2>
          <p className="text-white">Preencha as informações nas seções abaixo.</p>
        </div>
        <div className="flex gap-4">
          <button type="button" onClick={onCancel} className="bg-slate-700 text-slate-200 px-6 py-2.5 rounded-lg hover:bg-slate-600 transition border border-slate-600 font-medium">Cancelar</button>
          <button 
            type="button" 
            disabled={isSaving}
            onClick={(e) => { e.preventDefault(); handleSubmit(e as any); }} 
            className={`${isSaving ? 'bg-slate-600 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'} text-white px-6 py-2.5 rounded-lg transition font-bold shadow-lg shadow-emerald-900/30 flex items-center gap-2`}
          >
            {isSaving ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Salvando...
              </>
            ) : (
              existingLote?.id ? 'Salvar Alterações' : 'Finalizar Cadastro'
            )}
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <FormSection
          title={lote.tipoAtivo === 'Terreno' ? 'Identificação do Terreno' : 'Informações do Empreendimento'}
          index={1}
          isActive={activeSection === 1}
          onToggle={() => toggleSection(1)}
          onInsertData={() => setInsertModal({
            isOpen: true,
            sectionIndex: 1,
            sectionName: lote.tipoAtivo === 'Terreno' ? 'Identificação do Terreno' : 'Informações do Empreendimento',
            placeholder: `Exemplo de formato:
Nome/Identificação: Residencial Bella Vista
Endereço: Rodovia CE-085, Km 12
Bairro: Centro
Cidade: Paracuru
Estado (UF): CE
Vocação: Urbano
Metragem (m²): 360
Quadra: A
Lote Nº: 14
Finalidade: Residência
Link KML: https://maps.google.com/?q=...
Site: www.bellavista.com.br
E-mail: contato@bellavista.com.br
Entorno: Próximo à praia, com asfalto e energia`,
            parseFn: parseSection1,
            fieldLabels: section1Labels
          })}
        >
          <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-700/30 p-4 rounded-lg border border-slate-600/50 gap-4">
            <div>
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                🏘️ Vincular Loteamento/Empreendimento Existente
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5 font-medium">
                Escolha um loteamento já registrado para preencher os dados de empreendimento e incorporadora automaticamente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsEmpreendimentoFinderOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] duration-150 shrink-0"
            >
              🔍 Buscar Loteamento
            </button>
          </div>
          <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6 mb-6 p-4 bg-slate-700/50 rounded-lg border border-slate-600/50">
            <div className="sm:col-span-3">
              {renderField('Tipo de Ativo', 'tipoAtivo', 'select', true, ['Lote', 'Terreno'], readOnly(1))}
            </div>
            {lote.tipoAtivo === 'Terreno' && (
              <div className="sm:col-span-3">
                {renderField('Tipo de Proprietário', 'tipoProprietario', 'select', true, ['Incorporadora', 'Particular'], readOnly(1))}
              </div>
            )}
            <div className="sm:col-span-6 mt-2 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
              <div className="flex items-center gap-3">
                <input
                  id="isAcquisition"
                  name="isAcquisition"
                  type="checkbox"
                  checked={lote.status === 'Aquisição'}
                  disabled={readOnly(1)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setLote(prev => ({ ...prev, status: checked ? 'Aquisição' : 'pendente' }));
                  }}
                  className="h-5 w-5 text-emerald-600 bg-slate-700 border-slate-600 rounded focus:ring-emerald-500"
                />
                <label htmlFor="isAcquisition" className="text-emerald-400 font-bold">
                  Assinalar como Aquisição (Ir direto para Pipeline)
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            <div className="sm:col-span-6">{renderField(lote.tipoAtivo === 'Terreno' ? 'Nome/Identificação' : 'Nome do Empreendimento', 'nomeEmpreendimento', 'text', true, undefined, readOnly(1))}</div>
            <div className="sm:col-span-6">{renderField('Endereço', 'enderecoEmpreendimento', 'text', false, undefined, readOnly(1))}</div>
            <div className="sm:col-span-2">{renderField('Bairro', 'bairro', 'text', true, undefined, readOnly(1))}</div>
            <div className="sm:col-span-2">{renderField('Cidade', 'cidade', 'text', true, undefined, readOnly(1))}</div>
            <div className="sm:col-span-2">{renderField('Estado (UF)', 'estado', 'text', true, undefined, readOnly(1))}</div>
            <div className="sm:col-span-2">{renderField('Vocação', 'vocacaoLote', 'select', true, ['Urbano', 'Rural', 'Turístico', 'Misto'], readOnly(1))}</div>
            <div className="sm:col-span-1">{renderField('Metragem (m²)', 'metragem', 'number', false, undefined, readOnly(1))}</div>
            <div className="sm:col-span-1">{renderField('Quadra', 'quadra', 'text', false, undefined, readOnly(1))}</div>
            <div className="sm:col-span-1">{renderField('Lote Nº', 'numero', 'text', false, undefined, readOnly(1))}</div>
            <div className="sm:col-span-1">{renderField('Finalidade', 'finalidade', 'select', false, ['Residência', 'Casa Litoral', 'Chalé', 'Chácara', 'Comercial', 'Industrial', 'Vertical', 'Multifamiliar', 'Resort', 'Condomínio Industrial'], readOnly(1))}</div>
            <div className="sm:col-span-3">{renderField('Link KML (Opcional)', 'linkKML', 'url', false, undefined, readOnly(1))}</div>
            <div className="sm:col-span-3">{renderField('Site', 'siteEmpreendimento', 'url', false, undefined, readOnly(1))}</div>
            <div className="sm:col-span-3">{renderField('E-mail (Geral)', 'emailEmpreendimento', 'email', false, undefined, readOnly(1))}</div>
            <div className="sm:col-span-6">{renderFileInput('Mapa de Lotes/Localização (Imagem/PDF)', 'mapaLotes', 'image/*,.pdf', readOnly(1))}</div>
            <div className="sm:col-span-6">{renderField(lote.tipoAtivo === 'Terreno' ? 'Entorno / Pontos de Referência' : 'Entorno do Empreendimento', 'entornoEmpreendimento', 'textarea', false, undefined, readOnly(1))}</div>
          </div>
        </FormSection>

        <FormSection
          title="Dados da Incorporadora"
          index={2}
          isActive={activeSection === 2}
          onToggle={() => toggleSection(2)}
          onInsertData={() => setInsertModal({
            isOpen: true,
            sectionIndex: 2,
            sectionName: 'Dados da Incorporadora',
            placeholder: `Exemplo de formato:
Nome da Incorporadora: Incorporadora Lotenza Ltda
CNPJ: 12.345.678/0001-90
Endereço da Incorporadora: Av. Santos Dumont, 1200
E-mail: contato@lotenza.com.br
Telefone: (85) 3222-1111
WhatsApp: (85) 99999-8888
Site: www.lotenza.com.br`,
            parseFn: parseSection2,
            fieldLabels: section2Labels
          })}
        >
          <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            <div className="sm:col-span-3">{renderField('Nome da Incorporadora', 'nomeIncorporadora', 'text', false, undefined, readOnly(2))}</div>
            <div className="sm:col-span-3">{renderField('CNPJ', 'cnpjIncorporadora', 'text', false, undefined, readOnly(2))}</div>
            <div className="sm:col-span-6">{renderField('Endereço da Incorporadora', 'enderecoIncorporadora', 'text', false, undefined, readOnly(2))}</div>
            <div className="sm:col-span-2">{renderField('E-mail', 'emailIncorporadora', 'email', false, undefined, readOnly(2))}</div>
            <div className="sm:col-span-2">{renderField('Telefone', 'telefoneIncorporadora', 'tel', false, undefined, readOnly(2))}</div>
            <div className="sm:col-span-2">{renderField('WhatsApp', 'whatsappIncorporadora', 'tel', false, undefined, readOnly(2))}</div>
            <div className="sm:col-span-3">{renderField('Site', 'siteIncorporadora', 'url', false, undefined, readOnly(2))}</div>
            <div className="sm:col-span-3">{renderFileInput('Logo da Incorporadora', 'logoIncorporadora', 'image/*', readOnly(2))}</div>
          </div>
        </FormSection>

        <FormSection
          title="Dados do Proprietário"
          index={3}
          isActive={activeSection === 3}
          onToggle={() => toggleSection(3)}
          onInsertData={() => setInsertModal({
            isOpen: true,
            sectionIndex: 3,
            sectionName: 'Dados do Proprietário',
            placeholder: `Exemplo de formato:
Nome do Proprietário: João da Silva
CPF: 123.456.789-00
Endereço Completo: Rua das Flores, 123
E-mail: joao@gmail.com
Telefone: (85) 3333-2222
WhatsApp: (85) 98888-7777
Profissão: Engenheiro
Estado Civil: Casado
Cônjuge: Maria da Silva`,
            parseFn: parseSection3,
            fieldLabels: section3Labels
          })}
        >
          <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            <div className="sm:col-span-3">{renderField('Nome do Proprietário', 'nomeProprietario', 'text', false, undefined, readOnly(3))}</div>
            <div className="sm:col-span-3">{renderField('CPF', 'cpfProprietario', 'text', false, undefined, readOnly(3))}</div>
            <div className="sm:col-span-6">{renderField('Endereço Completo', 'enderecoProprietario', 'text', false, undefined, readOnly(3))}</div>
            <div className="sm:col-span-2">{renderField('E-mail', 'emailProprietario', 'email', false, undefined, readOnly(3))}</div>
            <div className="sm:col-span-2">{renderField('Telefone', 'telefoneProprietario', 'tel', false, undefined, readOnly(3))}</div>
            <div className="sm:col-span-2">{renderField('WhatsApp', 'whatsappProprietario', 'tel', false, undefined, readOnly(3))}</div>
            <div className="sm:col-span-2">{renderField('Profissão', 'profissaoProprietario', 'text', false, undefined, readOnly(3))}</div>
            <div className="sm:col-span-2">{renderField('Estado Civil', 'estadoCivilProprietario', 'text', false, undefined, readOnly(3))}</div>
            <div className="sm:col-span-2">{renderField('Cônjuge (se houver)', 'conjugeProprietario', 'text', false, undefined, readOnly(3))}</div>
          </div>
        </FormSection>

        <FormSection
          title="Valores e Condições de Pagamento"
          index={4}
          isActive={activeSection === 4}
          onToggle={() => toggleSection(4)}
          onInsertData={() => setInsertModal({
            isOpen: true,
            sectionIndex: 4,
            sectionName: 'Valores e Condições de Pagamento',
            placeholder: `Exemplo de formato:
Valor à Vista: R$ 150.000,00
Valor Parcelado: R$ 170.000,00
Valor de Entrada: R$ 15.000,00
Nº de Parcelas: 120
Valor da Parcela: R$ 1.291,66
Observações de Pagamento: Parcelas corrigidas pelo IPCA anualmente`,
            parseFn: parseSection4,
            fieldLabels: section4Labels
          })}
        >
          <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            <div className="sm:col-span-2">
              {readOnly(4) ? renderField('Valor à Vista', 'valorAVista', 'number', true, undefined, true) : (
                <CurrencyInput
                  label="Valor à Vista"
                  name="valorAVista"
                  value={lote.valorAVista || 0}
                  onChange={handleCurrencyChange}
                  required={true}
                  className={fieldClasses}
                  labelClassName={labelClasses}
                />
              )}
            </div>
            <div className="sm:col-span-2">
              {readOnly(4) ? renderField('Valor Parcelado', 'valorParcelado', 'number', false, undefined, true) : (
                <CurrencyInput
                  label="Valor Parcelado"
                  name="valorParcelado"
                  value={lote.valorParcelado || 0}
                  onChange={handleCurrencyChange}
                  className={fieldClasses}
                  labelClassName={labelClasses}
                />
              )}
            </div>
            <div className="sm:col-span-2">
              {readOnly(4) ? renderField('Valor de Entrada', 'valorEntrada', 'number', false, undefined, true) : (
                <CurrencyInput
                  label="Valor de Entrada"
                  name="valorEntrada"
                  value={lote.valorEntrada || 0}
                  onChange={handleCurrencyChange}
                  className={fieldClasses}
                  labelClassName={labelClasses}
                />
              )}
            </div>
            <div className="sm:col-span-3">{renderField('Nº de Parcelas', 'numeroParcelas', 'number', false, undefined, readOnly(4))}</div>
            <div className="sm:col-span-3">
              {readOnly(4) ? renderField('Valor da Parcela', 'valorParcela', 'number', false, undefined, true) : (
                <CurrencyInput
                  label="Valor da Parcela"
                  name="valorParcela"
                  value={lote.valorParcela || 0}
                  onChange={handleCurrencyChange}
                  className={fieldClasses}
                  labelClassName={labelClasses}
                />
              )}
            </div>
            <div className="sm:col-span-6">{renderField('Observações de Pagamento', 'obsCondicoesPagamento', 'textarea', false, undefined, readOnly(4))}</div>
          </div>
        </FormSection>

        <FormSection
          title="Dados do Corretor"
          index={5}
          isActive={activeSection === 5}
          onToggle={() => toggleSection(5)}
          onInsertData={() => setInsertModal({
            isOpen: true,
            sectionIndex: 5,
            sectionName: 'Dados do Corretor',
            placeholder: `Exemplo de formato:
Nome do Corretor: Roberto Souza
CRECI: 12345-F
Telefone: (85) 3444-5555
E-mail: roberto.creci@gmail.com
WhatsApp: (85) 97777-6666
Instagram (URL): https://instagram.com/robertocorretor
Link da Conversa (WhatsApp): https://wa.me/5585977776666
Observações: Corretor credenciado especializado na região norte`,
            parseFn: parseSection5,
            fieldLabels: section5Labels
          })}
        >
          <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-700/30 p-4 rounded-lg border border-slate-600/50 gap-4">
            <div>
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                👤 Vincular Corretor Cadastrado
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5 font-medium">
                Escolha um corretor já registrado na plataforma para preencher os dados automaticamente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCorretorFinderOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] duration-150 shrink-0"
            >
              🔍 Buscar Corretor
            </button>
          </div>
          <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            <div className="sm:col-span-3">{renderField('Nome do Corretor', 'nomeCorretor', 'text', true, undefined, readOnly(5))}</div>
            <div className="sm:col-span-3">{renderField('CRECI', 'creci', 'text', true, undefined, readOnly(5))}</div>
            <div className="sm:col-span-2">{renderField('Telefone', 'telefoneCorretor', 'tel', true, undefined, readOnly(5))}</div>
            <div className="sm:col-span-2">{renderField('E-mail', 'emailCorretor', 'email', true, undefined, readOnly(5))}</div>
            <div className="sm:col-span-2">{renderField('WhatsApp', 'whatsappCorretor', 'tel', false, undefined, readOnly(5))}</div>
            <div className="sm:col-span-3">{renderField('Instagram (URL)', 'instagramCorretor', 'url', false, undefined, readOnly(5))}</div>
            <div className="sm:col-span-3">{renderField('Link da Conversa (WhatsApp)', 'linkWhatsappCorretor', 'url', false, undefined, readOnly(5))}</div>
            <div className="sm:col-span-6">{renderFileInput('Foto do Corretor', 'fotoCorretor', 'image/*', readOnly(5))}</div>
            <div className="sm:col-span-6">{renderField('Observações', 'obsCorretor', 'textarea', false, undefined, readOnly(5))}</div>
          </div>
        </FormSection>

        <FormSection title={`Mídia do ${lote.tipoAtivo || 'Lote'}`} index={6} isActive={activeSection === 6} onToggle={() => toggleSection(6)}>
          <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            <div className="sm:col-span-6">{renderFileInput(`Foto da Unidade/${lote.tipoAtivo || 'Lote'}`, 'fotoLote', 'image/*,.pdf', readOnly(6))}</div>
            <div className="sm:col-span-6 border-t border-slate-700 pt-6">{renderPlantaUploader(readOnly(6))}</div>
            <div className="sm:col-span-6">{renderField('Link Earth/Maps', 'linkGoogleMaps', 'url', true, undefined, readOnly(6))}</div>
            <div className="sm:col-span-6 border-t border-slate-700 pt-6">{renderPhotoUploader(readOnly(6))}</div>
            <div className="sm:col-span-6 border-t border-slate-700 pt-6">{renderVideoList(readOnly(6))}</div>
            <div className="sm:col-span-6 border-t border-slate-700 pt-6">{renderDocumentList(readOnly(6))}</div>
            <div className="sm:col-span-6">{renderFileInput('PDF Comercial / Apresentação', 'pdfComercial', '.pdf', readOnly(6))}</div>
          </div>
        </FormSection>
      </form>

      {insertModal && insertModal.isOpen && (
        <AIFormInsertModal
          isOpen={insertModal.isOpen}
          onClose={() => setInsertModal(null)}
          sectionName={insertModal.sectionName}
          placeholder={insertModal.placeholder}
          parseFn={insertModal.parseFn}
          fieldLabels={insertModal.fieldLabels}
          onConfirm={(parsedFields) => {
            setLote(prev => ({ ...prev, ...parsedFields }));
            setActiveSection(insertModal.sectionIndex);
            setInsertModal(null);
          }}
        />
      )}

      {isCorretorFinderOpen && (
        <CorretorFinderModal
          isOpen={isCorretorFinderOpen}
          onClose={() => setIsCorretorFinderOpen(false)}
          corretores={combinedCorretores}
          onSelect={(corretor) => {
            setLote(prev => ({
              ...prev,
              nomeCorretor: corretor.nome,
              creci: corretor.creci || '',
              telefoneCorretor: corretor.telefone || '',
              emailCorretor: corretor.email || '',
              whatsappCorretor: corretor.whatsapp || '',
              instagramCorretor: corretor.instagram || '',
              linkWhatsappCorretor: corretor.linkWhatsapp || '',
              fotoCorretor: corretor.foto || undefined,
              obsCorretor: corretor.observacoes || '',
            }));
            setActiveSection(5); // Auto-expand Section 5 to edit mode
            setIsCorretorFinderOpen(false);
          }}
        />
      )}

      {isEmpreendimentoFinderOpen && (
        <EmpreendimentoFinderModal
          isOpen={isEmpreendimentoFinderOpen}
          onClose={() => setIsEmpreendimentoFinderOpen(false)}
          lotes={lotes}
          onSelect={(selectedLote) => {
            setLote(prev => ({
              ...prev,
              // Empreendimento Info
              nomeEmpreendimento: selectedLote.nomeEmpreendimento || '',
              enderecoEmpreendimento: selectedLote.enderecoEmpreendimento || '',
              bairro: selectedLote.bairro || '',
              cidade: selectedLote.cidade || '',
              estado: selectedLote.estado || '',
              siteEmpreendimento: selectedLote.siteEmpreendimento || '',
              emailEmpreendimento: selectedLote.emailEmpreendimento || '',
              entornoEmpreendimento: selectedLote.entornoEmpreendimento || '',
              linkKML: selectedLote.linkKML || '',
              vocacaoLote: selectedLote.vocacaoLote || 'Urbano',
              finalidade: selectedLote.finalidade || '',
              statusInfraestrutura: selectedLote.statusInfraestrutura || StatusInfraestrutura.NaoIniciada,
              descricaoInfraestrutura: selectedLote.descricaoInfraestrutura || '',
              prazoEntregaInfra: selectedLote.prazoEntregaInfra || '',
              dataLiberacaoConstrucao: selectedLote.dataLiberacaoConstrucao || '',
              regrasConstrucao: selectedLote.regrasConstrucao || '',
              tipoConstrucaoPermitida: selectedLote.tipoConstrucaoPermitida || '',
              limitePavimentos: selectedLote.limitePavimentos || 0,
              taxaOcupacao: selectedLote.taxaOcupacao || 0,
              topografia: selectedLote.topografia || Topografia.Plano,
              levantamentoTopografico: selectedLote.levantamentoTopografico || false,
              mapaLotes: selectedLote.mapaLotes || undefined,

              // Incorporadora Info
              nomeIncorporadora: selectedLote.nomeIncorporadora || '',
              enderecoIncorporadora: selectedLote.enderecoIncorporadora || '',
              cnpjIncorporadora: selectedLote.cnpjIncorporadora || '',
              emailIncorporadora: selectedLote.emailIncorporadora || '',
              siteIncorporadora: selectedLote.siteIncorporadora || '',
              whatsappIncorporadora: selectedLote.whatsappIncorporadora || '',
              telefoneIncorporadora: selectedLote.telefoneIncorporadora || '',
              logoIncorporadora: selectedLote.logoIncorporadora || undefined,
            }));
            setActiveSection(1); // Auto-expand Section 1
            setIsEmpreendimentoFinderOpen(false);
          }}
        />
      )}
    </div>
  );
};

interface AIFormInsertModalProps {
  isOpen: boolean;
  onClose: () => void;
  sectionName: string;
  placeholder: string;
  parseFn: (text: string) => Partial<Lote>;
  fieldLabels: Record<string, string>;
  onConfirm: (data: Partial<Lote>) => void;
}

const AIFormInsertModal: React.FC<AIFormInsertModalProps> = ({
  isOpen,
  onClose,
  sectionName,
  placeholder,
  parseFn,
  fieldLabels,
  onConfirm
}) => {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<Partial<Lote> | null>(null);

  if (!isOpen) return null;

  const handleExtract = () => {
    if (!text.trim()) {
      setError('Por favor, insira o texto com as informações.');
      setParsedData(null);
      return;
    }
    setError(null);
    try {
      const data = parseFn(text);
      setParsedData(data);
      if (Object.keys(data).length === 0) {
        setError('Nenhum campo detectado. Certifique-se de usar o formato "Campo: Valor".');
      }
    } catch (err: any) {
      console.error(err);
      setError('Erro ao processar o texto. Verifique se o formato está correto.');
      setParsedData(null);
    }
  };

  const handleConfirm = () => {
    if (!parsedData || Object.keys(parsedData).length === 0) {
      setError('Primeiro analise o texto para gerar os campos.');
      return;
    }
    onConfirm(parsedData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-5 border-b border-slate-700 flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">📋 Inserir Dados - {sectionName}</h3>
            <p className="text-xs text-slate-400 mt-0.5">Cole as informações brutas para preenchimento automático.</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white text-xl font-bold w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-800">✕</button>
        </div>
        
        <div className="p-5 space-y-4 flex-1 overflow-y-auto max-h-[calc(80vh-140px)]">
          <p className="text-xs text-slate-300 leading-relaxed">
            Cole abaixo o texto com as informações no formato <span className="font-semibold text-white">"Campo: Valor"</span> (uma informação por linha).
            O sistema tentará identificar e preencher os campos correspondentes desta seção.
          </p>
          
          <textarea
            value={text}
            onChange={e => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            placeholder={placeholder}
            className="w-full h-48 p-3 bg-slate-800 text-white border border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 placeholder:text-slate-600 text-xs font-mono resize-none leading-relaxed"
          />

          <div className="flex justify-start">
            <button
              type="button"
              onClick={handleExtract}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] duration-150"
            >
              🤖 Analisar Texto
            </button>
          </div>
          
          {error && (
            <div className="p-3 bg-red-900/30 border border-red-500/30 text-red-400 text-xs rounded-xl">
              ⚠️ {error}
            </div>
          )}

          {parsedData && (
            <div className="mt-4 border border-slate-700 rounded-xl bg-slate-800/30 p-4 space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Campos Detectados:</h4>
              {Object.keys(parsedData).length === 0 ? (
                <p className="text-xs text-amber-400">Nenhum campo detectado. Verifique a formatação do texto (deve conter "Campo: Valor").</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {Object.entries(parsedData).map(([key, val]) => {
                    let displayVal = '';
                    if (typeof val === 'number') {
                      if (key.toLowerCase().includes('valor') || key.toLowerCase().includes('vista') || key.toLowerCase().includes('entrada') || key.toLowerCase().includes('parcela')) {
                        displayVal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
                      } else {
                        displayVal = val.toLocaleString('pt-BR');
                      }
                    } else if (typeof val === 'boolean') {
                      displayVal = val ? 'Sim' : 'Não';
                    } else {
                      displayVal = String(val);
                    }
                    return (
                      <div key={key} className="bg-slate-800/80 border border-slate-700 px-3 py-1.5 rounded-lg flex flex-col">
                        <span className="text-[10px] text-slate-400 font-semibold">{fieldLabels[key] || key}</span>
                        <span className="text-xs text-white font-bold truncate">{displayVal}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
        
        <div className="p-5 border-t border-slate-700 flex justify-end gap-3 bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-bold rounded-xl transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!parsedData || Object.keys(parsedData).length === 0}
            className={`px-5 py-2 text-white text-sm font-bold rounded-xl transition-colors flex items-center gap-2 ${
              (!parsedData || Object.keys(parsedData).length === 0) 
                ? 'bg-slate-700 text-slate-500 cursor-not-allowed' 
                : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
          >
            ✓ Confirmar e Preencher
          </button>
        </div>
      </div>
    </div>
  );
};

interface CorretorFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  corretores: CorretorProfile[];
  onSelect: (corretor: CorretorProfile) => void;
}

const CorretorFinderModal: React.FC<CorretorFinderModalProps> = ({
  isOpen,
  onClose,
  corretores,
  onSelect
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  const filtered = corretores.filter(c => {
    const term = searchTerm.toLowerCase();
    return (
      c.nome.toLowerCase().includes(term) ||
      (c.email && c.email.toLowerCase().includes(term)) ||
      (c.creci && c.creci.toLowerCase().includes(term))
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="p-5 border-b border-slate-700 flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">🔍 Vincular Corretor Cadastrado</h3>
            <p className="text-xs text-slate-400 mt-0.5">Selecione um corretor da plataforma para preencher os dados.</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white text-xl font-bold w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-800">✕</button>
        </div>
        
        <div className="p-5 space-y-4">
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome, e-mail ou CRECI..."
              className="w-full px-4 py-2.5 bg-slate-800 text-white border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 placeholder:text-slate-500 text-xs font-semibold"
            />
          </div>
          
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400 border border-dashed border-slate-700 rounded-xl">
                Nenhum corretor encontrado com os termos digitados.
              </div>
            ) : (
              filtered.map(corretor => (
                <button
                  key={corretor.id}
                  type="button"
                  onClick={() => onSelect(corretor)}
                  className="w-full text-left p-3.5 bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 hover:border-emerald-500/50 rounded-xl transition-all flex items-center justify-between gap-4 group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center overflow-hidden shrink-0">
                      {corretor.foto && typeof corretor.foto === 'string' ? (
                        <img src={corretor.foto} alt={corretor.nome} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm font-black text-emerald-400">{corretor.nome.substring(0, 2).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors truncate">{corretor.nome}</h4>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-[10px] text-slate-400 font-semibold">
                        {corretor.creci && <span>CRECI: {corretor.creci}</span>}
                        {corretor.telefone && <span>Tel: {corretor.telefone}</span>}
                        {corretor.email && <span className="truncate">E-mail: {corretor.email}</span>}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] bg-slate-755 text-slate-300 px-2 py-1 rounded font-bold shrink-0">
                    Selecionar
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
        
        <div className="p-5 border-t border-slate-700 flex justify-end bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

interface EmpreendimentoFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  lotes: Lote[];
  onSelect: (selectedLote: Lote) => void;
}

const EmpreendimentoFinderModal: React.FC<EmpreendimentoFinderModalProps> = ({
  isOpen,
  onClose,
  lotes,
  onSelect
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  // Extract unique combinations of nomeEmpreendimento and nomeIncorporadora
  const uniqueEmpreendimentos = useMemo(() => {
    const map = new Map<string, Lote>();
    (lotes || []).forEach(l => {
      if (l.nomeEmpreendimento && l.nomeEmpreendimento.trim()) {
        const key = `${l.nomeEmpreendimento.toLowerCase().trim()}|||${(l.nomeIncorporadora || '').toLowerCase().trim()}`;
        if (!map.has(key)) {
          map.set(key, l);
        }
      }
    });
    return Array.from(map.values()).sort((a, b) => a.nomeEmpreendimento.localeCompare(b.nomeEmpreendimento));
  }, [lotes]);

  const filtered = uniqueEmpreendimentos.filter(e => {
    const term = searchTerm.toLowerCase();
    return (
      e.nomeEmpreendimento.toLowerCase().includes(term) ||
      (e.nomeIncorporadora && e.nomeIncorporadora.toLowerCase().includes(term)) ||
      (e.cidade && e.cidade.toLowerCase().includes(term)) ||
      (e.estado && e.estado.toLowerCase().includes(term))
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="p-5 border-b border-slate-700 flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">🔍 Vincular Empreendimento Existente</h3>
            <p className="text-xs text-slate-400 mt-0.5">Selecione um loteamento para preencher os dados de empreendimento e incorporadora.</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white text-xl font-bold w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-800">✕</button>
        </div>
        
        <div className="p-5 space-y-4">
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome do loteamento, incorporadora ou cidade..."
              className="w-full px-4 py-2.5 bg-slate-800 text-white border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500 placeholder:text-slate-500 text-xs font-semibold"
            />
          </div>
          
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400 border border-dashed border-slate-700 rounded-xl">
                Nenhum empreendimento/loteamento encontrado com os termos digitados.
              </div>
            ) : (
              filtered.map(item => (
                <button
                  key={`${item.nomeEmpreendimento}-${item.nomeIncorporadora}`}
                  type="button"
                  onClick={() => onSelect(item)}
                  className="w-full text-left p-3.5 bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 hover:border-emerald-500/50 rounded-xl transition-all flex items-center justify-between gap-4 group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center overflow-hidden shrink-0 text-emerald-400 font-bold flex items-center justify-center">
                      🏘️
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors truncate">{item.nomeEmpreendimento}</h4>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-[10px] text-slate-400 font-semibold">
                        {item.nomeIncorporadora && <span>Inc: {item.nomeIncorporadora}</span>}
                        {item.cidade && <span>Local: {item.cidade} - {item.estado}</span>}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] bg-slate-700 text-slate-300 px-2 py-1 rounded font-bold shrink-0">
                    Selecionar
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
        
        <div className="p-5 border-t border-slate-700 flex justify-end bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

export default LotForm;