export enum StatusInfraestrutura {
  Pronta = 'Pronta',
  EmAndamento = 'Em andamento',
  NaoIniciada = 'Não iniciada'
}

export enum Topografia {
  Plano = 'Plano',
  Aclive = 'Aclive',
  Declive = 'Declive'
}

export enum TipoDocumento {
  Matricula = 'Matrícula',
  ContratoCompraVenda = 'Contrato de Compra e Venda',
  CessaoDireitos = 'Cessão de Direitos'
}

export interface Agendamento {
  id: string;
  dataHora: string; // ISO string format
  assunto: string;
  participantes: string;
  notas?: string;
  loteId: string;
  nomeEmpreendimento: string; // For display convenience
}


export interface ContactPerson {
  nome: string;
  email?: string;
  telefone?: string;
  whatsapp?: string;
  cargo?: string;
}

export interface CityHallData {
  endereco: string;
  prefeito: ContactPerson;
  secretarioInfra: ContactPerson;
  secretarioMeioAmbiente: ContactPerson;
}

export interface NetworkingData {
  empreendimento: ContactPerson[];
  incorporadora: ContactPerson[];
  corretores: ContactPerson[];
  prefeitura: CityHallData;
}

export interface DocFile {
  name: string;
  type?: string;
  file?: File;
  url?: string;
  category: 'contrato_social' | 'contrato_aquisicao' | 'licenca' | 'topografia' | 'outros';
}

// ── Diretório de municípios ─────────────────────────────────────────────────
export type CategoriaMunicipioDoc = 'Plano Diretor' | 'Zoneamento' | 'Parâmetros' | 'Licenças' | 'Mapa' | 'Lei' | 'Outro';

export type CategoriaNetworking = 'Prefeitura' | 'Cartório' | 'Parceiro' | 'Serviço' | 'Produto' | 'Associação Comunitária' | 'Outro';

export interface ContatoNetworking {
  id: string;
  categoria: CategoriaNetworking;
  nome: string;
  cargo?: string;
  telefone?: string;
  whatsapp?: string;
  email?: string;
  foto?: string;
  site?: string;
  instagram?: string;
  linkedin?: string;
  observacoes?: string;
  criadoEm: string;
}

export interface MunicipioDirDoc {
  id: string;
  name: string;
  url: string;
  uploadedAt: string;
  fileType: string;
  size?: number;
  categoria: CategoriaMunicipioDoc;
}

export interface MunicipioVizinho {
  nome: string;
  estado: string;
  distanciaKm: number;
  populacao?: number;
  pibTotal?: number;
  distanciaCapitalKm?: number;
}

export interface SecretariaMunicipal {
  id: string;
  nome: string;
  secretario?: string;
  telefone?: string;
  email?: string;
  site?: string;
  observacoes?: string;
}

export interface PessoaGoverno {
  nome?: string;
  partido?: string;
  mandato?: string;
  telefone?: string;
  whatsapp?: string;
  email?: string;
  foto?: string;
  instagram?: string;
  site?: string;
  observacoes?: string;
}

export interface PrefeituraData {
  prefeito?: PessoaGoverno;
  vicePrefeito?: PessoaGoverno;
  logo?: string;
  cnpj?: string;
  telefoneGeral?: string;
  whatsappGeral?: string;
  emailGeral?: string;
  endereco?: string;
  site?: string;
  instagram?: string;
  facebook?: string;
  linkedin?: string;
  horarioAtendimento?: string;
  secretarias?: SecretariaMunicipal[];
}

export interface MunicipioDir {
  id: string;
  municipio: string;
  estado: string;
  docs: MunicipioDirDoc[];
  networking?: ContatoNetworking[];
  observacoes?: string;
  criadoEm: string;
  atualizadoEm?: string;
  // Dados gerais
  populacao?: number;
  pibTotal?: number;
  pibPerCapita?: number;
  areaKm2?: number;
  idh?: number;
  altitudeM?: number;
  clima?: string;
  distanciaCapitalKm?: number;
  regiao?: string;
  fuso?: string;
  gentilico?: string;
  vizinhos?: MunicipioVizinho[];
  prefeitura?: PrefeituraData;
  linkMapa?: string;
}
// ────────────────────────────────────────────────────────────────────────────

export interface DocUpload {
  id: string;
  name: string;
  url: string;
  uploadedAt: string;
  fileType: string;
  size?: number;
}

export interface EmpreendimentoComparavel {
  id: string;
  nome: string;
  padrao: string;
  areaM2: number;
  valorVenda: number;
  valorM2: number;
  absorcao: 'Rápida' | 'Média' | 'Lenta';
}

