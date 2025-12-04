/// <reference types="@cloudflare/workers-types" />

export interface Env {
  STREAM_TRACKER_KV: KVNamespace;
  TWITCH_CLIENT_ID: string;
  TWITCH_CLIENT_SECRET: string;
  YOUTUBE_CLIENT_ID: string;
  YOUTUBE_CLIENT_SECRET: string;
  SESSION_SECRET: string;
  SITE_URL: string;
  COOKIE_DOMAIN?: string;
}

export interface OAuthState {
  provider: 'twitch' | 'youtube';
  userId?: string;
  timestamp: number;
}

export interface TokenData {
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

export interface SessionData {
  userId: string;
  created_at: number;
}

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
