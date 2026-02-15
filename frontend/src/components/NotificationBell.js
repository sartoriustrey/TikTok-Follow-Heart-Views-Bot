import React, { useState, useEffect, useRef } from 'react';
import { Bell, X } from '@phosphor-icons/react';
import { formatDistanceToNow } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function NotificationBell() {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/notifications/unread-count`, {
        credentials: 'include'
      });
      if (!response.ok) return;
      const data = await response.json();
      setUnreadCount(data.count);
    } catch (error) {
      console.error('Failed to fetch unread count');
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/notifications`, {
        credentials: 'include'
      });
      if (!response.ok) return;
      const data = await response.json();
      setNotifications(data);
    } catch (error) {
      console.error('Failed to fetch notifications');
    }
  };

  const handleBellClick = () => {
    if (!showNotifications) {
      fetchNotifications();
    }
    setShowNotifications(!showNotifications);
  };

  const markAsRead = async (notificationId) => {
    try {
      await fetch(`${BACKEND_URL}/api/notifications/${notificationId}/read`, {
        method: 'POST',
        credentials: 'include'
      });
      setNotifications(prev =>
        prev.map(n => n.notification_id === notificationId ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark as read');
    }
  };

  const markAllRead = async () => {
    try {
      await fetch(`${BACKEND_URL}/api/notifications/mark-all-read`, {
        method: 'POST',
        credentials: 'include'
      });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read');
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleBellClick}
        data-testid="notification-bell"
        className="relative p-2 hover:bg-white/5 rounded-full transition-colors"
      >
        <Bell size={24} className="text-white" weight={unreadCount > 0 ? 'fill' : 'regular'} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {showNotifications && (
        <div
          className="absolute right-0 top-12 w-96 max-h-[500px] glass rounded-2xl border border-white/10 shadow-xl overflow-hidden z-[10000]"
          data-testid="notifications-dropdown"
        >
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <h3 className="font-syne font-bold text-lg text-white">Notifications</h3>
            {notifications.some(n => !n.is_read) && (
              <button
                onClick={markAllRead}
                className="text-[#7F00FF] text-sm font-manrope font-semibold hover:text-[#7F00FF]/80 transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="overflow-y-auto max-h-[400px] hide-scrollbar">
            {notifications.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-white/60 font-manrope">No notifications yet</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.notification_id}
                  onClick={() => !notif.is_read && markAsRead(notif.notification_id)}
                  className={`p-4 border-b border-white/5 cursor-pointer transition-colors ${
                    notif.is_read ? 'bg-transparent' : 'bg-[#7F00FF]/10 hover:bg-[#7F00FF]/15'
                  }`}
                  data-testid={`notification-${notif.notification_id}`}
                >
                  <div className="flex gap-3">
                    {notif.from_user_picture ? (
                      <img
                        src={notif.from_user_picture}
                        alt={notif.from_user_name}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#7F00FF] to-[#CCFF00] flex items-center justify-center">
                        <span className="font-syne font-bold text-white text-sm">
                          {notif.from_user_name?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="font-manrope text-white text-sm leading-relaxed">
                        {notif.message}
                      </p>
                      <p className="font-manrope text-white/40 text-xs mt-1">
                        {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    {!notif.is_read && (
                      <div className="w-2 h-2 bg-[#7F00FF] rounded-full mt-2" />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
