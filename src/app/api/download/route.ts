import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

function isValidFacebookUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.hostname.includes('facebook.com') ||
      u.hostname.includes('fb.watch') ||
      u.hostname.includes('fb.com') ||
      u.hostname.includes('m.facebook.com')
    );
  } catch {
    return false;
  }
}

function normalizeUrl(url: string): string {
  let normalized = url.trim();
  // Convert mobile links
  normalized = normalized.replace('m.facebook.com', 'www.facebook.com');
  // Remove tracking params that sometimes break extraction
  try {
    const u = new URL(normalized);
    // Keep essential path
    return u.origin + u.pathname + (u.search || '');
  } catch {
    return normalized;
  }
}

async function extractFromPage(url: string) {
  const headers = {
    'User-Agent':
      'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
    Accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Upgrade-Insecure-Requests': '1',
  };

  const res = await fetch(url, {
    headers,
    redirect: 'follow',
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch page (${res.status})`);
  }

  const html = await res.text();

  // Multiple patterns used by Facebook over time
  const patterns = {
    hd: [
      /"browser_native_hd_url":"([^"]+)"/,
      /"playable_url_quality_hd":"([^"]+)"/,
      /hd_src["\s:]+"([^"]+)"/,
      /"hd_src":"([^"]+)"/,
      /"hd_src_no_ratelimit":"([^"]+)"/,
    ],
    sd: [
      /"browser_native_sd_url":"([^"]+)"/,
      /"playable_url":"([^"]+)"/,
      /sd_src["\s:]+"([^"]+)"/,
      /"sd_src":"([^"]+)"/,
      /"sd_src_no_ratelimit":"([^"]+)"/,
    ],
    title: [
      /"title":"([^"]{5,200})"/,
      /<title[^>]*>([^<]+)<\/title>/i,
      /"message":\{"text":"([^"]+)"/,
      /property="og:title" content="([^"]+)"/,
    ],
    thumbnail: [
      /"preferred_thumbnail":\{"image":\{"uri":"([^"]+)"/,
      /"thumbnailImage":\{"uri":"([^"]+)"/,
      /property="og:image" content="([^"]+)"/,
      /"image":\{"uri":"([^"]+)"/,
    ],
  };

  const decode = (str: string) => {
    try {
      return JSON.parse(`"${str}"`);
    } catch {
      return str
        .replace(/\\u0025/g, '%')
        .replace(/\\u0026/g, '&')
        .replace(/\\u002F/g, '/')
        .replace(/\\\//g, '/')
        .replace(/\\"/g, '"')
        .replace(/&amp;/g, '&');
    }
  };

  let hd: string | undefined;
  let sd: string | undefined;
  let title: string | undefined;
  let thumbnail: string | undefined;

  for (const p of patterns.hd) {
    const m = html.match(p);
    if (m?.[1]) {
      hd = decode(m[1]);
      break;
    }
  }

  for (const p of patterns.sd) {
    const m = html.match(p);
    if (m?.[1]) {
      sd = decode(m[1]);
      break;
    }
  }

    for (const p of patterns.title) {
    const m = html.match(p);
    if (m?.[1]) {
      const rawTitle = decode(m[1]).replace(/&amp;/g, '&').trim();
      // Clean Facebook title suffixes
      title = rawTitle.replace(/\s*[|•]\s*Facebook\s*$/i, '').trim();
      break;
    }
  }

  for (const p of patterns.thumbnail) {
    const m = html.match(p);
    if (m?.[1]) {
      thumbnail = decode(m[1]);
      break;
    }
  }

  // Fallback: look for any fbcdn video mp4
  if (!hd && !sd) {
    const videoMatches = html.matchAll(
      /https:\\?\/\\?\/[^"'\s]*fbcdn\.net[^"'\s]*\.mp4[^"'\s]*/g
    );
    const urls = Array.from(videoMatches).map((m) =>
      m[0].replace(/\\\//g, '/').replace(/\\u0026/g, '&')
    );
const unique = Array.from(new Set(urls));
    if (unique.length > 0) {
      // Prefer longer / higher quality looking URLs
      unique.sort((a, b) => b.length - a.length);
      hd = unique[0];
      if (unique.length > 1) sd = unique[1];
    }
  }

  if (!hd && !sd) {
    return null;
  }

  return {
    title: title || 'Facebook Video',
    thumbnail,
    hd: hd || sd,
    sd: sd || hd,
  };
}

// Secondary method: try snapsave-style public endpoint approach (lightweight)
async function tryAlternative(url: string) {
  try {
    // Some public free endpoints occasionally work; we keep this as soft fallback
    // and only return if we get clean fbcdn links.
    const endpoints = [
      `https://fbdown.vercel.app/api/get?url=${encodeURIComponent(url)}`,
    ];

    for (const endpoint of endpoints) {
      try {
        const res = await fetch(endpoint, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; parupfb/1.0)',
          },
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) continue;
        const data = await res.json();
        if (data.hd || data.sd) {
          return {
            title: data.title || 'Facebook Video',
            thumbnail: data.thumbnail,
            hd: data.hd || data.sd,
            sd: data.sd || data.hd,
          };
        }
      } catch {
        // ignore and try next
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUrl = body?.url;

    if (!rawUrl || typeof rawUrl !== 'string') {
      return NextResponse.json(
        { success: false, error: 'URL is required' },
        { status: 400 }
      );
    }

    if (!isValidFacebookUrl(rawUrl)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid Facebook URL. Use a facebook.com, fb.watch or share link.',
        },
        { status: 400 }
      );
    }

    const url = normalizeUrl(rawUrl);

    // Primary: direct page extraction
    let result = await extractFromPage(url);

    // Fallback
    if (!result) {
      result = await tryAlternative(url);
    }

    if (!result || (!result.hd && !result.sd)) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Could not extract video. The video may be private, restricted, or Facebook changed their page structure. Try a different public video.',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      title: result.title,
      thumbnail: result.thumbnail,
      hd: result.hd,
      sd: result.sd,
    });
  } catch (err: any) {
    console.error('Download error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Something went wrong while processing the link.',
      },
      { status: 500 }
    );
  }
}
