import React, { useState, useEffect, useRef } from 'react';
import { Heart, ChatCircle, ShareNetwork, BookmarkSimple, DotsThreeVertical, MusicNote } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import NotificationBell from '../components/NotificationBell';
import { formatCount } from '../utils/formatCount';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Feed({ user }) {
  const [feedType, setFeedType] = useState('for-you');
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const videoRefs = useRef([]);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchVideos();
  }, [feedType]);

  useEffect(() => {
    if (videos.length > 0 && videoRefs.current[currentIndex]) {
      videoRefs.current.forEach((video, index) => {
        if (video) {
          if (index === currentIndex) {
            video.play().catch(err => {
              console.log('Video play failed:', err);
              // Try loading the video first
              video.load();
              setTimeout(() => video.play().catch(() => {}), 100);
            });
          } else {
            video.pause();
            video.currentTime = 0;
          }
        }
      });
    }
  }, [currentIndex, videos]);

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const endpoint = feedType === 'for-you' ? '/api/videos/for-you' : '/api/videos/feed';
      const response = await fetch(`${BACKEND_URL}${endpoint}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch videos');
      const data = await response.json();
      setVideos(data);
      setCurrentIndex(0);
    } catch (error) {
      toast.error('Failed to load videos');
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (videoId, isLiked) => {
    try {
      const method = isLiked ? 'DELETE' : 'POST';
      const response = await fetch(`${BACKEND_URL}/api/videos/${videoId}/like`, {
        method,
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to like video');
      
      setVideos(prev => prev.map(v => 
        v.video_id === videoId 
          ? { ...v, is_liked: !isLiked, likes_count: v.likes_count + (isLiked ? -1 : 1) }
          : v
      ));

      if (!isLiked) {
        const heartIcon = document.createElement('div');
        heartIcon.innerHTML = '❤️';
        heartIcon.className = 'heart-animation absolute text-6xl pointer-events-none';
        heartIcon.style.left = '50%';
        heartIcon.style.top = '50%';
        heartIcon.style.transform = 'translate(-50%, -50%)';
        document.querySelector(`[data-video-index="${currentIndex}"]`)?.appendChild(heartIcon);
        setTimeout(() => heartIcon.remove(), 800);
      }
    } catch (error) {
      toast.error('Failed to like video');
    }
  };

  const handleShare = async (videoId) => {
    try {
      await fetch(`${BACKEND_URL}/api/videos/${videoId}/share`, {
        method: 'POST',
        credentials: 'include'
      });
      setVideos(prev => prev.map(v => 
        v.video_id === videoId ? { ...v, shares_count: v.shares_count + 1 } : v
      ));
      toast.success('Shared!');
    } catch (error) {
      toast.error('Failed to share');
    }
  };

  const openComments = async (videoId) => {
    setShowComments(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/videos/${videoId}/comments`);
      if (!response.ok) throw new Error('Failed to fetch comments');
      const data = await response.json();
      setComments(data);
    } catch (error) {
      toast.error('Failed to load comments');
    }
  };

  const postComment = async (videoId) => {
    if (!commentText.trim()) return;
    
    try {
      const response = await fetch(`${BACKEND_URL}/api/videos/${videoId}/comments?text=${encodeURIComponent(commentText)}`, {
        method: 'POST',
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to post comment');
      const newComment = await response.json();
      setComments(prev => [newComment, ...prev]);
      setCommentText('');
      
      setVideos(prev => prev.map(v => 
        v.video_id === videoId 
          ? { ...v, comments_count: v.comments_count + 1 }
          : v
      ));
    } catch (error) {
      toast.error('Failed to post comment');
    }
  };

  const handleScroll = () => {
    if (!containerRef.current) return;
    const scrollTop = containerRef.current.scrollTop;
    const itemHeight = window.innerHeight;
    const index = Math.round(scrollTop / itemHeight);
    if (index !== currentIndex) {
      setCurrentIndex(index);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#FE2C55]"></div>
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center px-4">
        <p className="text-white/60 font-manrope text-center mb-8">No videos yet. Start uploading!</p>
        <BottomNav active="feed" />
      </div>
    );
  }

  const currentVideo = videos[currentIndex];

  return (
    <div className="fixed inset-0 bg-black">
      <div className="absolute top-0 left-0 right-0 z-30 pt-safe">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="w-10" />
          <div className="flex items-center gap-6">
            <button
              onClick={() => setFeedType('following')}
              className={`font-manrope font-bold text-base transition-all ${
                feedType === 'following' 
                  ? 'text-white scale-110' 
                  : 'text-white/50'
              }`}
              data-testid="following-tab"
            >
              Following
            </button>
            <div className="w-px h-4 bg-white/20" />
            <button
              onClick={() => setFeedType('for-you')}
              className={`font-manrope font-bold text-base transition-all ${
                feedType === 'for-you' 
                  ? 'text-white scale-110' 
                  : 'text-white/50'
              }`}
              data-testid="for-you-tab"
            >
              For You
            </button>
          </div>
          <NotificationBell />
        </div>
      </div>
      
      <div 
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full overflow-y-scroll hide-scrollbar video-feed-container snap-y snap-mandatory"
        data-testid="video-feed"
      >
        {videos.map((video, index) => (
          <div 
            key={video.video_id} 
            data-video-index={index}
            className="relative h-screen w-full snap-start snap-always video-feed-item"
            data-testid={`video-item-${index}`}
          >
            <video
              ref={el => videoRefs.current[index] = el}
              src={`${BACKEND_URL}/api/videos/${video.video_id}/stream`}
              className="absolute inset-0 w-full h-full object-cover bg-black"
              loop
              playsInline
              muted
              autoPlay
              preload="auto"
              crossOrigin="anonymous"
              onError={(e) => {
                console.error('Video error:', e);
                // Try reloading
                if (e.target && e.target.error) {
                  console.log('Error code:', e.target.error.code);
                  e.target.load();
                }
              }}
              onLoadedData={() => console.log('Video loaded:', video.video_id)}
            />
            
            <div className="absolute right-3 bottom-24 z-20 flex flex-col items-center gap-5">
              <button
                onClick={() => navigate(`/profile/${video.user_id}`)}
                className="relative"
              >
                {video.user_picture ? (
                  <img 
                    src={video.user_picture}
                    alt={video.user_name}
                    className="w-12 h-12 rounded-full border-2 border-white"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FE2C55] to-[#F89F1B] flex items-center justify-center border-2 border-white">
                    <span className="font-bold text-white text-lg">
                      {video.user_name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 bg-[#FE2C55] rounded-full flex items-center justify-center">
                  <span className="text-white text-xl font-bold leading-none">+</span>
                </div>
              </button>

              <button
                data-testid="like-btn"
                onDoubleClick={() => handleLike(video.video_id, video.is_liked)}
                onClick={() => handleLike(video.video_id, video.is_liked)}
                className="flex flex-col items-center gap-1 transition-transform active:scale-90"
              >
                <Heart 
                  size={36} 
                  weight={video.is_liked ? 'fill' : 'regular'}
                  className={video.is_liked ? 'text-[#FE2C55]' : 'text-white drop-shadow-lg'}
                />
                <span className="text-white text-xs font-semibold drop-shadow-lg">
                  {formatCount(video.likes_count)}
                </span>
              </button>
              
              <button
                data-testid="comment-btn"
                onClick={() => openComments(video.video_id)}
                className="flex flex-col items-center gap-1 transition-transform active:scale-90"
              >
                <ChatCircle size={36} weight="fill" className="text-white drop-shadow-lg" />
                <span className="text-white text-xs font-semibold drop-shadow-lg">
                  {formatCount(video.comments_count)}
                </span>
              </button>
              
              <button
                data-testid="share-btn"
                onClick={() => handleShare(video.video_id)}
                className="flex flex-col items-center gap-1 transition-transform active:scale-90"
              >
                <ShareNetwork size={36} weight="fill" className="text-white drop-shadow-lg" />
                <span className="text-white text-xs font-semibold drop-shadow-lg">
                  {formatCount(video.shares_count)}
                </span>
              </button>

              <button className="flex flex-col items-center gap-1 transition-transform active:scale-90">
                <BookmarkSimple size={36} weight="fill" className="text-white drop-shadow-lg" />
              </button>
            </div>

            <div className="absolute bottom-24 left-3 right-20 z-20">
              <button
                onClick={() => navigate(`/profile/${video.user_id}`)}
                className="flex items-center gap-2 mb-3"
              >
                <span className="font-bold text-white drop-shadow-lg">@{video.user_name}</span>
              </button>
              <p className="text-white text-sm leading-relaxed mb-2 drop-shadow-lg line-clamp-2">
                {video.description}
              </p>
              <div className="flex items-center gap-2">
                <MusicNote size={14} className="text-white" weight="fill" />
                <span className="text-white text-xs">Original sound - {video.user_name}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showComments && currentVideo && (
        <div 
          className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm" 
          onClick={() => setShowComments(false)}
        >
          <div 
            className="absolute bottom-0 left-0 right-0 max-h-[75vh] bg-[#121212] rounded-t-3xl animate-in slide-in-from-bottom duration-300"
            onClick={e => e.stopPropagation()}
            data-testid="comments-sheet"
          >
            <div className="flex items-center justify-center pt-3 pb-2">
              <div className="w-12 h-1 bg-white/20 rounded-full" />
            </div>
            
            <div className="px-4 pb-4 border-b border-white/10">
              <h3 className="font-bold text-white text-center">
                {formatCount(currentVideo.comments_count)} comments
              </h3>
            </div>
            
            <div className="overflow-y-auto max-h-[50vh] px-4 py-3 hide-scrollbar">
              {comments.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-white/40">No comments yet. Be the first!</p>
                </div>
              ) : (
                comments.map(comment => (
                  <div key={comment.comment_id} className="flex gap-3 mb-4">
                    {comment.user_picture ? (
                      <img 
                        src={comment.user_picture}
                        alt={comment.user_name}
                        className="w-9 h-9 rounded-full"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FE2C55] to-[#F89F1B] flex items-center justify-center">
                        <span className="font-bold text-white text-sm">
                          {comment.user_name?.charAt(0)?.toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="font-semibold text-white text-sm">{comment.user_name}</p>
                      <p className="text-white/90 text-sm mt-0.5">{comment.text}</p>
                    </div>
                    <Heart size={16} className="text-white/40" />
                  </div>
                ))
              )}
            </div>
            
            <div className="sticky bottom-0 bg-[#121212] px-4 py-3 border-t border-white/10">
              <div className="flex gap-2 items-center">
                <input
                  data-testid="comment-input"
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add comment..."
                  className="flex-1 bg-[#1e1e1e] border-none rounded-lg px-4 py-2.5 text-white placeholder:text-white/40 focus:outline-none"
                  onKeyPress={(e) => e.key === 'Enter' && postComment(currentVideo.video_id)}
                />
                <button
                  data-testid="post-comment-btn"
                  onClick={() => postComment(currentVideo.video_id)}
                  disabled={!commentText.trim()}
                  className="text-[#FE2C55] font-semibold px-4 py-2 disabled:opacity-40 transition-opacity"
                >
                  Post
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <BottomNav active="feed" />
    </div>
  );
}
