import React, { useState } from 'react';

interface LoginProps {
  onLogin?: () => Promise<void>;
  onPasswordLogin: (username: string, password: string) => Promise<void>;
  isLoading: boolean;
}

const Login: React.FC<LoginProps> = ({ onLogin, onPasswordLogin, isLoading }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || isSubmitting) return;
    setIsSubmitting(true);
    setError('');
    try {
      await onPasswordLogin(username, password);
    } catch (err: any) {
      setError(err.message || 'Usuário ou senha incorretos.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen relative overflow-hidden font-['Outfit']">
      {/* Background Video and Overlay */}
      <video 
        autoPlay 
        muted 
        loop 
        playsInline 
        className="fixed top-0 left-0 w-full h-full object-cover z-[-2]"
      >
        <source src="/background-video.mp4" type="video/mp4" />
      </video>
      <div className="fixed top-0 left-0 w-full h-full bg-slate-950/70 backdrop-blur-[3px] z-[-1]" />

      <div style={{ background: 'rgba(15, 23, 42, 0.95)', backdropFilter: 'blur(20px)' }} className="w-full max-w-md p-8 space-y-8 rounded-2xl animate-fade-in text-center relative z-10 border border-slate-700/50 shadow-2xl">
        <div className="flex flex-col items-center">
          <img src="/lotenza-logo.png" alt="Lotenza Logo" className="h-24 w-auto mb-2 filter drop-shadow-2xl" />
        </div>

        <div className="space-y-6">
          <form onSubmit={handlePasswordSubmit} className="space-y-4 text-left animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <label style={{ color: '#ffffff' }} className="block text-[10px] font-black uppercase tracking-widest mb-1.5 ml-1">Usuário</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={{ background: 'rgba(15, 23, 42, 0.6)', color: '#ffffff', borderColor: 'rgba(100,116,139,0.5)' }}
                className="w-full rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all border"
                placeholder="Seu usuário"
                required
              />
            </div>
            <div>
              <label style={{ color: '#ffffff' }} className="block text-[10px] font-black uppercase tracking-widest mb-1.5 ml-1">Senha</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ background: 'rgba(15, 23, 42, 0.6)', color: '#ffffff', borderColor: 'rgba(100,116,139,0.5)' }}
                className="w-full rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all border"
                placeholder="••••••••"
                required
              />
            </div>
            {error && <p className="text-red-400 text-[10px] font-bold uppercase tracking-wider text-center">{error}</p>}
            <button
              type="submit"
              disabled={isLoading || isSubmitting}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-widest rounded-xl shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Autenticando...' : 'Acessar Plataforma'}
            </button>
          </form>

          {onLogin && (
            <div className="pt-2 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150">
              <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-slate-700"></div>
                <span className="flex-shrink-0 mx-4 text-slate-500 text-[10px] font-bold uppercase">Ou</span>
                <div className="flex-grow border-t border-slate-700"></div>
              </div>
              <button
                onClick={onLogin}
                disabled={isLoading || isSubmitting}
                className="w-full mt-2 py-3.5 flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-slate-900 font-black text-xs uppercase tracking-widest rounded-xl shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-4 h-4" alt="Google Logo" />
                Entrar com Google
              </button>
            </div>
          )}

          {isLoading && !isSubmitting && (
            <div className="pt-2">
              <div className="w-full bg-slate-800 rounded-full h-1 overflow-hidden">
                <div className="bg-emerald-500 h-full animate-progress-ind"></div>
              </div>
              <p className="mt-3 text-[10px] text-emerald-400 font-bold uppercase tracking-widest animate-pulse">
                Sincronizando Sessão...
              </p>
            </div>
          )}
        </div>

        <div className="pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <p style={{ color: 'rgba(255,255,255,0.5)' }} className="text-[10px] uppercase tracking-widest font-bold">
            Portal Administrativo Restrito
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;