import { useEffect, useState } from 'react';
import {
  ExternalLink,
  Music,
  Pause,
  Play,
  Plus,
  Trash2,
  Volume2,
} from 'lucide-react';
import { funkEngine } from '../utils/funkSynth';

export interface SongLinkItem {
  id: string;
  title: string;
  vibe: string;
  url: string;
  isDefault?: boolean;
}

const STORAGE_KEY = 'cadence_song_links_v1';

const DEFAULT_FUNK_LINKS: SongLinkItem[] = [
  {
    id: 'funk-yt-mix',
    title: 'Instrumental Funk & Groove Study Mix',
    vibe: 'Funk',
    url: 'https://www.youtube.com/results?search_query=instrumental+funk+study+music',
    isDefault: true,
  },
  {
    id: 'funk-spotify-mix',
    title: 'Jazz-Funk Focus Beats',
    vibe: 'Jazz-Funk',
    url: 'https://open.spotify.com/search/instrumental%20funk%20focus',
    isDefault: true,
  },
  {
    id: 'funk-lofi-mix',
    title: 'Lo-Fi Funk & Chill Grooves',
    vibe: 'Lo-Fi Funk',
    url: 'https://www.youtube.com/results?search_query=lofi+funk+beats+to+study',
    isDefault: true,
  },
];

function sanitizeSafeUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getEmbedInfo(
  rawUrl: string
):
  | { type: 'youtube'; embedUrl: string }
  | { type: 'spotify'; embedUrl: string }
  | { type: 'audio'; audioUrl: string }
  | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return {
          type: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${v}`,
        };
      }
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1);
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          type: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${id}`,
        };
      }
    }

    if (host === 'open.spotify.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        ['track', 'album', 'playlist'].includes(parts[0]) &&
        /^[a-zA-Z0-9]+$/.test(parts[1])
      ) {
        return {
          type: 'spotify',
          embedUrl: `https://open.spotify.com/embed/${parts[0]}/${parts[1]}`,
        };
      }
    }

    if (/\.(mp3|wav|ogg|m4a)(\?.*)?$/i.test(parsed.pathname)) {
      return { type: 'audio', audioUrl: parsed.toString() };
    }

    return null;
  } catch {
    return null;
  }
}

