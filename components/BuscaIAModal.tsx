import React, { useState, useCallback, useMemo, useRef } from 'react';
import { Lote, MunicipioDir, CategoriaMunicipioDoc } from '../types';
import { uploadFile } from '../services/firebaseService';

interface BuscaIAModalProps {
  lote: Lote;
  onClose: () => void;
  onApply: (updates: Partial<Lote>) => void;
  municipiosDiretorio?: MunicipioDir[];
  // modo diretório: quando fornecido, substitui "Aplicar ao Lote" por "Salvar no Diretório"
  onSaveToDiretorio?: (docs: { name: string; url: string; fileType: string; categoria: CategoriaMunicipioDoc }[]) => Promise<void>;
  municipioNome?: string; // sobrescreve lote.cidade
  municipioEstado?: string; // sobrescreve lote.estado
}

type Fase = 'config' | 'buscando' | 'revisao' | 'analisando' | 'resultado';

type SecaoDoc = 'juridica' | 'urbana' | 'licencas' | 'condominio' | 'topografia' | 'nao_salvar';

interface DocEncontrado {
  id: string;
  titulo: string;
  url: string;
  resumo: string;
  tipo: 'Plano Diretor' | 'Zoneamento' | 'Uso do Solo' | 'Parâmetros' | 'Mapa' | 'Outro';
  fonte: 'oficial' | 'referencia';
  status: 'pendente' | 'aprovado' | 'rejeitado';
  secaoDocumento?: SecaoDoc;
  manual?: boolean;
}

const SECOES: { value: SecaoDoc; label: string; color: string }[] = [
  { value: 'juridica',   label: '📁 Jurídica',          color: 'text-emerald-400' },
  { value: 'urbana',     label: '🏙️ Urbana',            color: 'text-blue-400' },
  { value: 'licencas',   label: '📋 Licenças e Alvarás', color: 'text-purple-400' },
  { value: 'condominio', label: '🏢 Condomínio',         color: 'text-amber-400' },
  { value: 'topografia', label: '📐 Topografia',         color: 'text-cyan-400' },
  { value: 'nao_salvar', label: '⊘ Não salvar em docs', color: 'text-white' },
];

const SECAO_FIELD: Record<string, string> = {
  juridica:   'docJuridicos',
  urbana:     'docUrbanos',
  licencas:   'docLicencas',
  condominio: 'docCondominio',
  topografia: 'docTopografia',
};

const autoClassificarSecao = (tipo: DocEncontrado['tipo']): SecaoDoc => {
  if (tipo === 'Mapa') return 'topografia';
  if (tipo === 'Outro') return 'juridica';
  return 'urbana'; // Plano Diretor, Zoneamento, Uso do Solo, Parâmetros
};

interface ExtractedData {
  zoneamento?: string;
  coeficienteAproveitamento?: number;
  taxaOcupacaoMaxima?: number;
  areaPermeavelMinima?: number;
  limitePavimentos?: number;
  recuoFrente?: number;
  recuoFundos?: number;
  recuoLateral?: number;
  tipoConstrucaoPermitida?: string;
  regrasConstrucao?: string;
}

const TIPO_CORES: Record<string, string> = {
  'Plano Diretor': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Zoneamento': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Uso do Solo': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Parâmetros': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Mapa': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  'Outro': 'bg-slate-500/20 text-white border-slate-500/30',
};

const classificarDoc = (titulo: string, url: string, conteudo: string): DocEncontrado['tipo'] => {
  const t = (titulo + ' ' + url + ' ' + conteudo).toLowerCase();
  if (t.includes('plano diretor')) return 'Plano Diretor';
  if (t.includes('zoneamento')) return 'Zoneamento';
  if (t.includes('uso') && t.includes('solo')) return 'Uso do Solo';
  if (t.includes('mapa') || t.includes('gis') || t.includes('geoportal')) return 'Mapa';
  if (t.includes('parâmetro') || t.includes('parametro') || t.includes('coeficiente') || t.includes('recuo')) return 'Parâmetros';
  return 'Outro';
};

const ehOficial = (url: string): boolean => {
  return url.includes('.gov') || url.includes('prefeitura') || url.includes('sp.gov') ||
    url.includes('.leg.br') || url.includes('camara') || url.includes('municipio') || url.includes('.org.br');
};

const extrairNumero = (texto: string, padroes: RegExp[]): number | undefined => {
  for (const p of padroes) {
    const m = texto.match(p);
    if (m) {
      const val = parseFloat((m[1] || m[2] || '').replace(',', '.'));
      if (!isNaN(val) && val > 0) return val;
    }
  }
  return undefined;
};

