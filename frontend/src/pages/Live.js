import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Video as VideoIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';
import BottomNav from '../components/BottomNav';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Live({ user }) {
  const [title, setTitle] = useState('');
  const [starting, setStarting] = useState(false);
  const [activeStreams, setActiveStreams] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchActiveStreams();
  }, []);

  const fetchActiveStreams = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/live/active`);
      if (!response.ok) throw new Error('Failed to fetch streams');
      const data = await response.json();
      setActiveStreams(data);
    } catch (error) {
      toast.error('Failed to load live streams');
    }
  };

  const handleStartLive = async () => {
    if (!title.trim()) {
      toast.error('Please enter a title');
      return;
    }
    
    setStarting(true);
    
    try {
      const response = await fetch(`${BACKEND_URL}/api/live/start?title=${encodeURIComponent(title)}`, {
        method: 'POST',
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to start stream');
      
      const data = await response.json();
      navigate(`/live/${data.stream_id}`);
    } catch (error) {
      toast.error('Failed to start stream');
      setStarting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black overflow-y-auto">
      <div className="min-h-screen max-w-md mx-auto px-4 py-6 pb-24">
        <div className="flex items-center justify-between mb-6">
          <button
            data-testid="back-btn"
            onClick={() => navigate('/feed')}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <ArrowLeft size={24} className="text-white" />
          </button>
          <h1 className="font-syne font-bold text-xl text-white">Go Live</h1>
          <div className="w-10" />
        </div>

        <div className="glass rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#FF0080] to-[#FF3B30] rounded-full mb-4 mx-auto live-pulse">
            <VideoIcon size={32} className="text-white" weight="fill" />
          </div>
          
          <h2 className="font-syne font-bold text-2xl text-white text-center mb-2">Start Your Live Stream</h2>
          <p className="font-manrope text-white/60 text-center text-sm mb-6">
            Connect with your audience in real-time
          </p>
          
          <div className="space-y-4">
            <div>
              <label className="block font-manrope font-semibold text-white mb-2">Stream Title</label>
              <input
                data-testid="stream-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What are you streaming?"
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7F00FF]/50 focus:ring-1 focus:ring-[#7F00FF]/50"
              />
            </div>
            
            <button
              data-testid="start-live-btn"
              onClick={handleStartLive}
              disabled={starting}
              className="w-full bg-gradient-to-r from-[#FF0080] to-[#FF3B30] text-white font-syne font-bold py-4 rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed live-pulse active:scale-95"
            >
              {starting ? 'Starting...' : 'Go Live'}
            </button>
          </div>
        </div>

        {activeStreams.length > 0 && (
          <div>
            <h3 className="font-syne font-bold text-xl text-white mb-4">Live Now</h3>
            <div className="space-y-3">
              {activeStreams.map(stream => (
                <div
                  key={stream.stream_id}
                  onClick={() => navigate(`/live/${stream.stream_id}`)}
                  className="glass rounded-xl p-4 cursor-pointer hover:bg-white/5 transition-all active:scale-98"
                  data-testid={`stream-${stream.stream_id}`}
                >
                  <div className="flex items-center gap-3">
                    <img 
                      src={stream.user_picture || 'https://via.placeholder.com/48'}
                      alt={stream.user_name}
                      className="w-12 h-12 rounded-full border-2 border-[#FF0080]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-syne font-bold text-white">{stream.user_name}</span>
                        <span className="px-2 py-1 bg-gradient-to-r from-[#FF0080] to-[#FF3B30] text-white text-xs font-manrope font-bold rounded-full">
                          LIVE
                        </span>
                      </div>
                      <p className="font-manrope text-white/80 text-sm">{stream.title}</p>
                      <p className="font-manrope text-white/60 text-xs mt-1">
                        {stream.viewer_count} viewers
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeStreams.length === 0 && (
          <div className="text-center py-12">
            <p className="text-white/60 font-manrope">No one is live right now</p>
          </div>
        )}
      </div>

      <BottomNav active="live" />
    </div>
  );
}