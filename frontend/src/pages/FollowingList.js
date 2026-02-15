import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function FollowingList({ user }) {
  const { userId } = useParams();
  const [following, setFollowing] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchFollowing();
  }, [userId]);

  const fetchFollowing = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/users/${userId}/following`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch following');
      const data = await response.json();
      setFollowing(data);
    } catch (error) {
      toast.error('Failed to load following');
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
            <h1 className="font-bold text-xl text-white">Following</h1>
          </div>
        </div>

        <div className="px-4 py-2">
          {following.length === 0 ? (
            <div className="py-20 text-center">
              <p className="text-white/60">Not following anyone yet</p>
            </div>
          ) : (
            following.map((user) => (
              <button
                key={user.user_id}
                onClick={() => navigate(`/profile/${user.user_id}`)}
                className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl transition-colors"
              >
                {user.picture ? (
                  <img
                    src={user.picture}
                    alt={user.name}
                    className="w-12 h-12 rounded-full"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FE2C55] to-[#F89F1B] flex items-center justify-center">
                    <span className="font-bold text-white text-lg">
                      {user.name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                )}
                
                <div className="flex-1 text-left">
                  <p className="font-semibold text-white">{user.name}</p>
                  {user.username && (
                    <p className="text-sm text-white/60">@{user.username}</p>
                  )}
                  {user.bio && (
                    <p className="text-sm text-white/60 line-clamp-1">{user.bio}</p>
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
