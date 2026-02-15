import React from 'react';
import { useNavigate } from 'react-router-dom';
import { House, Compass, PlusCircle, ChatCircle, User } from '@phosphor-icons/react';

export default function BottomNav({ active = 'feed' }) {
  const navigate = useNavigate();

  const navItems = [
    { id: 'feed', icon: House, label: 'Home', path: '/feed' },
    { id: 'discover', icon: Compass, label: 'Discover', path: '/feed' },
    { id: 'upload', icon: PlusCircle, label: '', path: '/upload', special: true },
    { id: 'inbox', icon: ChatCircle, label: 'Inbox', path: '/inbox' },
    { id: 'profile', icon: User, label: 'Profile', path: '/profile/me' },
  ];

  return (
    <nav 
      data-testid="bottom-nav" 
      className="fixed bottom-0 left-0 right-0 z-50 bg-black border-t border-white/10 pb-safe"
    >
      <div className="max-w-md mx-auto flex items-center justify-around h-14 px-2">
        {navItems.map(({ id, icon: Icon, label, path, special }) => (
          <button
            key={id}
            data-testid={`nav-${id}-btn`}
            onClick={() => navigate(path)}
            className={`flex flex-col items-center justify-center transition-all active:scale-90 ${
              special ? 'relative -mt-4' : ''
            }`}
          >
            {special ? (
              <div className="w-12 h-10 rounded-xl bg-gradient-to-r from-[#00F2EA] via-[#FE2C55] to-[#F89F1B] flex items-center justify-center shadow-lg">
                <PlusCircle size={28} weight="fill" className="text-black" />
              </div>
            ) : (
              <>
                <Icon 
                  size={26} 
                  weight={active === id ? 'fill' : 'regular'} 
                  className={active === id ? 'text-white' : 'text-white/60'}
                />
                <span className={`text-[10px] mt-0.5 ${active === id ? 'text-white font-semibold' : 'text-white/60'}`}>
                  {label}
                </span>
              </>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}