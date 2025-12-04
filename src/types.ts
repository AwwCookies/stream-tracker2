export interface UnifiedStream {
  id: string;
  platform: 'twitch' | 'youtube';
  title: string;
  streamerName: string;
  thumbnailUrl: string;
  viewerCount: number;
  streamUrl: string;
  startedAt: string;
}

export interface UserConnectionStatus {
  twitch: {
    connected: boolean;
    username?: string;
  };
  youtube: {
    connected: boolean;
    email?: string;
  };
}

export interface UserInfo {
  authenticated: boolean;
  userId?: string;
  connections: UserConnectionStatus;
}

export interface StreamsResponse {
  streams: UnifiedStream[];
  platforms: {
    twitch: boolean;
    youtube: boolean;
  };
}
