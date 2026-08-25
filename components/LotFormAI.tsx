import React, { useState } from 'react';
import { GoogleGenAI, Type, Chat } from "@google/genai";
import { Lote, StatusInfraestrutura, Topografia, TipoDocumento } from '../types';

interface LotFormAIProps {
  onDataParsed: (loteData: Partial<Lote>) => void;
  onCancel: () => void;
}

// Defining a more descriptive schema for the AI to follow
const loteSchema = {
  type: Type.OBJECT,
  properties: {
    nomeEmpreendimento: { type: Type.STRING, description: "Nome do empreendimento imobiliário. Ex: 'Residencial Vista Verde'." },
    enderecoEmpreendimento: { type: Type.STRING, description: "Endereço completo do empreendimento.", nullable: true },
    bairro: { type: Type.STRING, description: "Bairro onde o lote está localizado. Ex: 'Jardim das Flores'." },
    cidade: { type: Type.STRING, description: "Cidade onde o lote está localizado. Ex: 'São Paulo'." },
    estado: { type: Type.STRING, description: "Sigla do estado (UF) onde o lote está localizado. Ex: 'SP'." },
    siteEmpreendimento: { type: Type.STRING, description: "URL do site ou hotsite específico do empreendimento.", nullable: true },
    emailEmpreendimento: { type: Type.STRING, description: "E-mail de contato específico do empreendimento.", nullable: true },
    entornoEmpreendimento: { type: Type.STRING, description: "Descrição do que há no entorno do empreendimento (comércios, escolas, parques, etc.).", nullable: true },
    linkGoogleMaps: { type: Type.STRING, description: "URL completa do Google Maps para a localização." },
    mapaLotes: { type: Type.STRING, description: "URL para uma imagem ou PDF do mapa de lotes do empreendimento.", nullable: true },
    nomeIncorporadora: { type: Type.STRING, description: "Nome da empresa incorporadora ou construtora." },
    enderecoIncorporadora: { type: Type.STRING, description: "Endereço completo da sede da incorporadora.", nullable: true },
    cnpjIncorporadora: { type: Type.STRING, description: "CNPJ da incorporadora, se mencionado. Formato: XX.XXX.XXX/XXXX-XX.", nullable: true },
    emailIncorporadora: { type: Type.STRING, description: "E-mail de contato da incorporadora.", nullable: true },
    siteIncorporadora: { type: Type.STRING, description: "URL do site oficial da incorporadora.", nullable: true },
    whatsappIncorporadora: { type: Type.STRING, description: "Número de WhatsApp da incorporadora, com código de país.", nullable: true },
    valorAVista: { type: Type.NUMBER, description: "Preço do lote para pagamento à vista. Extraia apenas o número." },
    valorParcelado: { type: Type.NUMBER, description: "Preço total do lote para pagamento parcelado. Extraia apenas o número.", nullable: true },
    valorEntrada: { type: Type.NUMBER, description: "Valor da entrada para compra parcelada. Extraia apenas o número.", nullable: true },
    numeroParcelas: { type: Type.INTEGER, description: "Quantidade total de parcelas.", nullable: true },
    valorParcela: { type: Type.NUMBER, description: "Valor de cada parcela. Extraia apenas o número.", nullable: true },
    obsCondicoesPagamento: { type: Type.STRING, description: "Observações relevantes sobre as condições de pagamento, como juros e correções.", nullable: true },
    descontoMultiplosLotes: { type: Type.BOOLEAN, description: "Inferir se há ou não desconto para comprar mais de um lote." },
    loteEstrategico: { type: Type.BOOLEAN, description: "Inferir se o lote é estratégico (de esquina, vista privilegiada, etc.)." },
    justificativaEstrategico: { type: Type.STRING, description: "Motivo pelo qual o lote é considerado estratégico.", nullable: true },
    statusInfraestrutura: { type: Type.STRING, enum: Object.values(StatusInfraestrutura), description: "Situação atual da infraestrutura (Pronta, Em andamento, Não iniciada)." },
    dataLiberacaoConstrucao: { type: Type.STRING, description: "Data no formato AAAA-MM-DD para liberação da construção." },
    tipoDocumento: { type: Type.STRING, enum: Object.values(TipoDocumento), description: "Tipo de documento atual do lote." },
    numeroMatricula: { type: Type.STRING, description: "O número de registro da matrícula do imóvel, se mencionado.", nullable: true },
    urlImagemMatricula: { type: Type.STRING, description: "URL completa de uma imagem ou PDF da matrícula do imóvel.", nullable: true },
    levantamentoTopografico: { type: Type.BOOLEAN, description: "Inferir se existe ou não um levantamento topográfico." },
    dataTopografia: { type: Type.STRING, description: "Data em que o levantamento topográfico foi realizado, em formato AAAA-MM-DD.", nullable: true },
    nomeTopografo: { type: Type.STRING, description: "Nome do topógrafo ou empresa responsável.", nullable: true },
    emailTopografo: { type: Type.STRING, description: "E-mail de contato do topógrafo.", nullable: true },
    whatsappTopografo: { type: Type.STRING, description: "WhatsApp de contato do topógrafo, com código de país.", nullable: true },
    urlArquivoTopografia: { type: Type.STRING, description: "URL para o arquivo (PDF, imagem) do levantamento topográfico.", nullable: true },
    nomeCorretor: { type: Type.STRING, description: "Nome completo do corretor ou contato." },
    creci: { type: Type.STRING, description: "Número do CRECI do corretor, se mencionado.", nullable: true },
    telefoneCorretor: { type: Type.STRING, description: "Telefone de contato principal do corretor." },
    emailCorretor: { type: Type.STRING, description: "E-mail de contato do corretor.", nullable: true },
    whatsappCorretor: { type: Type.STRING, description: "Número de WhatsApp do corretor. Deve incluir o código do país, como 55 para o Brasil.", nullable: true },
    linkWhatsappCorretor: { type: Type.STRING, description: "URL para a conversa específica no WhatsApp sobre este lote com o corretor.", nullable: true },
    fotos: { type: Type.ARRAY, description: "Lista de URLs completas de imagens (fotos) do lote.", items: { type: Type.STRING }, nullable: true },
    videos: { type: Type.ARRAY, description: "Lista de URLs completas de vídeos (YouTube, etc.) do lote.", items: { type: Type.STRING }, nullable: true },
  },
};


