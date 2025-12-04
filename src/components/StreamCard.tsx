import React from 'react';
import { UnifiedStream } from '../types';
import { TwitchIcon, YouTubeIcon } from './Icons';

interface StreamCardProps {
  stream: UnifiedStream;
}

export const StreamCard: React.FC<StreamCardProps> = ({ stream }) => {
  const formatViewerCount = (count: number): string => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };

  const PlatformIcon = stream.platform === 'twitch' ? TwitchIcon : YouTubeIcon;

  return (
    <a
      href={stream.streamUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="stream-card"
    >
      <div className="stream-thumbnail">
        <img
          src={stream.thumbnailUrl}
          alt={`${stream.streamerName}'s stream`}
          loading="lazy"
        />
        <span className={`stream-platform ${stream.platform}`}>
          <PlatformIcon />
        </span>
        <span className="stream-viewers">
          <span className="live-dot" />
          {formatViewerCount(stream.viewerCount)} viewers
        </span>
      </div>
      <div className="stream-info">
        <h3 className="stream-title">{stream.title}</h3>
        <p className="stream-streamer">{stream.streamerName}</p>
      </div>
    </a>
  );
};