export function StudySoundtrackPanel() {
  const [links, setLinks] = useState<SongLinkItem[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_FUNK_LINKS;
      const parsed = JSON.parse(raw) as SongLinkItem[];
      return Array.isArray(parsed) && parsed.length > 0
        ? parsed
        : DEFAULT_FUNK_LINKS;
    } catch {
      return DEFAULT_FUNK_LINKS;
    }
  });

  const [isSynthPlaying, setIsSynthPlaying] = useState(() =>
    funkEngine.isPlaying()
  );
  const [volume, setVolume] = useState(35);

  const [showAddForm, setShowAddForm] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [vibeInput, setVibeInput] = useState('Funk');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
    } catch {
      // Ignore storage errors
    }
  }, [links]);

  function toggleFunkSynth() {
    if (funkEngine.isPlaying()) {
      funkEngine.stop();
      setIsSynthPlaying(false);
    } else {
      funkEngine.setVolume(volume / 100);
      funkEngine.start();
      setIsSynthPlaying(true);
    }
  }

  function handleVolumeChange(nextVal: number) {
    setVolume(nextVal);
    funkEngine.setVolume(nextVal / 100);
  }

  function handleAddSongLink(e: React.FormEvent) {
    e.preventDefault();
    const safeUrl = sanitizeSafeUrl(urlInput);
    if (!safeUrl) {
      setUrlError('Enter a valid song link starting with https:// or http://');
      return;
    }
    if (!titleInput.trim()) {
      setUrlError('Enter a song or playlist name.');
      return;
    }

    const newItem: SongLinkItem = {
      id: `song-${Date.now()}`,
      title: titleInput.trim(),
      vibe: vibeInput.trim() || 'Funk',
      url: safeUrl,
    };

    setLinks((prev) => [newItem, ...prev]);
    setTitleInput('');
    setUrlInput('');
    setUrlError(null);
    setShowAddForm(false);

    if (getEmbedInfo(safeUrl)) {
      setActiveEmbedId(newItem.id);
    }
  }

  const activeEmbedLink = links.find((l) => l.id === activeEmbedId);
  const activeEmbedInfo = activeEmbedLink
    ? getEmbedInfo(activeEmbedLink.url)
    : null;

  return (
    <section
      aria-label="Study music and funk song links"
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-slate-900">
          Funk &amp; Study Song Links
        </h2>
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{showAddForm ? 'Cancel' : 'Add Song Link'}</span>
        </button>
      </div>

      {/* Built-in Funk Beat Player */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Music className="h-3.5 w-3.5 text-blue-700 shrink-0" />
              <span className="font-medium text-slate-700">
                Built-in Study Funk Beat
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">100 BPM</span>
            </div>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              Lo-Fi Electric Funk Groove
            </p>
          </div>

          <button
            type="button"
            onClick={toggleFunkSynth}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isSynthPlaying
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-blue-700 text-white hover:bg-blue-800'
            }`}
          >
            {isSynthPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause Beat</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Play Funk</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <Volume2 className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="range"
            aria-label="Funk beat volume"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            className="w-full accent-blue-700"
          />
          <span className="w-9 text-right font-mono text-xs text-slate-500 tabular-nums">
            {volume}%
          </span>
        </div>
      </div>

      {/* Add Custom Song Link Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSongLink}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
        >
          <input
            type="text"
            required
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            placeholder="Song title (e.g. Uptown Funk Study Mix)"
            className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setUrlError(null);
              }}
              placeholder="https://youtube.com/... or https://open.spotify.com/..."
              className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
            <input
              type="text"
              value={vibeInput}
              onChange={(e) => setVibeInput(e.target.value)}
              placeholder="Funk / Lo-Fi"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
          </div>

          {urlError && <p className="text-xs text-red-700">{urlError}</p>}

          <button
            type="submit"
            className="w-full rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white hover:bg-blue-800"
          >
            Save Song Link
          </button>
        </form>
      )}

      {/* Embedded Player for YouTube / Spotify / Direct Audio Links */}
      {activeEmbedLink && activeEmbedInfo && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold text-slate-900 truncate">
              Playing: {activeEmbedLink.title}
            </span>
            <button
              type="button"
              onClick={() => setActiveEmbedId(null)}
              className="font-medium text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>

          {activeEmbedInfo.type === 'audio' ? (
            <audio
              controls
              autoPlay
              src={activeEmbedInfo.audioUrl}
              className="w-full"
            />
          ) : (
            <iframe
              title={activeEmbedLink.title}
              src={activeEmbedInfo.embedUrl}
              className={`w-full rounded-lg border border-slate-200 ${
                activeEmbedInfo.type === 'spotify' ? 'h-20' : 'aspect-video'
              }`}
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          )}
        </div>
      )}

      {/* Song Links List */}
      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {links.map((item) => {
          const embedInfo = getEmbedInfo(item.url);
          const isEmbedActive = activeEmbedId === item.id;

          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 p-4"
            >
              <div className="min-w-0">
                <p className="text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{item.vibe}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="truncate">
                    {embedInfo ? 'Playable in app' : 'External song link'}
                  </span>
                </p>
                <p className="mt-0.5 truncate text-sm font-medium text-slate-900">
                  {item.title}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {embedInfo && (
                  <button
                    type="button"
                    onClick={() =>
                      setActiveEmbedId(isEmbedActive ? null : item.id)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Play className="h-3 w-3 text-blue-700" />
                    <span>{isEmbedActive ? 'Hide' : 'Play'}</span>
                  </button>
                )}

                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                >
                  <span>Open</span>
                  <ExternalLink className="h-3 w-3" />
                </a>

                {!item.isDefault && (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeEmbedId === item.id) setActiveEmbedId(null);
                      setLinks((prev) => prev.filter((l) => l.id !== item.id));
                    }}
                    aria-label={`Remove ${item.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