const analisarConteudo = (textos: string[]): ExtractedData => {
  const texto = textos.join('\n');

  return {
    zoneamento: (() => {
      const padroes = [/\b(ZR-?\d[\w-]*)/i, /\b(ZC-?\d[\w-]*)/i, /\b(ZM-?\d[\w-]*)/i,
        /\b(ZEIS[\w-]*)/i, /\b(ZOP[\w-]*)/i, /zona\s*([A-Z]{1,3}[\w-]*\d)/i,
        /zoneamento[:\s]+([A-Z]{1,4}[\w-]*\d?)/i];
      for (const p of padroes) { const m = texto.match(p); if (m) return (m[1] || m[2]).trim(); }
      return undefined;
    })(),
    coeficienteAproveitamento: extrairNumero(texto, [
      /coeficiente\s*de?\s*aproveitamento[^\d]*(\d+[,.]?\d*)/i,
      /\bca\s*[=:]\s*(\d+[,.]?\d*)/i,
      /aproveitamento[^\d]{0,20}(\d+[,.]?\d*)/i,
    ]),
    taxaOcupacaoMaxima: extrairNumero(texto, [
      /taxa\s*de?\s*ocupa[çc][aã]o[^\d]*(\d+)/i,
      /\bto\s*[=:]\s*(\d+)/i,
      /ocupa[çc][aã]o\s*m[áa]xima[^\d]*(\d+)/i,
    ]),
    areaPermeavelMinima: extrairNumero(texto, [
      /[áa]rea\s*perme[áa]vel[^\d]*(\d+)/i,
      /permeabilidade[^\d]*(\d+)/i,
      /taxa\s*perme[áa]vel[^\d]*(\d+)/i,
    ]),
    limitePavimentos: (() => {
      const v = extrairNumero(texto, [
        /gabarito[^\d]*(\d+)/i,
        /(\d+)\s*pavimentos/i,
        /altura\s*m[áa]xima[^\d]*(\d+)/i,
      ]);
      return v ? Math.round(v) : undefined;
    })(),
    recuoFrente: extrairNumero(texto, [
      /recuo\s*frontal[^\d]*(\d+[,.]?\d*)/i,
      /recuo\s*de?\s*frente[^\d]*(\d+[,.]?\d*)/i,
      /afastamento\s*frontal[^\d]*(\d+[,.]?\d*)/i,
    ]),
    recuoFundos: extrairNumero(texto, [
      /recuo\s*de?\s*fundos[^\d]*(\d+[,.]?\d*)/i,
      /afastamento\s*de?\s*fundos[^\d]*(\d+[,.]?\d*)/i,
    ]),
    recuoLateral: extrairNumero(texto, [
      /recuo\s*lateral[^\d]*(\d+[,.]?\d*)/i,
      /afastamento\s*lateral[^\d]*(\d+[,.]?\d*)/i,
    ]),
    tipoConstrucaoPermitida: (() => {
      const m = texto.match(/usos?\s*permitidos?[:\s]+([^.;\n]{10,120})/i);
      return m ? m[1].trim() : undefined;
    })(),
    regrasConstrucao: (() => {
      const m = texto.match(/regras?\s*de?\s*constru[çc][aã]o[:\s]+([^.;\n]{10,120})/i);
      return m ? m[1].trim() : undefined;
    })(),
  };
};

