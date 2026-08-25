import React, { useState } from 'react';
import { Lote } from '../types';

interface AIAnalysisModalProps {
    lote: Lote;
    isOpen: boolean;
    onClose: () => void;
}

const AIAnalysisModal: React.FC<AIAnalysisModalProps> = ({ lote, isOpen, onClose }) => {
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisComplete, setAnalysisComplete] = useState(false);
    const [showChat, setShowChat] = useState(false);
    const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
    const [chatInput, setChatInput] = useState('');
    const [analysisResult, setAnalysisResult] = useState('');

    if (!isOpen) return null;

    const handleStartAnalysis = async () => {
        setIsAnalyzing(true);

        // Simular análise (aqui você integraria com a API da OpenAI)
        setTimeout(() => {
            setAnalysisResult(`
# PARECER TÉCNICO - ANÁLISE INTEGRAL DO TERRENO
...
      `);
            setIsAnalyzing(false);
            setAnalysisComplete(true);
        }, 3000);
    };

    const handleSendMessage = () => {
        if (!chatInput.trim()) return;

        setChatMessages(prev => [...prev, { role: 'user', content: chatInput }]);

        // Simular resposta da IA
        setTimeout(() => {
            setChatMessages(prev => [...prev, {
                role: 'assistant',
                content: `Entendi sua pergunta sobre "${chatInput}". Com base na análise realizada, posso esclarecer que... [resposta da IA aqui]. Podemos fechar a análise?`
            }]);
        }, 1000);

        setChatInput('');
    };

    const handleGeneratePDF = () => {
        // Aqui você implementaria a geração do PDF
        alert('Gerando PDF da análise...');
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900 rounded-xl border border-slate-700 w-full max-w-6xl max-h-[90vh] flex flex-col shadow-2xl">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-emerald-600 rounded-lg flex items-center justify-center">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white">Análise IA - Due Diligence Completa</h2>
                            <p className="text-sm text-white">Análise integral baseada em documentação</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-white hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {!analysisComplete ? (
                        <div className="flex flex-col items-center justify-center py-12">
                            {!isAnalyzing ? (
                                <>
                                    <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-emerald-600 rounded-full flex items-center justify-center mb-6">
                                        <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-2xl font-bold text-white mb-3">Pronto para Análise Completa</h3>
                                    <p className="text-white text-center max-w-md mb-8">
                                        A IA irá analisar todos os documentos, dados jurídicos, urbanísticos, construtivos e mercadológicos para gerar um parecer técnico completo.
                                    </p>
                                    <button
                                        onClick={handleStartAnalysis}
                                        className="px-8 py-3 bg-gradient-to-r from-purple-600 to-emerald-600 text-white rounded-lg font-bold hover:from-purple-700 hover:to-emerald-700 transition-all shadow-lg shadow-purple-900/50"
                                    >
                                        Iniciar Análise IA
                                    </button>
                                </>
                            ) : (
                                <>
                                    <div className="w-20 h-20 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-6"></div>
                                    <h3 className="text-xl font-bold text-white mb-2">Analisando documentação...</h3>
                                    <p className="text-white">Processando dados jurídicos, urbanísticos e mercadológicos</p>
                                </>
                            )}
                        </div>
                    ) : (
                        <>
                            {!showChat ? (
                                <div className="prose prose-invert max-w-none">
                                    <div className="bg-slate-800/50 rounded-lg p-6 border border-slate-700">
                                        <pre className="whitespace-pre-wrap text-sm text-slate-200 font-mono">{analysisResult}</pre>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col h-[500px]">
                                    <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                                        {(chatMessages || []).map((msg, idx) => (
                                            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                <div className={`max-w-[80%] rounded-lg p-4 ${msg.role === 'user' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-200'}`}>
                                                    {msg.content}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={chatInput}
                                            onChange={(e) => setChatInput(e.target.value)}
                                            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                                            placeholder="Digite sua pergunta sobre a análise..."
                                            className="flex-1 px-4 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                                        />
                                        <button
                                            onClick={handleSendMessage}
                                            className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                                        >
                                            Enviar
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer Actions */}
                {analysisComplete && (
                    <div className="flex items-center justify-between p-6 border-t border-slate-700 bg-slate-800/50">
                        <button
                            onClick={() => setShowChat(!showChat)}
                            className="px-6 py-2.5 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors font-medium flex items-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                            {showChat ? 'Ver Análise' : 'Perguntar'}
                        </button>
                        <div className="flex gap-3">
                            <button
                                onClick={handleGeneratePDF}
                                className="px-6 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium flex items-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                </svg>
                                Gerar PDF
                            </button>
                            <button
                                onClick={onClose}
                                className="px-6 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AIAnalysisModal;
