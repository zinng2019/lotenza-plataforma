import React, { useState } from 'react';
import { Lote, MunicipioDir, DocUpload } from '../types';

interface Props {
  lote: Lote;
  municipioDir: MunicipioDir;
  onApply: (updates: Partial<Lote>) => Promise<void>;
  onDismiss: () => void;
}

// Categoria do diretório → campo de documentos do lote
const CAT_TO_FIELD: Record<string, keyof Lote> = {
  'Plano Diretor': 'docUrbanos',
  'Zoneamento':    'docUrbanos',
  'Parâmetros':    'docUrbanos',
  'Licenças':      'docLicencas',
  'Mapa':          'docTopografia',
  'Lei':           'docJuridicos',
  'Outro':         'docJuridicos',
};

const MunicipioAutoFill: React.FC<Props> = ({ lote, municipioDir, onApply, onDismiss }) => {
  const [step, setStep] = useState<'prompt' | 'analyzing' | 'review' | 'done'>('prompt');
  const [progress, setProgress] = useState('');
  const [extracted, setExtracted] = useState<Partial<Lote>>({});
  const [applying, setApplying] = useState(false);

  const runAnalysis = async () => {
    setStep('analyzing');

    // 1. Preparar docs por seção
    const docUpdates: Partial<Record<keyof Lote, DocUpload[]>> = {};
    for (const doc of municipioDir.docs) {
      const field = CAT_TO_FIELD[doc.categoria] || 'docUrbanos';
      if (!docUpdates[field]) {
        docUpdates[field] = [...((lote[field] as DocUpload[]) || [])];
      }
      const already = (docUpdates[field] as DocUpload[]).some(d => d.url === doc.url);
      if (!already) {
        (docUpdates[field] as DocUpload[]).push({
          id: `mdir_${doc.id}_${Date.now()}`,
          name: doc.name,
          url: doc.url,
          uploadedAt: new Date().toISOString(),
          fileType: doc.fileType,
        });
      }
    }

    // 2. Chamar Gemini para extrair campos urbanísticos
    const geminiKey = (process.env.API_KEY as string || '').trim()
      || localStorage.getItem('gemini_api_key') || '';

    let camposIA: Partial<Lote> = {};

    if (geminiKey) {
      setProgress('Analisando documentos do município com IA…');
      const docList = municipioDir.docs
        .map(d => `- ${d.categoria}: ${d.name}`)
        .join('\n');

      const prompt = `Você é um urbanista e analista imobiliário brasileiro especializado em legislação urbanística municipal.

Com base nos documentos do município de ${municipioDir.municipio} (${municipioDir.estado}) listados abaixo, extraia os parâmetros urbanísticos típicos para loteamentos/imóveis neste município.

Documentos disponíveis:
${docList}

Retorne APENAS um objeto JSON válido, sem markdown, sem explicações, com os campos disponíveis:
{
  "vocacaoLote": "tipo de zoneamento (ex: ZR2, ZC1, ZEIS...)",
  "tipoConstrucaoPermitida": "tipos de construção permitidos",
  "limitePavimentos": <número inteiro ou null>,
  "taxaOcupacao": <número percentual 0-100 ou null>,
  "coeficienteAproveitamento": <número decimal ou null>,
  "recuoFrente": <número em metros ou null>,
  "recuoFundos": <número em metros ou null>,
  "recuoLateralEsquerdo": <número em metros ou null>,
  "recuoLateralDireito": <número em metros ou null>,
  "areaPermeavelMinima": <número percentual 0-100 ou null>,
  "regrasConstrucao": "resumo das principais regras construtivas",
  "restricoesMunicipais": <true ou false>,
  "necessitaLicencaAmbiental": <true ou false>,
  "obsJuridicas": "observações jurídicas relevantes para o município"
}

Se não tiver informação suficiente para um campo, use null.`;

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.1, maxOutputTokens: 1024 }
            })
          }
        );
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        // Extrair JSON da resposta
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          // Filtrar nulls
          camposIA = Object.fromEntries(
            Object.entries(parsed).filter(([, v]) => v !== null && v !== undefined && v !== '')
          ) as Partial<Lote>;
        }
      } catch { /* sem IA, só copia docs */ }
    }

    const updates: Partial<Lote> = {
      ...docUpdates as Partial<Lote>,
      ...camposIA,
    };

    setExtracted(updates);
    setStep('review');
  };

  const handleApply = async () => {
    setApplying(true);
    await onApply(extracted);
    setApplying(false);
    setStep('done');
  };

  // Labels amigáveis para os campos
  const FIELD_LABELS: Record<string, string> = {
    vocacaoLote: 'Zoneamento',
    tipoConstrucaoPermitida: 'Uso permitido',
    limitePavimentos: 'Limite de pavimentos',
    taxaOcupacao: 'Taxa de ocupação (%)',
    coeficienteAproveitamento: 'Coef. de aproveitamento',
    recuoFrente: 'Recuo frontal (m)',
    recuoFundos: 'Recuo de fundos (m)',
    recuoLateralEsquerdo: 'Recuo lateral esq. (m)',
    recuoLateralDireito: 'Recuo lateral dir. (m)',
    areaPermeavelMinima: 'Área permeável mín. (%)',
    regrasConstrucao: 'Regras de construção',
    restricoesMunicipais: 'Restrições municipais',
    necessitaLicencaAmbiental: 'Necessita licença ambiental',
    obsJuridicas: 'Observações jurídicas',
    docJuridicos: 'Docs Jurídicos',
    docUrbanos: 'Docs Urbanos',
    docLicencas: 'Docs Licenças',
    docTopografia: 'Docs Topografia',
  };

  const docFields = ['docJuridicos', 'docUrbanos', 'docLicencas', 'docTopografia', 'docCondominio'];
  const fieldFields = Object.keys(extracted).filter(k => !docFields.includes(k));
  const docFieldsPresent = docFields.filter(k => extracted[k as keyof Lote]);

  if (step === 'done') return null;

  return (
    <div className="bg-gradient-to-r from-indigo-900/30 to-blue-900/20 border border-indigo-500/40 rounded-2xl p-5 mb-6">
      {step === 'prompt' && (
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
          <div className="flex items-start gap-3 flex-1">
            <span className="text-2xl flex-shrink-0">🗂️</span>
            <div>
              <p className="text-base font-bold text-white">
                Documentação de <span className="text-indigo-400">{municipioDir.municipio} — {municipioDir.estado}</span> disponível no diretório
              </p>
              <p className="text-sm text-white mt-1">
                {municipioDir.docs.length} documento{municipioDir.docs.length !== 1 ? 's' : ''} encontrado{municipioDir.docs.length !== 1 ? 's' : ''} — posso copiá-los para este lote e preencher os campos urbanísticos automaticamente.
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {municipioDir.docs.slice(0, 6).map(d => (
                  <span key={d.id} className="text-[10px] px-2 py-0.5 bg-indigo-800/40 text-indigo-300 border border-indigo-600/30 rounded-full">
                    {d.categoria}
                  </span>
                ))}
                {municipioDir.docs.length > 6 && (
                  <span className="text-[10px] px-2 py-0.5 bg-slate-700 text-white rounded-full">+{municipioDir.docs.length - 6}</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button onClick={runAnalysis}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap">
              ⚡ Importar e preencher
            </button>
            <button onClick={onDismiss}
              className="px-3 py-2.5 bg-slate-700/60 hover:bg-slate-700 text-white hover:text-white text-sm rounded-xl transition-colors">
              ✕
            </button>
          </div>
        </div>
      )}

      {step === 'analyzing' && (
        <div className="flex items-center gap-4 py-2">
          <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
          <div>
            <p className="text-sm font-bold text-white">Processando documentação do município…</p>
            <p className="text-xs text-white mt-0.5">{progress || 'Copiando documentos para as seções correspondentes…'}</p>
          </div>
        </div>
      )}

      {step === 'review' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-lg">✅</span>
            <p className="text-base font-bold text-white">Pronto para aplicar — revise o que será preenchido:</p>
          </div>

          {/* Documentos que serão copiados */}
          {docFieldsPresent.length > 0 && (
            <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700">
              <p className="text-xs font-bold text-white uppercase tracking-wider mb-3">📁 Documentos que serão adicionados</p>
              <div className="grid grid-cols-2 gap-2">
                {docFieldsPresent.map(field => {
                  const docs = extracted[field as keyof Lote] as DocUpload[];
                  const newDocs = docs?.filter(d => d.id.startsWith('mdir_'));
                  if (!newDocs?.length) return null;
                  return (
                    <div key={field} className="text-sm text-white">
                      <span className="font-semibold text-indigo-400">{FIELD_LABELS[field] || field}:</span>
                      <span className="ml-2 text-white">{newDocs.length} doc{newDocs.length !== 1 ? 's' : ''}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Campos urbanísticos extraídos */}
          {fieldFields.length > 0 && (
            <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700">
              <p className="text-xs font-bold text-white uppercase tracking-wider mb-3">🏙️ Campos que serão preenchidos automaticamente</p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                {fieldFields.map(field => (
                  <div key={field} className="flex items-baseline gap-2 text-sm">
                    <span className="text-white flex-shrink-0">{FIELD_LABELS[field] || field}:</span>
                    <span className="text-white font-semibold truncate">
                      {typeof extracted[field as keyof Lote] === 'boolean'
                        ? (extracted[field as keyof Lote] ? 'Sim' : 'Não')
                        : String(extracted[field as keyof Lote])}
                    </span>
                  </div>
                ))}
              </div>
              {fieldFields.length === 0 && (
                <p className="text-sm text-white">Nenhum campo urbanístico pôde ser extraído automaticamente. Configure a API Gemini para extração automática.</p>
              )}
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={handleApply} disabled={applying}
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              {applying
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Aplicando…</>
                : '✓ Confirmar e salvar'}
            </button>
            <button onClick={() => setStep('prompt')}
              className="px-5 py-2.5 bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold rounded-xl transition-colors">
              ← Voltar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MunicipioAutoFill;
