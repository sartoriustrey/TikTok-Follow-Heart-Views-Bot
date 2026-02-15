import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, UploadSimple, VideoCamera } from '@phosphor-icons/react';
import BottomNav from '../components/BottomNav';

export default function Upload({ user }) {
  const navigate = useNavigate();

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
          <h1 className="font-syne font-bold text-xl text-white">Create Video</h1>
          <div className="w-10" />
        </div>

        <div className="space-y-4">
          <button
            onClick={() => navigate('/record')}
            data-testid="record-option"
            className="w-full glass rounded-2xl p-8 text-center hover:bg-white/5 transition-all active:scale-98"
          >
            <div className="flex justify-center mb-4">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#7F00FF] to-[#CCFF00] flex items-center justify-center">
                <VideoCamera size={40} className="text-white" weight="fill" />
              </div>
            </div>
            <h2 className="font-syne font-bold text-2xl text-white mb-2">Record Video</h2>
            <p className="font-manrope text-white/60">Use your camera to record a new video</p>
          </button>

          <button
            onClick={() => navigate('/upload-file')}
            data-testid="upload-option"
            className="w-full glass rounded-2xl p-8 text-center hover:bg-white/5 transition-all active:scale-98"
          >
            <div className="flex justify-center mb-4">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#7F00FF] to-[#CCFF00] flex items-center justify-center">
                <UploadSimple size={40} className="text-white" weight="fill" />
              </div>
            </div>
            <h2 className="font-syne font-bold text-2xl text-white mb-2">Upload File</h2>
            <p className="font-manrope text-white/60">Choose a video from your device</p>
          </button>
        </div>
      </div>

      <BottomNav active="upload" />
    </div>
  );
}