import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, MagnifyingGlass, PaperPlaneRight } from '@phosphor-icons/react';
import { formatDistanceToNow } from 'date-fns';
import BottomNav from '../components/BottomNav';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Inbox({ user }) {
  const [conversations, setConversations] = useState([]);
  const navigate = useNavigate();

  // Mock conversations for now - you can implement real messaging later
  useEffect(() => {
    // This would fetch real conversations from backend
    setConversations([
      {
        id: '1',
        user: {
          name: 'Sarah Johnson',
          picture: null,
          username: 'sarahj'
        },
        lastMessage: 'Hey! Love your latest video 🔥',
        timestamp: new Date(Date.now() - 1000 * 60 * 30),
        unread: true
      },
      {
        id: '2',
        user: {
          name: 'Mike Chen',
          picture: null,
          username: 'mikechen'
        },
        lastMessage: 'Thanks for following back!',
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
        unread: false
      }
    ]);
  }, []);

  return (
    <div className="fixed inset-0 bg-black overflow-y-auto">
      <div className="min-h-screen max-w-md mx-auto pb-20">
        <div className="sticky top-0 z-10 bg-black border-b border-white/10 px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="font-bold text-xl text-white">Inbox</h1>
            <button className="p-2 hover:bg-white/5 rounded-full transition-colors">
              <PaperPlaneRight size={24} className="text-white" />
            </button>
          </div>
          
          <div className="relative">
            <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              placeholder="Search messages"
              className="w-full bg-[#1e1e1e] border-none rounded-lg pl-10 pr-4 py-2.5 text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-[#FE2C55]"
            />
          </div>
        </div>

        <div className="px-4 py-2">
          {conversations.length === 0 ? (
            <div className="py-20 text-center">
              <PaperPlaneRight size={64} className="text-white/20 mx-auto mb-4" />
              <p className="text-white/60 mb-2">No messages yet</p>
              <p className="text-white/40 text-sm">Start a conversation with your followers!</p>
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => navigate(`/chat/${conv.id}`)}
                className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl transition-colors"
              >
                {conv.user.picture ? (
                  <img
                    src={conv.user.picture}
                    alt={conv.user.name}
                    className="w-14 h-14 rounded-full"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#FE2C55] to-[#F89F1B] flex items-center justify-center">
                    <span className="font-bold text-white text-lg">
                      {conv.user.name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                )}
                
                <div className="flex-1 text-left">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-semibold text-white">{conv.user.name}</p>
                    <p className="text-xs text-white/40">
                      {formatDistanceToNow(conv.timestamp, { addSuffix: true })}
                    </p>
                  </div>
                  <p className={`text-sm ${conv.unread ? 'text-white font-semibold' : 'text-white/60'}`}>
                    {conv.lastMessage}
                  </p>
                </div>
                
                {conv.unread && (
                  <div className="w-2 h-2 bg-[#FE2C55] rounded-full" />
                )}
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-6 text-center">
          <p className="text-white/40 text-sm">
            Direct messaging coming soon! 💬
          </p>
          <p className="text-white/30 text-xs mt-2">
            You'll be able to send messages, photos, and videos to your friends.
          </p>
        </div>
      </div>

      <BottomNav active="inbox" />
    </div>
  );
}
