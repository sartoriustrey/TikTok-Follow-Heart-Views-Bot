import React from 'react';
import { useNavigate } from 'react-router-dom';
import { House, Upload, Video, User } from '@phosphor-icons/react';

export default function BottomNav({ active = 'feed' }) {
  const navigate = useNavigate();

  const navItems = [
    { id: 'feed', icon: House, label: 'Home', path: '/feed' },
    { id: 'live', icon: Video, label: 'Live', path: '/live' },
    { id: 'upload', icon: Upload, label: 'Upload', path: '/upload' },
    { id: 'profile', icon: User, label: 'Profile', path: '/profile/me' },
  ];

  return (
    <nav 
      data-testid="bottom-nav" 
      className="fixed bottom-0 left-0 right-0 z-50 glass border-t border-white/5 px-4 pb-safe"
    >
      <div className="max-w-md mx-auto flex items-center justify-around h-16">
        {navItems.map(({ id, icon: Icon, label, path }) => (
          <button
            key={id}
            data-testid={`nav-${id}-btn`}
            onClick={() => navigate(path)}
            className={`flex flex-col items-center justify-center gap-1 px-4 py-2 rounded-xl transition-all active:scale-95 ${
              active === id
                ? 'text-[#7F00FF]'
                : 'text-white/60 hover:text-white/80'
            }`}
          >
            <Icon size={24} weight={active === id ? 'fill' : 'regular'} />
            <span className="text-xs font-manrope font-semibold">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}