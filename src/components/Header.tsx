import React from 'react';
import { LogoIcon } from './Icons';
import { UserInfo } from '../types';
import { logout, loginWithTwitch, loginWithYouTube } from '../api';

interface HeaderProps {
  userInfo: UserInfo | null;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ userInfo, onLogout }) => {
  const handleLogout = async () => {
    try {
      await logout();
      onLogout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isAuthenticated = userInfo?.authenticated;
  const hasTwitch = userInfo?.connections.twitch.connected;
  const hasYouTube = userInfo?.connections.youtube.connected;

  return (
    <header className="header">
      <div className="container header-content">
        <a href="/" className="logo">
          <LogoIcon />
          <span>Stream Tracker</span>
        </a>
        
        {isAuthenticated && (
          <div className="nav-buttons">
            {!hasTwitch && (
              <button className="btn btn-twitch" onClick={loginWithTwitch}>
                Connect Twitch
              </button>
            )}
            {!hasYouTube && (
              <button className="btn btn-youtube" onClick={loginWithYouTube}>
                Connect YouTube
              </button>
            )}
            <button className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
