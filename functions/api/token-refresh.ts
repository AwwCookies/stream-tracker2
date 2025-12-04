import { Env, TokenData } from '../types';
import { getTokens, storeTokens } from '../utils';

// Refresh Twitch token
async function refreshTwitchToken(env: Env, userId: string, tokens: TokenData): Promise<TokenData | null> {
  try {
    const response = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: env.TWITCH_CLIENT_ID,
        client_secret: env.TWITCH_CLIENT_SECRET,
        refresh_token: tokens.refresh_token,
        grant_type: 'refresh_token',
      }),
    });

    if (!response.ok) {
      console.error('Twitch token refresh failed');
      return null;
    }

    const data = await response.json() as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };

    const newTokens: TokenData = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + data.expires_in * 1000,
    };

    await storeTokens(env, userId, 'twitch', newTokens);
    return newTokens;
  } catch (error) {
    console.error('Error refreshing Twitch token:', error);
    return null;
  }
}

// Refresh YouTube token
async function refreshYouTubeToken(env: Env, userId: string, tokens: TokenData): Promise<TokenData | null> {
  try {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: env.YOUTUBE_CLIENT_ID,
        client_secret: env.YOUTUBE_CLIENT_SECRET,
        refresh_token: tokens.refresh_token,
        grant_type: 'refresh_token',
      }),
    });

    if (!response.ok) {
      console.error('YouTube token refresh failed');
      return null;
    }

    const data = await response.json() as {
      access_token: string;
      expires_in: number;
    };

    const newTokens: TokenData = {
      access_token: data.access_token,
      refresh_token: tokens.refresh_token, // Google doesn't always return new refresh token
      expires_at: Date.now() + data.expires_in * 1000,
    };

    await storeTokens(env, userId, 'youtube', newTokens);
    return newTokens;
  } catch (error) {
    console.error('Error refreshing YouTube token:', error);
    return null;
  }
}

// Get valid Twitch token (refresh if needed)
async function getValidTwitchToken(env: Env, userId: string): Promise<string | null> {
  let tokens = await getTokens(env, userId, 'twitch');
  if (!tokens) return null;

  // Refresh if expired or about to expire (5 min buffer)
  if (tokens.expires_at < Date.now() + 5 * 60 * 1000) {
    tokens = await refreshTwitchToken(env, userId, tokens);
  }

  return tokens?.access_token || null;
}

// Get valid YouTube token (refresh if needed)
async function getValidYouTubeToken(env: Env, userId: string): Promise<string | null> {
  let tokens = await getTokens(env, userId, 'youtube');
  if (!tokens) return null;

  // Refresh if expired or about to expire (5 min buffer)
  if (tokens.expires_at < Date.now() + 5 * 60 * 1000) {
    tokens = await refreshYouTubeToken(env, userId, tokens);
  }

  return tokens?.access_token || null;
}

export {
  getValidTwitchToken,
  getValidYouTubeToken,
  refreshTwitchToken,
  refreshYouTubeToken,
};
