import React from 'react';
import { TwitchIcon, YouTubeIcon } from './Icons';
import { loginWithTwitch, loginWithYouTube } from '../api';

export const Landing: React.FC = () => {
  return (
    <div className="landing">
      <h1>Stream Tracker</h1>
      <p>
        Track your favorite live streams from Twitch and YouTube all in one place.
        Connect your accounts to see when your followed channels go live.
      </p>
      <div className="login-buttons">
        <button className="btn btn-twitch" onClick={loginWithTwitch}>
          <TwitchIcon />
          Login with Twitch
        </button>
        <button className="btn btn-youtube" onClick={loginWithYouTube}>
          <YouTubeIcon />
          Login with YouTube
        </button>
      </div>
    </div>
  );
};
