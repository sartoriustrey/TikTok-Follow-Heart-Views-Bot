import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Record, Stop, Play, X } from '@phosphor-icons/react';
import { toast } from 'sonner';
import BottomNav from '../components/BottomNav';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function RecordVideo({ user }) {
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [stream, setStream] = useState(null);
  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const navigate = useNavigate();

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'user',
          width: { ideal: 720 },
          height: { ideal: 1280 },
          aspectRatio: { ideal: 9/16 }
        },
        audio: true
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (error) {
      console.error('Camera access error:', error);
      toast.error('Failed to access camera');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const startRecording = () => {
    if (!stream) return;

    chunksRef.current = [];
    
    let options = { mimeType: 'video/webm;codecs=vp8,opus' };
    
    if (!MediaRecorder.isTypeSupported(options.mimeType)) {
      options = { mimeType: 'video/webm' };
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        options = { mimeType: '' };
      }
    }

    const mediaRecorder = new MediaRecorder(stream, options);

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      if (videoRef.current) {
        videoRef.current.srcObject = null;
        videoRef.current.src = url;
      }
      setRecorded(true);
    };

    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start(100);
    setRecording(true);
    toast.success('Recording started');
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      stopCamera();
      toast.success('Recording stopped');
    }
  };

  const retake = () => {
    setRecorded(false);
    setRecording(false);
    startCamera();
    if (videoRef.current) {
      videoRef.current.src = '';
    }
  };

  const handleUpload = async () => {
    if (!chunksRef.current.length) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      const blob = new Blob(chunksRef.current, { type: 'video/mp4' });
      const formData = new FormData();
      formData.append('video', blob, 'recorded-video.mp4');
      formData.append('description', description);

      const xhr = new XMLHttpRequest();
      
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percentComplete = Math.round((e.loaded / e.total) * 100);
          setUploadProgress(percentComplete);
        }
      });
      
      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          toast.success('Video posted!');
          setTimeout(() => {
            navigate('/feed', { replace: true });
          }, 500);
        } else {
          throw new Error('Upload failed');
        }
      });
      
      xhr.addEventListener('error', () => {
        throw new Error('Upload failed');
      });
      
      xhr.open('POST', `${BACKEND_URL}/api/videos/upload`);
      xhr.withCredentials = true;
      xhr.send(formData);
    } catch (error) {
      toast.error('Failed to upload video');
      setUploading(false);
      setUploadProgress(0);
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
          <h1 className="font-syne font-bold text-xl text-white">Record Video</h1>
          <div className="w-10" />
        </div>

        <div className="space-y-4">
          <div className="relative aspect-[9/16] bg-black rounded-2xl overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted={!recorded}
              className="w-full h-full object-cover"
              style={!recorded ? { transform: 'scaleX(-1)' } : {}}
            />
            
            {recording && (
              <div className="absolute top-4 right-4 flex items-center gap-2 bg-red-600 px-3 py-1 rounded-full">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                <span className="text-white text-sm font-manrope font-semibold">REC</span>
              </div>
            )}
          </div>

          {!recorded ? (
            <div className="flex flex-col items-center gap-4">
              <p className="text-white/60 text-sm font-manrope">
                {recording ? 'Recording...' : 'Tap the button to start recording'}
              </p>
              <button
                onClick={recording ? stopRecording : startRecording}
                disabled={!stream}
                data-testid={recording ? "stop-recording-btn" : "start-recording-btn"}
                className={`w-20 h-20 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-2xl ${
                  recording
                    ? 'bg-red-600 hover:bg-red-700 animate-pulse'
                    : 'bg-[#FE2C55] hover:bg-[#FE2C55]/90'
                } ${!stream ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {recording ? (
                  <Stop size={40} className="text-white" weight="fill" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-white" />
                )}
              </button>
              {recording && (
                <button
                  onClick={stopRecording}
                  className="px-6 py-2 bg-white text-black font-bold rounded-full transition-all active:scale-95"
                >
                  Stop & Preview
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block font-manrope font-semibold text-white mb-2">Description</label>
                <textarea
                  data-testid="description-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What's this video about?"
                  rows={4}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7F00FF]/50 focus:ring-1 focus:ring-[#7F00FF]/50 resize-none"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={retake}
                  data-testid="retake-btn"
                  className="flex-1 bg-white/10 hover:bg-white/20 text-white font-syne font-bold py-3 rounded-full transition-all active:scale-95"
                >
                  Retake
                </button>
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  data-testid="publish-btn"
                  className="flex-1 bg-[#FE2C55] hover:bg-[#FE2C55]/90 text-white font-bold py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 relative overflow-hidden"
                >
                  {uploading ? (
                    <div className="flex flex-col gap-1">
                      <span className="text-sm">Uploading {uploadProgress}%</span>
                      <div className="w-full h-0.5 bg-white/20 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-white transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    'Post'
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <BottomNav active="upload" />
    </div>
  );
}
