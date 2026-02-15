import React, { useState, useEffect, useRef } from 'react';
import { Heart, ChatCircle, ShareNetwork, Repeat, DotsThree } from '@phosphor-icons/react';
import { toast } from 'sonner';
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

  useEffect(() => {
    fetchVideos();
  }, [feedType]);

  useEffect(() => {
    if (videos.length > 0 && videoRefs.current[currentIndex]) {
      videoRefs.current.forEach((video, index) => {
        if (video) {
          if (index === currentIndex) {
            video.play().catch(() => {});
          } else {
            video.pause();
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
      toast.success('Video shared!');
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
    setCurrentIndex(index);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#7F00FF]"></div>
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
      <div className="absolute top-0 left-0 right-0 z-20 glass border-b border-white/5 pt-safe">
        <div className="max-w-md mx-auto flex items-center justify-between h-14 px-4">
          <div className="w-10" />
          <div className="flex items-center gap-8">
            <button
              onClick={() => setFeedType('for-you')}
              className={`font-syne font-bold text-lg transition-all ${
                feedType === 'for-you' 
                  ? 'text-white' 
                  : 'text-white/40 hover:text-white/60'
              }`}
              data-testid="for-you-tab"
            >
              For You
            </button>
            <button
              onClick={() => setFeedType('following')}
              className={`font-syne font-bold text-lg transition-all ${
                feedType === 'following' 
                  ? 'text-white' 
                  : 'text-white/40 hover:text-white/60'
              }`}
              data-testid="following-tab"
            >
              Following
            </button>
          </div>
          <NotificationBell />
        </div>
      </div>
      
      <div 
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full overflow-y-scroll hide-scrollbar video-feed-container pt-14"
        data-testid="video-feed"
      >
        {videos.map((video, index) => (
          <div 
            key={video.video_id} 
            className="relative h-screen w-full video-feed-item"
            data-testid={`video-item-${index}`}
          >
            <video
              ref={el => videoRefs.current[index] = el}
              src={`${BACKEND_URL}/api/videos/${video.video_id}/stream`}
              className="absolute inset-0 w-full h-full object-cover"
              loop
              playsInline
              muted={false}
            />
            
            <div className="absolute inset-0 video-overlay" />
            
            <div className="absolute bottom-20 left-0 right-0 px-4 pb-4 z-10">
              <div className="max-w-md mx-auto">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <img 
                        src={video.user_picture || 'https://via.placeholder.com/40'} 
                        alt={video.user_name}
                        className="w-10 h-10 rounded-full border-2 border-white/20"
                      />
                      <span className="font-syne font-bold text-white">{video.user_name}</span>
                    </div>
                    <p className="font-manrope text-white text-sm leading-relaxed">
                      {video.description}
                    </p>
                  </div>
                  
                  <div className="flex flex-col items-center gap-6">
                    <button
                      data-testid="like-btn"
                      onClick={() => handleLike(video.video_id, video.is_liked)}
                      className="flex flex-col items-center gap-1 transition-all active:scale-90"
                    >
                      <Heart 
                        size={32} 
                        weight={video.is_liked ? 'fill' : 'regular'}
                        className={video.is_liked ? 'text-[#FF0080]' : 'text-white'}
                      />
                      <span className="text-white text-xs font-manrope font-semibold">
                        {formatCount(video.likes_count)}
                      </span>
                    </button>
                    
                    <button
                      data-testid="comment-btn"
                      onClick={() => openComments(video.video_id)}
                      className="flex flex-col items-center gap-1 transition-all active:scale-90"
                    >
                      <ChatCircle size={32} className="text-white" />
                      <span className="text-white text-xs font-manrope font-semibold">
                        {formatCount(video.comments_count)}
                      </span>
                    </button>
                    
                    <button
                      data-testid="share-btn"
                      onClick={() => handleShare(video.video_id)}
                      className="flex flex-col items-center gap-1 transition-all active:scale-90"
                    >
                      <ShareNetwork size={32} className="text-white" />
                      <span className="text-white text-xs font-manrope font-semibold">
                        {formatCount(video.shares_count)}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showComments && currentVideo && (
        <div className="fixed inset-0 z-[9999] flex items-end" onClick={() => setShowComments(false)}>
          <div 
            className="w-full max-h-[70vh] glass rounded-t-3xl border-t border-white/10 p-6 animate-in slide-in-from-bottom relative z-[10000]"
            onClick={e => e.stopPropagation()}
            data-testid="comments-sheet"
          >
            <div className="w-12 h-1 bg-white/20 rounded-full mx-auto mb-4" />
            
            <h3 className="font-syne font-bold text-xl text-white mb-4">
              {currentVideo.comments_count} Comments
            </h3>
            
            <div className="space-y-4 mb-4 max-h-64 overflow-y-auto hide-scrollbar">
              {comments.map(comment => (
                <div key={comment.comment_id} className="flex gap-3">
                  <img 
                    src={comment.user_picture || 'https://via.placeholder.com/40'} 
                    alt={comment.user_name}
                    className="w-8 h-8 rounded-full"
                  />
                  <div className="flex-1">
                    <p className="font-manrope font-semibold text-white text-sm">
                      {comment.user_name}
                    </p>
                    <p className="font-manrope text-white/80 text-sm">{comment.text}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="flex gap-2">
              <input
                data-testid="comment-input"
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 bg-black/50 border border-white/10 rounded-full px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7F00FF]/50 focus:ring-1 focus:ring-[#7F00FF]/50"
              />
              <button
                data-testid="post-comment-btn"
                onClick={() => postComment(currentVideo.video_id)}
                disabled={!commentText.trim()}
                className="bg-[#7F00FF] hover:bg-[#7F00FF]/90 text-white font-syne font-bold px-6 py-3 rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
              >
                Post
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav active="feed" />
    </div>
  );
}