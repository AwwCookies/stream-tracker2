import React, { useState, useEffect, useCallback } from 'react';
import { UnifiedStream, UserInfo, StreamsResponse } from '../types';
import { getLiveStreams } from '../api';
import { StreamCard } from './StreamCard';
import { TwitchIcon, YouTubeIcon, StreamIcon, RefreshIcon } from './Icons';

interface DashboardProps {
  userInfo: UserInfo;
}

type PlatformFilter = 'all' | 'twitch' | 'youtube';

export const Dashboard: React.FC<DashboardProps> = ({ userInfo }) => {
  const [streams, setStreams] = useState<UnifiedStream[]>([]);
  const [platforms, setPlatforms] = useState({ twitch: false, youtube: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<PlatformFilter>('all');
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchStreams = useCallback(async () => {
    try {
      setError(null);
      const data: StreamsResponse = await getLiveStreams();
      setStreams(data.streams);
      setPlatforms(data.platforms);
      setLastRefresh(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch streams');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStreams();
    
    // Auto-refresh every 60 seconds
    const interval = setInterval(fetchStreams, 60000);
    return () => clearInterval(interval);
  }, [fetchStreams]);

  const filteredStreams = streams.filter((stream) => {
    if (filter === 'all') return true;
    return stream.platform === filter;
  });

  const twitchConnected = userInfo.connections.twitch.connected;
  const youtubeConnected = userInfo.connections.youtube.connected;

  const formatLastRefresh = () => {
    const seconds = Math.floor((Date.now() - lastRefresh.getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ago`;
  };

  if (loading) {
    return (
      <div className="container dashboard">
        <div className="loading">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="container dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Live Streams</h1>
          <div className="refresh-indicator">
            <RefreshIcon />
            <span>Updated {formatLastRefresh()}</span>
          </div>
        </div>
        
        <div className="filters">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button
            className={`filter-btn twitch ${filter === 'twitch' ? 'active' : ''}`}
            onClick={() => setFilter('twitch')}
            disabled={!platforms.twitch}
          >
            <TwitchIcon />
            Twitch
          </button>
          <button
            className={`filter-btn youtube ${filter === 'youtube' ? 'active' : ''}`}
            onClick={() => setFilter('youtube')}
            disabled={!platforms.youtube}
          >
            <YouTubeIcon />
            YouTube
          </button>
        </div>
      </div>

      <div className="connections">
        <div className={`connection-badge ${twitchConnected ? 'connected' : 'disconnected'}`}>
          <span className="status-dot" />
          <TwitchIcon />
          <span>
            {twitchConnected 
              ? userInfo.connections.twitch.username || 'Twitch Connected'
              : 'Twitch Not Connected'
            }
          </span>
        </div>
        <div className={`connection-badge ${youtubeConnected ? 'connected' : 'disconnected'}`}>
          <span className="status-dot" />
          <YouTubeIcon />
          <span>
            {youtubeConnected 
              ? userInfo.connections.youtube.email || 'YouTube Connected'
              : 'YouTube Not Connected'
            }
          </span>
        </div>
      </div>

      {error && (
        <div className="error">
          <p>{error}</p>
          <button className="btn btn-primary" onClick={fetchStreams}>
            Try Again
          </button>
        </div>
      )}

      {!error && filteredStreams.length === 0 && (
        <div className="empty-state">
          <StreamIcon />
          <h3>No Live Streams</h3>
          <p>
            {!twitchConnected && !youtubeConnected
              ? 'Connect your Twitch or YouTube account to see live streams.'
              : 'None of your followed channels are currently live.'}
          </p>
        </div>
      )}

      {filteredStreams.length > 0 && (
        <div className="stream-grid">
          {filteredStreams.map((stream) => (
            <StreamCard key={stream.id} stream={stream} />
          ))}
        </div>
      )}
    </div>
  );
};
