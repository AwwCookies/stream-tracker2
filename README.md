# Stream Tracker

A full-stack streaming aggregator web application that displays live streams from both Twitch and YouTube. Built with React, TypeScript, and Cloudflare Pages/Workers.

![Stream Tracker](https://via.placeholder.com/800x400?text=Stream+Tracker+Preview)

## Features

- 🔐 **OAuth 2.0 Authentication** - Secure login with Twitch and YouTube
- 📺 **Live Stream Aggregation** - View all your followed live streams in one place
- 🎨 **Modern UI** - Responsive, dark-mode design
- 🔄 **Auto-refresh** - Streams update every 60 seconds
- 🏷️ **Platform Filtering** - Filter streams by Twitch or YouTube
- 🔒 **Secure** - HTTP-only cookies, CSRF protection, no token exposure

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Backend**: Cloudflare Workers (Pages Functions)
- **Storage**: Cloudflare KV
- **Deployment**: Cloudflare Pages

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/)
- [Cloudflare Account](https://dash.cloudflare.com/sign-up)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/stream-tracker.git
cd stream-tracker
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Cloudflare KV Namespace

Create a KV namespace for storing tokens and sessions:

```bash
# Login to Cloudflare
npx wrangler login

# Create KV namespace for production
npx wrangler kv namespace create "STREAM_TRACKER_KV"

# Create KV namespace for preview/development
npx wrangler kv namespace create "STREAM_TRACKER_KV" --preview
```

Update `wrangler.toml` with the returned namespace IDs:

```toml
[[kv_namespaces]]
binding = "STREAM_TRACKER_KV"
id = "your-production-namespace-id"
preview_id = "your-preview-namespace-id"
```

### 4. Get OAuth Credentials

#### Twitch

1. Go to [Twitch Developer Console](https://dev.twitch.tv/console/apps)
2. Click "Register Your Application"
3. Fill in:
   - **Name**: Stream Tracker (or your app name)
   - **OAuth Redirect URLs**: 
     - `http://localhost:8788/api/auth/twitch/callback` (development)
     - `https://your-project.pages.dev/api/auth/twitch/callback` (production)
   - **Category**: Website Integration
4. Click "Create" and then "Manage"
5. Copy the **Client ID**
6. Click "New Secret" and copy the **Client Secret**

#### YouTube (Google)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **YouTube Data API v3**:
   - Go to "APIs & Services" > "Library"
   - Search for "YouTube Data API v3"
   - Click "Enable"
4. Configure OAuth consent screen:
   - Go to "APIs & Services" > "OAuth consent screen"
   - Select "External" and click "Create"
   - Fill in required fields (App name, User support email, Developer email)
   - Add scopes: `https://www.googleapis.com/auth/youtube.readonly`
   - Add test users (your email) for development
5. Create OAuth credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Select "Web application"
   - Add Authorized redirect URIs:
     - `http://localhost:8788/api/auth/youtube/callback` (development)
     - `https://your-project.pages.dev/api/auth/youtube/callback` (production)
   - Click "Create"
   - Copy the **Client ID** and **Client Secret**

### 5. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

For **local development**, create a `.dev.vars` file (Wrangler reads this):

```env
TWITCH_CLIENT_ID=your_twitch_client_id
TWITCH_CLIENT_SECRET=your_twitch_client_secret
YOUTUBE_CLIENT_ID=your_youtube_client_id
YOUTUBE_CLIENT_SECRET=your_youtube_client_secret
SESSION_SECRET=your_random_session_secret_at_least_32_chars
SITE_URL=http://localhost:8788
```

Generate a secure session secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 6. Run Development Server

```bash
# Build the frontend and run with Wrangler
npm run build
npm run dev:worker
```

Or for frontend-only development with hot reload:

```bash
npm run dev
```

The app will be available at `http://localhost:8788` (full stack) or `http://localhost:5173` (frontend only).

## Deployment

### Deploy to Cloudflare Pages

1. **Set Production Secrets**

   Using Wrangler CLI:
   ```bash
   npx wrangler pages secret put TWITCH_CLIENT_ID
   npx wrangler pages secret put TWITCH_CLIENT_SECRET
   npx wrangler pages secret put YOUTUBE_CLIENT_ID
   npx wrangler pages secret put YOUTUBE_CLIENT_SECRET
   npx wrangler pages secret put SESSION_SECRET
   npx wrangler pages secret put SITE_URL
   ```

   Or via the [Cloudflare Dashboard](https://dash.cloudflare.com/):
   - Go to Workers & Pages > your project > Settings > Environment Variables
   - Add each secret as an encrypted variable

2. **Deploy**

   ```bash
   npm run deploy
   ```

   Or connect your GitHub repository for automatic deployments:
   - Go to Cloudflare Dashboard > Workers & Pages > Create application
   - Select "Pages" and connect your GitHub repo
   - Set build configuration:
     - Build command: `npm run build`
     - Build output directory: `dist`

### Update OAuth Redirect URLs

Don't forget to add your production URL to the OAuth redirect URLs:
- Twitch: `https://your-project.pages.dev/api/auth/twitch/callback`
- Google: `https://your-project.pages.dev/api/auth/youtube/callback`

## Project Structure

```
stream-tracker/
├── functions/               # Cloudflare Pages Functions (Workers)
│   ├── api/
│   │   ├── auth/
│   │   │   ├── twitch/
│   │   │   │   ├── login.ts     # Twitch OAuth initiation
│   │   │   │   └── callback.ts  # Twitch OAuth callback
│   │   │   ├── youtube/
│   │   │   │   ├── login.ts     # YouTube OAuth initiation
│   │   │   │   └── callback.ts  # YouTube OAuth callback
│   │   │   └── logout.ts        # Logout endpoint
│   │   ├── streams/
│   │   │   └── live.ts          # Fetch live streams
│   │   ├── user/
│   │   │   └── me.ts            # Get user connection status
│   │   └── token-refresh.ts     # Token refresh utilities
│   ├── types.ts                 # Shared TypeScript types
│   └── utils.ts                 # Shared utilities
├── src/                     # React Frontend
│   ├── components/
│   │   ├── Dashboard.tsx
│   │   ├── Header.tsx
│   │   ├── Icons.tsx
│   │   ├── Landing.tsx
│   │   └── StreamCard.tsx
│   ├── api.ts               # API client functions
│   ├── types.ts             # Frontend types
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── public/
│   └── favicon.svg
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── wrangler.toml
├── .env.example
└── README.md
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/twitch/login` | GET | Initiate Twitch OAuth flow |
| `/api/auth/twitch/callback` | GET | Handle Twitch OAuth callback |
| `/api/auth/youtube/login` | GET | Initiate YouTube OAuth flow |
| `/api/auth/youtube/callback` | GET | Handle YouTube OAuth callback |
| `/api/auth/logout` | POST | Clear session and tokens |
| `/api/streams/live` | GET | Fetch live streams from connected platforms |
| `/api/user/me` | GET | Get current user's connection status |

## Data Storage (Cloudflare KV)

| Key Pattern | Description | TTL |
|-------------|-------------|-----|
| `oauth_state:{stateId}` | CSRF state token | 10 minutes |
| `user:{userId}:twitch` | Twitch tokens | None |
| `user:{userId}:youtube` | YouTube tokens | None |
| `session:{sessionId}` | User session | 30 days |

## Troubleshooting

### "Invalid state" error during OAuth
- The CSRF state token may have expired (10 minute TTL)
- Try logging in again

### "Token exchange failed" error
- Verify your OAuth client credentials are correct
- Check that redirect URLs match exactly (including trailing slashes)

### No streams showing
- Make sure you follow some channels on Twitch/YouTube
- For YouTube, only subscribed channels that are currently live will appear
- Check browser console for API errors

### Local development issues
- Ensure `.dev.vars` file exists with correct values
- Make sure KV namespace is properly bound in `wrangler.toml`
- Try running `npm run build` before `npm run dev:worker`

## Security Features

- **CSRF Protection**: State tokens with 10-minute expiry
- **HTTP-only Cookies**: Session cookies not accessible via JavaScript
- **Secure Cookies**: SameSite=Lax attribute prevents CSRF
- **Token Storage**: Access/refresh tokens stored server-side in KV, never exposed to frontend
- **Input Validation**: All OAuth parameters validated

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Acknowledgments

- [Twitch API](https://dev.twitch.tv/docs/api/)
- [YouTube Data API](https://developers.google.com/youtube/v3)
- [Cloudflare Workers](https://workers.cloudflare.com/)
- [Vite](https://vitejs.dev/)
- [React](https://react.dev/)
