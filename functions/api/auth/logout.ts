import { Env } from '../../types';
import {
  getSession,
  parseCookies,
  jsonResponse,
  errorResponse,
} from '../../utils';

interface PagesContext {
  request: Request;
  env: Env;
}

export const onRequestPost: PagesFunction<Env> = async (context: PagesContext) => {
  const { request, env } = context;

  try {
    const cookies = parseCookies(request);
    const sessionId = cookies['session'];

    if (sessionId) {
      // Get session to find userId
      const session = await getSession(request, env);
      
      if (session) {
        // Delete all user tokens
        await Promise.all([
          env.STREAM_TRACKER_KV.delete(`user:${session.userId}:twitch`),
          env.STREAM_TRACKER_KV.delete(`user:${session.userId}:youtube`),
          env.STREAM_TRACKER_KV.delete(`session:${sessionId}`),
        ]);
      }
    }

    // Clear session cookie
    return jsonResponse({ success: true }, 200, {
      'Set-Cookie': 'session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0',
    });
  } catch (error) {
    console.error('Logout error:', error);
    return errorResponse('Logout failed', 500);
  }
};
