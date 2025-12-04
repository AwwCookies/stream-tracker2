import { Env, UserConnectionStatus } from '../../types';
import { getSession, getTokens, jsonResponse, errorResponse } from '../../utils';

interface PagesContext {
  request: Request;
  env: Env;
}

export const onRequestGet: PagesFunction<Env> = async (context: PagesContext) => {
  const { request, env } = context;

  try {
    const session = await getSession(request, env);
    if (!session) {
      return jsonResponse({
        authenticated: false,
        connections: {
          twitch: { connected: false },
          youtube: { connected: false },
        },
      });
    }

    const { userId } = session;

    // Check if tokens exist for each platform
    const [twitchTokens, youtubeTokens] = await Promise.all([
      getTokens(env, userId, 'twitch'),
      getTokens(env, userId, 'youtube'),
    ]);

    const status: UserConnectionStatus = {
      twitch: { connected: false },
      youtube: { connected: false },
    };

    // Get Twitch username if connected
    if (twitchTokens) {
      try {
        const response = await fetch('https://api.twitch.tv/helix/users', {
          headers: {
            'Authorization': `Bearer ${twitchTokens.access_token}`,
            'Client-Id': env.TWITCH_CLIENT_ID,
          },
        });

        if (response.ok) {
          const data = await response.json() as { data: Array<{ display_name: string }> };
          status.twitch = {
            connected: true,
            username: data.data[0]?.display_name,
          };
        } else {
          status.twitch = { connected: true };
        }
      } catch {
        status.twitch = { connected: true };
      }
    }

    // Get YouTube email if connected
    if (youtubeTokens) {
      try {
        const response = await fetch(
          'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
          {
            headers: {
              'Authorization': `Bearer ${youtubeTokens.access_token}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json() as { 
            items: Array<{ snippet: { title: string } }> 
          };
          status.youtube = {
            connected: true,
            email: data.items[0]?.snippet.title,
          };
        } else {
          status.youtube = { connected: true };
        }
      } catch {
        status.youtube = { connected: true };
      }
    }

    return jsonResponse({
      authenticated: true,
      userId,
      connections: status,
    });
  } catch (error) {
    console.error('Error getting user info:', error);
    return errorResponse('Failed to get user info', 500);
  }
};
