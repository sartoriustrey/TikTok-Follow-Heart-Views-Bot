import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function FollowersList({ user }) {
  const { userId } = useParams();
  const [followers, setFollowers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchFollowers();
  }, [userId]);

  const fetchFollowers = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/users/${userId}/followers`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch followers');
      const data = await response.json();
      setFollowers(data);
    } catch (error) {
      toast.error('Failed to load followers');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#FE2C55]"></div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black overflow-y-auto">
      <div className="min-h-screen max-w-md mx-auto">
        <div className="sticky top-0 z-10 bg-black border-b border-white/10 px-4 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-white/5 rounded-full transition-colors"
            >
              <ArrowLeft size={24} className="text-white" />
            </button>
            <h1 className="font-bold text-xl text-white">Followers</h1>
          </div>
        </div>

        <div className="px-4 py-2">
          {followers.length === 0 ? (
            <div className="py-20 text-center">
              <p className="text-white/60">No followers yet</p>
            </div>
          ) : (
            followers.map((follower) => (
              <button
                key={follower.user_id}
                onClick={() => navigate(`/profile/${follower.user_id}`)}
                className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl transition-colors"
              >
                {follower.picture ? (
                  <img
                    src={follower.picture}
                    alt={follower.name}
                    className="w-12 h-12 rounded-full"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FE2C55] to-[#F89F1B] flex items-center justify-center">
                    <span className="font-bold text-white text-lg">
                      {follower.name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                )}
                
                <div className="flex-1 text-left">
                  <p className="font-semibold text-white">{follower.name}</p>
                  {follower.username && (
                    <p className="text-sm text-white/60">@{follower.username}</p>
                  )}
                  {follower.bio && (
                    <p className="text-sm text-white/60 line-clamp-1">{follower.bio}</p>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
