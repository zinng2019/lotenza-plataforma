import React, { useState, useRef } from 'react';
import { Lote, DocUpload, MunicipioDir } from '../types';
import { uploadFile } from '../services/firebaseService';
import {
    DocumentTextIcon, CheckBadgeIcon, DeleteIcon, DownloadIcon,
    ExclamationTriangleIcon, MapIcon, EyeIcon, PencilIcon
} from './ui/Icons';
import BuscaIAModal from './BuscaIAModal';
import { usePDFViewer } from './ui/PDFViewerModal';

interface DocumentacaoTabProps {
    lote: Lote;
    isEditing?: boolean;
    onSave?: (updatedLote: Partial<Lote>, keepEditing?: boolean) => void;
    onCancel?: () => void;
    onStartEdit?: () => void;
    municipiosDiretorio?: MunicipioDir[];
    showScoring?: boolean;
}

// ─── Helpers visuais ────────────────────────────────────────────────────────

const InfoItem: React.FC<{ label: string; value: React.ReactNode; className?: string }> = ({ label, value, className = '' }) => (
    <div className={className}>
        <p className="text-sm font-medium text-white mb-1">{label}</p>
        <div className="text-base text-white">{value || <span className="text-white">Não informado</span>}</div>
    </div>
);

const EditableInfoItem: React.FC<{
    label: string; value: any; name: string;
    type?: 'text' | 'number' | 'select' | 'date' | 'boolean' | 'textarea';
    options?: string[]; isEditing: boolean;
    onChange: (name: string, value: any) => void;
    className?: string; displayValue?: React.ReactNode;
}> = ({ label, value, name, type = 'text', options, isEditing, onChange, className = '', displayValue }) => {
    if (!isEditing) return <InfoItem label={label} value={displayValue || value} className={className} />;
    return (
        <div className={className}>
            <label className="block text-sm font-medium text-white mb-1">{label}</label>
            {type === 'select' ? (
                <select value={value || ''} onChange={(e) => onChange(name, e.target.value)}
                    className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500">
                    <option value="">Selecione...</option>
                    {options?.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
            ) : type === 'boolean' ? (
                <select value={value === true ? 'true' : value === false ? 'false' : ''}
                    onChange={(e) => onChange(name, e.target.value === 'true' ? true : e.target.value === 'false' ? false : undefined)}
                    className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500">
                    <option value="">Selecione...</option>
                    <option value="true">Sim</option>
                    <option value="false">Não</option>
                </select>
            ) : type === 'textarea' ? (
                <textarea value={value || ''} onChange={(e) => onChange(name, e.target.value)}
                    className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500" rows={3} />
            ) : (
                <input type={type} value={value || ''}
                    onChange={(e) => onChange(name, type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value)}
                    className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-md focus:outline-none focus:ring-emerald-500" />
            )}
        </div>
    );
};

const SectionCard: React.FC<{ title: string; children: React.ReactNode; icon?: React.ReactNode; className?: string }> = ({ title, children, icon, className = '' }) => (
    <div className={`bg-slate-800/50 rounded-lg border border-slate-700 p-6 ${className}`}>
        <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2 border-b border-slate-700 pb-3">
            {icon}{title}
        </h4>
        {children}
    </div>
);

const StepHeader: React.FC<{ number: number; title: string; subtitle?: string; badge?: string; badgeColor?: string; onEdit?: () => void; isEditing?: boolean }> = ({ number, title, subtitle, badge, badgeColor = 'bg-emerald-600', onEdit, isEditing }) => (
    <div className="flex items-center justify-between mb-4">
        <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-lg">{number}</div>
            <div>
                <div className="flex items-center gap-3">
                    <h3 className="text-xl font-bold text-white">{title}</h3>
                    {badge && <span className={`px-2 py-0.5 text-xs font-bold text-white rounded-full ${badgeColor}`}>{badge}</span>}
                </div>
                {subtitle && <p className="text-sm text-white mt-1">{subtitle}</p>}
            </div>
        </div>
        {onEdit && !isEditing && (
            <button onClick={onEdit}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-lg transition-all flex items-center gap-2 active:scale-95 text-sm">
                ✏️ Editar Seção
            </button>
        )}
    </div>
);

const BooleanBadge: React.FC<{ value?: boolean }> = ({ value }) => (
    <span className={`px-3 py-1 inline-flex text-sm font-semibold rounded-full ${value ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
        {value ? 'Sim' : 'Não'}
    </span>
);

// ─── DocUploadZone ───────────────────────────────────────────────────────────

interface ResumoField { label: string; value: React.ReactNode; }

interface DocUploadZoneProps {
    title: string;
    acceptedLabels: string[];
    currentDocs: DocUpload[];
    onUpload: (files: File[]) => Promise<void>;
    onDelete: (id: string) => void;
    onUpdate: (id: string, updated: DocUpload) => Promise<void>;
    uploading: boolean;
    accept?: string;
    resumoFields?: ResumoField[];
    sectionContext?: string;
    sectionFields?: string;   // quais campos JSON extrair
    onFillFromDoc?: (updates: Partial<Lote>, analise: string) => void;
}

const DocUploadZone: React.FC<DocUploadZoneProps> = ({
    title, acceptedLabels, currentDocs, onUpload, onDelete, onUpdate,
    uploading, accept = '.pdf,.jpg,.jpeg,.png,.webp',
    resumoFields = [], sectionContext = '', sectionFields = '', onFillFromDoc,
}) => {
    const [tab, setTab] = useState<'resumo' | 'docs' | 'ia' | 'upload'>('docs');
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const editFileRef = useRef<HTMLInputElement>(null);
    const { openPDF } = usePDFViewer();

    const [editingId, setEditingId] = useState<string | null>(null);
    const [editForm, setEditForm] = useState<{ name: string; url: string; newFile?: File; saving: boolean }>({ name: '', url: '', saving: false });

    const [selectedDocId, setSelectedDocId] = useState('');
    const [analisando, setAnalisando] = useState(false);
    const [analise, setAnalise] = useState('');
    const [geminiKey, setGeminiKey] = useState(() => (process.env.API_KEY as string) || localStorage.getItem('gemini_api_key') || '');
    const [readingDocId, setReadingDocId] = useState<string | null>(null);

    // Lê o PDF e preenche campos automaticamente
    const readAndFill = async (doc: DocUpload) => {
        const key = geminiKey.trim() || (process.env.API_KEY as string || '').trim();
        if (!key) { setAnalise('⚠ Configure a chave da API Gemini na aba Análise IA.'); setTab('ia'); return; }
        if (!onFillFromDoc) return;

        setReadingDocId(doc.id);
        setTab('ia');
        setAnalise('⏳ Lendo documento…');

        // Carregar PDF como base64
        let parts: object[] = [];
        let pdfOk = false;
        try {
            const resp = await fetch(doc.url);
            if (resp.ok) {
                const ab = await resp.arrayBuffer();
                const bytes = new Uint8Array(ab);
                let binary = '';
                for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
                parts.push({ inlineData: { mimeType: doc.fileType || 'application/pdf', data: btoa(binary) } });
                pdfOk = true;
                setAnalise('⏳ Analisando conteúdo com IA…');
            } else {
                setAnalise('⚠️ Não foi possível carregar o arquivo. Verifique a conexão e tente novamente.');
                setReadingDocId(null);
                return;
            }
        } catch (e: any) {
            setAnalise(`⚠️ Erro ao carregar arquivo: ${e.message}`);
            setReadingDocId(null);
            return;
        }

        const prompt = `Você é um especialista em documentação imobiliária brasileira.
${pdfOk ? 'Leia o documento anexado acima com atenção e extraia as informações.' : `Analise o documento "${doc.name}".`}

Retorne SOMENTE um objeto JSON válido, sem markdown, sem explicações, sem texto antes ou depois do JSON.
Use null para campos não encontrados no documento.

Schema esperado:
${sectionFields}

Inclua também:
"analise": "parecer técnico completo sobre o documento: dados identificados, situação jurídica/técnica, riscos e recomendações"

Documento: ${doc.name}`;

        parts.push({ text: prompt });

        try {
            const res = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`,
                { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts }], generationConfig: { temperature: 0.1, maxOutputTokens: 2048 } }) }
            );
            const data = await res.json();
            if (!res.ok) {
                setAnalise(`❌ Erro Gemini: ${data?.error?.message || res.status}`);
                setReadingDocId(null);
                return;
            }
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);
                const analiseText = parsed.analise || text;
                delete parsed.analise;
                const updates: Partial<Lote> = Object.fromEntries(
                    Object.entries(parsed).filter(([, v]) => v !== null && v !== undefined && v !== '')
                ) as Partial<Lote>;
                setAnalise(analiseText);
                onFillFromDoc(updates, analiseText);
            } else {
                setAnalise(text);
            }
        } catch (err: any) {
            setAnalise(`❌ Erro: ${err.message}`);
        }
        setReadingDocId(null);
    };

    const isPDF = (doc: DocUpload) => doc.fileType?.includes('pdf') || doc.name?.toLowerCase().endsWith('.pdf');
    const getFileIcon = (ft: string) => {
        if (ft.includes('pdf')) return '📄';
        if (ft.includes('image') || ft.includes('jpg') || ft.includes('png')) return '🖼️';
        if (ft.includes('zip') || ft.includes('rar')) return '🗜️';
        if (ft.includes('dwg') || ft.includes('kml') || ft.includes('kmz')) return '📐';
        if (ft === 'link') return '🔗';
        return '📁';
    };
    const formatSize = (bytes?: number) => {
        if (!bytes) return '';
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const startEdit = (doc: DocUpload) => { setEditingId(doc.id); setEditForm({ name: doc.name, url: doc.url || '', saving: false }); };
    const cancelEdit = () => { setEditingId(null); setEditForm({ name: '', url: '', saving: false }); };
    const saveEdit = async (doc: DocUpload) => {
        setEditForm(f => ({ ...f, saving: true }));
        let url = editForm.url; let fileType = doc.fileType; let size = doc.size;
        if (editForm.newFile) {
            try {
                const { uploadFile } = await import('../services/firebaseService');
                const safeName = `${Date.now()}_${editForm.newFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                url = await uploadFile(editForm.newFile, `docs/${doc.id.split('_')[0]}/edit/${safeName}`);
                fileType = editForm.newFile.type; size = editForm.newFile.size;
            } catch (err) { console.error('Upload error', err); }
        }
        await onUpdate(doc.id, { ...doc, name: editForm.name, url, fileType, size });
        cancelEdit();
    };

    const handleDrop = async (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); const files = Array.from(e.dataTransfer.files); if (files.length) await onUpload(files); };
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => { const files = Array.from(e.target.files || []); if (files.length) await onUpload(files); e.target.value = ''; };

    const analisarDocumento = async () => {
        const doc = currentDocs.find(d => d.id === selectedDocId);
        if (!doc) return;
        setAnalisando(true); setAnalise('⏳ Carregando documento…');

        const key = geminiKey.trim() || (process.env.API_KEY as string || '').trim();
        if (!key) {
            setAnalise('⚠ Informe a chave da API Gemini.\n\nObtenha gratuitamente em: https://aistudio.google.com/app/apikey\n(Clique em "Get API Key" → "Create API key")');
            setAnalisando(false);
            return;
        }

        // Carregar PDF como base64 para que o Gemini leia o conteúdo real
        const docParts: object[] = [];
        let pdfCarregado = false;
        if (doc.url) {
            try {
                setAnalise('⏳ Lendo conteúdo do documento…');
                const resp = await fetch(doc.url);
                if (resp.ok) {
                    const ab = await resp.arrayBuffer();
                    const bytes = new Uint8Array(ab);
                    let binary = '';
                    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
                    docParts.push({ inlineData: { mimeType: doc.fileType || 'application/pdf', data: btoa(binary) } });
                    pdfCarregado = true;
                    setAnalise('⏳ Analisando com IA…');
                }
            } catch { /* continua sem o arquivo */ }
        }

        const nomeDoc = doc.name.toLowerCase();
        const tipoDocumento = nomeDoc.includes('matricula') || nomeDoc.includes('matrícula') ? 'Matrícula de Imóvel'
            : nomeDoc.includes('escritura') ? 'Escritura Pública'
            : nomeDoc.includes('contrato') ? 'Contrato de Compra e Venda'
            : nomeDoc.includes('certidao') || nomeDoc.includes('certidão') ? 'Certidão'
            : nomeDoc.includes('alvara') || nomeDoc.includes('alvará') ? 'Alvará'
            : nomeDoc.includes('habite') ? 'Habite-se'
            : nomeDoc.includes('iptu') ? 'IPTU'
            : nomeDoc.includes('planta') ? 'Planta do Imóvel'
            : nomeDoc.includes('incra') ? 'INCRA'
            : nomeDoc.includes('itr') ? 'ITR'
            : 'Documento Imobiliário';

        const prompt = `Você é um advogado especialista em direito imobiliário brasileiro com 20 anos de experiência.
${pdfCarregado ? 'ANALISE O DOCUMENTO ANEXADO ACIMA e elabore um PARECER TÉCNICO JURÍDICO com base no conteúdo REAL do documento.' : `Elabore um parecer técnico sobre o documento "${doc.name}" (${tipoDocumento}).`}

**DOCUMENTO:** ${doc.name}
**TIPO:** ${tipoDocumento}
**SEÇÃO:** ${sectionContext || 'Documentação Imobiliária'}
**DATA DA ANÁLISE:** ${new Date().toLocaleDateString('pt-BR')}

---

## 1. IDENTIFICAÇÃO DO DOCUMENTO
${pdfCarregado ? '- Número da matrícula/protocolo/registro\n- Cartório e comarca\n- Data do registro\n- Proprietário(s) identificado(s) no documento\n- Área e localização do imóvel' : `- Tipo jurídico: ${tipoDocumento}\n- Órgão competente\n- Validade e legislação aplicável`}

## 2. SITUAÇÃO JURÍDICA
${pdfCarregado ? '- Situação atual da propriedade conforme o documento\n- Cadeia dominial identificada\n- Ônus, gravames, hipotecas, penhoras ou restrições encontradas\n- Averbações e registros presentes\n- Irregularidades ou inconsistências identificadas' : '- Pontos críticos de due diligence\n- Verificação de ônus e gravames\n- Cadeia dominial'}

## 3. DADOS EXTRAÍDOS — ${sectionContext}
${pdfCarregado ? 'Liste os dados efetivamente encontrados no documento:\n- Número matrícula/contrato:\n- Proprietário:\n- Área:\n- Cartório:\n- Data:\n- Situação:' : 'Campos que devem ser preenchidos com este tipo de documento'}

## 4. RISCOS IDENTIFICADOS
${pdfCarregado ? 'Com base no conteúdo real do documento, aponte:\n- Riscos ALTOS encontrados\n- Riscos MÉDIOS encontrados\n- Riscos BAIXOS encontrados\n- O documento está regular para fins de transação imobiliária?' : 'Riscos típicos para este tipo de documento'}

## 5. CHECKLIST DE VERIFICAÇÃO
${pdfCarregado ? 'Avalie cada item com ✅ (ok), ❌ (problema) ou ⚠️ (verificar) com base no documento:' : 'Checklist para validação:'}
☐ Proprietário identificado e qualificado
☐ Número de matrícula/registro presente
☐ Sem ônus ou gravames ativos
☐ Cadeia dominial regular
☐ Documento dentro do prazo de validade (30 dias)
☐ Sem averbações restritivas
☐ Área e limites descritos corretamente
☐ Assinatura e autenticação presentes

## 6. PARECER FINAL
Emita conclusão objetiva: o documento está REGULAR ou IRREGULAR para fins de aquisição? Quais as recomendações imediatas?

---
*Parecer gerado com IA${pdfCarregado ? ' com leitura do documento real' : ' — sem leitura do arquivo, baseado no tipo do documento'} — não substitui consulta jurídica presencial.*`;

        docParts.push({ text: prompt });

        try {
            const res = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: docParts }],
                        generationConfig: { temperature: 0.1, maxOutputTokens: 4096 }
                    })
                }
            );
            const data = await res.json();

            if (!res.ok) {
                const apiMsg = data?.error?.message || JSON.stringify(data?.error || data);
                const dica = apiMsg.includes('API key not valid') || apiMsg.includes('invalid')
                    ? '\n\n⚠️ A chave parece inválida. Use a chave do Google AI Studio (não a chave do Firebase).'
                    : apiMsg.includes('not found') || apiMsg.includes('not supported')
                    ? '\n\n⚠️ Modelo não encontrado. Tente atualizar a página e tentar novamente.'
                    : apiMsg.includes('quota') || apiMsg.includes('limit')
                    ? '\n\n⚠️ Limite de uso atingido. Aguarde alguns minutos e tente novamente.'
                    : '';
                setAnalise(`❌ Erro da API Gemini (HTTP ${res.status}):\n${apiMsg}${dica}\n\n📌 Chave correta: aistudio.google.com → "Get API key" → "Create API key in new project"`);
            } else {
                const texto = data.candidates?.[0]?.content?.parts?.[0]?.text;
                const bloqueio = data.promptFeedback?.blockReason || data.candidates?.[0]?.finishReason;
                if (texto) {
                    setAnalise(texto);
                } else if (bloqueio) {
                    setAnalise(`⚠️ Resposta bloqueada pelo filtro de segurança do Gemini (${bloqueio}).\n\nTente reformular ou use um documento diferente.`);
                } else {
                    setAnalise(`⚠️ A API retornou uma resposta vazia.\n\nResposta completa: ${JSON.stringify(data).substring(0, 500)}`);
                }
            }
        } catch (err: any) {
            setAnalise(`❌ Erro de rede: ${err.message}`);
        }
        setAnalisando(false);
    };

    const TABS = [
        { key: 'resumo' as const, label: '📋 Resumo' },
        { key: 'docs'   as const, label: `📁 Documentos ${currentDocs.length > 0 ? `(${currentDocs.length})` : ''}` },
        { key: 'ia'     as const, label: '🤖 Análise IA' },
        { key: 'upload' as const, label: '⬆ Upload' },
    ];

    return (
        <div className="mt-5 bg-slate-900/40 rounded-xl border border-slate-700/60 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-4">
                <h5 className="text-sm font-bold text-emerald-400 uppercase tracking-wider">{title}</h5>
                <span className="text-xs text-white">{currentDocs.length} arquivo{currentDocs.length !== 1 ? 's' : ''}</span>
            </div>

            {/* Tab bar */}
            <div className="flex border-b border-slate-700 mt-3 px-3 gap-1">
                {TABS.map(t => (
                    <button key={t.key} onClick={() => setTab(t.key)}
                        className={`px-3 py-2 text-xs font-semibold rounded-t-lg transition-colors whitespace-nowrap ${tab === t.key ? 'bg-slate-800 text-emerald-400 border-b-2 border-emerald-400' : 'text-white hover:text-white'}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="p-5">
                {/* ── TAB 1: RESUMO ──────────────────────────────────────── */}
                {tab === 'resumo' && (
                    resumoFields.length > 0 ? (
                        <div className="grid grid-cols-2 gap-3">
                            {resumoFields.map((f, i) => (
                                <div key={i} className="bg-slate-800/60 rounded-lg border border-slate-700/50 px-4 py-3">
                                    <p className="text-[10px] text-white uppercase tracking-wider font-semibold mb-1">{f.label}</p>
                                    <div className="text-sm text-white font-medium">{f.value ?? <span className="text-slate-100">—</span>}</div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-white text-center py-6">Nenhuma informação de resumo disponível para esta seção.</p>
                    )
                )}

                {/* ── TAB 2: DOCUMENTOS ──────────────────────────────────── */}
                {tab === 'docs' && (
                    currentDocs.length > 0 ? (
                        <div className="space-y-2">
                            {currentDocs.map(doc => (
                                <div key={doc.id} className={`rounded-lg border transition-colors ${editingId === doc.id ? 'border-amber-500/50 bg-slate-800' : 'border-slate-700/50 bg-slate-800/60 hover:border-slate-600'}`}>
                                    {editingId === doc.id ? (
                                        <div className="p-4 space-y-3">
                                            <p className="text-xs font-bold text-amber-400 uppercase tracking-wider">✏️ Editar documento</p>
                                            <div>
                                                <label className="block text-xs text-white mb-1">Título / Nome</label>
                                                <input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-lg focus:outline-none focus:border-amber-400" placeholder="Nome do documento" />
                                            </div>
                                            <div>
                                                <label className="block text-xs text-white mb-1">{doc.fileType === 'link' ? 'URL do link' : 'URL atual (somente leitura)'}</label>
                                                <input value={editForm.url} onChange={e => setEditForm(f => ({ ...f, url: e.target.value }))} readOnly={doc.fileType !== 'link'} className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${doc.fileType === 'link' ? 'bg-slate-700 text-white border-slate-600 focus:border-amber-400' : 'bg-slate-900/50 text-white border-slate-700 cursor-default'}`} placeholder="https://..." />
                                            </div>
                                            <div>
                                                <label className="block text-xs text-white mb-1">{doc.fileType === 'link' ? 'Ou substituir por arquivo' : 'Substituir arquivo'} <span className="text-slate-100">(opcional)</span></label>
                                                <input ref={editFileRef} type="file" accept={accept} onChange={e => setEditForm(f => ({ ...f, newFile: e.target.files?.[0] }))} className="w-full text-xs text-white bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-amber-500/20 file:text-amber-400 cursor-pointer" />
                                                {editForm.newFile && <p className="text-xs text-amber-400 mt-1">📎 {editForm.newFile.name}</p>}
                                            </div>
                                            <div className="flex gap-2">
                                                <button onClick={() => saveEdit(doc)} disabled={editForm.saving} className="flex-1 py-2 text-sm font-bold bg-amber-500 hover:bg-amber-400 text-black rounded-lg disabled:opacity-50">{editForm.saving ? 'Salvando…' : '✓ Salvar'}</button>
                                                <button onClick={cancelEdit} className="px-4 py-2 text-sm font-bold bg-slate-700 hover:bg-slate-600 text-white rounded-lg">Cancelar</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-between p-3 group">
                                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                                <span className="text-xl flex-shrink-0">{getFileIcon(doc.fileType)}</span>
                                                <div className="min-w-0 flex-1">
                                                    {doc.url ? (
                                                        <button onClick={() => openPDF(doc.url!, doc.name)} className={`text-sm font-medium truncate max-w-xs block text-left hover:underline transition-colors ${doc.fileType === 'link' ? 'text-blue-400 hover:text-blue-300' : 'text-emerald-400 hover:text-emerald-300'}`}>{doc.name}</button>
                                                    ) : (
                                                        <p className="text-sm text-white font-medium truncate max-w-xs">{doc.name}</p>
                                                    )}
                                                    <p className="text-xs text-white">
                                                        {doc.fileType === 'link'
                                                            ? <span className="text-blue-600 font-semibold">🔗 Link</span>
                                                            : <>{new Date(doc.uploadedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}{doc.size ? ` · ${formatSize(doc.size)}` : ''}{isPDF(doc) && <span className="ml-1 text-emerald-600"> · PDF</span>}</>
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex gap-1 flex-shrink-0 items-center">
                                                {/* Ler e preencher com IA */}
                                                {onFillFromDoc && doc.url && (
                                                    <button
                                                        onClick={() => readAndFill(doc)}
                                                        disabled={readingDocId === doc.id}
                                                        title="Ler documento com IA e preencher campos"
                                                        className="flex items-center gap-1 px-2 py-1.5 text-[10px] font-bold bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-300 hover:text-indigo-200 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
                                                    >
                                                        {readingDocId === doc.id
                                                            ? <><span className="w-3 h-3 border border-indigo-300 border-t-transparent rounded-full animate-spin inline-block" /> Lendo…</>
                                                            : <>🤖 Ler e preencher</>}
                                                    </button>
                                                )}
                                                {doc.url && <button onClick={() => openPDF(doc.url!, doc.name)} className="p-2 text-white hover:text-blue-400 rounded-lg hover:bg-blue-400/10" title="Visualizar"><EyeIcon className="w-4 h-4" /></button>}
                                                <button onClick={() => startEdit(doc)} className="p-2 text-white hover:text-amber-400 rounded-lg hover:bg-amber-400/10" title="Editar"><PencilIcon className="w-4 h-4" /></button>
                                                {doc.url && doc.fileType !== 'link' && <a href={doc.url} download className="p-2 text-white hover:text-emerald-400 rounded-lg hover:bg-emerald-400/10" title="Baixar"><DownloadIcon /></a>}
                                                {doc.url && doc.fileType === 'link' && <a href={doc.url} target="_blank" rel="noopener noreferrer" className="p-2 text-white hover:text-emerald-400 rounded-lg hover:bg-emerald-400/10" title="Abrir link"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg></a>}
                                                <button onClick={() => onDelete(doc.id)} className="p-2 text-white hover:text-red-400 rounded-lg hover:bg-red-400/10" title="Excluir"><DeleteIcon /></button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-slate-100">
                            <p className="text-sm">Nenhum documento nesta seção.</p>
                            <button onClick={() => setTab('upload')} className="mt-2 text-xs text-emerald-400 hover:text-emerald-300 font-semibold">Adicionar documento →</button>
                        </div>
                    )
                )}

                {/* ── TAB 3: ANÁLISE IA ──────────────────────────────────── */}
                {tab === 'ia' && (
                    <div className="space-y-4">
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                            <p className="text-sm font-bold text-blue-400 mb-1">🤖 Análise Jurídica com IA</p>
                            <p className="text-xs text-white">Selecione um documento desta seção para receber um parecer técnico profissional extraído pelo Gemini AI.</p>
                        </div>

                        {currentDocs.length === 0 ? (
                            <div className="text-center py-6 text-white">
                                <p className="text-sm">Adicione documentos na aba Upload antes de analisar.</p>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <label className="block text-xs text-white font-semibold mb-2 uppercase tracking-wider">Selecionar documento para analisar</label>
                                    <select
                                        value={selectedDocId}
                                        onChange={e => setSelectedDocId(e.target.value)}
                                        className="w-full px-3 py-2.5 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-blue-400"
                                    >
                                        <option value="">-- Selecione um documento --</option>
                                        {currentDocs.map(d => (
                                            <option key={d.id} value={d.id}>{getFileIcon(d.fileType)} {d.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-xs text-white font-semibold uppercase tracking-wider">Chave API Google Gemini</label>
                                        <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer"
                                            className="text-[10px] text-blue-400 hover:text-blue-300 font-semibold">
                                            Obter chave grátis →
                                        </a>
                                    </div>
                                    <input
                                        type="text"
                                        value={geminiKey}
                                        onChange={e => { setGeminiKey(e.target.value.trim()); localStorage.setItem('gemini_api_key', e.target.value.trim()); }}
                                        placeholder="Cole aqui sua chave do Google AI Studio (aistudio.google.com)"
                                        className="w-full px-3 py-2 text-sm bg-slate-700 text-white border border-slate-600 rounded-xl focus:outline-none focus:border-blue-400 font-mono"
                                    />
                                    <p className="text-[10px] text-amber-600 mt-1 font-semibold">
                                        ⚠ Use a chave do Google AI Studio — NÃO a chave do Firebase. São diferentes!
                                    </p>
                                    <p className="text-[10px] text-white mt-0.5">Chave salva localmente. Acesse: aistudio.google.com → "Get API key" → "Create API key"</p>
                                </div>

                                <button
                                    onClick={analisarDocumento}
                                    disabled={!selectedDocId || analisando}
                                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
                                >
                                    {analisando
                                        ? <><span className="animate-spin">⟳</span> Analisando documento…</>
                                        : '🔬 Analisar Documento com IA'}
                                </button>

                                {analise && (
                                    <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
                                        <div className="flex items-center justify-between mb-3">
                                            <h4 className="text-sm font-bold text-white">📄 Parecer Técnico Jurídico</h4>
                                            <button
                                                onClick={() => navigator.clipboard.writeText(analise)}
                                                className="text-xs text-white hover:text-white px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 transition-colors"
                                            >
                                                Copiar
                                            </button>
                                        </div>
                                        <div className="prose prose-invert prose-sm max-w-none">
                                            {analise.split('\n').map((line, i) => {
                                                if (line.startsWith('**') && line.endsWith('**')) return <p key={i} className="font-bold text-emerald-400 text-sm mt-3 mb-1">{line.replace(/\*\*/g, '')}</p>;
                                                if (line.startsWith('- ')) return <p key={i} className="text-sm text-white pl-3">• {line.slice(2)}</p>;
                                                if (line.trim() === '') return <br key={i} />;
                                                return <p key={i} className="text-sm text-white">{line}</p>;
                                            })}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* ── TAB 4: UPLOAD ──────────────────────────────────────── */}
                {tab === 'upload' && (
                    <div>
                        <div className="flex flex-wrap gap-1.5 mb-4">
                            {acceptedLabels.map(label => (
                                <span key={label} className="px-2 py-0.5 text-xs bg-slate-700/70 text-white rounded border border-slate-600/50">{label}</span>
                            ))}
                        </div>
                        <div
                            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                            onClick={() => inputRef.current?.click()}
                            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${isDragging ? 'border-emerald-400 bg-emerald-400/10 scale-[1.01]' : 'border-slate-600 hover:border-emerald-600/60 hover:bg-slate-700/20'}`}
                        >
                            <input ref={inputRef} type="file" multiple accept={accept} onChange={handleFileChange} className="hidden" />
                            <svg className="w-10 h-10 mx-auto mb-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <p className="text-sm text-white">Arraste arquivos ou <span className="text-emerald-400 font-medium">clique para selecionar</span></p>
                            <p className="text-xs text-white mt-1">Múltiplos arquivos • PDF, JPG, PNG, WEBP</p>
                        </div>
                        {uploading && (
                            <div className="mt-3 flex items-center gap-2 text-xs text-emerald-400">
                                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                                Enviando documentos para o servidor...
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

// ─── Score computation ────────────────────────────────────────────────────────

interface ScoreData {
    juridico: number; urbano: number; licencas: number; condominio: number; topografia: number; total: number;
    statusLabel: string; statusColor: string; statusBg: string; statusEmoji: string;
}

function computeScore(lote: Lote, docs: { j: DocUpload[]; u: DocUpload[]; l: DocUpload[]; c: DocUpload[]; t: DocUpload[] }): ScoreData {
    let juridico = 0;
    // Jurídica (25 pts)
    if ((docs.j.length) >= 1) juridico += 10;
    if (lote.numeroMatricula) juridico += 5;
    if (lote.tipoDocumento) juridico += 4;
    if (lote.cartorioComarca) juridico += 3;
    if (lote.obsJuridicas) juridico += 3;

    let urbano = 0;
    // Urbana (30 pts)
    if (docs.u.length >= 1) urbano += 15;
    if (lote.tipoConstrucaoPermitida) urbano += 5;
    if (lote.regrasConstrucao) urbano += 5;
    if (lote.limitePavimentos) urbano += 3;
    if (lote.taxaOcupacao) urbano += 2;

    let licencas = 0;
    // Licenças (25 pts)
    if (docs.l.length >= 1) licencas += 15;
    if (lote.alvaraConstrucao) licencas += 4;
    if (lote.orgaoEmissorAlvara) licencas += 3;
    if (lote.dataEmissaoAlvara) licencas += 3;

    let condominio = 0;
    // Condomínio (10 pts)
    if (docs.c.length >= 1) condominio += 5;
    if (lote.convencaoCondominial) condominio += 3;
    if (lote.regimentoInterno) condominio += 2;

    let topografia = 0;
    // Topografia (10 pts)
    if (docs.t.length >= 1) topografia += 5;
    if (lote.levantamentoTopografico) topografia += 3;
    if (lote.nomeTopografo) topografia += 2;

    const total = Math.min(100, juridico + urbano + licencas + condominio + topografia);

    let statusLabel = '', statusColor = '', statusBg = '', statusEmoji = '';
    if (total <= 30) { statusLabel = 'Crítico'; statusColor = 'text-red-400'; statusBg = 'bg-red-500/10 border-red-500/30'; statusEmoji = '🔴'; }
    else if (total <= 60) { statusLabel = 'Atenção'; statusColor = 'text-orange-400'; statusBg = 'bg-orange-500/10 border-orange-500/30'; statusEmoji = '🟠'; }
    else if (total <= 85) { statusLabel = 'Parcialmente Regular'; statusColor = 'text-yellow-400'; statusBg = 'bg-yellow-500/10 border-yellow-500/30'; statusEmoji = '🟡'; }
    else { statusLabel = 'Completo / Seguro para Análise'; statusColor = 'text-green-400'; statusBg = 'bg-green-500/10 border-green-500/30'; statusEmoji = '🟢'; }

    return { juridico, urbano, licencas, condominio, topografia, total, statusLabel, statusColor, statusBg, statusEmoji };
}

// ─── Report generator ─────────────────────────────────────────────────────────

function generateReport(lote: Lote, docs: { j: DocUpload[]; u: DocUpload[]; l: DocUpload[]; c: DocUpload[]; t: DocUpload[] }, score: ScoreData, obsAnalise: string) {
    const now = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const docList = (list: DocUpload[], cat: string) => list.length
        ? list.map(d => `<li>${d.name} <span style="color:#94a3b8">(${new Date(d.uploadedAt).toLocaleDateString('pt-BR')})</span></li>`).join('')
        : `<li style="color:#94a3b8">Nenhum documento em ${cat}</li>`;

    const pendencias: string[] = [];
    if (!lote.numeroMatricula) pendencias.push('Número da matrícula ausente');
    if (docs.j.length === 0) pendencias.push('Documentação jurídica não anexada — CRÍTICO');
    if (docs.u.length === 0) pendencias.push('Documentação urbana não anexada — impacta score');
    if (docs.l.length === 0) pendencias.push('Licenças e alvarás não anexados — ALTO RISCO');
    if (!lote.levantamentoTopografico && docs.t.length === 0) pendencias.push('Topografia não realizada ou não anexada');

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<title>Relatório de Documentação – ${lote.nomeEmpreendimento}</title>
<style>
  body{font-family:'Segoe UI',sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:32px;font-size:14px}
  .header{background:linear-gradient(135deg,#1e293b,#0f172a);border:1px solid #334155;border-radius:12px;padding:28px 32px;margin-bottom:24px}
  .logo{font-size:22px;font-weight:800;color:#10b981;letter-spacing:-0.5px}
  .title{font-size:18px;font-weight:700;color:#fff;margin:4px 0}
  .meta{color:#94a3b8;font-size:13px}
  .score-banner{display:flex;align-items:center;gap:24px;background:#1e293b;border:2px solid #334155;border-radius:12px;padding:20px 28px;margin-bottom:24px}
  .score-num{font-size:56px;font-weight:900;line-height:1}
  .score-label{font-size:16px;font-weight:700}
  .bar-wrap{flex:1;background:#334155;border-radius:99px;height:12px;margin-top:8px}
  .bar-fill{border-radius:99px;height:12px}
  .section{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:20px 24px;margin-bottom:16px}
  .section-title{font-size:15px;font-weight:700;color:#10b981;border-bottom:1px solid #334155;padding-bottom:10px;margin-bottom:14px}
  .row{display:flex;justify-content:space-between;padding:4px 0}
  .row label{color:#94a3b8}
  .row value{font-weight:600;color:#fff}
  ul{margin:0;padding-left:20px;list-style:disc}
  li{padding:2px 0;color:#e2e8f0}
  .alert{background:#450a0a;border:1px solid #7f1d1d;border-radius:8px;padding:14px 18px;margin-bottom:16px}
  .alert-title{color:#fca5a5;font-weight:700;margin-bottom:6px}
  .pts{font-weight:700}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .card{background:#0f172a;border:1px solid #334155;border-radius:8px;padding:14px;text-align:center}
  .card-num{font-size:26px;font-weight:800}
  .card-label{font-size:12px;color:#94a3b8;margin-top:2px}
  @media print{body{background:#fff;color:#1e293b} .header,.section{border-color:#e2e8f0} body{padding:16px}}
  @page{size:A4;margin:20mm}
</style>
</head>
<body>
<div class="header">
  <div class="logo">LOTENZA</div>
  <div class="title">${lote.nomeEmpreendimento}</div>
  <div class="meta">${lote.cidade} – ${lote.estado} &nbsp;·&nbsp; Gerado em ${now}</div>
</div>

<div class="score-banner">
  <div>
    <div class="score-num" style="color:${score.total > 85 ? '#4ade80' : score.total > 60 ? '#facc15' : score.total > 30 ? '#fb923c' : '#f87171'}">${score.total}</div>
    <div style="color:#94a3b8;font-size:12px">de 100 pontos</div>
  </div>
  <div style="flex:1">
    <div class="score-label" style="color:${score.total > 85 ? '#4ade80' : score.total > 60 ? '#facc15' : score.total > 30 ? '#fb923c' : '#f87171'}">${score.statusEmoji} ${score.statusLabel}</div>
    <div class="bar-wrap"><div class="bar-fill" style="width:${score.total}%;background:${score.total > 85 ? '#4ade80' : score.total > 60 ? '#facc15' : score.total > 30 ? '#fb923c' : '#f87171'}"></div></div>
  </div>
</div>

<div class="grid2" style="margin-bottom:16px">
  <div class="card"><div class="card-num" style="color:#10b981">${score.juridico}/25</div><div class="card-label">Documentação Jurídica</div></div>
  <div class="card"><div class="card-num" style="color:#3b82f6">${score.urbano}/30</div><div class="card-label">Documentação Urbana</div></div>
  <div class="card"><div class="card-num" style="color:#a855f7">${score.licencas}/25</div><div class="card-label">Licenças e Alvarás</div></div>
  <div class="card"><div class="card-num" style="color:#f59e0b">${score.condominio}/10</div><div class="card-label">Condomínio</div></div>
  <div class="card"><div class="card-num" style="color:#06b6d4">${score.topografia}/10</div><div class="card-label">Topografia</div></div>
  <div class="card"><div class="card-num" style="color:#94a3b8">${docs.j.length + docs.u.length + docs.l.length + docs.c.length + docs.t.length}</div><div class="card-label">Total de documentos</div></div>
</div>

${pendencias.length > 0 ? `<div class="alert"><div class="alert-title">⚠️ Alertas e Pendências Detectadas</div><ul>${pendencias.map(p => `<li>${p}</li>`).join('')}</ul></div>` : ''}

<div class="section">
  <div class="section-title">📁 Documentação Jurídica <span style="float:right;color:#94a3b8">${score.juridico}/25 pts</span></div>
  <div class="row"><label>Possui matrícula individual</label><span>${lote.matriculaIndividual ? 'Sim' : 'Não'}</span></div>
  <div class="row"><label>Tipo de documento</label><span>${lote.tipoDocumento || '—'}</span></div>
  <div class="row"><label>Número da matrícula</label><span>${lote.numeroMatricula || '—'}</span></div>
  <div class="row"><label>Cartório e comarca</label><span>${lote.cartorioComarca || '—'}</span></div>
  <div style="margin-top:10px"><strong>Arquivos Anexados (${docs.j.length}):</strong><ul>${docList(docs.j, 'Jurídica')}</ul></div>
  ${lote.obsJuridicas ? `<div style="margin-top:8px;color:#94a3b8;font-style:italic">Obs: ${lote.obsJuridicas}</div>` : ''}
</div>

<div class="section">
  <div class="section-title">🏙️ Documentação Urbana <span style="float:right;color:#94a3b8">${score.urbano}/30 pts</span></div>
  <div class="row"><label>Tipo de construção permitida</label><span>${lote.tipoConstrucaoPermitida || '—'}</span></div>
  <div class="row"><label>Zoneamento</label><span>${lote.vocacaoLote || '—'}</span></div>
  <div class="row"><label>Limite de pavimentos</label><span>${lote.limitePavimentos ? `${lote.limitePavimentos} pav.` : '—'}</span></div>
  <div class="row"><label>Taxa de ocupação</label><span>${lote.taxaOcupacao ? `${lote.taxaOcupacao}%` : '—'}</span></div>
  <div style="margin-top:10px"><strong>Arquivos Anexados (${docs.u.length}):</strong><ul>${docList(docs.u, 'Urbana')}</ul></div>
</div>

<div class="section">
  <div class="section-title">📋 Licenças e Alvarás <span style="float:right;color:#94a3b8">${score.licencas}/25 pts</span></div>
  <div class="row"><label>Alvará de construção</label><span>${lote.alvaraConstrucao || '—'}</span></div>
  <div class="row"><label>Órgão emissor</label><span>${lote.orgaoEmissorAlvara || '—'}</span></div>
  <div class="row"><label>Data de emissão</label><span>${lote.dataEmissaoAlvara ? new Date(lote.dataEmissaoAlvara).toLocaleDateString('pt-BR') : '—'}</span></div>
  <div style="margin-top:10px"><strong>Arquivos Anexados (${docs.l.length}):</strong><ul>${docList(docs.l, 'Licenças')}</ul></div>
</div>

<div class="section">
  <div class="section-title">🏢 Condomínio <span style="float:right;color:#94a3b8">${score.condominio}/10 pts</span></div>
  <div class="row"><label>Convenção condominial</label><span>${lote.convencaoCondominial ? 'Sim' : 'Não'}</span></div>
  <div class="row"><label>Regimento interno</label><span>${lote.regimentoInterno ? 'Sim' : 'Não'}</span></div>
  <div class="row"><label>Regularização</label><span>${lote.regularizacaoCondominio || '—'}</span></div>
  <div style="margin-top:10px"><strong>Arquivos Anexados (${docs.c.length}):</strong><ul>${docList(docs.c, 'Condomínio')}</ul></div>
</div>

<div class="section">
  <div class="section-title">📐 Topografia e Base Técnica <span style="float:right;color:#94a3b8">${score.topografia}/10 pts</span></div>
  <div class="row"><label>Levantamento realizado</label><span>${lote.levantamentoTopografico ? 'Sim' : 'Não'}</span></div>
  <div class="row"><label>Topógrafo</label><span>${lote.nomeTopografo || '—'}</span></div>
  <div class="row"><label>Data do levantamento</label><span>${lote.dataTopografia ? new Date(lote.dataTopografia).toLocaleDateString('pt-BR') : '—'}</span></div>
  <div style="margin-top:10px"><strong>Arquivos Anexados (${docs.t.length}):</strong><ul>${docList(docs.t, 'Topografia')}</ul></div>
</div>

${obsAnalise ? `<div class="section"><div class="section-title">📝 Observações da Análise</div><p style="color:#e2e8f0">${obsAnalise}</p></div>` : ''}

<div style="margin-top:24px;text-align:center;color:#475569;font-size:12px">
  Relatório gerado automaticamente pelo sistema LOTENZA · ${now}
</div>
<script>window.onload=()=>window.print()</script>
</body></html>`;

    const win = window.open('', '_blank');
    if (win) {
        win.document.write(html);
        win.document.close();
    }
}

// ─── Main component ───────────────────────────────────────────────────────────

const DocumentacaoTab: React.FC<DocumentacaoTabProps> = ({ lote, isEditing = false, onSave, onCancel, onStartEdit, municipiosDiretorio = [], showScoring = false }) => {
    const [editData, setEditData] = useState<Partial<Lote>>(lote);
    const [docsJ, setDocsJ] = useState<DocUpload[]>(lote.docJuridicos || []);
    const [docsU, setDocsU] = useState<DocUpload[]>(lote.docUrbanos || []);
    const [docsL, setDocsL] = useState<DocUpload[]>(lote.docLicencas || []);
    const [docsC, setDocsC] = useState<DocUpload[]>(lote.docCondominio || []);
    const [docsT, setDocsT] = useState<DocUpload[]>(lote.docTopografia || []);
    const [uploadingSection, setUploadingSection] = useState<string | null>(null);
    const [obsAnalise, setObsAnalise] = useState(lote.obsAnalise || '');
    const [showBuscaIA, setShowBuscaIA] = useState(false);

    React.useEffect(() => {
        if (isEditing) {
            // Keep manually modified text fields while updating document lists from database
            setEditData(prev => ({
                ...prev,
                docJuridicos: lote.docJuridicos,
                docUrbanos: lote.docUrbanos,
                docLicencas: lote.docLicencas,
                docCondominio: lote.docCondominio,
                docTopografia: lote.docTopografia,
            }));
        } else {
            setEditData(lote);
        }
        setDocsJ(lote.docJuridicos || []);
        setDocsU(lote.docUrbanos || []);
        setDocsL(lote.docLicencas || []);
        setDocsC(lote.docCondominio || []);
        setDocsT(lote.docTopografia || []);
        setObsAnalise(lote.obsAnalise || '');
    }, [lote, isEditing]);

    const handleChange = (name: string, value: any) => setEditData(prev => ({ ...prev, [name]: value }));

    const handleSave = () => onSave && onSave(editData);

    const makeUploader = (
        sectionKey: string,
        setter: React.Dispatch<React.SetStateAction<DocUpload[]>>,
        currentDocs: DocUpload[],
        fieldName: keyof Lote
    ) => async (files: File[]) => {
        setUploadingSection(sectionKey);
        const newDocs = [...currentDocs];
        for (const file of files) {
            try {
                const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                const path = `docs/${lote.id}/${sectionKey}/${safeName}`;
                const url = await uploadFile(file, path);
                newDocs.push({ id: `${Date.now()}_${Math.random().toString(36).slice(2)}`, name: file.name, url, uploadedAt: new Date().toISOString(), fileType: file.type, size: file.size });
            } catch (err) { console.error('Upload error:', err); }
        }
        setter(newDocs);
        onSave?.({ [fieldName]: newDocs }, true);
        setUploadingSection(null);
    };

    const makeDeleter = (
        setter: React.Dispatch<React.SetStateAction<DocUpload[]>>,
        currentDocs: DocUpload[],
        fieldName: keyof Lote
    ) => (id: string) => {
        const newDocs = currentDocs.filter(d => d.id !== id);
        setter(newDocs);
        onSave?.({ [fieldName]: newDocs }, true);
    };

    const makeUpdater = (
        setter: React.Dispatch<React.SetStateAction<DocUpload[]>>,
        currentDocs: DocUpload[],
        fieldName: keyof Lote
    ) => async (id: string, updated: DocUpload) => {
        const newDocs = currentDocs.map(d => d.id === id ? updated : d);
        setter(newDocs);
        onSave?.({ [fieldName]: newDocs }, true);
    };

    const makeFiller = () => (updates: Partial<Lote>, analise: string) => {
        setEditData(prev => ({ ...prev, ...updates }));
        if (analise) {
            const newObs = obsAnalise ? `${obsAnalise}\n\n---\n${analise}` : analise;
            setObsAnalise(newObs);
            onSave?.({ ...updates, obsAnalise: newObs }, true);
        } else {
            onSave?.(updates, true);
        }
    };

    const tipoTerreno = lote.tipoTerreno || 'Urbano';
    const isUrbano = tipoTerreno === 'Urbano';
    const isRural = tipoTerreno === 'Rural';

    const docs = { j: docsJ, u: docsU, l: docsL, c: docsC, t: docsT };
    const score = computeScore({ ...lote, ...editData } as Lote, docs);

    const totalDocs = docsJ.length + docsU.length + docsL.length + docsC.length + docsT.length;

    const barColor = score.total > 85 ? 'bg-green-500' : score.total > 60 ? 'bg-yellow-400' : score.total > 30 ? 'bg-orange-500' : 'bg-red-500';

    return (
        <><div className="space-y-8">

            {/* ═══ SCORE BANNER ═══════════════════════════════════════════════ */}
            {showScoring && (
              <div className={`rounded-2xl border-2 p-6 ${score.statusBg}`}>
                  <div className="flex flex-col md:flex-row md:items-center gap-6">
                      {/* Score circle */}
                      <div className="flex items-center gap-6">
                          <div className="relative w-24 h-24 flex-shrink-0">
                              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                                  <circle cx="48" cy="48" r="40" fill="none" stroke="#1e293b" strokeWidth="8" />
                                  <circle cx="48" cy="48" r="40" fill="none"
                                      stroke={score.total > 85 ? '#4ade80' : score.total > 60 ? '#facc15' : score.total > 30 ? '#fb923c' : '#f87171'}
                                      strokeWidth="8" strokeLinecap="round"
                                      strokeDasharray={`${2 * Math.PI * 40}`}
                                      strokeDashoffset={`${2 * Math.PI * 40 * (1 - score.total / 100)}`} />
                              </svg>
                              <div className="absolute inset-0 flex flex-col items-center justify-center">
                                  <span className={`text-2xl font-black ${score.statusColor}`}>{score.total}</span>
                                  <span className="text-white text-xs">/100</span>
                              </div>
                          </div>
                          <div>
                              <div className={`text-xl font-bold ${score.statusColor}`}>{score.statusEmoji} {score.statusLabel}</div>
                              <div className="text-white text-sm mt-1">Score de Due Diligence Documental</div>
                              <div className="flex items-center gap-4 mt-2 text-xs text-white">
                                  <span>📁 {totalDocs} documento{totalDocs !== 1 ? 's' : ''} anexado{totalDocs !== 1 ? 's' : ''}</span>
                              </div>
                          </div>
                      </div>

                      {/* Category scores */}
                      <div className="flex-1 grid grid-cols-5 gap-3">
                          {[
                              { label: 'Jurídica', pts: score.juridico, max: 25, color: 'text-emerald-400' },
                              { label: 'Urbana', pts: score.urbano, max: 30, color: 'text-blue-400' },
                              { label: 'Licenças', pts: score.licencas, max: 25, color: 'text-purple-400' },
                              { label: 'Condomínio', pts: score.condominio, max: 10, color: 'text-amber-400' },
                              { label: 'Topografia', pts: score.topografia, max: 10, color: 'text-cyan-400' },
                          ].map(item => (
                              <div key={item.label} className="bg-slate-900/50 rounded-xl p-3 text-center">
                                  <div className={`text-xl font-bold ${item.color}`}>{item.pts}</div>
                                  <div className="text-white text-xs">/{item.max}</div>
                                  <div className="text-white text-xs mt-1 leading-tight">{item.label}</div>
                                  <div className="mt-2 h-1 bg-slate-700 rounded-full">
                                      <div className={`h-1 rounded-full ${item.pts === item.max ? 'bg-green-400' : item.pts > item.max / 2 ? 'bg-yellow-400' : 'bg-red-400'}`}
                                          style={{ width: `${(item.pts / item.max) * 100}%` }} />
                                  </div>
                              </div>
                          ))}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2">
                          <button
                              onClick={() => setShowBuscaIA(true)}
                              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg transition-all active:scale-95 text-sm whitespace-nowrap"
                          >
                              🤖 Busca IA
                          </button>
                          <button
                              onClick={() => generateReport(lote, docs, score, obsAnalise)}
                              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg transition-all active:scale-95 text-sm whitespace-nowrap"
                          >
                              <DocumentTextIcon className="w-4 h-4" />
                              Gerar Relatório
                          </button>
                          {isEditing && (
                              <div className="flex gap-2">
                                  <button onClick={onCancel} className="px-3 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 text-xs">Cancelar</button>
                                  <button onClick={handleSave} className="px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 text-xs">Salvar</button>
                              </div>
                          )}
                      </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-4 w-full bg-slate-800 rounded-full h-2.5">
                      <div className={`h-2.5 rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${score.total}%` }} />
                  </div>
              </div>
            )}

            {/* ═══ PASSO 0 – Tipo de Terreno ══════════════════════════════════ */}
            <div className="bg-slate-800/40 rounded-xl border border-slate-700 p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center text-white font-bold text-sm">0</div>
                    <EditableInfoItem
                        label="Tipo de Terreno"
                        value={editData.tipoTerreno || 'Urbano'}
                        name="tipoTerreno"
                        type="select"
                        options={['Urbano', 'Rural']}
                        isEditing={isEditing}
                        onChange={handleChange}
                        displayValue={<h3 className="text-base font-bold text-white">Tipo: <span className="text-emerald-400">{tipoTerreno}</span></h3>}
                    />
                </div>
                {!isEditing && onStartEdit && (
                    <button onClick={onStartEdit} className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs rounded-lg transition-colors">✏️ Editar</button>
                )}
            </div>

            {/* ═══ PASSO 1 – Documentação Jurídica (25 pts) ═══════════════════ */}
            <div>
                <StepHeader number={1} title="Documentação Jurídica" subtitle="Obrigatória para todos os tipos de terreno"
                    badge="25 pts" badgeColor={score.juridico >= 20 ? 'bg-green-600' : score.juridico >= 10 ? 'bg-yellow-600' : 'bg-red-600'}
                    onEdit={onStartEdit} isEditing={isEditing} />

                <SectionCard title="Informações Jurídicas" icon={<CheckBadgeIcon className="w-5 h-5 text-emerald-400" />}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <EditableInfoItem label="Possui matrícula individual?" value={editData.matriculaIndividual}
                            name="matriculaIndividual" type="boolean" isEditing={isEditing} onChange={handleChange}
                            displayValue={<BooleanBadge value={editData.matriculaIndividual} />} />
                        <EditableInfoItem label="Tipo de documento jurídico" value={editData.tipoDocumento}
                            name="tipoDocumento" type="select"
                            options={['Matrícula', 'Contrato de Compra e Venda', 'Cessão de Direitos']}
                            isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="Número da matrícula ou contrato" value={editData.numeroMatricula}
                            name="numeroMatricula" isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="Cartório e comarca" value={editData.cartorioComarca}
                            name="cartorioComarca" isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="Data da última atualização" value={editData.dataUltimaAtualizacaoDoc}
                            name="dataUltimaAtualizacaoDoc" type="date" isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="Cadeia dominial regular?" value={editData.cadeiaDominialRegular}
                            name="cadeiaDominialRegular" type="boolean" isEditing={isEditing} onChange={handleChange}
                            displayValue={<BooleanBadge value={editData.cadeiaDominialRegular} />} />
                        <EditableInfoItem label="Ônus ou gravames?" value={editData.onusOuGravames}
                            name="onusOuGravames" type="boolean" isEditing={isEditing} onChange={handleChange}
                            displayValue={<BooleanBadge value={editData.onusOuGravames} />} />
                        <EditableInfoItem label="Certidões negativas ok?" value={editData.certidoesNegativasOk}
                            name="certidoesNegativasOk" type="boolean" isEditing={isEditing} onChange={handleChange}
                            displayValue={<BooleanBadge value={editData.certidoesNegativasOk} />} />
                        <EditableInfoItem label="Observações jurídicas" value={editData.obsJuridicas}
                            name="obsJuridicas" type="textarea" isEditing={isEditing} onChange={handleChange}
                            className="md:col-span-2" />
                    </div>

                    <DocUploadZone
                        title="Uploads da Documentação Jurídica"
                        acceptedLabels={['Matrícula', 'Contrato de C&V', 'Escritura', 'Certidões', 'INCRA', 'ITR', 'CCIR', 'RG/CPF Proprietário', 'Procuração', 'Certidões Negativas', 'Outros']}
                        currentDocs={docsJ}
                        onUpload={makeUploader('juridica', setDocsJ, docsJ, 'docJuridicos')}
                        onDelete={makeDeleter(setDocsJ, docsJ, 'docJuridicos')} onUpdate={makeUpdater(setDocsJ, docsJ, 'docJuridicos')}
                        uploading={uploadingSection === 'juridica'}
                        sectionFields={`{"tipoDocumento":"Matrícula | Contrato de Compra e Venda | Escritura | Cessão de Direitos","numeroMatricula":"número ou código da matrícula/contrato","cartorioComarca":"nome do cartório e comarca","dataUltimaAtualizacaoDoc":"YYYY-MM-DD","matriculaIndividual":"true ou false","cadeiaDominialRegular":"true ou false","onusOuGravames":"true ou false","certidoesNegativasOk":"true ou false","obsJuridicas":"observações jurídicas identificadas no documento"}`}
                        onFillFromDoc={makeFiller()}
                        sectionContext="tipo de documento, número da matrícula, cartório/comarca, cadeia dominial, ônus e gravames, certidões negativas, data de atualização"
                        resumoFields={[
                            { label: 'Matrícula individual', value: editData.matriculaIndividual === true ? '✅ Sim' : editData.matriculaIndividual === false ? '❌ Não' : '—' },
                            { label: 'Tipo de documento', value: editData.tipoDocumento || '—' },
                            { label: 'Número da matrícula', value: editData.numeroMatricula || '—' },
                            { label: 'Cartório e comarca', value: editData.cartorioComarca || '—' },
                            { label: 'Última atualização', value: editData.dataUltimaAtualizacaoDoc ? new Date(editData.dataUltimaAtualizacaoDoc).toLocaleDateString('pt-BR') : '—' },
                            { label: 'Cadeia dominial regular', value: editData.cadeiaDominialRegular === true ? '✅ Sim' : editData.cadeiaDominialRegular === false ? '❌ Não' : '—' },
                            { label: 'Ônus / Gravames', value: editData.onusOuGravames === true ? '⚠️ Sim' : editData.onusOuGravames === false ? '✅ Não' : '—' },
                            { label: 'Certidões negativas ok', value: editData.certidoesNegativasOk === true ? '✅ Sim' : editData.certidoesNegativasOk === false ? '❌ Não' : '—' },
                        ]}
                    />
                </SectionCard>
            </div>

            {/* ═══ PASSO 2 – Documentação Urbana (30 pts) ════════════════════ */}
            {isUrbano && (
                <div>
                    <StepHeader number={2} title="Documentação Urbana" subtitle="Específica para terrenos em área urbana"
                        badge="30 pts" badgeColor={score.urbano >= 24 ? 'bg-green-600' : score.urbano >= 12 ? 'bg-yellow-600' : 'bg-red-600'}
                        onEdit={onStartEdit} isEditing={isEditing} />

                    <SectionCard title="Parâmetros Urbanísticos" icon={<MapIcon className="w-5 h-5 text-blue-400" />}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <EditableInfoItem label="Zoneamento urbano" value={editData.vocacaoLote}
                                name="vocacaoLote" isEditing={isEditing} onChange={handleChange} />
                            <EditableInfoItem label="Uso permitido do solo" value={editData.tipoConstrucaoPermitida}
                                name="tipoConstrucaoPermitida" isEditing={isEditing} onChange={handleChange} />
                            <EditableInfoItem label="Parâmetros construtivos" value={editData.regrasConstrucao}
                                name="regrasConstrucao" type="textarea" isEditing={isEditing} onChange={handleChange}
                                className="md:col-span-2" />
                            <EditableInfoItem label="Limite de pavimentos" value={editData.limitePavimentos}
                                name="limitePavimentos" type="number" isEditing={isEditing} onChange={handleChange}
                                displayValue={editData.limitePavimentos ? `${editData.limitePavimentos} pavimentos` : null} />
                            <EditableInfoItem label="Taxa de ocupação" value={editData.taxaOcupacao}
                                name="taxaOcupacao" type="number" isEditing={isEditing} onChange={handleChange}
                                displayValue={editData.taxaOcupacao ? `${editData.taxaOcupacao}%` : null} />
                            <EditableInfoItem label="Restrições municipais?" value={editData.restricoesMunicipais}
                                name="restricoesMunicipais" type="boolean" isEditing={isEditing} onChange={handleChange}
                                displayValue={<BooleanBadge value={editData.restricoesMunicipais} />} />
                            <EditableInfoItem label="Necessita licença ambiental?" value={editData.necessitaLicencaAmbiental}
                                name="necessitaLicencaAmbiental" type="boolean" isEditing={isEditing} onChange={handleChange}
                                displayValue={<BooleanBadge value={editData.necessitaLicencaAmbiental} />} />
                        </div>

                        <DocUploadZone
                            title="Uploads da Documentação Urbana"
                            acceptedLabels={['Certidão de Uso e Ocupação do Solo', 'Zoneamento', 'Consulta Prévia', 'Planta Urbana', 'Diretrizes Urbanísticas', 'Consulta Viária', 'IPTU', 'Cadastro Municipal', 'Outros']}
                            currentDocs={docsU}
                            onUpload={makeUploader('urbana', setDocsU, docsU, 'docUrbanos')}
                            onDelete={makeDeleter(setDocsU, docsU, 'docUrbanos')} onUpdate={makeUpdater(setDocsU, docsU, 'docUrbanos')}
                            uploading={uploadingSection === 'urbana'}
                            sectionFields={`{"vocacaoLote":"zoneamento (ex: ZR2, ZC1, ZEIS...)","tipoConstrucaoPermitida":"tipos de construção permitidos","limitePavimentos":"número inteiro","taxaOcupacao":"número percentual 0-100","coeficienteAproveitamento":"número decimal","recuoFrente":"metros","recuoFundos":"metros","recuoLateralEsquerdo":"metros","recuoLateralDireito":"metros","areaPermeavelMinima":"percentual 0-100","regrasConstrucao":"resumo das regras construtivas","restricoesMunicipais":"true ou false","necessitaLicencaAmbiental":"true ou false"}`}
                            onFillFromDoc={makeFiller()}
                            sectionContext="zoneamento, uso do solo, taxa de ocupação, coeficiente de aproveitamento, limite de pavimentos, recuos, parâmetros urbanísticos, restrições municipais"
                            resumoFields={[
                                { label: 'Zoneamento', value: editData.vocacaoLote || '—' },
                                { label: 'Uso permitido', value: editData.tipoConstrucaoPermitida || '—' },
                                { label: 'Limite de pavimentos', value: editData.limitePavimentos ? `${editData.limitePavimentos} pav.` : '—' },
                                { label: 'Taxa de ocupação', value: editData.taxaOcupacao ? `${editData.taxaOcupacao}%` : '—' },
                                { label: 'Restrições municipais', value: editData.restricoesMunicipais === true ? '⚠️ Sim' : editData.restricoesMunicipais === false ? '✅ Não' : '—' },
                                { label: 'Licença ambiental', value: editData.necessitaLicencaAmbiental === true ? '⚠️ Necessária' : editData.necessitaLicencaAmbiental === false ? '✅ Não necessária' : '—' },
                            ]}
                        />
                    </SectionCard>
                </div>
            )}

            {/* ═══ PASSO 2 – Documentação Rural (se rural) ════════════════════ */}
            {isRural && (
                <div>
                    <StepHeader number={2} title="Documentação Rural" subtitle="Específica para terrenos em área rural"
                        badge="30 pts" badgeColor={score.urbano >= 24 ? 'bg-green-600' : score.urbano >= 12 ? 'bg-yellow-600' : 'bg-red-600'}
                        onEdit={onStartEdit} isEditing={isEditing} />

                    <div className="space-y-4">
                        <SectionCard title="INCRA" icon={<DocumentTextIcon className="w-5 h-5 text-blue-400" />}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <EditableInfoItem label="Código INCRA" value={editData.codigoIncra} name="codigoIncra" isEditing={isEditing} onChange={handleChange} />
                                <EditableInfoItem label="Área registrada no INCRA" value={editData.areaIncra} name="areaIncra" type="number" isEditing={isEditing} onChange={handleChange} />
                            </div>
                            <DocUploadZone title="Uploads Documentação Rural"
                                acceptedLabels={['INCRA', 'ITR', 'CCIR', 'CAR', 'Licença Ambiental', 'Matrícula Rural', 'Certidões']}
                                currentDocs={docsU}
                                onUpload={makeUploader('rural', setDocsU, docsU, 'docUrbanos')}
                                onDelete={makeDeleter(setDocsU, docsU, 'docUrbanos')} onUpdate={makeUpdater(setDocsU, docsU, 'docUrbanos')}
                                uploading={uploadingSection === 'rural'}
                                sectionFields={`{"codigoIncra":"código do INCRA","areaIncra":"área em m² (número)","itrQuitacao":"true ou false","itrExercicio":"ano do último exercício ITR","codigoCar":"código do CAR","situacaoCar":"situação do CAR"}`}
                                onFillFromDoc={makeFiller()}
                                sectionContext="código INCRA, área registrada, ITR, CCIR, CAR, licença ambiental, situação fundiária rural"
                                resumoFields={[
                                    { label: 'Código INCRA', value: editData.codigoIncra || '—' },
                                    { label: 'Área INCRA (m²)', value: editData.areaIncra || '—' },
                                    { label: 'ITR quitado', value: editData.itrQuitacao === true ? '✅ Sim' : editData.itrQuitacao === false ? '❌ Não' : '—' },
                                    { label: 'Código CAR', value: editData.codigoCar || '—' },
                                    { label: 'Situação CAR', value: editData.situacaoCar || '—' },
                                ]} />
                        </SectionCard>

                        <SectionCard title="ITR – Imposto Territorial Rural" icon={<DocumentTextIcon className="w-5 h-5 text-blue-400" />}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <EditableInfoItem label="ITR quitado?" value={editData.itrQuitacao} name="itrQuitacao" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.itrQuitacao} />} />
                                <EditableInfoItem label="Último exercício" value={editData.itrExercicio} name="itrExercicio" isEditing={isEditing} onChange={handleChange} />
                            </div>
                        </SectionCard>

                        <SectionCard title="CAR – Cadastro Ambiental Rural" icon={<CheckBadgeIcon className="w-5 h-5 text-blue-400" />}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <EditableInfoItem label="Código CAR" value={editData.codigoCar} name="codigoCar" isEditing={isEditing} onChange={handleChange} />
                                <EditableInfoItem label="Situação" value={editData.situacaoCar} name="situacaoCar" isEditing={isEditing} onChange={handleChange} />
                            </div>
                        </SectionCard>
                    </div>
                </div>
            )}

            {/* ═══ PASSO 3 – Licenças e Alvarás (25 pts) ═════════════════════ */}
            <div>
                <StepHeader number={3} title="Licenças e Alvarás" subtitle="Regularização ambiental e municipal"
                    badge="25 pts" badgeColor={score.licencas >= 20 ? 'bg-green-600' : score.licencas >= 10 ? 'bg-yellow-600' : 'bg-red-600'}
                    onEdit={onStartEdit} isEditing={isEditing} />

                <SectionCard title="Licenças e Alvarás" icon={<CheckBadgeIcon className="w-5 h-5 text-purple-400" />}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <EditableInfoItem label="Alvará de construção" value={editData.alvaraConstrucao} name="alvaraConstrucao" isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="Órgão emissor" value={editData.orgaoEmissorAlvara} name="orgaoEmissorAlvara" isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="Data de emissão" value={editData.dataEmissaoAlvara} name="dataEmissaoAlvara" type="date" isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="Órgão ambiental" value={editData.orgaoAmbiental} name="orgaoAmbiental" isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="Lote em área de proteção?" value={editData.loteEmAreaProtecao} name="loteEmAreaProtecao" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.loteEmAreaProtecao} />} />
                        <EditableInfoItem label="Licenciamento regular?" value={editData.licenciamentoRegular} name="licenciamentoRegular" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.licenciamentoRegular} />} />
                    </div>

                    <DocUploadZone
                        title="Uploads de Licenças e Alvarás"
                        acceptedLabels={['Licença Ambiental', 'Licença Prévia', 'Licença de Instalação', 'Licença de Operação', 'Alvará', 'Autorização Municipal', 'Estudos Ambientais', 'Laudos Ambientais', 'Relatórios Técnicos']}
                        currentDocs={docsL}
                        onUpload={makeUploader('licencas', setDocsL, docsL, 'docLicencas')}
                        onDelete={makeDeleter(setDocsL, docsL, 'docLicencas')} onUpdate={makeUpdater(setDocsL, docsL, 'docLicencas')}
                        uploading={uploadingSection === 'licencas'}
                        sectionFields={`{"alvaraConstrucao":"número do alvará","orgaoEmissorAlvara":"órgão emissor do alvará","dataEmissaoAlvara":"YYYY-MM-DD","orgaoAmbiental":"nome do órgão ambiental","loteEmAreaProtecao":"true ou false","licenciamentoRegular":"true ou false"}`}
                        onFillFromDoc={makeFiller()}
                        sectionContext="número do alvará, órgão emissor, data de emissão, validade, tipo de licença (prévia/instalação/operação), órgão ambiental, conformidade"
                        resumoFields={[
                            { label: 'Alvará de construção', value: editData.alvaraConstrucao || '—' },
                            { label: 'Órgão emissor', value: editData.orgaoEmissorAlvara || '—' },
                            { label: 'Data de emissão', value: editData.dataEmissaoAlvara ? new Date(editData.dataEmissaoAlvara).toLocaleDateString('pt-BR') : '—' },
                            { label: 'Órgão ambiental', value: editData.orgaoAmbiental || '—' },
                            { label: 'Área de proteção', value: editData.loteEmAreaProtecao === true ? '⚠️ Sim' : editData.loteEmAreaProtecao === false ? '✅ Não' : '—' },
                            { label: 'Licenciamento regular', value: editData.licenciamentoRegular === true ? '✅ Sim' : editData.licenciamentoRegular === false ? '❌ Não' : '—' },
                        ]}
                    />
                </SectionCard>
            </div>

            {/* ═══ PASSO 4 – Condomínio (10 pts) ════════════════════════════ */}
            <div>
                <StepHeader number={4} title="Condomínio (se aplicável)" subtitle="Regularização condominial"
                    badge="10 pts" badgeColor={score.condominio >= 8 ? 'bg-green-600' : score.condominio >= 4 ? 'bg-yellow-600' : 'bg-slate-600'}
                    onEdit={onStartEdit} isEditing={isEditing} />

                <SectionCard title="Documentação Condominial" icon={<DocumentTextIcon className="w-5 h-5 text-amber-400" />}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <EditableInfoItem label="Regularização do condomínio" value={editData.regularizacaoCondominio} name="regularizacaoCondominio" isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="Convenção condominial" value={editData.convencaoCondominial} name="convencaoCondominial" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={!!editData.convencaoCondominial} />} />
                        <EditableInfoItem label="Regimento interno" value={editData.regimentoInterno} name="regimentoInterno" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={!!editData.regimentoInterno} />} />
                        <EditableInfoItem label="Existe regulamento?" value={editData.existeRegulamento} name="existeRegulamento" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.existeRegulamento} />} />
                    </div>

                    <DocUploadZone
                        title="Uploads do Condomínio"
                        acceptedLabels={['Convenção Condominial', 'Regimento Interno', 'Ata', 'Regularização', 'Taxas', 'Planta Aprovada', 'Memorial', 'Outros']}
                        currentDocs={docsC}
                        onUpload={makeUploader('condominio', setDocsC, docsC, 'docCondominio')}
                        onDelete={makeDeleter(setDocsC, docsC, 'docCondominio')} onUpdate={makeUpdater(setDocsC, docsC, 'docCondominio')}
                        uploading={uploadingSection === 'condominio'}
                        sectionFields={`{"regularizacaoCondominio":"situação da regularização condominial","convencaoCondominial":"true ou false","regimentoInterno":"true ou false","existeRegulamento":"true ou false"}`}
                        onFillFromDoc={makeFiller()}
                        sectionContext="convenção condominial, regimento interno, regularização do condomínio, ata de assembleia, taxas condominiais"
                        resumoFields={[
                            { label: 'Regularização', value: editData.regularizacaoCondominio || '—' },
                            { label: 'Convenção condominial', value: editData.convencaoCondominial ? '✅ Sim' : '—' },
                            { label: 'Regimento interno', value: editData.regimentoInterno ? '✅ Sim' : '—' },
                            { label: 'Regulamento', value: editData.existeRegulamento === true ? '✅ Sim' : editData.existeRegulamento === false ? '❌ Não' : '—' },
                        ]}
                    />
                </SectionCard>
            </div>

            {/* ═══ PASSO 5 – Topografia e Base Técnica (10 pts) ══════════════ */}
            <div>
                <StepHeader number={5} title="Topografia e Base Técnica" subtitle="Informações técnicas do terreno"
                    badge="10 pts" badgeColor={score.topografia >= 8 ? 'bg-green-600' : score.topografia >= 4 ? 'bg-yellow-600' : 'bg-slate-600'}
                    onEdit={onStartEdit} isEditing={isEditing} />

                <SectionCard title="Levantamento Topográfico" icon={<MapIcon className="w-5 h-5 text-cyan-400" />}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <EditableInfoItem label="Levantamento realizado?" value={editData.levantamentoTopografico} name="levantamentoTopografico" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.levantamentoTopografico} />} />
                        <EditableInfoItem label="Data do levantamento" value={editData.dataTopografia} name="dataTopografia" type="date" isEditing={isEditing} onChange={handleChange}
                            displayValue={editData.dataTopografia ? new Date(editData.dataTopografia).toLocaleDateString('pt-BR') : null} />
                        <EditableInfoItem label="Nome do topógrafo" value={editData.nomeTopografo} name="nomeTopografo" isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="Registro profissional" value={editData.registroProfissionalTopografo} name="registroProfissionalTopografo" isEditing={isEditing} onChange={handleChange} />
                        <EditableInfoItem label="E-mail do topógrafo" value={editData.emailTopografo} name="emailTopografo" isEditing={isEditing} onChange={handleChange}
                            displayValue={editData.emailTopografo ? <a href={`mailto:${editData.emailTopografo}`} className="text-emerald-400 hover:underline">{editData.emailTopografo}</a> : null} />
                        <EditableInfoItem label="WhatsApp do topógrafo" value={editData.whatsappTopografo} name="whatsappTopografo" isEditing={isEditing} onChange={handleChange}
                            displayValue={editData.whatsappTopografo ? <a href={`https://wa.me/${editData.whatsappTopografo.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">{editData.whatsappTopografo}</a> : null} />
                        <EditableInfoItem label="Curvas de nível" value={editData.curvasNivel} name="curvasNivel" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.curvasNivel} />} />
                        <EditableInfoItem label="Análise de solo" value={editData.analiseSolo} name="analiseSolo" type="boolean" isEditing={isEditing} onChange={handleChange} displayValue={<BooleanBadge value={editData.analiseSolo} />} />
                    </div>

                    <DocUploadZone
                        title="Uploads Técnicos"
                        acceptedLabels={['Levantamento Topográfico', 'DWG', 'KML/KMZ', 'Memorial Descritivo', 'Sondagem', 'Curvas de Nível', 'Mapa', 'Georreferenciamento', 'Drone', 'Imagens Aéreas', 'ZIP/RAR']}
                        currentDocs={docsT}
                        onUpload={makeUploader('topografia', setDocsT, docsT, 'docTopografia')}
                        onDelete={makeDeleter(setDocsT, docsT, 'docTopografia')} onUpdate={makeUpdater(setDocsT, docsT, 'docTopografia')}
                        uploading={uploadingSection === 'topografia'}
                        sectionFields={`{"levantamentoTopografico":"true ou false","dataTopografia":"YYYY-MM-DD","nomeTopografo":"nome do topógrafo","registroProfissionalTopografo":"registro profissional","emailTopografo":"email","whatsappTopografo":"número whatsapp","curvasNivel":"true ou false","analiseSolo":"true ou false"}`}
                        onFillFromDoc={makeFiller()}
                        sectionContext="levantamento topográfico, nome do topógrafo, data do levantamento, curvas de nível, análise de solo, georreferenciamento"
                        resumoFields={[
                            { label: 'Levantamento realizado', value: editData.levantamentoTopografico === true ? '✅ Sim' : editData.levantamentoTopografico === false ? '❌ Não' : '—' },
                            { label: 'Topógrafo', value: editData.nomeTopografo || '—' },
                            { label: 'Data', value: editData.dataTopografia ? new Date(editData.dataTopografia).toLocaleDateString('pt-BR') : '—' },
                            { label: 'Curvas de nível', value: editData.curvasNivel === true ? '✅ Sim' : editData.curvasNivel === false ? '❌ Não' : '—' },
                            { label: 'Análise de solo', value: editData.analiseSolo === true ? '✅ Sim' : editData.analiseSolo === false ? '❌ Não' : '—' },
                        ]}
                        accept=".pdf,.jpg,.jpeg,.png,.webp,.dwg,.kml,.kmz,.zip,.rar,.7z"
                    />
                </SectionCard>
            </div>

            {/* ═══ PASSO 6 – Análise das Pendências ══════════════════════════ */}
            <div>
                <StepHeader number={6} title="Análise das Pendências" subtitle="Alertas automáticos e observações manuais" />

                {(() => {
                    const criticos: string[] = [];
                    const atencao: string[] = [];
                    const info: string[] = [];

                    if (!lote.numeroMatricula) criticos.push('Número da matrícula não informado — registro obrigatório');
                    if (docsJ.length === 0) criticos.push('Nenhum documento jurídico anexado — obrigatório para análise');
                    if (docsL.length === 0) criticos.push('Nenhuma licença ou alvará anexado — alto risco regulatório');
                    if (isUrbano && !lote.tipoConstrucaoPermitida) atencao.push('Uso permitido do solo não informado — impacta viabilidade');
                    if (isUrbano && !lote.regrasConstrucao) atencao.push('Parâmetros construtivos não informados');
                    if (isUrbano && docsU.length === 0) atencao.push('Documentação urbana não anexada — impacta score em 15 pts');
                    if (!lote.levantamentoTopografico && docsT.length === 0) info.push('Levantamento topográfico não realizado ou não informado');
                    if (!lote.cartorioComarca) info.push('Cartório e comarca não informados');
                    if (!lote.cadeiaDominialRegular) info.push('Cadeia dominial não confirmada');

                    return (
                        <div className="space-y-4">
                            {/* Resumo */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center">
                                    <div className="text-3xl font-black text-red-400">{criticos.length}</div>
                                    <div className="text-xs text-red-300 mt-1 font-medium">Críticos</div>
                                </div>
                                <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 text-center">
                                    <div className="text-3xl font-black text-orange-400">{atencao.length}</div>
                                    <div className="text-xs text-orange-300 mt-1 font-medium">Atenção</div>
                                </div>
                                <div className="bg-slate-700/50 border border-slate-600 rounded-xl p-4 text-center">
                                    <div className="text-3xl font-black text-white">{info.length}</div>
                                    <div className="text-xs text-white mt-1 font-medium">Informativos</div>
                                </div>
                            </div>

                            {criticos.length > 0 && (
                                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5">
                                    <div className="flex items-center gap-2 mb-3">
                                        <ExclamationTriangleIcon className="w-5 h-5 text-red-400" />
                                        <h4 className="text-sm font-bold text-red-400 uppercase tracking-wide">Alertas Críticos — Impedem Análise</h4>
                                    </div>
                                    <ul className="space-y-2">
                                        {criticos.map((a, i) => (
                                            <li key={i} className="flex items-start gap-2 text-red-300 text-sm">
                                                <span className="flex-shrink-0 w-2 h-2 mt-1.5 rounded-full bg-red-400" />
                                                {a}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {atencao.length > 0 && (
                                <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-5">
                                    <div className="flex items-center gap-2 mb-3">
                                        <ExclamationTriangleIcon className="w-5 h-5 text-orange-400" />
                                        <h4 className="text-sm font-bold text-orange-400 uppercase tracking-wide">Pontos de Atenção</h4>
                                    </div>
                                    <ul className="space-y-2">
                                        {atencao.map((a, i) => (
                                            <li key={i} className="flex items-start gap-2 text-orange-300 text-sm">
                                                <span className="flex-shrink-0 w-2 h-2 mt-1.5 rounded-full bg-orange-400" />
                                                {a}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {info.length > 0 && (
                                <div className="bg-slate-700/30 border border-slate-600 rounded-xl p-5">
                                    <h4 className="text-sm font-bold text-white uppercase tracking-wide mb-3">Informativos Complementares</h4>
                                    <ul className="space-y-2">
                                        {info.map((a, i) => (
                                            <li key={i} className="flex items-start gap-2 text-white text-sm">
                                                <span className="flex-shrink-0 w-2 h-2 mt-1.5 rounded-full bg-slate-500" />
                                                {a}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {criticos.length === 0 && atencao.length === 0 && (
                                <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-5 text-center">
                                    <div className="text-2xl mb-2">✅</div>
                                    <div className="text-green-400 font-bold">Sem alertas críticos ou de atenção</div>
                                    <div className="text-white text-sm mt-1">A documentação está bem encaminhada</div>
                                </div>
                            )}

                            {/* Observações manuais */}
                            <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-5">
                                <label className="block text-sm font-semibold text-white mb-2">Observações da Análise / Notas Internas</label>
                                <textarea
                                    value={obsAnalise}
                                    onChange={(e) => {
                                        setObsAnalise(e.target.value);
                                        onSave?.({ obsAnalise: e.target.value }, true);
                                    }}
                                    placeholder="Registre observações jurídicas, riscos identificados, pendências específicas, acordos verbais, etc..."
                                    rows={5}
                                    className="w-full px-4 py-3 bg-slate-700/50 text-white border border-slate-600 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none text-sm placeholder-slate-500"
                                />
                            </div>
                        </div>
                    );
                })()}
            </div>

            {/* ═══ PASSO 7 – Score Detalhado ══════════════════════════════════ */}
            <div>
                <StepHeader number={7} title="Score da Documentação" subtitle="Avaliação de 0 a 100 pontos" />

                <div className="space-y-4">
                    {/* Score principal */}
                    <div className={`rounded-2xl border-2 p-8 text-center ${score.statusBg}`}>
                        <div className={`text-7xl font-black ${score.statusColor}`}>{score.total}</div>
                        <div className="text-white text-xl">/100 pontos</div>
                        <div className={`text-2xl font-bold mt-2 ${score.statusColor}`}>{score.statusEmoji} {score.statusLabel}</div>
                        <div className="mt-4 w-full bg-slate-800 rounded-full h-4">
                            <div className={`h-4 rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${score.total}%` }} />
                        </div>
                        <div className="mt-4 text-xs text-white">
                            {score.total <= 30 && 'Documentação insuficiente para análise. Anexe os documentos obrigatórios urgentemente.'}
                            {score.total > 30 && score.total <= 60 && 'Documentação parcial. Regularize os pontos de atenção para avançar na análise.'}
                            {score.total > 60 && score.total <= 85 && 'Boa documentação. Complete os itens restantes para análise completa.'}
                            {score.total > 85 && 'Documentação completa. Lote apto para análise técnica, jurídica e de mercado.'}
                        </div>
                    </div>

                    {/* Distribuição */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                        {[
                            { label: 'Jurídica', pts: score.juridico, max: 25, docs: docsJ.length, color: 'emerald', bg: 'bg-emerald-400/10 border-emerald-500/20' },
                            { label: 'Urbana', pts: score.urbano, max: 30, docs: docsU.length, color: 'blue', bg: 'bg-blue-400/10 border-blue-500/20' },
                            { label: 'Licenças', pts: score.licencas, max: 25, docs: docsL.length, color: 'purple', bg: 'bg-purple-400/10 border-purple-500/20' },
                            { label: 'Condomínio', pts: score.condominio, max: 10, docs: docsC.length, color: 'amber', bg: 'bg-amber-400/10 border-amber-500/20' },
                            { label: 'Topografia', pts: score.topografia, max: 10, docs: docsT.length, color: 'cyan', bg: 'bg-cyan-400/10 border-cyan-500/20' },
                        ].map(item => (
                            <div key={item.label} className={`border rounded-xl p-4 ${item.bg}`}>
                                <div className="flex justify-between items-start mb-3">
                                    <span className="text-white text-sm font-medium">{item.label}</span>
                                    <span className={`text-lg font-bold text-${item.color}-400`}>{item.pts}/{item.max}</span>
                                </div>
                                <div className="h-2 bg-slate-700 rounded-full">
                                    <div className={`h-2 rounded-full bg-${item.color}-400`} style={{ width: `${(item.pts / item.max) * 100}%` }} />
                                </div>
                                <div className="text-xs text-white mt-2">{item.docs} doc{item.docs !== 1 ? 's' : ''} anexado{item.docs !== 1 ? 's' : ''}</div>
                            </div>
                        ))}
                    </div>

                    {/* Botão relatório */}
                    <div className="flex justify-center pt-2">
                        <button
                            onClick={() => generateReport(lote, docs, score, obsAnalise)}
                            className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-emerald-700 to-emerald-600 hover:from-emerald-600 hover:to-emerald-500 text-white font-bold rounded-2xl shadow-xl transition-all active:scale-95 text-base"
                        >
                            <DocumentTextIcon className="w-5 h-5" />
                            Gerar Relatório da Documentação (PDF)
                        </button>
                    </div>
                </div>
            </div>
        </div>
        {showBuscaIA && (
            <BuscaIAModal
                lote={lote}
                onClose={() => setShowBuscaIA(false)}
                onApply={(updates) => { if (onSave) onSave(updates); }}
                municipiosDiretorio={municipiosDiretorio}
            />
        )}
        </>
    );
};

export default DocumentacaoTab;
