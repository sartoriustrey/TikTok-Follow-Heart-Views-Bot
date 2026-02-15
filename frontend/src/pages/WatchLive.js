import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, X } from '@phosphor-icons/react';
import { toast } from 'sonner';
import io from 'socket.io-client';
import SimplePeer from 'simple-peer';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function WatchLive({ user }) {
  const { streamId } = useParams();
  const navigate = useNavigate();
  const [stream, setStream] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isStreamer, setIsStreamer] = useState(false);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const socketRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);

  useEffect(() => {
    fetchStream();
    initializeSocket();
    
    return () => {
      cleanup();
    };
  }, [streamId]);

  const fetchStream = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/live/${streamId}`);
      if (!response.ok) throw new Error('Stream not found');
      const data = await response.json();
      setStream(data);
      setIsStreamer(data.user_id === user?.user_id);
      setLoading(false);
    } catch (error) {
      toast.error('Stream not found');
      navigate('/live');
    }
  };

  const initializeSocket = () => {
    const socket = io(BACKEND_URL.replace('/api', ''), {
      transports: ['websocket', 'polling']
    });
    
    socketRef.current = socket;
    
    socket.on('connect', () => {
      socket.emit('join_stream', { stream_id: streamId });
    });
    
    socket.on('webrtc_offer', async (data) => {
      if (!isStreamer) {
        await handleOffer(data.offer, data.sender);
      }
    });
    
    socket.on('webrtc_answer', async (data) => {
      if (isStreamer && peerRef.current) {
        await peerRef.current.signal(data.answer);
      }
    });
    
    socket.on('webrtc_ice_candidate', async (data) => {
      if (peerRef.current && data.candidate) {
        await peerRef.current.signal(data.candidate);
      }
    });
  };

  const startStreaming = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true
      });
      
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      
      const peer = new SimplePeer({
        initiator: true,
        trickle: true,
        stream: stream
      });
      
      peerRef.current = peer;
      
      peer.on('signal', (data) => {
        if (data.type === 'offer') {
          socketRef.current.emit('webrtc_offer', {
            stream_id: streamId,
            offer: data
          });
        } else if (data.candidate) {
          socketRef.current.emit('webrtc_ice_candidate', {
            stream_id: streamId,
            candidate: data
          });
        }
      });
      
      peer.on('error', (err) => {
        console.error('Peer error:', err);
        toast.error('Connection error');
      });
    } catch (error) {
      console.error('Failed to start streaming:', error);
      toast.error('Failed to access camera/microphone');
    }
  };

  const handleOffer = async (offer, sender) => {
    const peer = new SimplePeer({
      initiator: false,
      trickle: true
    });
    
    peerRef.current = peer;
    
    peer.on('signal', (data) => {
      if (data.type === 'answer') {
        socketRef.current.emit('webrtc_answer', {
          target: sender,
          answer: data
        });
      } else if (data.candidate) {
        socketRef.current.emit('webrtc_ice_candidate', {
          stream_id: streamId,
          target: sender,
          candidate: data
        });
      }
    });
    
    peer.on('stream', (stream) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream;
      }
    });
    
    peer.on('error', (err) => {
      console.error('Peer error:', err);
    });
    
    peer.signal(offer);
  };

  const endStream = async () => {
    try {
      await fetch(`${BACKEND_URL}/api/live/${streamId}/end`, {
        method: 'POST',
        credentials: 'include'
      });
      
      cleanup();
      toast.success('Stream ended');
      navigate('/live');
    } catch (error) {
      toast.error('Failed to end stream');
    }
  };

  const cleanup = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (peerRef.current) {
      peerRef.current.destroy();
    }
    if (socketRef.current) {
      socketRef.current.emit('leave_stream', { stream_id: streamId });
      socketRef.current.disconnect();
    }
  };

  useEffect(() => {
    if (stream && isStreamer) {
      startStreaming();
    }
  }, [stream, isStreamer]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#7F00FF]"></div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black">
      <video
        ref={isStreamer ? localVideoRef : remoteVideoRef}
        autoPlay
        playsInline
        muted={isStreamer}
        className="absolute inset-0 w-full h-full object-cover"
        data-testid="live-video"
      />
      
      <div className="absolute inset-0 video-overlay" />
      
      <div className="absolute top-0 left-0 right-0 z-10 glass border-b border-white/5 px-4 py-4">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              data-testid="back-btn"
              onClick={() => navigate('/live')}
              className="p-2 hover:bg-white/5 rounded-full transition-colors"
            >
              <ArrowLeft size={24} className="text-white" />
            </button>
            <img 
              src={stream?.user_picture || 'https://via.placeholder.com/40'}
              alt={stream?.user_name}
              className="w-10 h-10 rounded-full border-2 border-[#FF0080]"
            />
            <div>
              <p className="font-syne font-bold text-white">{stream?.user_name}</p>
              <p className="font-manrope text-white/60 text-xs">{stream?.viewer_count} viewers</p>
            </div>
          </div>
          
          <div className="px-3 py-1 bg-gradient-to-r from-[#FF0080] to-[#FF3B30] text-white text-xs font-manrope font-bold rounded-full live-pulse">
            LIVE
          </div>
        </div>
      </div>
      
      {isStreamer && (
        <div className="absolute bottom-8 left-0 right-0 z-10 px-4">
          <div className="max-w-md mx-auto">
            <button
              data-testid="end-stream-btn"
              onClick={endStream}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-syne font-bold py-4 rounded-full transition-all active:scale-95"
            >
              End Stream
            </button>
          </div>
        </div>
      )}
    </div>
  );
}