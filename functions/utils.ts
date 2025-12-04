import { Env, TokenData, SessionData, OAuthState } from './types';

// Generate a random string for state/session tokens
export function generateRandomString(length: number = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => chars[byte % chars.length]).join('');
}

// Create a secure session cookie
export function createSessionCookie(
  sessionId: string,
  env: Env,
  maxAge: number = 30 * 24 * 60 * 60 // 30 days
): string {
  const domain = env.COOKIE_DOMAIN ? `; Domain=${env.COOKIE_DOMAIN}` : '';
  return `session=${sessionId}; HttpOnly; Secure; SameSite=Lax; Path=/${domain}; Max-Age=${maxAge}`;
}

// Parse cookies from request
export function parseCookies(request: Request): Record<string, string> {
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return {};

  return cookieHeader.split(';').reduce((cookies, cookie) => {
    const [name, ...valueParts] = cookie.trim().split('=');
    cookies[name] = valueParts.join('=');
    return cookies;
  }, {} as Record<string, string>);
}

// Get session from request
export async function getSession(
  request: Request,
  env: Env
): Promise<SessionData | null> {
  const cookies = parseCookies(request);
  const sessionId = cookies['session'];

  if (!sessionId) return null;

  const sessionData = await env.STREAM_TRACKER_KV.get(`session:${sessionId}`, 'json');
  return sessionData as SessionData | null;
}

// Get or create user ID from session
export async function getOrCreateUserId(
  request: Request,
  env: Env
): Promise<{ userId: string; sessionId: string; isNew: boolean }> {
  const cookies = parseCookies(request);
  let sessionId = cookies['session'];
  let isNew = false;

  if (sessionId) {
    const session = await env.STREAM_TRACKER_KV.get(`session:${sessionId}`, 'json') as SessionData | null;
    if (session) {
      return { userId: session.userId, sessionId, isNew };
    }
  }

  // Create new session
  sessionId = generateRandomString(32);
  const userId = generateRandomString(16);
  isNew = true;

  const sessionData: SessionData = {
    userId,
    created_at: Date.now(),
  };

  await env.STREAM_TRACKER_KV.put(`session:${sessionId}`, JSON.stringify(sessionData), {
    expirationTtl: 30 * 24 * 60 * 60, // 30 days
  });

  return { userId, sessionId, isNew };
}

// Store OAuth state
export async function storeOAuthState(
  env: Env,
  state: string,
  data: OAuthState
): Promise<void> {
  await env.STREAM_TRACKER_KV.put(`oauth_state:${state}`, JSON.stringify(data), {
    expirationTtl: 10 * 60, // 10 minutes
  });
}

// Validate and retrieve OAuth state
export async function validateOAuthState(
  env: Env,
  state: string
): Promise<OAuthState | null> {
  const data = await env.STREAM_TRACKER_KV.get(`oauth_state:${state}`, 'json');
  if (data) {
    await env.STREAM_TRACKER_KV.delete(`oauth_state:${state}`);
  }
  return data as OAuthState | null;
}

// Store tokens for a user
export async function storeTokens(
  env: Env,
  userId: string,
  provider: 'twitch' | 'youtube',
  tokens: TokenData
): Promise<void> {
  await env.STREAM_TRACKER_KV.put(
    `user:${userId}:${provider}`,
    JSON.stringify(tokens)
  );
}

// Get tokens for a user
export async function getTokens(
  env: Env,
  userId: string,
  provider: 'twitch' | 'youtube'
): Promise<TokenData | null> {
  const data = await env.STREAM_TRACKER_KV.get(`user:${userId}:${provider}`, 'json');
  return data as TokenData | null;
}

// Delete tokens for a user
export async function deleteTokens(
  env: Env,
  userId: string,
  provider: 'twitch' | 'youtube'
): Promise<void> {
  await env.STREAM_TRACKER_KV.delete(`user:${userId}:${provider}`);
}

// Create JSON response with CORS headers
export function jsonResponse(
  data: unknown,
  status: number = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });
}

// Create redirect response
export function redirectResponse(url: string, cookie?: string): Response {
  const headers: Record<string, string> = {
    Location: url,
  };
  if (cookie) {
    headers['Set-Cookie'] = cookie;
  }
  return new Response(null, {
    status: 302,
    headers,
  });
}

// Create error response
export function errorResponse(message: string, status: number = 400): Response {
  return jsonResponse({ error: message }, status);
}
