import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, UploadSimple } from '@phosphor-icons/react';
import { toast } from 'sonner';
import BottomNav from '../components/BottomNav';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function UploadFile({ user }) {
  const [description, setDescription] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('video/')) {
      toast.error('Please select a video file');
      return;
    }
    
    if (file.size > 500 * 1024 * 1024) {
      toast.error('Video must be less than 500MB');
      return;
    }
    
    setVideoFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!videoFile) {
      toast.error('Please select a video');
      return;
    }
    
    setUploading(true);
    setUploadProgress(0);
    
    try {
      const formData = new FormData();
      formData.append('video', videoFile);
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
            onClick={() => navigate('/upload')}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <ArrowLeft size={24} className="text-white" />
          </button>
          <h1 className="font-syne font-bold text-xl text-white">Upload Video</h1>
          <div className="w-10" />
        </div>

        {!preview ? (
          <label 
            data-testid="upload-area"
            className="block aspect-[9/16] border-2 border-dashed border-white/20 rounded-2xl hover:border-[#7F00FF]/50 transition-colors cursor-pointer"
          >
            <div className="h-full flex flex-col items-center justify-center gap-4">
              <UploadSimple size={64} className="text-white/40" />
              <div className="text-center">
                <p className="font-syne font-bold text-white mb-1">Tap to upload video</p>
                <p className="font-manrope text-white/60 text-sm">Max 100MB, MP4 format</p>
              </div>
            </div>
            <input
              type="file"
              accept="video/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        ) : (
          <div className="space-y-4">
            <div className="relative aspect-[9/16] bg-black rounded-2xl overflow-hidden">
              <video
                src={preview}
                controls
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => {
                  setVideoFile(null);
                  setPreview(null);
                }}
                className="absolute top-4 right-4 bg-black/60 backdrop-blur-md text-white px-4 py-2 rounded-full font-manrope font-semibold text-sm transition-all hover:bg-black/80"
              >
                Change
              </button>
            </div>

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

            <button
              data-testid="publish-btn"
              onClick={handleUpload}
              disabled={uploading}
              className="w-full bg-[#FE2C55] hover:bg-[#FE2C55]/90 text-white font-bold py-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 relative overflow-hidden"
            >
              {uploading ? (
                <div className="flex flex-col gap-2">
                  <span>Uploading... {uploadProgress}%</span>
                  <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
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
        )}
      </div>

      <BottomNav active="upload" />
    </div>
  );
}