const LotFormAI: React.FC<LotFormAIProps> = ({ onDataParsed, onCancel }) => {
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const handleProcess = async () => {
    if (!inputText.trim()) {
      setError('Por favor, insira as informações do lote.');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      
      // Use a chat session for a more robust, multi-step reasoning process
      const chat: Chat = ai.chats.create({
        model: 'gemini-3-flash-preview',
        config: {
          systemInstruction: 'Você é um assistente especialista em dados imobiliários. Sua tarefa é extrair informações de textos não estruturados e preencher um formulário JSON com a maior precisão possível.',
        },
      });

      // Step 1: Pre-analysis prompt. Ask the AI to "think" first.
      const preAnalysisPrompt = `Analise o texto a seguir e identifique todas as informações relevantes sobre um lote imobiliário. Não formate em JSON ainda, apenas liste os dados que você encontrou de forma clara.

Texto para análise:
---
${inputText}
---`;

      // The AI's "thoughts" from the first step are automatically added to the chat history.
      
      // Step 2: Extraction prompt. Now ask for the structured JSON.
      const extractionPrompt = `Excelente. Agora, com base na sua análise anterior e no texto original, preencha o seguinte schema JSON com os dados extraídos. Seja o mais preciso possível. Se uma informação não estiver presente, omita o campo correspondente.`;

      const response = await chat.sendMessage({
          message: [preAnalysisPrompt, extractionPrompt].join('\n\n'),
          config: {
              responseMimeType: "application/json",
              responseSchema: loteSchema,
          }
      });

      if (response.text) {
        const parsedData = JSON.parse(response.text);
        onDataParsed(parsedData);
      } else {
        throw new Error("A IA não retornou dados estruturados válidos.");
      }

    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : 'Ocorreu um erro desconhecido.';
      setError(`Falha ao processar com a IA. Detalhes: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-800 p-6 sm:p-8 rounded-lg shadow-lg border border-slate-700">
      <h2 className="text-2xl font-bold text-slate-100 mb-2">Cadastro com Inteligência Artificial</h2>
      <p className="text-white mb-6">Cole abaixo todas as informações do lote (de um site, PDF, mensagem, etc.) e a IA irá preencher a ficha de cadastro para você revisar.</p>
      
      <div className="space-y-4">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ex: Lote 32 no Residencial Vista Verde, em São Paulo - SP. Valor de R$ 150.000,00 à vista. Corretor Carlos, telefone 11987654321..."
          className="w-full h-64 p-3 bg-slate-700 text-white border border-slate-600 rounded-md focus:ring-emerald-500 focus:border-emerald-500 transition placeholder:text-white"
          disabled={isLoading}
        />

        {error && <p className="text-red-500 text-sm">{error}</p>}
        
        <div className="flex justify-end gap-4 pt-4">
          <button type="button" onClick={onCancel} disabled={isLoading} className="bg-slate-600 text-slate-100 px-6 py-2 rounded-md hover:bg-slate-500 transition duration-300 disabled:opacity-50">Cancelar</button>
          <button type="button" onClick={handleProcess} disabled={isLoading} className="bg-emerald-600 text-white px-6 py-2 rounded-md hover:bg-emerald-700 transition duration-300 shadow flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed">
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Analisando...
              </>
            ) : 'Analisar e Preencher'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LotFormAI;