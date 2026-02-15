import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus, UserMinus, PencilSimple, Upload } from '@phosphor-icons/react';
import { toast } from 'sonner';
import BottomNav from '../components/BottomNav';
import { formatCount } from '../utils/formatCount';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Profile({ user }) {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [videos, setVideos] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const isOwnProfile = !userId || userId === 'me' || userId === user?.user_id;
  const targetUserId = isOwnProfile ? user?.user_id : userId;

  useEffect(() => {
    if (targetUserId) {
      fetchProfile();
      fetchVideos();
      if (!isOwnProfile) {
        checkFollowing();
      }
    }
  }, [targetUserId]);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/users/${targetUserId}`);
      if (!response.ok) throw new Error('Failed to fetch profile');
      const data = await response.json();
      setProfile(data);
    } catch (error) {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchVideos = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/users/${targetUserId}/videos`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch videos');
      const data = await response.json();
      setVideos(data);
    } catch (error) {
      toast.error('Failed to load videos');
    }
  };

  const checkFollowing = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/users/${targetUserId}/is-following`, {
        credentials: 'include'
      });
      if (!response.ok) return;
      const data = await response.json();
      setIsFollowing(data.is_following);
    } catch (error) {
      console.error('Failed to check following status');
    }
  };

  const handleFollow = async () => {
    try {
      const method = isFollowing ? 'DELETE' : 'POST';
      const response = await fetch(`${BACKEND_URL}/api/users/${targetUserId}/follow`, {
        method,
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to follow/unfollow');
      
      setIsFollowing(!isFollowing);
      setProfile(prev => ({
        ...prev,
        follower_count: prev.follower_count + (isFollowing ? -1 : 1)
      }));
      toast.success(isFollowing ? 'Unfollowed' : 'Following!');
    } catch (error) {
      toast.error('Failed to update follow status');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${BACKEND_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
      navigate('/login');
    } catch (error) {
      toast.error('Failed to logout');
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#7F00FF]"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <p className="text-white/60 font-manrope">Profile not found</p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black overflow-y-auto">
      <div className="min-h-screen max-w-md mx-auto pb-24">
        <div className="sticky top-0 z-10 glass border-b border-white/5 px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              data-testid="back-btn"
              onClick={() => navigate('/feed')}
              className="p-2 hover:bg-white/5 rounded-full transition-colors"
            >
              <ArrowLeft size={24} className="text-white" />
            </button>
            {isOwnProfile && (
              <button
                data-testid="logout-btn"
                onClick={handleLogout}
                className="px-4 py-2 text-white/60 hover:text-white font-manrope text-sm transition-colors"
              >
                Logout
              </button>
            )}
          </div>
        </div>

        <div className="px-4 py-6">
          <div className="flex items-start gap-4 mb-6">
            {profile.picture ? (
              <img 
                src={profile.picture}
                alt={profile.name}
                className="w-24 h-24 rounded-full border-2 border-[#7F00FF]"
              />
            ) : (
              <div className="w-24 h-24 rounded-full border-2 border-[#7F00FF] bg-gradient-to-br from-[#7F00FF] to-[#CCFF00] flex items-center justify-center">
                <span className="font-syne font-black text-3xl text-white">
                  {profile.name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="font-syne font-bold text-2xl text-white">{profile.name}</h1>
                {profile.verified && (
                  <span className="text-[#CCFF00]" title="Verified">✓</span>
                )}
              </div>
              {profile.username && (
                <p className="font-manrope text-white/40 text-sm mb-2">@{profile.username}</p>
              )}
              <p className="font-manrope text-white/60 text-sm mb-4">{profile.bio || 'No bio yet'}</p>
              
              {isOwnProfile ? (
                <button
                  data-testid="edit-profile-btn"
                  onClick={() => navigate('/edit-profile')}
                  className="flex items-center gap-2 px-6 py-2 rounded-full font-syne font-bold transition-all active:scale-95 bg-white/10 text-white hover:bg-white/20"
                >
                  <PencilSimple size={20} /> Edit Profile
                </button>
              ) : (
                <button
                  data-testid="follow-btn"
                  onClick={handleFollow}
                  className={`flex items-center gap-2 px-6 py-2 rounded-full font-syne font-bold transition-all active:scale-95 ${
                    isFollowing
                      ? 'bg-white/10 text-white hover:bg-white/20'
                      : 'bg-[#7F00FF] text-white hover:bg-[#7F00FF]/90 neon-glow'
                  }`}
                >
                  {isFollowing ? (
                    <><UserMinus size={20} /> Unfollow</>
                  ) : (
                    <><UserPlus size={20} /> Follow</>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-around py-4 mb-6 glass rounded-2xl">
            <div className="text-center">
              <p className="font-syne font-bold text-2xl text-white">{formatCount(videos.length)}</p>
              <p className="font-manrope text-white/60 text-sm">Videos</p>
            </div>
            <div className="w-px h-12 bg-white/10" />
            <div className="text-center">
              <p className="font-syne font-bold text-2xl text-white">{formatCount(profile.follower_count)}</p>
              <p className="font-manrope text-white/60 text-sm">Followers</p>
            </div>
            <div className="w-px h-12 bg-white/10" />
            <div className="text-center">
              <p className="font-syne font-bold text-2xl text-white">{formatCount(profile.following_count)}</p>
              <p className="font-manrope text-white/60 text-sm">Following</p>
            </div>
            <div className="w-px h-12 bg-white/10" />
            <div className="text-center">
              <p className="font-syne font-bold text-2xl text-white">{formatCount(profile.total_likes)}</p>
              <p className="font-manrope text-white/60 text-sm">Likes</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1" data-testid="video-grid">
            {videos.map((video) => (
              <div 
                key={video.video_id}
                onClick={() => navigate('/feed')}
                className="aspect-[9/16] bg-black/50 rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
              >
                <video
                  src={`${BACKEND_URL}/api/videos/${video.video_id}/stream`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 left-2">
                  <p className="text-white text-xs font-manrope font-semibold flex items-center gap-1">
                    ❤️ {video.likes_count}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {videos.length === 0 && (
            <div className="text-center py-12">
              <p className="text-white/60 font-manrope">No videos yet</p>
            </div>
          )}
        </div>
      </div>

      <BottomNav active="profile" />
    </div>
  );
}