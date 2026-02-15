import React from 'react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Login() {
  const handleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/feed';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="fixed inset-0 bg-black overflow-hidden">
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1696569083014-ea89faf5c7ec?crop=entropy&cs=srgb&fm=jpg&q=85)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(8px) brightness(0.4)'
        }}
      />
      
      <div className="relative z-10 h-full flex items-center justify-center px-4">
        <div className="glass rounded-3xl p-8 max-w-md w-full text-center space-y-8 neon-glow">
          <div>
            <h1 
              className="font-syne font-black text-5xl tracking-tighter mb-2"
              style={{
                background: 'linear-gradient(135deg, #7F00FF 0%, #CCFF00 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              SOCIAL
            </h1>
            <p className="text-white/60 font-manrope text-sm">Where creators go live</p>
          </div>

          <div className="space-y-4">
            <p className="text-white/80 font-manrope text-lg">
              Share videos, go live, and connect with your community
            </p>
          </div>

          <button
            data-testid="login-btn"
            onClick={handleLogin}
            className="w-full bg-[#7F00FF] hover:bg-[#7F00FF]/90 text-white font-syne font-bold py-4 px-8 rounded-full transition-all duration-300 active:scale-95"
            style={{
              boxShadow: '0 0 30px rgba(127, 0, 255, 0.5)'
            }}
          >
            Sign in with Google
          </button>

          <p className="text-white/40 font-manrope text-xs">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
}