export interface CidadeVizinha {
  id: string;
  nome: string;
  distanciaKm: number;
  tempoMin: number;
  acesso: string;
  importancia: string;
}

export interface FinanciamentoRecord {
  id: string;
  tipo: string; // CORRETOR, SINAL, PARCELAS
  data: string;
  parcela: string; // SINAL 01, 1, 2...
  valor: number;
  status: 'PAGO' | 'A VENCER' | 'ATRASADO';
  boleto?: string | File;
  comprovante?: string | File;
  notaFiscal?: string | File;
  showInVencer?: boolean; // manually transferred to Parcelas a Vencer tab
}

export interface Lote {
  networking?: NetworkingData;
  id: string;
  createdBy?: string;
  assignedUserIds?: string[];
  // Informações do Empreendimento
  numero?: string;
  quadra?: string;
  metragem?: number;
  nomeEmpreendimento: string;
  documentosEmpreendimento?: DocFile[];
  enderecoEmpreendimento?: string;
  bairro: string;
  cidade: string;
  estado: string;
  siteEmpreendimento?: string;
  logoEmpreendimento?: string;
  emailEmpreendimento?: string;
  entornoEmpreendimento?: string;
  linkGoogleMaps: string;
  linkKML?: string;
  latitude?: number;
  longitude?: number;
  mapaLotes?: string | File;
  mapaLote?: string | File;
  mapasLote?: (string | File)[];
  fotoLote?: string | File;
  // Dados da Incorporadora
  nomeIncorporadora: string;
  enderecoIncorporadora?: string;
  cnpjIncorporadora?: string;
  emailIncorporadora?: string;
  siteIncorporadora?: string;
  whatsappIncorporadora?: string;
  telefoneIncorporadora?: string;
  logoIncorporadora?: string | File;
  agendamentosIncorporadora?: Agendamento[];
  networkingIncorporadora?: ContatoNetworking[];
  observacoesIncorporadora?: Array<{ id: string; data: string; texto: string }>;
  // Valor do Lote
  valorAVista: number;
  valorParcelado: number;
  valorEntrada: number;
  numeroParcelas: number;
  valorParcela: number;
  obsCondicoesPagamento?: string;
  // Descontos
  descontoMultiplosLotes: boolean;
  condicoes2Lotes?: string;
  condicoes3MaisLotes?: string;
  obsDescontos?: string;
  // Lotes Estratégicos
  loteEstrategico: boolean;
  justificativaEstrategico?: string;
  conjuntoLotes: boolean;
  obsEstrategicas?: string;
  // Infraestrutura
  statusInfraestrutura: StatusInfraestrutura;
  descricaoInfraestrutura: string;
  prazoEntregaInfra: string;
  dataLiberacaoConstrucao: string;
  // Condições Construtivas
  regrasConstrucao: string;
  tipoConstrucaoPermitida: string;
  limitePavimentos: number;
  taxaOcupacao: number;
  topografia: Topografia;
  levantamentoTopografico: boolean;
  dataTopografia?: string;
  nomeTopografo?: string;
  emailTopografo?: string;
  whatsappTopografo?: string;
  urlArquivoTopografia?: string | File;
  // Documentação
  matriculaIndividual: boolean;
  tipoDocumento: TipoDocumento;
  numeroMatricula?: string;
  urlImagemMatricula?: string | File;
  obsJuridicas?: string;
  // Corretor
  nomeCorretor: string;
  creci: string;
  telefoneCorretor: string;
  emailCorretor: string;
  whatsappCorretor?: string;
  instagramCorretor?: string;
  linkWhatsappCorretor?: string;
  fotoCorretor?: string | File;
  obsCorretor?: string;

  // Campos adicionais
  endereco?: string;
  descricao?: string;
  unidadeArea?: 'm²' | 'ha';
  carneFinanciamento?: string;
  condicoesConstruir?: string;

  // Negociação
  aceitaProposta?: boolean;
  tipoPermuta?: 'Nenhuma' | 'Permuta 100%' | 'Permuta Parcial';
  descricaoPermuta?: string;

  // Mídia
  fotos?: (string | File)[];
  maps?: { title: string; image: string }[];
  videos?: string[]; // Videos are better as links due to size
  pdfComercial?: string | File;
  documentos?: Array<{
    nome: string;
    arquivo: File | string;
    tipo?: string;
    tamanho?: number;
  }>;
  // Agendamentos
  agendamentos?: Agendamento[];
  // Status do Lote
  status?: 'pendente' | 'analisado' | 'Em análise' | 'Negociando' | 'Aquisição' | 'Arquivada';

