import { Env, UnifiedStream } from '../../types';
import { getSession, jsonResponse, errorResponse } from '../../utils';
import { getValidTwitchToken, getValidYouTubeToken } from '../token-refresh';

interface PagesContext {
  request: Request;
  env: Env;
}

interface TwitchStream {
  id: string;
  user_id: string;
  user_login: string;
  user_name: string;
  game_name: string;
  title: string;
  viewer_count: number;
  started_at: string;
  thumbnail_url: string;
}

interface TwitchUser {
  id: string;
  login: string;
  display_name: string;
}

interface YouTubeSubscription {
  snippet: {
    resourceId: {
      channelId: string;
    };
    title: string;
  };
}

interface YouTubeSearchResult {
  id: {
    videoId: string;
  };
  snippet: {
    channelId: string;
    channelTitle: string;
    title: string;
    thumbnails: {
      medium?: { url: string };
      default?: { url: string };
    };
    liveBroadcastContent: string;
    publishedAt: string;
  };
}

interface YouTubeVideoDetails {
  id: string;
  liveStreamingDetails?: {
    concurrentViewers?: string;
    actualStartTime?: string;
  };
  snippet: {
    channelTitle: string;
    title: string;
    thumbnails: {
      medium?: { url: string };
      default?: { url: string };
    };
  };
}

// Fetch live streams from Twitch
async function fetchTwitchStreams(env: Env, accessToken: string): Promise<UnifiedStream[]> {
  try {
    // First, get the user's ID
    const userResponse = await fetch('https://api.twitch.tv/helix/users', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Client-Id': env.TWITCH_CLIENT_ID,
      },
    });

    if (!userResponse.ok) {
      console.error('Failed to get Twitch user');
      return [];
    }

    const userData = await userResponse.json() as { data: TwitchUser[] };
    const userId = userData.data[0]?.id;
    if (!userId) return [];

    // Get followed channels
    const followsResponse = await fetch(
      `https://api.twitch.tv/helix/channels/followed?user_id=${userId}&first=100`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Client-Id': env.TWITCH_CLIENT_ID,
        },
      }
    );

    if (!followsResponse.ok) {
      console.error('Failed to get Twitch follows');
      return [];
    }

    const followsData = await followsResponse.json() as { 
      data: Array<{ broadcaster_id: string }> 
    };
    
    if (!followsData.data || followsData.data.length === 0) {
      return [];
    }

    // Get live streams for followed channels
    const broadcasterIds = followsData.data.map(f => f.broadcaster_id);
    const userIdParams = broadcasterIds.map(id => `user_id=${id}`).join('&');
    
    const streamsResponse = await fetch(
      `https://api.twitch.tv/helix/streams?${userIdParams}&first=100`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Client-Id': env.TWITCH_CLIENT_ID,
        },
      }
    );

    if (!streamsResponse.ok) {
      console.error('Failed to get Twitch streams');
      return [];
    }

    const streamsData = await streamsResponse.json() as { data: TwitchStream[] };

    return streamsData.data.map((stream): UnifiedStream => ({
      id: `twitch_${stream.id}`,
      platform: 'twitch',
      title: stream.title,
      streamerName: stream.user_name,
      thumbnailUrl: stream.thumbnail_url
        .replace('{width}', '320')
        .replace('{height}', '180'),
      viewerCount: stream.viewer_count,
      streamUrl: `https://twitch.tv/${stream.user_login}`,
      startedAt: stream.started_at,
    }));
  } catch (error) {
    console.error('Error fetching Twitch streams:', error);
    return [];
  }
}

// Fetch live streams from YouTube
async function fetchYouTubeStreams(accessToken: string): Promise<UnifiedStream[]> {
  try {
    // Get user's subscriptions
    const subsResponse = await fetch(
      'https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&maxResults=50',
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!subsResponse.ok) {
      console.error('Failed to get YouTube subscriptions');
      return [];
    }

    const subsData = await subsResponse.json() as { items: YouTubeSubscription[] };
    
    if (!subsData.items || subsData.items.length === 0) {
      return [];
    }

    // Search for live streams from subscribed channels
    const channelIds = subsData.items.map(s => s.snippet.resourceId.channelId);
    const streams: UnifiedStream[] = [];

    // Check each channel for live streams (batch in groups of 5 to avoid rate limits)
    for (let i = 0; i < channelIds.length; i += 5) {
      const batch = channelIds.slice(i, i + 5);
      
      const searchPromises = batch.map(async (channelId) => {
        try {
          const searchResponse = await fetch(
            `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&eventType=live&type=video&maxResults=5`,
            {
              headers: {
                'Authorization': `Bearer ${accessToken}`,
              },
            }
          );

          if (!searchResponse.ok) return [];

          const searchData = await searchResponse.json() as { items: YouTubeSearchResult[] };
          return searchData.items || [];
        } catch {
          return [];
        }
      });

      const batchResults = await Promise.all(searchPromises);
      const liveVideos = batchResults.flat();

      // Get video details for viewer counts
      if (liveVideos.length > 0) {
        const videoIds = liveVideos.map(v => v.id.videoId).join(',');
        const detailsResponse = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails,snippet&id=${videoIds}`,
          {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
            },
          }
        );

        if (detailsResponse.ok) {
          const detailsData = await detailsResponse.json() as { items: YouTubeVideoDetails[] };
          
          for (const video of detailsData.items) {
            streams.push({
              id: `youtube_${video.id}`,
              platform: 'youtube',
              title: video.snippet.title,
              streamerName: video.snippet.channelTitle,
              thumbnailUrl: video.snippet.thumbnails.medium?.url || video.snippet.thumbnails.default?.url || '',
              viewerCount: parseInt(video.liveStreamingDetails?.concurrentViewers || '0', 10),
              streamUrl: `https://www.youtube.com/watch?v=${video.id}`,
              startedAt: video.liveStreamingDetails?.actualStartTime || new Date().toISOString(),
            });
          }
        }
      }
    }

    return streams;
  } catch (error) {
    console.error('Error fetching YouTube streams:', error);
    return [];
  }
}

export const onRequestGet: PagesFunction<Env> = async (context: PagesContext) => {
  const { request, env } = context;

  try {
    const session = await getSession(request, env);
    if (!session) {
      return errorResponse('Unauthorized', 401);
    }

    const { userId } = session;

    // Fetch streams from both platforms in parallel
    const [twitchToken, youtubeToken] = await Promise.all([
      getValidTwitchToken(env, userId),
      getValidYouTubeToken(env, userId),
    ]);

    const streamPromises: Promise<UnifiedStream[]>[] = [];

    if (twitchToken) {
      streamPromises.push(fetchTwitchStreams(env, twitchToken));
    }

    if (youtubeToken) {
      streamPromises.push(fetchYouTubeStreams(youtubeToken));
    }

    const streamResults = await Promise.all(streamPromises);
    const allStreams = streamResults.flat();

    // Sort by viewer count descending
    allStreams.sort((a, b) => b.viewerCount - a.viewerCount);

    return jsonResponse({
      streams: allStreams,
      platforms: {
        twitch: !!twitchToken,
        youtube: !!youtubeToken,
      },
    });
  } catch (error) {
    console.error('Error fetching streams:', error);
    return errorResponse('Failed to fetch streams', 500);
  }
};
