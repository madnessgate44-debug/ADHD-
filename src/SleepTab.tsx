import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Moon, Play, Pause, X, Timer, Volume2, Check, ChevronRight, CloudOff, Sun, BookOpen, Wind,
  CloudRain, CloudLightning, Waves, Fan, Plane, Flame, Droplets, TrainFront, Shirt, Cat, HeartPulse, AudioLines
} from 'lucide-react';

const SOUND_ICONS: Record<string, any> = {
  rain: CloudRain, storm: CloudLightning, ocean: Waves, brown: AudioLines, pink: AudioLines, white: AudioLines,
  fan: Fan, plane: Plane, fire: Flame, night: Moon, wind: Wind, river: Waves, waterfall: Droplets,
  train: TrainFront, laundry: Shirt, dryer: Wind, purr: Cat, heartbeat: HeartPulse
};
import data from './data/sleep.json';

type Sound = { id: string; name: string; emoji: string; file: string; bytes: number };
type Story = {
  id: string; lang: 'ar' | 'en'; dir: 'rtl' | 'ltr';
  book: string; author: string; chapter: string;
  file: string; text: string; seconds: number;
};

const SOUNDS = data.sounds as Sound[];
const STORIES = data.stories as Story[];
const TIMERS = [0, 15, 30, 45, 60];
const MORNING_KEY = 'wl_sleep_mornings_v1';

const WIND_DOWN_STEPS = [
  { at: 0, label: 'Lights low, phone face down' },
  { at: 2, label: 'One sound on, quiet' },
  { at: 5, label: 'Breathe in 4, hold 7, out 8 — four times' },
  { at: 10, label: 'A story, or just the sound' },
  { at: 20, label: 'Lights out' }
];

const fmt = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
};
const mins = (s: number) => `${Math.round(s / 60)} min`;
const dayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};