  // --- NOVOS CAMPOS PARA ANÁLISE ---

  // Contexto Geral
  tipoTerreno?: 'Urbano' | 'Rural';
  vocacaoLote?: string;
  objetivoProjeto?: string;

  // Documentação Adicional
  cartorioComarca?: string;
  dataUltimaAtualizacaoDoc?: string;
  alvaraConstrucao?: string | boolean;
  orgaoEmissorAlvara?: string;
  dataEmissaoAlvara?: string;
  urlArquivoAlvara?: string | File;
  regularizacaoCondominio?: string;
  convencaoCondominial?: string | boolean;
  regimentoInterno?: string | boolean;
  urlArquivoCondominio?: string | File;
  codigoIncra?: string;
  areaIncra?: number;
  urlArquivoIncra?: string | File;
  itrExercicio?: string;
  itrQuitacao?: boolean;
  urlArquivoItr?: string | File;
  codigoCar?: string;
  situacaoCar?: string;
  urlArquivoCar?: string | File;
  orgaoAmbiental?: string;
  urlArquivoLicencaAmbiental?: string | File;
  registroProfissionalTopografo?: string;

  // Due Diligence (Jurídico)
  tipoArea?: 'Zona Urbana' | 'Zona Rural';
  cadeiaDominialRegular?: boolean;
  onusOuGravames?: boolean;
  onusOuGravamesDesc?: string;
  existePenhoraOuRestricaoJudicial?: boolean;
  dataUltimaAtualizacaoMatricula?: string;
  existemPendenciasFiscais?: boolean;
  certidoesNegativasOk?: boolean;
  existeRegulamento?: boolean;
  restricoesConstrutivasInternas?: boolean;
  restricoesMunicipais?: boolean;
  restricoesMunicipaisDesc?: string;
  necessitaLicencaAmbiental?: boolean;
  loteEmAreaProtecao?: boolean;
  licenciamentoRegular?: boolean;

  // Engenharia (Topografia e Solo)
  curvasNivel?: boolean;
  mapaContorno?: boolean;
  analiseSolo?: boolean;
  capacidadeSuporte?: boolean;
  drenagemAdequada?: boolean;
  acessoAgua?: boolean;
  acessoEsgoto?: boolean;
  acessoEnergia?: boolean;

  // Arquitetura (Potencial) - Contexto
  perfilConstrucao?: string;

  // Arquitetura - Implantação
  estudoImplantacao?: boolean;
  aproveitamentoTopografia?: boolean;
  posicionamentoOtimizado?: boolean;
  respeitoAfastamentos?: boolean;
  implantacaoCompativel?: boolean;
  areaConstruidaCompativel?: boolean;

  // Arquitetura - Programa
  programaDefinido?: boolean;
  setorizacaoAdequada?: boolean;
  fluxosBemResolvidos?: boolean;
  flexibilidadeEspacos?: boolean;
  adaptacaoFutura?: boolean;

  // Arquitetura - Plantas/Volumetria
  plantaBaixaDesenvolvida?: boolean;
  plantaCoberturaDesenvolvida?: boolean;
  volumetriaCoerente?: boolean;
  linguagemDefinida?: boolean;
  harmoniaEntorno?: boolean;

  // Arquitetura - Conforto
  orientacaoSolar?: boolean;
  ventilacaoCruzada?: boolean;
  controleInsolacao?: boolean;
  iluminacaoNatural?: boolean;
  confortoTermico?: boolean;

  // Arquitetura - Sustentabilidade
  materiaisSustentaveis?: boolean;
  sistemaSustentavel?: boolean;
  energiaSolar?: boolean;
  captacaoChuva?: boolean;
  reusoAguas?: boolean;

  // Arquitetura - Estética/Mercado
  identidadeClara?: boolean;
  valorPercebido?: 'Baixo' | 'Médio' | 'Alto';
  potencialValorizacao?: string;
  diferencialCompetitivo?: boolean;
  adequacaoPublico?: boolean;

  // Mercado (Análise)
  localizacaoEstrategica?: 'Alta' | 'Média' | 'Baixa';
  infraestruturaConsolidada?: boolean;
  crescimentoRegional?: boolean;
  acessibilidadeGeral?: 'Boa' | 'Regular' | 'Ruim';
  qualidadeVias?: 'Asfaltada' | 'Parcial' | 'Não asfaltada';
  viasDuplicadas?: boolean;
  demandaImobiliaria?: 'Alta' | 'Média' | 'Baixa';
  demandaLocacao?: 'Alta' | 'Média' | 'Baixa';
  demandaRevenda?: 'Alta' | 'Média' | 'Baixa';
  velocidadeAbsorcao?: 'Rápida' | 'Média' | 'Lenta';
  
