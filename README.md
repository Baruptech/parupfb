# parupfb – Facebook Video Downloader

A clean, installable Progressive Web App (PWA) that lets users paste a Facebook video / Reel / share link and download the video.

**App name:** parupfb  
**Deploy target:** Vercel  
**Database:** None

## Features

- Mobile-first, app-like UI
- Installable on phones (Add to Home Screen)
- Paste any public Facebook video, Reel, or `/share/v/` link
- Returns HD and SD download buttons when available
- No account / no database
- Ready for one-click Vercel deploy

## Important Limitations

- Only **public** videos work.
- Private, friends-only, or group videos will fail.
- Facebook frequently changes their page structure. Extraction can break and may need updates.
- This tool is for personal/legitimate use only. Respect copyright.

## Quick Start (Local)

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Deploy to Vercel

1. Push this folder to a GitHub repository  
   **or**  
   Install Vercel CLI and run:

```bash
npm i -g vercel
vercel
```

2. Accept the defaults. Vercel will detect Next.js automatically.

3. After deploy, open the URL on your phone → browser menu → **Add to Home Screen**.

## Project Structure

```
parupfb/
├── public/
│   ├── icon.svg          # App icon
│   ├── manifest.json     # PWA manifest
│   └── sw.js             # Service worker
├── src/
│   ├── app/
│   │   ├── api/download/route.ts   # Video extraction API
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                # Main UI
│   └── ...
├── next.config.js
├── package.json
├── tailwind.config.js
└── tsconfig.json
```

## How the downloader works

1. User pastes a Facebook URL.
2. Frontend calls `POST /api/download` with the URL.
3. The API fetches the public page with a mobile User-Agent and extracts playable `fbcdn.net` video URLs (HD/SD) + title + thumbnail.
4. A secondary lightweight fallback is tried if the primary extraction fails.
5. Direct CDN links are returned to the browser so the user can download without the server streaming the whole file.

## Customization

- Change app name / colors in `src/app/page.tsx` and `tailwind.config.js`
- Replace `public/icon.svg` with your own 512×512 PNG icons and update `manifest.json` + `layout.tsx` if you want classic PNG icons.

## License

MIT – use freely for personal projects.
