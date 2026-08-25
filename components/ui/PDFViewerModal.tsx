import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

// ── Context ───────────────────────────────────────────────────────────────────
interface PDFViewerCtx {
    openPDF: (url: string, title?: string) => void;
}
const Ctx = createContext<PDFViewerCtx>({ openPDF: () => {} });
export const usePDFViewer = () => useContext(Ctx);

// ── Provider ──────────────────────────────────────────────────────────────────
export const PDFViewerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [state, setState] = useState<{ url: string; title: string } | null>(null);
    const openPDF = useCallback((url: string, title = 'Documento') => setState({ url, title }), []);
    const closePDF = useCallback(() => setState(null), []);

    return (
        <Ctx.Provider value={{ openPDF }}>
            {children}
            {state && <PDFModal url={state.url} title={state.title} onClose={closePDF} />}
        </Ctx.Provider>
    );
};

// ── Modal ─────────────────────────────────────────────────────────────────────
interface PDFModalProps { url: string; title: string; onClose: () => void; }

const PDFModal: React.FC<PDFModalProps> = ({ url, title, onClose }) => {
    // Close on Escape
    useEffect(() => {
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [onClose]);

    // Prevent body scroll
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = ''; };
    }, []);

    const shortTitle = title.length > 60 ? title.slice(0, 57) + '…' : title;

    return (
        <div
            className="fixed inset-0 z-[9999] flex flex-col"
            style={{ background: '#111827' }}
            onClick={e => e.stopPropagation()}
        >
            {/* ── Top bar ───────────────────────────────────────────────── */}
            <div className="flex items-center gap-3 px-4 py-2.5 flex-shrink-0"
                style={{ background: '#1f2937', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>

                {/* PDF icon + title */}
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <svg className="w-5 h-5 flex-shrink-0" style={{ color: '#f87171' }} fill="currentColor" viewBox="0 0 24 24">
                        <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
                    </svg>
                    <span className="text-sm font-semibold text-white truncate">{shortTitle}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full flex-shrink-0"
                        style={{ background: 'rgba(248,113,113,0.15)', color: '#fca5a5', border: '1px solid rgba(248,113,113,0.3)' }}>
                        {url.match(/\.(jpeg|jpg|gif|png|webp|svg|bmp)$/i) ? 'IMAGEM' : url.match(/\.(mp4|webm|ogg)$/i) ? 'VÍDEO' : 'PDF'}
                    </span>
                </div>

                {/* Download button */}
                <a
                    href={url}
                    download
                    title="Baixar PDF"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex-shrink-0"
                    style={{ background: 'rgba(255,255,255,0.07)', color: '#9ca3af' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.12)'; (e.currentTarget as HTMLElement).style.color = '#fff'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLElement).style.color = '#9ca3af'; }}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Baixar
                </a>

                {/* Close button */}
                <button
                    onClick={onClose}
                    title="Fechar (Esc)"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex-shrink-0"
                    style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.25)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)'; }}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Fechar
                </button>
            </div>

            {/* ── Content Viewer ────────────────────────────────────────────── */}
            <div className="flex-1 min-h-0 flex items-center justify-center bg-black/50 p-4">
                {url.match(/\.(jpeg|jpg|gif|png|webp|svg|bmp)$/i) ? (
                    <img src={url} alt={title} className="max-w-full max-h-full object-contain shadow-2xl rounded-sm" />
                ) : url.match(/\.(mp4|webm|ogg)$/i) ? (
                    <video src={url} controls autoPlay className="max-w-full max-h-full shadow-2xl rounded-sm" />
                ) : (
                    <iframe
                        src={url}
                        title={title}
                        className="w-full h-full border-0 bg-white"
                        style={{ display: 'block' }}
                    />
                )}
            </div>
        </div>
    );
};
