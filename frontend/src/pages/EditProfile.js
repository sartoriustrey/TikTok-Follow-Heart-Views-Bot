import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Camera } from '@phosphor-icons/react';
import { toast } from 'sonner';
import BottomNav from '../components/BottomNav';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function EditProfile({ user }) {
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [picture, setPicture] = useState(null);
  const [picturePreview, setPicturePreview] = useState(user?.picture || null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const handlePictureChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setPicture(file);
    setPicturePreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const formData = new FormData();
      if (name !== user?.name) formData.append('name', name);
      if (bio !== user?.bio) formData.append('bio', bio);
      if (picture) formData.append('picture', picture);

      const response = await fetch(`${BACKEND_URL}/api/users/profile`, {
        method: 'PUT',
        credentials: 'include',
        body: formData
      });

      if (!response.ok) throw new Error('Update failed');

      toast.success('Profile updated!');
      navigate('/profile/me');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black overflow-y-auto">
      <div className="min-h-screen max-w-md mx-auto px-4 py-6 pb-24">
        <div className="flex items-center justify-between mb-6">
          <button
            data-testid="back-btn"
            onClick={() => navigate('/profile/me')}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <ArrowLeft size={24} className="text-white" />
          </button>
          <h1 className="font-syne font-bold text-xl text-white">Edit Profile</h1>
          <div className="w-10" />
        </div>

        <div className="space-y-6">
          <div className="flex flex-col items-center">
            <div className="relative mb-2">
              {picturePreview ? (
                <img
                  src={picturePreview}
                  alt="Profile"
                  className="w-32 h-32 rounded-full object-cover border-2 border-[#7F00FF]"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-[#7F00FF] to-[#CCFF00] flex items-center justify-center border-2 border-[#7F00FF]">
                  <span className="font-syne font-black text-5xl text-white">
                    {name?.charAt(0)?.toUpperCase() || '?'}
                  </span>
                </div>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-[#7F00FF] flex items-center justify-center neon-glow active:scale-95 transition-all"
              >
                <Camera size={20} className="text-white" weight="fill" />
              </button>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-[#7F00FF] font-manrope font-semibold text-sm hover:text-[#7F00FF]/80 transition-colors"
            >
              Change Profile Picture
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePictureChange}
              className="hidden"
            />
          </div>

          <div>
            <label className="block font-manrope font-semibold text-white mb-2">Name</label>
            <input
              data-testid="name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7F00FF]/50 focus:ring-1 focus:ring-[#7F00FF]/50"
            />
          </div>

          <div>
            <label className="block font-manrope font-semibold text-white mb-2">Bio</label>
            <textarea
              data-testid="bio-input"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about yourself"
              rows={4}
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7F00FF]/50 focus:ring-1 focus:ring-[#7F00FF]/50 resize-none"
            />
          </div>

          <button
            data-testid="save-btn"
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-[#7F00FF] hover:bg-[#7F00FF]/90 text-white font-syne font-bold py-4 rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed neon-glow active:scale-95"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      <BottomNav active="profile" />
    </div>
  );
}
