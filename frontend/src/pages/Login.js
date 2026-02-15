import React, { useState } from 'react';
import { EnvelopeSimple, LockKey } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Login() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGoogleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/feed';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    
    if (!email || !password || (mode === 'register' && !name)) {
      toast.error('Please fill in all fields');
      return;
    }
    
    setLoading(true);
    
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = mode === 'login' 
        ? { email, password }
        : { email, password, name };
      
      const response = await fetch(`${BACKEND_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Authentication failed');
      }
      
      const data = await response.json();
      toast.success(mode === 'login' ? 'Welcome back!' : 'Account created!');
      navigate('/feed', { replace: true, state: { user: data.user } });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className=\"fixed inset-0 bg-black overflow-hidden\">
      <div 
        className=\"absolute inset-0 opacity-30\"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1696569083014-ea89faf5c7ec?crop=entropy&cs=srgb&fm=jpg&q=85)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(8px) brightness(0.4)'
        }}
      />
      
      <div className=\"relative z-10 h-full flex items-center justify-center px-4\">
        <div className=\"glass rounded-3xl p-8 max-w-md w-full space-y-6 neon-glow\">
          <div className=\"text-center\">
            <h1 
              className=\"font-syne font-black text-5xl tracking-tighter mb-2\"
              style={{
                background: 'linear-gradient(135deg, #7F00FF 0%, #CCFF00 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              SOCIAL
            </h1>
            <p className=\"text-white/60 font-manrope text-sm\">Where creators go live</p>
          </div>

          <div className=\"space-y-4\">
            <div className=\"flex gap-2 p-1 bg-black/30 rounded-full\">
              <button
                onClick={() => setMode('login')}
                className={`flex-1 py-2 px-4 rounded-full font-manrope font-semibold text-sm transition-all ${
                  mode === 'login' 
                    ? 'bg-[#7F00FF] text-white' 
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => setMode('register')}
                className={`flex-1 py-2 px-4 rounded-full font-manrope font-semibold text-sm transition-all ${
                  mode === 'register' 
                    ? 'bg-[#7F00FF] text-white' 
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleEmailAuth} className=\"space-y-3\">
              {mode === 'register' && (
                <div className=\"relative\">
                  <input
                    type=\"text\"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder=\"Full Name\"
                    className=\"w-full bg-black/50 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7F00FF]/50 focus:ring-1 focus:ring-[#7F00FF]/50\"
                  />
                  <div className=\"absolute left-4 top-1/2 -translate-y-1/2\">
                    <span className=\"text-white/40\">👤</span>
                  </div>
                </div>
              )}
              
              <div className=\"relative\">
                <input
                  type=\"email\"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder=\"Email\"
                  className=\"w-full bg-black/50 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7F00FF]/50 focus:ring-1 focus:ring-[#7F00FF]/50\"
                />
                <EnvelopeSimple size={20} className=\"absolute left-4 top-1/2 -translate-y-1/2 text-white/40\" />
              </div>
              
              <div className=\"relative\">
                <input
                  type=\"password\"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder=\"Password\"
                  className=\"w-full bg-black/50 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7F00FF]/50 focus:ring-1 focus:ring-[#7F00FF]/50\"
                />
                <LockKey size={20} className=\"absolute left-4 top-1/2 -translate-y-1/2 text-white/40\" />
              </div>
              
              <button
                type=\"submit\"
                disabled={loading}
                data-testid=\"email-auth-btn\"
                className=\"w-full bg-[#7F00FF] hover:bg-[#7F00FF]/90 text-white font-syne font-bold py-3 px-8 rounded-full transition-all duration-300 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed\"
                style={{
                  boxShadow: '0 0 30px rgba(127, 0, 255, 0.5)'
                }}
              >
                {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className=\"relative\">
              <div className=\"absolute inset-0 flex items-center\">
                <div className=\"w-full border-t border-white/10\"></div>
              </div>
              <div className=\"relative flex justify-center text-xs\">
                <span className=\"bg-[#1A1A1A] px-3 text-white/40 font-manrope\">OR</span>
              </div>
            </div>

            <button
              data-testid=\"login-btn\"
              onClick={handleGoogleLogin}
              className=\"w-full bg-white hover:bg-white/90 text-black font-syne font-bold py-3 px-8 rounded-full transition-all duration-300 active:scale-95 flex items-center justify-center gap-2\"
            >
              <svg viewBox=\"0 0 24 24\" className=\"w-5 h-5\">
                <path fill=\"#4285F4\" d=\"M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z\"/>
                <path fill=\"#34A853\" d=\"M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z\"/>
                <path fill=\"#FBBC05\" d=\"M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z\"/>
                <path fill=\"#EA4335\" d=\"M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z\"/>
              </svg>
              Continue with Google
            </button>
          </div>

          <p className=\"text-white/40 font-manrope text-xs text-center\">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
}