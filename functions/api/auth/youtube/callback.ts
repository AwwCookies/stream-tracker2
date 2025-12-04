import { Env, TokenData } from '../../../types';
import {
  validateOAuthState,
  storeTokens,
  redirectResponse,
} from '../../../utils';

interface PagesContext {
  request: Request;
  env: Env;
}

export const onRequestGet: PagesFunction<Env> = async (context: PagesContext) => {
  const { request, env } = context;

  try {
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const error = url.searchParams.get('error');

    // Handle OAuth errors
    if (error) {
      console.error('YouTube OAuth error:', error);
      return redirectResponse(`${env.SITE_URL}?error=oauth_denied`);
    }

    if (!code || !state) {
      return redirectResponse(`${env.SITE_URL}?error=invalid_callback`);
    }

    // Validate state token
    const stateData = await validateOAuthState(env, state);
    if (!stateData || stateData.provider !== 'youtube') {
      return redirectResponse(`${env.SITE_URL}?error=invalid_state`);
    }

    // Exchange code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: env.YOUTUBE_CLIENT_ID,
        client_secret: env.YOUTUBE_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: `${env.SITE_URL}/api/auth/youtube/callback`,
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('YouTube token exchange failed:', errorText);
      return redirectResponse(`${env.SITE_URL}?error=token_exchange_failed`);
    }

    const tokenData = await tokenResponse.json() as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };

    // Store tokens
    const tokens: TokenData = {
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_at: Date.now() + tokenData.expires_in * 1000,
    };

    if (stateData.userId) {
      await storeTokens(env, stateData.userId, 'youtube', tokens);
    }

    return redirectResponse(`${env.SITE_URL}/dashboard?connected=youtube`);
  } catch (error) {
    console.error('YouTube callback error:', error);
    return redirectResponse(`${env.SITE_URL}?error=callback_failed`);
  }
};