/** Break a long reading into chunks small enough to follow with the voice. */
function splitReading(raw: string): string[] {
  if (!raw) return [];
  const clean = raw.replace(/\r/g, '').trim();
  const rough = clean.split(/(?<=[.!?؟])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  const out: string[] = [];
  const LIMIT = 150;
  for (const piece of rough) {
    if (piece.length <= LIMIT) { out.push(piece); continue; }
    let buf = '';
    for (const part of piece.split(/(?<=[،,;؛])\s+/)) {
      if (!buf) { buf = part; continue; }
      if ((buf + ' ' + part).length <= LIMIT) { buf = buf + ' ' + part; continue; }
      out.push(buf);
      buf = part;
    }
    while (buf.length > LIMIT) {
      let cut = buf.lastIndexOf(' ', LIMIT);
      if (cut < 40) cut = LIMIT;
      out.push(buf.slice(0, cut));
      buf = buf.slice(cut).trim();
    }
    if (buf) out.push(buf);
  }
  return out;
}

export default function SleepTab() {
  const soundRef = useRef<HTMLAudioElement | null>(null);
  const storyRef = useRef<HTMLAudioElement | null>(null);
  const readerScrollRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLSpanElement | null>(null);

  const [soundId, setSoundId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.6);
  const [timerMin, setTimerMin] = useState(0);
  const [endsAt, setEndsAt] = useState(0);
  const [leftSec, setLeftSec] = useState(0);

  const [story, setStory] = useState<Story | null>(null);
  const [storyPlaying, setStoryPlaying] = useState(false);
  const [storyTime, setStoryTime] = useState(0);
  const [storyDur, setStoryDur] = useState(0);
  const [text, setText] = useState('');
  const [textState, setTextState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');

  const [windDown, setWindDown] = useState<number | null>(null);
  const [windNow, setWindNow] = useState(Date.now());

  const [morning, setMorning] = useState<{ date: string; answer: string } | null>(() => {
    try {
      const all = JSON.parse(localStorage.getItem(MORNING_KEY) || '[]');
      return all.length ? all[all.length - 1] : null;
    } catch { return null; }
  });

  const cacheAudio = (url: string) => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.ready
      .then((reg) => reg.active?.postMessage({ type: 'WL_CACHE_AUDIO', urls: [url] }))
      .catch(() => {});
  };

  const activeSound = SOUNDS.find((s) => s.id === soundId) || null;

  /* ---------------- sound playback ---------------- */
  useEffect(() => {
    const a = soundRef.current;
    if (!a || !soundId) return;
    a.volume = volume;
    if (playing) a.play().catch(() => setPlaying(false));
    else a.pause();
  }, [playing, soundId]);

  useEffect(() => {
    if (soundRef.current && !storyPlaying) soundRef.current.volume = volume;
  }, [volume, storyPlaying]);

  const toggleSound = (id: string) => {
    const s = SOUNDS.find((x) => x.id === id);
    if (s) cacheAudio('/' + s.file);
    if (soundId === id && playing) { setPlaying(false); return; }
    if (soundId !== id) { setSoundId(id); setPlaying(true); return; }
    setPlaying(true);
  };

  /* ---------------- sleep timer with fade ---------------- */
  const startTimer = (minutes: number) => {
    setTimerMin(minutes);
    if (!minutes) { setEndsAt(0); setLeftSec(0); if (soundRef.current) soundRef.current.volume = volume; return; }
    setEndsAt(Date.now() + minutes * 60000);
    setLeftSec(minutes * 60);
  };

  useEffect(() => {
    if (!endsAt) return;
    const tick = () => {
      const left = endsAt - Date.now();
      setLeftSec(Math.max(0, Math.round(left / 1000)));
      const a = storyPlaying ? storyRef.current : soundRef.current;
      if (!a) return;
      const base = storyPlaying ? 1 : volume;
      if (left <= 0) {
        a.pause();
        a.currentTime = 0;
        a.volume = base;
        setPlaying(false);
        setStoryPlaying(false);
        setEndsAt(0);
        setLeftSec(0);
      } else if (left <= 60000) {
        a.volume = Math.max(0, base * (left / 60000));
      }
    };
    const id = window.setInterval(tick, 1000);
    tick();
    return () => window.clearInterval(id);
  }, [endsAt, volume, storyPlaying]);

  /* ---------------- story reader ---------------- */
  const openStory = (s: Story) => {
    cacheAudio('/' + s.file);
    setStory(s);
    setStoryTime(0);
    setStoryDur(s.seconds || 0);
    setStoryPlaying(false);
    setTextState('loading');
    setText('');
    fetch('/' + s.text)
      .then((r) => { if (!r.ok) throw new Error('missing'); return r.text(); })
      .then((t) => { setText(t); setTextState('ready'); })
      .catch(() => setTextState('failed'));
    setPlaying(false);
  };

  const closeStory = () => {
    storyRef.current?.pause();
    setStoryPlaying(false);
    setStory(null);
    setText('');
    setTextState('idle');
  };

  useEffect(() => {
    const a = storyRef.current;
    if (!a || !story) return;
    if (storyPlaying) a.play().catch(() => setStoryPlaying(false));
    else a.pause();
  }, [storyPlaying, story]);

  const sentences = useMemo(() => splitReading(text), [text]);

  const cumulative = useMemo(() => {
    const out: number[] = [];
    let sum = 0;
    for (const s of sentences) { sum += s.length; out.push(sum); }
    return out;
  }, [sentences]);

  const progress = storyDur > 0 ? Math.min(1, storyTime / storyDur) : 0;
  const totalChars = cumulative.length ? cumulative[cumulative.length - 1] : 0;
  const charTarget = progress * totalChars;
  const activeLine = (() => {
    if (!cumulative.length) return 0;
    const i = cumulative.findIndex((v) => v >= charTarget);
    return i === -1 ? cumulative.length - 1 : i;
  })();

  useEffect(() => {
    if (!storyPlaying || !activeLineRef.current) return;
    activeLineRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [activeLine, storyPlaying]);

  /* ---------------- wind-down ---------------- */
  useEffect(() => {
    if (!windDown) return;
    const id = window.setInterval(() => setWindNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [windDown]);

  const startWindDown = () => {
    setWindDown(Date.now());
    setWindNow(Date.now());
    setSoundId('rain');
    setPlaying(true);
    setVolume(0.5);
    setTimerMin(20);
    setEndsAt(Date.now() + 20 * 60000);
    setLeftSec(20 * 60);
  };
  const stopWindDown = () => { setWindDown(null); setEndsAt(0); setLeftSec(0); setTimerMin(0); };

  const windElapsedMin = windDown ? Math.floor((windNow - windDown) / 60000) : 0;
  const windStep = WIND_DOWN_STEPS.reduce((acc, s, i) => (windElapsedMin >= s.at ? i : acc), 0);

  /* ---------------- morning check ---------------- */
  const answerMorning = (answer: string) => {
    const rec = { date: dayKey(), answer };
    try {
      const all = JSON.parse(localStorage.getItem(MORNING_KEY) || '[]');
      const next = [...all.filter((x: any) => x.date !== rec.date), rec].slice(-30);
      localStorage.setItem(MORNING_KEY, JSON.stringify(next));
    } catch { /* ignore */ }
    setMorning(rec);
  };

  const arStories = STORIES.filter((s) => s.lang === 'ar');
  const enStories = STORIES.filter((s) => s.lang === 'en');

  return (
    <div className="space-y-6 animate-fadeIn">
      <audio ref={soundRef} loop preload="none" src={activeSound ? '/' + activeSound.file : undefined} />
      <audio
        ref={storyRef}
        preload="none"
        src={story ? '/' + story.file : undefined}
        onTimeUpdate={(e) => setStoryTime((e.target as HTMLAudioElement).currentTime)}
        onLoadedMetadata={(e) => { const d = (e.target as HTMLAudioElement).duration; if (isFinite(d) && d > 0) setStoryDur(d); }}
        onEnded={() => setStoryPlaying(false)}
      />

      {/* HERO */}
      <div className="bg-gradient-to-br from-[#153F38] to-[#0C2622] text-white p-6 rounded-3xl shadow-lg">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/60 font-bold">
          <Moon className="w-4 h-4" /> Sleep
        </div>
        <h1 className="text-2xl font-fraunces font-medium mt-2">
          {windDown ? 'Wind-down in progress' : activeSound && playing ? activeSound.name : 'Quiet, then sleep'}
        </h1>
        <p className="text-xs text-white/70 mt-1 leading-relaxed">
          {windDown
            ? `Step ${windStep + 1} of ${WIND_DOWN_STEPS.length}: ${WIND_DOWN_STEPS[windStep].label}`
            : 'Sounds and stories work with no internet. Everything stays on this phone.'}
        </p>
        <div className="flex items-center gap-2 mt-4 flex-wrap">
          <button
            onClick={windDown ? stopWindDown : startWindDown}
            className="bg-white text-[#153F38] text-xs font-bold py-2.5 px-4 rounded-full flex items-center gap-1.5"
          >
            <Wind className="w-4 h-4" /> {windDown ? 'Stop wind-down' : 'Start 20-min wind-down'}
          </button>
          {endsAt > 0 && (
            <span className="text-xs font-semibold text-white/80 flex items-center gap-1">
              <Timer className="w-4 h-4" /> {fmt(leftSec)} left
            </span>
          )}
          <span className="text-[10px] text-white/50 flex items-center gap-1">
            <CloudOff className="w-3.5 h-3.5" /> offline after first play
          </span>
        </div>
      </div>

      {/* SOUNDS */}
      <div className="bg-white border border-[#E4DFD5] p-6 rounded-3xl shadow-sm">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-fraunces font-medium text-[#153F38]">Sounds</h2>
          <span className="text-[10px] uppercase tracking-wider text-[#6B7075] font-semibold">{SOUNDS.length} loops</span>
        </div>
        <p className="text-xs text-[#6B7075] mb-4">
          The evidence for noise and sleep is mixed: it helps some people block out the room and does little for others. Use it if it helps you, not because it should.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {SOUNDS.map((s) => {
            const active = soundId === s.id && playing;
            return (
              <button
                key={s.id}
                onClick={() => toggleSound(s.id)}
                data-testid={`sound-${s.id}`}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  active ? 'bg-[#1F6F63] text-white border-[#1F6F63]' : 'bg-[#F6F3ED] text-[#22262B] border-[#E4DFD5]'
                }`}
              >
                {React.createElement(SOUND_ICONS[s.id] || Volume2, { className: 'w-5 h-5' })}
                <div className="text-[11px] font-semibold mt-1.5 leading-tight">{s.name}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center gap-3">
          <Volume2 className="w-4 h-4 text-[#6B7075] shrink-0" />
          <input
            type="range" min={0} max={1} step={0.05} value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-[#1F6F63]"
            aria-label="Volume"
          />
        </div>

        <div className="mt-4">
          <p className="text-[10px] uppercase tracking-wider text-[#6B7075] font-bold mb-2">Sleep timer</p>
          <div className="flex gap-2 flex-wrap">
            {TIMERS.map((t) => (
              <button
                key={t}
                onClick={() => startTimer(t)}
                data-testid={`timer-${t}`}
                className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${
                  timerMin === t ? 'bg-[#1F6F63] text-white border-[#1F6F63]' : 'bg-white text-[#22262B] border-[#E4DFD5]'
                }`}
              >
                {t === 0 ? 'Off' : `${t} min`}
              </button>
            ))}
          </div>
          {endsAt > 0 && <p className="text-[11px] text-[#6B7075] mt-2">Fades out over the last minute, then stops.</p>}
        </div>
      </div>

      {/* STORIES */}
      <div className="bg-white border border-[#E4DFD5] p-6 rounded-3xl shadow-sm">
        <h2 className="text-lg font-fraunces font-medium text-[#153F38]">Sleep stories</h2>
        <p className="text-xs text-[#6B7075] mt-1 mb-4">Slow readings with the text on screen, so your eyes have something boring to do.</p>

        <p className="text-[10px] uppercase tracking-wider text-[#6B7075] font-bold mb-2">بالعربي</p>
        <div className="space-y-2">
          {arStories.map((s) => (
            <button
              key={s.id}
              onClick={() => openStory(s)}
              data-testid={`story-${s.id}`}
              className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#F6F3ED] border border-[#E4DFD5] text-right"
              dir="rtl"
            >
              <span className="w-9 h-9 rounded-full bg-[#1F6F63]/10 text-[#1F6F63] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-xs font-bold text-[#22262B] truncate">{s.chapter}</span>
                <span className="block text-[11px] text-[#6B7075] truncate">{s.book} — {s.author}</span>
              </span>
              <span dir="ltr" className="text-[10px] text-[#6B7075] shrink-0">{mins(s.seconds)}</span>
            </button>
          ))}
        </div>

        <p className="text-[10px] uppercase tracking-wider text-[#6B7075] font-bold mt-5 mb-2">In English</p>
        <div className="space-y-2">
          {enStories.map((s) => (
            <button
              key={s.id}
              onClick={() => openStory(s)}
              data-testid={`story-${s.id}`}
              className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#F6F3ED] border border-[#E4DFD5] text-left"
            >
              <span className="w-9 h-9 rounded-full bg-[#1F6F63]/10 text-[#1F6F63] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-xs font-bold text-[#22262B] truncate">{s.chapter}</span>
                <span className="block text-[11px] text-[#6B7075] truncate">{s.book} — {s.author}</span>
              </span>
              <span className="text-[10px] text-[#6B7075] shrink-0">{mins(s.seconds)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* MORNING CHECK */}
      <div className="bg-white border border-[#E4DFD5] p-6 rounded-3xl shadow-sm">
        <div className="flex items-center gap-2">
          <Sun className="w-5 h-5 text-[#1F6F63]" />
          <h2 className="text-lg font-fraunces font-medium text-[#153F38]">How did you sleep?</h2>
        </div>
        <p className="text-xs text-[#6B7075] mt-1">One tap. Over a couple of weeks this is the only sleep tracking worth having.</p>
        <div className="flex gap-2 mt-3">
          {['Hard', 'OK', 'Good'].map((a) => (
            <button
              key={a}
              onClick={() => answerMorning(a)}
              data-testid={`morning-${a}`}
              className={`flex-1 text-xs font-bold py-2 rounded-full border ${
                morning?.date === dayKey() && morning.answer === a
                  ? 'bg-[#1F6F63] text-white border-[#1F6F63]'
                  : 'bg-[#F6F3ED] text-[#22262B] border-[#E4DFD5]'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
        {morning && (
          <p className="text-[11px] text-[#6B7075] mt-3">
            Last answer: <strong className="text-[#22262B]">{morning.answer}</strong> on {morning.date}
          </p>
        )}
      </div>

      {/* READER OVERLAY */}
      {story && createPortal(
        <div className="fixed inset-0 z-[60] bg-[#F6F3ED] flex flex-col" data-testid="sleep-reader">
          <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E4DFD5] bg-white">
            <button onClick={closeStory} aria-label="Close story" className="text-[#22262B]">
              <X className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0" dir={story.dir}>
              <p className="text-xs font-bold text-[#22262B] truncate">{story.chapter}</p>
              <p className="text-[10px] text-[#6B7075] truncate">{story.book} — {story.author}</p>
            </div>
            <span className="text-[10px] text-[#6B7075]">{fmt(storyTime)} / {fmt(storyDur)}</span>
          </div>

          <div ref={readerScrollRef} className="flex-1 overflow-y-auto px-5 py-6">
            {textState === 'loading' && <p className="text-xs text-[#6B7075]">Loading the text…</p>}
            {textState === 'failed' && <p className="text-xs text-[#6B7075]">The text did not load. The audio still plays.</p>}
            <div
              dir={story.dir}
              className={`${story.lang === 'ar' ? 'text-[19px] leading-[2.1] text-right' : 'text-[17px] leading-[1.9] text-left'} text-[#22262B]`}
              style={{ fontFamily: story.lang === 'ar' ? '"Noto Naskh Arabic", "Times New Roman", serif' : 'Georgia, serif' }}
            >
              {sentences.map((s, i) => (
                <span
                  key={i}
                  ref={i === activeLine ? activeLineRef : undefined}
                  className={i === activeLine && storyPlaying ? 'bg-[#1F6F63]/15 rounded px-0.5' : ''}
                >
                  {s}{' '}
                </span>
              ))}
            </div>
          </div>

          <div className="border-t border-[#E4DFD5] bg-white px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setStoryPlaying((p) => !p)}
                data-testid="story-play"
                className="w-12 h-12 rounded-full bg-[#1F6F63] text-white flex items-center justify-center"
                aria-label={storyPlaying ? 'Pause story' : 'Play story'}
              >
                {storyPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              <div className="flex-1">
                <input
                  type="range" min={0} max={Math.max(1, storyDur)} step={1} value={Math.min(storyTime, storyDur || 0)}
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    if (storyRef.current) storyRef.current.currentTime = t;
                    setStoryTime(t);
                  }}
                  className="w-full accent-[#1F6F63]"
                  aria-label="Story position"
                />
                <div className="flex gap-1.5 mt-1 flex-wrap">
                  {TIMERS.filter((t) => t > 0).map((t) => (
                    <button
                      key={t}
                      onClick={() => startTimer(t)}
                      className={`text-[10px] font-semibold px-2 py-1 rounded-full border ${
                        timerMin === t ? 'bg-[#1F6F63] text-white border-[#1F6F63]' : 'text-[#6B7075] border-[#E4DFD5]'
                      }`}
                    >
                      {t}m
                    </button>
                  ))}
                  {endsAt > 0 && <span className="text-[10px] text-[#6B7075] self-center">{fmt(leftSec)} left</span>}
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