const BuscaIAModal: React.FC<BuscaIAModalProps> = ({
  lote, onClose, onApply, municipiosDiretorio = [],
  onSaveToDiretorio, municipioNome, municipioEstado
}) => {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('tavily_api_key') || '');
  const [fase, setFase] = useState<Fase>('config');
  const [erro, setErro] = useState('');
  const [docs, setDocs] = useState<DocEncontrado[]>([]);
  const [resultado, setResultado] = useState<ExtractedData>({});
  const [editando, setEditando] = useState<ExtractedData>({});
  const [novoDoc, setNovoDoc] = useState({ titulo: '', url: '', tipo: 'Outro' as DocEncontrado['tipo'] });
  const [progressoTexto, setProgressoTexto] = useState('');
  const [uploadingDirect, setUploadingDirect] = useState(false);
  const [savingDir, setSavingDir] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const municipio = municipioNome
    ? `${municipioNome} ${municipioEstado || lote.estado || ''}`
    : `${lote.cidade || ''} ${lote.estado || ''}`;
  const cidade = municipioNome || lote.cidade || '';
  const docsAprovados = docs.filter(d => d.status === 'aprovado');

  // Upload direto de arquivo para o modal (modo diretório)
  const handleDirectUpload = async (files: FileList | null) => {
    if (!files?.length || !onSaveToDiretorio) return;
    setUploadingDirect(true);
    for (const file of Array.from(files)) {
      try {
        const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const url = await uploadFile(file, `municipios/${cidade.replace(/\s/g, '_')}/${safeName}`);
        const newDoc: DocEncontrado = {
          id: `upload_${Date.now()}_${Math.random().toString(36).slice(2)}`,
          titulo: file.name,
          url,
          resumo: `Arquivo enviado diretamente — ${file.name}`,
          tipo: 'Outro',
          fonte: 'oficial',
          status: 'aprovado',
          secaoDocumento: 'urbana',
        };
        setDocs(prev => [...prev, newDoc]);
      } catch (err) { console.error(err); }
    }
    setUploadingDirect(false);
    if (fase === 'config') setFase('revisao');
  };

  const handleSaveToDiretorio = async () => {
    if (!onSaveToDiretorio || docsAprovados.length === 0) return;
    setSavingDir(true);
    await onSaveToDiretorio(docsAprovados.map(d => ({
      name: d.titulo,
      url: d.url,
      fileType: d.url.includes('firebasestorage') ? 'application/pdf' : 'link',
      categoria: (
        d.tipo === 'Plano Diretor' ? 'Plano Diretor'
        : d.tipo === 'Zoneamento' ? 'Zoneamento'
        : d.tipo === 'Parâmetros' ? 'Parâmetros'
        : d.tipo === 'Mapa' ? 'Mapa'
        : 'Outro'
      ) as CategoriaMunicipioDoc,
    })));
    setSavingDir(false);
    onClose();
  };

  // Busca no diretório interno pelo município do lote
  const diretorioMatch = useMemo(() => {
    if (!lote.cidade) return null;
    const cidade = lote.cidade.toLowerCase().trim();
    const estado = (lote.estado || '').toLowerCase().trim();
    return municipiosDiretorio.find(m =>
      m.municipio.toLowerCase().trim() === cidade &&
      (!estado || m.estado.toLowerCase().trim() === estado)
    ) || null;
  }, [municipiosDiretorio, lote.cidade, lote.estado]);

  const usarDiretorio = () => {
    if (!diretorioMatch) return;
    const converted: DocEncontrado[] = diretorioMatch.docs.map(d => ({
      id: d.id,
      titulo: d.name,
      url: d.url,
      resumo: `Documento do diretório interno — ${d.categoria}`,
      tipo: (d.categoria === 'Plano Diretor' ? 'Plano Diretor'
        : d.categoria === 'Zoneamento' ? 'Zoneamento'
        : d.categoria === 'Parâmetros' ? 'Parâmetros'
        : d.categoria === 'Mapa' ? 'Mapa'
        : 'Outro') as DocEncontrado['tipo'],
      fonte: 'oficial',
      status: 'aprovado',
      secaoDocumento: (d.categoria === 'Plano Diretor' || d.categoria === 'Zoneamento' || d.categoria === 'Parâmetros') ? 'urbana'
        : d.categoria === 'Licenças' ? 'licencas'
        : d.categoria === 'Mapa' ? 'topografia'
        : 'urbana',
    }));
    setDocs(converted);
    setFase('revisao');
  };

  // ─── FASE 1: Levantamento ────────────────────────────────────────────────────
  const buscarDocs = useCallback(async () => {
    if (!apiKey.trim()) { setErro('Informe a chave da API Tavily.'); return; }
    localStorage.setItem('tavily_api_key', apiKey.trim());
    setErro(''); setDocs([]); setFase('buscando');

    const queries = [
      `Plano Diretor ${municipio} lei municipal site:prefeitura OR site:.gov.br OR site:.leg.br`,
      `zoneamento uso ocupação solo ${municipio} parâmetros urbanísticos`,
      `mapa zoneamento ${municipio} geoportal SIG prefeitura`,
      `lei uso solo ${municipio} coeficiente aproveitamento taxa ocupação recuos gabarito`,
    ];

    const encontrados: DocEncontrado[] = [];
    const vistos = new Set<string>();

    for (let i = 0; i < queries.length; i++) {
      setProgressoTexto(`Pesquisando: ${['Plano Diretor', 'Zoneamento', 'Mapas', 'Parâmetros'][i]}...`);
      try {
        const res = await fetch('https://api.tavily.com/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            api_key: apiKey.trim(),
            query: queries[i],
            search_depth: 'advanced',
            include_answer: false,
            max_results: 6,
          }),
        });
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e?.detail || `Erro ${res.status}`); }
        const data = await res.json();
        (data.results || []).forEach((r: any) => {
          if (vistos.has(r.url)) return;
          vistos.add(r.url);
          encontrados.push({
            id: Math.random().toString(36).slice(2),
            titulo: r.title || r.url,
            url: r.url,
            resumo: (r.content || '').substring(0, 200),
            tipo: classificarDoc(r.title || '', r.url, r.content || ''),
            fonte: ehOficial(r.url) ? 'oficial' : 'referencia',
            status: 'pendente',
          });
        });
      } catch (e: any) {
        setErro(`Erro na busca: ${e.message}`);
        setFase('config');
        return;
      }
    }

    setDocs(encontrados);
    setFase('revisao');
  }, [apiKey, municipio]);

  // ─── FASE 3: Análise ─────────────────────────────────────────────────────────
  const analisarAgora = useCallback(async () => {
    if (docsAprovados.length === 0) { setErro('Aprove pelo menos um documento antes de analisar.'); return; }
    setErro(''); setFase('analisando');
    setProgressoTexto('Extraindo conteúdo dos documentos aprovados...');

    const textos: string[] = [];

    // Try Tavily extract on approved URLs
    try {
      const res = await fetch('https://api.tavily.com/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: apiKey.trim(),
          urls: docsAprovados.map(d => d.url).slice(0, 5),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        (data.results || []).forEach((r: any) => {
          if (r.raw_content) textos.push(r.raw_content.substring(0, 3000));
        });
      }
    } catch { /* fallback to resumos */ }

    // Fallback: use resumos dos docs aprovados
    if (textos.length === 0) {
      docsAprovados.forEach(d => textos.push(d.titulo + '\n' + d.resumo));
    }

    setProgressoTexto('Analisando parâmetros urbanísticos...');
    const dados = analisarConteudo(textos);
    setResultado(dados);
    setEditando({ ...dados });
    setFase('resultado');
  }, [docsAprovados, apiKey]);

  const aplicar = () => {
    const updates: Partial<Lote> = {};
    if (editando.zoneamento) updates.zoneamento = editando.zoneamento;
    if (editando.coeficienteAproveitamento) updates.coeficienteAproveitamento = editando.coeficienteAproveitamento;
    if (editando.taxaOcupacaoMaxima) updates.taxaOcupacaoMaxima = editando.taxaOcupacaoMaxima;
    if (editando.areaPermeavelMinima) updates.areaPermeavelMinima = editando.areaPermeavelMinima;
    if (editando.limitePavimentos) updates.limitePavimentos = editando.limitePavimentos;
    if (editando.recuoFrente) updates.recuoFrente = editando.recuoFrente;
    if (editando.recuoFundos) updates.recuoFundos = editando.recuoFundos;
    if (editando.recuoLateral) { updates.recuoLateralEsquerdo = editando.recuoLateral; updates.recuoLateralDireito = editando.recuoLateral; }
    if (editando.tipoConstrucaoPermitida) updates.tipoConstrucaoPermitida = editando.tipoConstrucaoPermitida;
    if (editando.regrasConstrucao) updates.regrasConstrucao = editando.regrasConstrucao;
    updates.pesquisaUrbanistica = docsAprovados.map(d => `${d.tipo}: ${d.titulo}\n${d.url}`).join('\n\n');
    updates.pesquisaUrbanisticaUrls = docsAprovados.map(d => ({ titulo: d.titulo, url: d.url, tipo: d.tipo }));
    updates.pesquisaUrbanisticaData = new Date().toISOString().split('T')[0];

    // Salvar links nas seções de documentação escolhidas
    const secaoMap: Record<string, { id: string; name: string; url: string; uploadedAt: string; fileType: string }[]> = {};
    docsAprovados
      .filter(d => d.secaoDocumento && d.secaoDocumento !== 'nao_salvar')
      .forEach(d => {
        const secao = d.secaoDocumento!;
        if (!secaoMap[secao]) secaoMap[secao] = [];
        secaoMap[secao].push({
          id: `ia_${d.id}_${Date.now()}`,
          name: d.titulo,
          url: d.url,
          uploadedAt: new Date().toISOString(),
          fileType: 'link',
        });
      });
    Object.entries(secaoMap).forEach(([secao, novos]) => {
      const field = SECAO_FIELD[secao] as keyof Lote;
      const existentes = (lote[field] as any[]) || [];
      (updates as any)[field] = [...existentes, ...novos];
    });

    onApply(updates);
    onClose();
  };

  const toggleStatus = (id: string, novoStatus: DocEncontrado['status']) => {
    setDocs(prev => prev.map(d => d.id === id ? {
      ...d,
      status: novoStatus,
      secaoDocumento: novoStatus === 'aprovado' && !d.secaoDocumento
        ? autoClassificarSecao(d.tipo)
        : d.secaoDocumento,
    } : d));
  };

  const setSecao = (id: string, secao: SecaoDoc) => {
    setDocs(prev => prev.map(d => d.id === id ? { ...d, secaoDocumento: secao } : d));
  };

  const adicionarManual = () => {
    if (!novoDoc.url.trim()) return;
    setDocs(prev => [...prev, {
      id: Math.random().toString(36).slice(2),
      titulo: novoDoc.titulo || novoDoc.url,
      url: novoDoc.url,
      resumo: 'Adicionado manualmente',
      tipo: novoDoc.tipo,
      fonte: ehOficial(novoDoc.url) ? 'oficial' : 'referencia',
      status: 'aprovado',
      manual: true,
    }]);
    setNovoDoc({ titulo: '', url: '', tipo: 'Outro' });
  };

  const inputCls = "w-full px-2 py-1 text-xs bg-slate-700 text-white border border-slate-600 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500";
  const labelCls = "block text-[10px] text-white mb-0.5 uppercase tracking-wide";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-700 flex-shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">🤖 Busca IA — Pesquisa Urbanística</h2>
            <p className="text-xs text-white mt-0.5">Município: <span className="text-emerald-400 font-bold">{municipio}</span></p>
          </div>
          <div className="flex items-center gap-3">
            {/* Step indicator */}
            <div className="hidden md:flex items-center gap-1 text-[10px]">
              {[['1', 'Levantamento'], ['2', 'Revisão'], ['3', 'Análise']].map(([n, label], i) => {
                const ativo = (fase === 'config' || fase === 'buscando') && i === 0
                  || fase === 'revisao' && i === 1
                  || (fase === 'analisando' || fase === 'resultado') && i === 2;
                const done = (fase === 'revisao' && i === 0)
                  || ((fase === 'analisando' || fase === 'resultado') && i <= 1);
                return (
                  <React.Fragment key={n}>
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[9px] ${done ? 'bg-emerald-600 text-white' : ativo ? 'bg-blue-600 text-white' : 'bg-slate-700 text-white'}`}>
                      {done ? '✓' : n}
                    </div>
                    <span className={`${ativo ? 'text-white' : 'text-white'}`}>{label}</span>
                    {i < 2 && <span className="text-slate-100 mx-1">→</span>}
                  </React.Fragment>
                );
              })}
            </div>
            <button onClick={onClose} className="text-white hover:text-white text-xl font-bold w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-700">✕</button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">

          {/* ── FASE: CONFIG ─────────────────────────────────────────────── */}
          {(fase === 'config' || fase === 'buscando') && (
            <div className="space-y-4">

              {/* Banner diretório interno */}
              {diretorioMatch && (
                <div className="bg-emerald-900/20 border border-emerald-500/40 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl flex-shrink-0">🗂️</span>
                      <div>
                        <p className="text-sm font-bold text-emerald-400">
                          Encontrado no Diretório Interno!
                        </p>
                        <p className="text-xs text-white mt-0.5">
                          <span className="font-semibold text-white">{diretorioMatch.municipio} — {diretorioMatch.estado}</span> já possui {diretorioMatch.docs.length} documento{diretorioMatch.docs.length !== 1 ? 's' : ''} cadastrado{diretorioMatch.docs.length !== 1 ? 's' : ''} no diretório.
                          Você pode usá-los diretamente sem fazer busca externa.
                        </p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {diretorioMatch.docs.map(d => (
                            <span key={d.id} className="text-[10px] px-2 py-0.5 bg-emerald-800/40 text-emerald-300 border border-emerald-600/30 rounded-full font-medium truncate max-w-[180px]">
                              {d.categoria}: {d.name.length > 25 ? d.name.slice(0, 25) + '…' : d.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={usarDiretorio}
                      className="flex-shrink-0 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap"
                    >
                      ✓ Usar Diretório
                    </button>
                  </div>
                  <div className="mt-3 pt-3 border-t border-emerald-700/40">
                    <p className="text-[10px] text-white">Ou continue abaixo para buscar novos documentos e complementar o diretório.</p>
                  </div>
                </div>
              )}

              {/* Upload direto de arquivo (modo diretório) */}
              {onSaveToDiretorio && (
                <div className="bg-slate-800 rounded-xl p-4 border border-indigo-500/30">
                  <p className="text-sm font-bold text-indigo-400 mb-3">⬆ Upload direto de arquivo</p>
                  <label
                    className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl p-5 cursor-pointer transition-all ${uploadingDirect ? 'border-indigo-400 bg-indigo-400/10' : 'border-slate-600 hover:border-indigo-500/60 hover:bg-slate-700/20'}`}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                      className="hidden"
                      onChange={e => handleDirectUpload(e.target.files)}
                    />
                    {uploadingDirect ? (
                      <><div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" /><span className="text-sm text-indigo-400">Enviando…</span></>
                    ) : (
                      <>
                        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                        <p className="text-sm text-white">Arraste ou <span className="text-indigo-400 font-semibold">clique para selecionar</span></p>
                        <p className="text-xs text-white">PDF, JPG, PNG — múltiplos arquivos</p>
                      </>
                    )}
                  </label>
                  <p className="text-[10px] text-white mt-2">Os arquivos serão enviados e adicionados automaticamente como aprovados na revisão.</p>
                </div>
              )}

              {/* Divisor */}
              {onSaveToDiretorio && (
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-slate-700" />
                  <span className="text-xs text-white font-semibold">OU busque documentos online</span>
                  <div className="flex-1 h-px bg-slate-700" />
                </div>
              )}

              <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                <label className="block text-sm font-bold text-white mb-2">
                  🔑 Chave API Tavily
                  <a href="https://tavily.com" target="_blank" rel="noopener noreferrer" className="ml-2 text-emerald-400 hover:underline text-xs font-normal">Obter grátis →</a>
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={e => setApiKey(e.target.value)}
                    placeholder="tvly-xxxxxxxxxxxxxxxxxxxxxxxx"
                    className="flex-1 px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    disabled={fase === 'buscando'}
                  />
                  <button
                    onClick={buscarDocs}
                    disabled={fase === 'buscando'}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {fase === 'buscando' ? <><span className="animate-spin inline-block">⟳</span> Buscando...</> : '🔍 Levantar Documentos'}
                  </button>
                </div>
                <p className="text-[10px] text-white mt-2">Plano gratuito: 1.000 buscas/mês. Chave salva localmente.</p>
              </div>

              {fase === 'buscando' && (
                <div className="bg-slate-800 rounded-xl p-4 border border-blue-500/20 text-center">
                  <div className="animate-spin text-3xl mb-2">⟳</div>
                  <p className="text-sm text-blue-400 font-medium">{progressoTexto}</p>
                  <p className="text-xs text-white mt-1">Pesquisando fontes oficiais e referências para {municipio}...</p>
                </div>
              )}
            </div>
          )}

          {/* ── FASE: REVISÃO ────────────────────────────────────────────── */}
          {fase === 'revisao' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">📋 Documentos Encontrados — {docs.length} resultado{docs.length !== 1 ? 's' : ''}</h3>
                  <p className="text-xs text-white mt-0.5">Sinalize quais são relevantes. Você também pode adicionar links manualmente.</p>
                </div>
                <div className="text-xs text-white">
                  <span className="text-emerald-400 font-bold">{docsAprovados.length}</span> aprovado{docsAprovados.length !== 1 ? 's' : ''}
                </div>
              </div>

              {/* Filter by type - quick summary */}
              <div className="flex flex-wrap gap-1.5">
                {(['Plano Diretor', 'Zoneamento', 'Uso do Solo', 'Parâmetros', 'Mapa', 'Outro'] as const).map(tipo => {
                  const count = docs.filter(d => d.tipo === tipo).length;
                  if (!count) return null;
                  return (
                    <span key={tipo} className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${TIPO_CORES[tipo]}`}>
                      {tipo} ({count})
                    </span>
                  );
                })}
              </div>

              {/* Doc list */}
              <div className="space-y-2">
                {docs.map(doc => (
                  <div key={doc.id} className={`rounded-xl border p-3 transition-all ${
                    doc.status === 'aprovado' ? 'border-emerald-500/40 bg-emerald-900/10' :
                    doc.status === 'rejeitado' ? 'border-slate-700/30 bg-slate-800/30 opacity-50' :
                    'border-slate-700 bg-slate-800'
                  }`}>
                    <div className="flex items-start gap-3">
                      {/* Status buttons */}
                      <div className="flex flex-col gap-1 flex-shrink-0 pt-0.5">
                        <button
                          onClick={() => toggleStatus(doc.id, doc.status === 'aprovado' ? 'pendente' : 'aprovado')}
                          className={`w-6 h-6 rounded-full border text-[11px] font-bold flex items-center justify-center transition-colors ${
                            doc.status === 'aprovado' ? 'bg-emerald-600 border-emerald-500 text-white' : 'border-slate-600 text-white hover:border-emerald-500 hover:text-emerald-400'
                          }`}
                          title="Aprovar"
                        >✓</button>
                        <button
                          onClick={() => toggleStatus(doc.id, doc.status === 'rejeitado' ? 'pendente' : 'rejeitado')}
                          className={`w-6 h-6 rounded-full border text-[11px] font-bold flex items-center justify-center transition-colors ${
                            doc.status === 'rejeitado' ? 'bg-red-700 border-red-500 text-white' : 'border-slate-600 text-white hover:border-red-500 hover:text-red-400'
                          }`}
                          title="Rejeitar"
                        >✕</button>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${TIPO_CORES[doc.tipo]}`}>{doc.tipo}</span>
                          {doc.fonte === 'oficial' && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded border bg-emerald-600/20 text-emerald-400 border-emerald-600/30">✓ Oficial</span>
                          )}
                          {doc.manual && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded border bg-blue-600/20 text-blue-400 border-blue-600/30">Manual</span>
                          )}
                        </div>
                        <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-400 hover:text-blue-300 hover:underline font-medium line-clamp-1">
                          {doc.titulo}
                        </a>
                        {doc.resumo && doc.resumo !== 'Adicionado manualmente' && (
                          <p className="text-[10px] text-white mt-0.5 line-clamp-2">{doc.resumo}</p>
                        )}

                        {/* Seletor de seção — só para docs aprovados */}
                        {doc.status === 'aprovado' && (
                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-[10px] text-white whitespace-nowrap">Salvar em:</span>
                            <select
                              value={doc.secaoDocumento || 'urbana'}
                              onChange={e => setSecao(doc.id, e.target.value as SecaoDoc)}
                              className="flex-1 text-[10px] font-bold bg-slate-700 border border-slate-500 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 cursor-pointer"
                              style={{ color: SECOES.find(s => s.value === (doc.secaoDocumento || 'urbana'))?.color.replace('text-', '').split('-')[0] === 'emerald' ? '#34d399' : undefined }}
                            >
                              {SECOES.map(s => (
                                <option key={s.value} value={s.value}>{s.label}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add manual */}
              <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 border-dashed">
                <h4 className="text-xs font-bold text-white mb-2">➕ Adicionar documento manualmente</h4>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <input className={inputCls} placeholder="Título (opcional)" value={novoDoc.titulo} onChange={e => setNovoDoc(p => ({ ...p, titulo: e.target.value }))} />
                  <input className={`${inputCls} col-span-1`} placeholder="URL do documento" value={novoDoc.url} onChange={e => setNovoDoc(p => ({ ...p, url: e.target.value }))} />
                  <select className={inputCls} value={novoDoc.tipo} onChange={e => setNovoDoc(p => ({ ...p, tipo: e.target.value as any }))}>
                    {(['Plano Diretor', 'Zoneamento', 'Uso do Solo', 'Parâmetros', 'Mapa', 'Outro'] as const).map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <button onClick={adicionarManual} disabled={!novoDoc.url.trim()} className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-40">
                  + Adicionar
                </button>
              </div>
            </div>
          )}

          {/* ── FASE: ANALISANDO ─────────────────────────────────────────── */}
          {fase === 'analisando' && (
            <div className="text-center py-12">
              <div className="text-4xl animate-spin mb-4">⟳</div>
              <p className="text-base font-bold text-white">{progressoTexto}</p>
              <p className="text-xs text-white mt-2">Lendo {docsAprovados.length} documento{docsAprovados.length !== 1 ? 's' : ''} aprovado{docsAprovados.length !== 1 ? 's' : ''}...</p>
            </div>
          )}

          {/* ── FASE: RESULTADO ──────────────────────────────────────────── */}
          {fase === 'resultado' && (
            <div className="space-y-4">
              <div className="bg-slate-800 rounded-xl p-4 border border-emerald-500/20">
                <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wide mb-3">
                  ✅ Parâmetros Extraídos — Revise e confirme
                </h3>
                {Object.values(resultado).every(v => !v) && (
                  <div className="bg-yellow-900/20 border border-yellow-500/20 rounded-lg p-3 mb-3 text-xs text-yellow-400">
                    ⚠ Não foi possível extrair parâmetros automaticamente dos documentos aprovados. Preencha manualmente os campos abaixo.
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: 'zoneamento', label: 'Zoneamento', type: 'text', placeholder: 'Ex: ZR2, ZC3...' },
                    { key: 'coeficienteAproveitamento', label: 'Coef. Aproveitamento (CA)', type: 'number', placeholder: 'Ex: 2.0', step: '0.1' },
                    { key: 'taxaOcupacaoMaxima', label: 'Taxa Ocupação Máx. (%)', type: 'number', placeholder: 'Ex: 60' },
                    { key: 'areaPermeavelMinima', label: 'Área Permeável Mín. (%)', type: 'number', placeholder: 'Ex: 20' },
                    { key: 'limitePavimentos', label: 'Gabarito (pavimentos)', type: 'number', placeholder: 'Ex: 4' },
                    { key: 'recuoFrente', label: 'Recuo Frontal (m)', type: 'number', placeholder: 'Ex: 5', step: '0.5' },
                    { key: 'recuoFundos', label: 'Recuo Fundos (m)', type: 'number', placeholder: 'Ex: 3', step: '0.5' },
                    { key: 'recuoLateral', label: 'Recuo Lateral (m)', type: 'number', placeholder: 'Ex: 1.5', step: '0.5' },
                  ].map(f => (
                    <div key={f.key}>
                      <label className={labelCls}>{f.label}</label>
                      <input
                        className={inputCls}
                        type={f.type}
                        step={(f as any).step}
                        value={(editando as any)[f.key] || ''}
                        onChange={e => setEditando(p => ({
                          ...p,
                          [f.key]: f.type === 'number' ? (parseFloat(e.target.value) || undefined) : e.target.value
                        }))}
                        placeholder={f.placeholder}
                      />
                    </div>
                  ))}
                  <div className="col-span-2">
                    <label className={labelCls}>Usos/Construções Permitidas</label>
                    <input className={inputCls} value={editando.tipoConstrucaoPermitida || ''} onChange={e => setEditando(p => ({ ...p, tipoConstrucaoPermitida: e.target.value }))} placeholder="Ex: Residencial unifamiliar, multifamiliar..." />
                  </div>
                </div>
              </div>

              {/* Approved docs summary with sections */}
              <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                <h4 className="text-xs font-bold text-white uppercase tracking-wide mb-3">🔗 Documentos aprovados — onde serão salvos</h4>
                <div className="space-y-2">
                  {docsAprovados.map(d => {
                    const secao = SECOES.find(s => s.value === (d.secaoDocumento || 'urbana'));
                    return (
                      <div key={d.id} className="flex items-center gap-2">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border flex-shrink-0 ${TIPO_CORES[d.tipo]}`}>{d.tipo}</span>
                        <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-400 hover:underline truncate flex-1">{d.titulo}</a>
                        {secao && secao.value !== 'nao_salvar' && (
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border flex-shrink-0 bg-slate-700 border-slate-500 ${secao.color}`}>
                            {secao.label}
                          </span>
                        )}
                        {d.secaoDocumento === 'nao_salvar' && (
                          <span className="text-[9px] text-white flex-shrink-0">não salvo</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {docsAprovados.some(d => d.secaoDocumento !== 'nao_salvar') && (
                  <p className="text-[10px] text-white mt-3 pt-3 border-t border-slate-700">
                    ✅ Os links serão adicionados às seções de documentação correspondentes ao aplicar.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Error */}
          {erro && <div className="bg-red-900/30 border border-red-500/30 rounded-xl p-3 text-xs text-red-400">⚠ {erro}</div>}
        </div>

        {/* Footer actions */}
        <div className="border-t border-slate-700 p-4 flex gap-3 flex-shrink-0">
          {fase === 'revisao' && (
            <>
              <button onClick={() => setFase('config')} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold rounded-xl transition-colors">
                ← Voltar
              </button>
              {/* Modo diretório: salvar direto sem analisar */}
              {onSaveToDiretorio ? (
                <button
                  onClick={handleSaveToDiretorio}
                  disabled={docsAprovados.length === 0 || savingDir}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {savingDir
                    ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Salvando…</>
                    : `🗂️ Salvar ${docsAprovados.length} doc${docsAprovados.length !== 1 ? 's' : ''} no Diretório`}
                </button>
              ) : (
                <button
                  onClick={analisarAgora}
                  disabled={docsAprovados.length === 0}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  🔬 Analisar Agora ({docsAprovados.length} doc{docsAprovados.length !== 1 ? 's' : ''})
                </button>
              )}
            </>
          )}
          {fase === 'resultado' && (
            <>
              <button onClick={() => setFase('revisao')} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold rounded-xl transition-colors">
                ← Revisão
              </button>
              <button onClick={aplicar} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl transition-colors">
                ✅ Aplicar Parâmetros ao Lote
              </button>
            </>
          )}
          {(fase === 'config' || fase === 'buscando' || fase === 'analisando') && (
            <button onClick={onClose} className="flex-1 py-2.5 bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold rounded-xl transition-colors">
              Fechar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default BuscaIAModal;
