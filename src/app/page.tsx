'use client';

import { useState, useEffect, useRef } from 'react';

interface VideoResult {
  success: boolean;
  title?: string;
  thumbnail?: string;
  duration?: string;
  hd?: string;
  sd?: string;
  error?: string;
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VideoResult | null>(null);
  const [error, setError] = useState('');
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstall, setShowInstall] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstall(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstall(false);
    }
    setDeferredPrompt(null);
  };

  const isValidFacebookUrl = (link: string) => {
    try {
      const u = new URL(link);
      return (
        u.hostname.includes('facebook.com') ||
        u.hostname.includes('fb.watch') ||
        u.hostname.includes('fb.com')
      );
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);

    const trimmed = url.trim();
    if (!trimmed) {
      setError('Please paste a Facebook video link');
      return;
    }
    if (!isValidFacebookUrl(trimmed)) {
      setError('Please enter a valid Facebook video / Reel / share link');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data: VideoResult = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not extract video. Make sure the video is public.');
        setResult(null);
      } else {
        setResult(data);
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (downloadUrl: string, quality: string) => {
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `parupfb-${quality}-${Date.now()}.mp4`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const clearAll = () => {
    setUrl('');
    setResult(null);
    setError('');
    inputRef.current?.focus();
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 safe-top">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">parupfb</h1>
              <p className="text-xs text-slate-400">Facebook Video Downloader</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-lg mx-auto w-full px-4 py-6 pb-28">
        {/* Hero / Input Card */}
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5 shadow-xl mb-6">
          <h2 className="text-xl font-semibold text-white mb-1">Download Facebook Video</h2>
          <p className="text-sm text-slate-400 mb-5">
            Paste a public Facebook video, Reel or share link
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                ref={inputRef}
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.facebook.com/share/v/..."
                className="w-full bg-slate-900/80 border border-slate-600 rounded-xl px-4 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                disabled={loading}
              />
              {url && (
                <button
                  type="button"
                  onClick={() => setUrl('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-slate-600 disabled:to-slate-600 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Get Video
                </>
              )}
            </button>
          </form>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6 flex gap-3">
            <svg className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm text-red-300 font-medium">Could not download</p>
              <p className="text-xs text-red-400/80 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Result */}
        {result && result.success && (
          <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl overflow-hidden shadow-xl mb-6 animate-slide-up">
            {result.thumbnail && (
              <div className="relative aspect-video bg-slate-900">
                <img
                  src={result.thumbnail}
                  alt={result.title || 'Video thumbnail'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
              </div>
            )}
            <div className="p-5">
              <h3 className="font-semibold text-white text-base line-clamp-2 mb-1">
                {result.title || 'Facebook Video'}
              </h3>
              {result.duration && (
                <p className="text-xs text-slate-400 mb-4">{result.duration}</p>
              )}

              <div className="space-y-2.5">
                {result.hd && (
                  <button
                    onClick={() => handleDownload(result.hd!, 'HD')}
                    className="w-full flex items-center justify-between bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium py-3 px-4 rounded-xl transition"
                  >
                    <span className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Download HD
                    </span>
                    <span className="text-xs bg-white/20 px-2 py-0.5 rounded">Best quality</span>
                  </button>
                )}
                {result.sd && (
                  <button
                    onClick={() => handleDownload(result.sd!, 'SD')}
                    className="w-full flex items-center justify-between bg-slate-700 hover:bg-slate-600 text-white font-medium py-3 px-4 rounded-xl transition"
                  >
                    <span className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Download SD
                    </span>
                    <span className="text-xs bg-white/10 px-2 py-0.5 rounded">Smaller size</span>
                  </button>
                )}
              </div>

              <button
                onClick={clearAll}
                className="w-full mt-4 text-sm text-slate-400 hover:text-white py-2 transition"
              >
                Download another video
              </button>
            </div>
          </div>
        )}

        {/* How to use */}
        {!result && !loading && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">How to use</h3>
            <div className="space-y-3">
              {[
                { step: '1', title: 'Copy the link', desc: 'Open Facebook → Share → Copy link' },
                { step: '2', title: 'Paste here', desc: 'Paste the link in the box above' },
                { step: '3', title: 'Download', desc: 'Choose HD or SD and save to your phone' },
              ].map((item) => (
                <div key={item.step} className="flex gap-3 items-start bg-slate-800/40 rounded-xl p-3.5 border border-slate-700/40">
                  <div className="w-8 h-8 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {item.step}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{item.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mt-6">
              <p className="text-xs text-amber-200/90 leading-relaxed">
                <strong className="text-amber-300">Note:</strong> Only public videos and Reels are supported. Private, friends-only, or group videos will not work. Always respect copyright and only download content you have the right to save.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Install Banner (PWA) */}
      {showInstall && (
        <div className="fixed bottom-0 left-0 right-0 z-30 p-4 safe-bottom animate-slide-up">
          <div className="max-w-lg mx-auto bg-slate-800 border border-slate-600 rounded-2xl p-4 shadow-2xl flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
              <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">Install parupfb</p>
              <p className="text-xs text-slate-400">Add to home screen for quick access</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowInstall(false)}
                className="text-xs text-slate-400 hover:text-white px-2 py-1.5"
              >
                Later
              </button>
              <button
                onClick={handleInstall}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
              >
                Install
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-slate-500 border-t border-slate-800/50">
        <p>parupfb · Public videos only · Not affiliated with Meta</p>
      </footer>
    </div>
  );
}
