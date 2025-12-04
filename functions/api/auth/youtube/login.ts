import { Env, OAuthState } from '../../../types';
import {
  generateRandomString,
  getOrCreateUserId,
  storeOAuthState,
  createSessionCookie,
  redirectResponse,
} from '../../../utils';

interface PagesContext {
  request: Request;
  env: Env;
}

export const onRequestGet: PagesFunction<Env> = async (context: PagesContext) => {
  const { request, env } = context;

  try {
    const { userId, sessionId, isNew } = await getOrCreateUserId(request, env);

    // Generate CSRF state token
    const state = generateRandomString(32);
    const stateData: OAuthState = {
      provider: 'youtube',
      userId,
      timestamp: Date.now(),
    };

    await storeOAuthState(env, state, stateData);

    // Build Google OAuth URL
    const params = new URLSearchParams({
      client_id: env.YOUTUBE_CLIENT_ID,
      redirect_uri: `${env.SITE_URL}/api/auth/youtube/callback`,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/youtube.readonly',
      access_type: 'offline',
      prompt: 'consent',
      state,
    });

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

    // If new session, set cookie
    const cookie = isNew ? createSessionCookie(sessionId, env) : undefined;
    return redirectResponse(authUrl, cookie);
  } catch (error) {
    console.error('YouTube login error:', error);
    return redirectResponse(`${env.SITE_URL}?error=login_failed`);
  }
};