  // Socioeconômico
  populacaoMunicipal?: number;
  crescimentoPopulacional?: 'Crescente' | 'Estável' | 'Decrescente';
  pibMunicipal?: string;
  rendaMediaMensal?: string;
  poderCompra?: 'Baixo' | 'Médio' | 'Alto';
  diversificacaoEconomica?: 'Alta' | 'Média' | 'Baixa';
  
  // Riscos
  riscoLiquidez?: 'Baixo' | 'Médio' | 'Alto';
  riscoInadimplencia?: 'Baixo' | 'Médio' | 'Alto';
  riscoConcorrencia?: 'Baixo' | 'Médio' | 'Alto';
  sensibilidadePreco?: 'Baixa' | 'Média' | 'Alta';

  // --- NOVOS CAMPOS PARA TERRENOS E PROPRIETÁRIOS ---
  tipoAtivo?: 'Lote' | 'Terreno'; // Opcional para manter compatibilidade, default será Lote
  tipoProprietario?: 'Incorporadora' | 'Particular';
  finalidade?: string; // Residencia, casa litoral, chale, chacara, etc.
  videoFiles?: (string | File)[]; // Para upload de vários vídeos

  // Dados do Proprietário (caso Particular)
  nomeProprietario?: string;
  cpfProprietario?: string;
  rgProprietario?: string;
  emailProprietario?: string;
  telefoneProprietario?: string;
  whatsappProprietario?: string;
  enderecoProprietario?: string;
  estadoCivilProprietario?: string;
  profissaoProprietario?: string;
  conjugeProprietario?: string;

  // Financiamento
  financiamento?: FinanciamentoRecord[];
  diaVencimento?: number;
  proximoVencimento?: string;

  // SWOT e Decisão Final
  pontosFortes?: string[];
  pontosCriticos?: string[];
  pontosEstrategicos?: string[];
  decisaoFinal?: 'GO' | 'GO CONDICIONAL' | 'NO GO';
  justificativaDecisao?: string;
  horizonteEstrategico?: string;

  // Due Diligence – uploads por categoria
  docJuridicos?: DocUpload[];
  docUrbanos?: DocUpload[];
  docLicencas?: DocUpload[];
  docCondominio?: DocUpload[];
  docTopografia?: DocUpload[];
  obsAnalise?: string;

  // Pesquisa Urbanística IA
  zoneamento?: string;
  pesquisaUrbanistica?: string;
  pesquisaUrbanisticaUrls?: { titulo: string; url: string; tipo: string }[];
  pesquisaUrbanisticaData?: string;

  // Engenharia – Potencial Construtivo
  coeficienteAproveitamento?: number;
  taxaOcupacaoMaxima?: number;
  recuoFrente?: number;
  recuoFundos?: number;
  recuoLateralEsquerdo?: number;
  recuoLateralDireito?: number;
  areaPermeavelMinima?: number;
  declividade?: number;

  // Engenharia – Geotecnia
  tipoSondagem?: 'SPT' | 'CPT' | 'Rotativa' | 'Não realizada';
  numeroFurosSondagem?: number;
  nivelAgua?: number;
  tipoSolo?: string;
  recomendacaoFundacao?: 'Sapata' | 'Estaca' | 'Radier' | 'Tubulão' | 'A definir';
  cotaFundacaoEstimada?: number;

  // Engenharia – Infraestrutura detalhada
  distanciaRedeAgua?: number;
  distanciaRedeEsgoto?: number;
  capacidadeEletrica?: number;
  disponibilidadeGas?: boolean;
  disponibilidadeFibra?: boolean;
  drenagemPluvial?: boolean;

  // Engenharia – Custo Construtivo
  tipoPadraoConstrutivo?: 'Baixo' | 'Médio' | 'Alto' | 'Luxo';
  cubM2?: number;
  custoTerraplenagem?: number;
  custoFundacaoEstimado?: number;
  custoInfraestruturaEstimado?: number;
  obsEngenharia?: string;

  // Engenharia – Documentos técnicos
  docEngenharia?: DocUpload[];

  // Arquitetura – Contexto
  tipologiaProjeto?: string;
  publicoAlvo?: string;
  numeroUnidadesPrevistas?: number;
  areaMediaUnidade?: number;
  numeroPavimentosProjeto?: number;

