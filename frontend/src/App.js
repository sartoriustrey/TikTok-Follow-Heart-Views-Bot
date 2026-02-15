import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import Feed from './pages/Feed';
import Upload from './pages/Upload';
import UploadFile from './pages/UploadFile';
import RecordVideo from './pages/RecordVideo';
import Profile from './pages/Profile';
import EditProfile from './pages/EditProfile';
import FollowersList from './pages/FollowersList';
import FollowingList from './pages/FollowingList';
import Inbox from './pages/Inbox';
import Live from './pages/Live';
import WatchLive from './pages/WatchLive';
import ProtectedRoute from './components/ProtectedRoute';
import '@/App.css';

function AppRouter() {
  const location = useLocation();
  
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }
  
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/feed" element={<ProtectedRoute><Feed /></ProtectedRoute>} />
      <Route path="/upload" element={<ProtectedRoute><Upload /></ProtectedRoute>} />
      <Route path="/upload-file" element={<ProtectedRoute><UploadFile /></ProtectedRoute>} />
      <Route path="/record" element={<ProtectedRoute><RecordVideo /></ProtectedRoute>} />
      <Route path="/profile/:userId" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/profile/:userId/followers" element={<ProtectedRoute><FollowersList /></ProtectedRoute>} />
      <Route path="/profile/:userId/following" element={<ProtectedRoute><FollowingList /></ProtectedRoute>} />
      <Route path="/edit-profile" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
      <Route path="/inbox" element={<ProtectedRoute><Inbox /></ProtectedRoute>} />
      <Route path="/live" element={<ProtectedRoute><Live /></ProtectedRoute>} />
      <Route path="/live/:streamId" element={<ProtectedRoute><WatchLive /></ProtectedRoute>} />
      <Route path="/" element={<Navigate to="/feed" replace />} />
    </Routes>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <div className="App">
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
      <Toaster position="top-center" theme="dark" />
    </div>
  );
}

export default App;