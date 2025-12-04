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
      provider: 'twitch',
      userId,
      timestamp: Date.now(),
    };

    await storeOAuthState(env, state, stateData);

    // Build Twitch OAuth URL
    const params = new URLSearchParams({
      client_id: env.TWITCH_CLIENT_ID,
      redirect_uri: `${env.SITE_URL}/api/auth/twitch/callback`,
      response_type: 'code',
      scope: 'user:read:follows',
      state,
    });

    const authUrl = `https://id.twitch.tv/oauth2/authorize?${params.toString()}`;

    // If new session, set cookie
    const cookie = isNew ? createSessionCookie(sessionId, env) : undefined;
    return redirectResponse(authUrl, cookie);
  } catch (error) {
    console.error('Twitch login error:', error);
    return redirectResponse(`${env.SITE_URL}?error=login_failed`);
  }
};