  // Arquitetura – Implantação
  orientacaoCardinalLote?: 'Norte' | 'Sul' | 'Leste' | 'Oeste' | 'Nordeste' | 'Noroeste' | 'Sudeste' | 'Sudoeste';
  fachadaPrincipal?: string;
  obsImplantacao?: string;

  // Arquitetura – Conforto Ambiental
  analiseInsolacao?: 'Adequada' | 'Parcial' | 'Desfavorável';
  ventilacaoPredominante?: string;

  // Arquitetura – Linguagem
  estiloArquitetonico?: string;
  materiaisPredominantes?: string;

  // Arquitetura – Sustentabilidade
  areaPlacasSolares?: number;
  reservatorioChuva?: number;
  certificacaoSustentabilidade?: string;
  indicePermeabilidadeProjeto?: number;

  // Arquitetura – Documentos
  docArquitetura?: DocUpload[];

  // Mercado – Precificação e VGV
  valorM2Mercado?: number;
  valorM2Sugerido?: number;
  margemNegociacaoPerc?: number;
  vgvEstimado?: number;
  margemLucroEsperada?: number;
  prazoRetornoMeses?: number;
  valorizacaoAnualEstimada?: number;
  tipoFinanciamentoPredominante?: string;
  sazonalidadeMercado?: 'Baixa' | 'Média' | 'Alta';

  // Mercado – Socioeconômico (editáveis)
  carenciaHabitacional?: boolean;
  demandaReprimida?: boolean;
  perfilEtarioMercado?: string;
  atividadesEconomicas?: string;

  // Mercado – Benchmark e entorno editáveis
  empreendimentosComparaveis?: EmpreendimentoComparavel[];
  cidadesVizinhasMercado?: CidadeVizinha[];

  // Mercado – Documentos e notas
  docMercadologica?: DocUpload[];
  obsMercado?: string;
}

export interface CorretorProfile {
  id: string;
  nome: string;
  creci?: string;
  telefone?: string;
  email?: string;
  whatsapp?: string;
  instagram?: string;
  linkWhatsapp?: string;
  foto?: string | File;
  observacoes?: string;
  createdAt?: string;
}

export interface ProprietarioProfile {
  id: string;
  nome: string;
  cpf?: string;
  telefone?: string;
  whatsapp?: string;
  email?: string;
  observacoes?: string;
  foto?: File | string;
}

export type UserRole = 'super_admin' | 'investidor' | 'captador' | 'corretor' | 'arquiteto' | 'engenheiro' | 'juridico';

export interface User {
  id: string;
  username: string;
  password?: string;
  role: UserRole;
  email?: string;
  whatsapp?: string;
  foto?: string | File;
  authProvider: 'password' | 'google';
}

export type View =
  | { type: 'painel' }
  | { type: 'list-lotes' }
  | { type: 'list-empreendimentos' }
  | { type: 'list-incorporadoras' }
  | { type: 'list-corretores' }
  | { type: 'add'; initialData?: Partial<Lote> }
  | { type: 'add-quick'; incorporadoraData: Partial<Lote>; empreendimentoNome: string }
  | { type: 'edit'; lote: Lote, loteId: string }
  | { type: 'detail-lote'; loteId: string }
  | { type: 'detail-empreendimento'; empreendimentoNome: string }
  | { type: 'detail-incorporadora'; incorporadoraNome: string }
  | { type: 'admin-dashboard' }
  | { type: 'user-management' }
  | { type: 'engineering-dashboard' }
  | { type: 'legal-dashboard' }
  | { type: 'architecture-dashboard' }
  | { type: 'market-dashboard' }
  | { type: 'archived-dashboard' }
  | { type: 'acquisition-dashboard' }
  | { type: 'financiamento-investidor' }
  | { type: 'detail-corretor'; corretorNome: string }
  | { type: 'detail-corretor-profile'; corretorId: string }
  | { type: 'list-terrenos' }
  | { type: 'detail-terreno'; loteId: string }
  | { type: 'list-proprietarios' }
  | { type: 'detail-proprietario'; proprietarioNome: string }
  | { type: 'financeiro-dashboard'; initialQuickFilter?: string }
  | { type: 'lotes-vencer-dashboard' }
  | { type: 'contas-pagar-dashboard' }
  | { type: 'hipoteses-dashboard' }
  | { type: 'projecoes-dashboard' }
  | { type: 'referencias-dashboard' }
  | { type: 'municipios-diretorio' }
  | { type: 'detail-municipio'; municipioId: string }
  | { type: 'networking-global' }
  | { type: 'overview-dashboard' };