import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Send, MessageCircle, RefreshCw } from 'lucide-react';

// Relay: a Google Apps Script web app in the owner's own account, bound to a
// Google Sheet. POST appends a message and returns the whole thread; GET
// returns the thread. No server, no card, no build step.
const RELAY_URL =
  'https://script.google.com/macros/s/AKfycbxhiz_LiacyIwNRIb3edVh_w08Mz5_o-yiZ7UhO8w0FaQU3RtExbs22KnuPtPRIAafq3g/exec';
const POLL_MS = 8000;

interface ChatMessage {
  key: string;
  from: 'me' | 'instinct';
  text: string;
  at: string;
  pending?: boolean;
}

function keyOf(m: { at: string; text: string }): string {
  return `${m.at}|${m.text}`;
}

function loadCache(): ChatMessage[] {
  try {
    const raw = localStorage.getItem('instinctChat');
    if (raw) {
      const parsed = JSON.parse(raw) as ChatMessage[];
      return parsed.map(m => ({ ...m, pending: false }));
    }
  } catch {
    /* ignore */
  }
  return [];
}

function saveCache(messages: ChatMessage[]) {
  try {
    localStorage.setItem('instinctChat', JSON.stringify(messages.filter(m => !m.pending)));
  } catch {
    /* ignore */
  }
}

function timeLabel(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const today = new Date();
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === today.toDateString()) return time;
  const day = d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  return `${day} · ${time}`;
}

export default function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadCache());
  const [draft, setDraft] = useState('');
  const [synced, setSynced] = useState<boolean>(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const alive = useRef(true);

  const mergeServer = useCallback((server: { id?: string; at: string; from: string; text: string }[]) => {
    const mapped: ChatMessage[] = server
      .filter(m => m && m.text)
      .map(m => ({
        key: m.id ? String(m.id) : keyOf({ at: String(m.at), text: String(m.text) }),
        from: m.from === 'instinct' ? 'instinct' : 'me',
        text: String(m.text),
        at: String(m.at),
      }));

    setMessages(prev => {
      const known = new Set(mapped.map(m => m.key));
      // Keep anything written here that the sheet does not have yet, so the
      // conversation never loses a line while it is still being sent.
      // Only messages still in flight survive a refresh; anything the sheet no
      // longer has is gone from the thread.
      const stillLocal = prev.filter(m => m.pending && !known.has(m.key));
      return [...mapped, ...stillLocal];
    });
    setSynced(true);
  }, []);

  const pull = useCallback(async () => {
    try {
      const res = await fetch(`${RELAY_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (alive.current && data && Array.isArray(data.messages)) mergeServer(data.messages);
    } catch {
      /* quiet: the relay is a free endpoint and will come back */
    }
  }, [mergeServer]);

  useEffect(() => {
    alive.current = true;
    pull();
    const id = window.setInterval(pull, POLL_MS);
    return () => {
      alive.current = false;
      window.clearInterval(id);
    };
  }, [pull]);

  useEffect(() => {
    panelRef.current?.scrollIntoView({ block: 'start' });
  }, []);

  useEffect(() => {
    saveCache(messages);
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    const now = new Date().toISOString();
    const optimistic: ChatMessage = {
      key: `local-${now}`,
      from: 'me',
      text,
      at: now,
      pending: true,
    };
    setMessages(prev => [...prev, optimistic]);
    setDraft('');
    setSending(true);
    try {
      const res = await fetch(RELAY_URL, {
        method: 'POST',
        // text/plain keeps this a simple request: Apps Script does not answer
        // the CORS preflight that application/json would trigger.
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ from: 'me', text }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.messages)) {
          mergeServer(data.messages);
          setMessages(prev => prev.filter(m => m.key !== optimistic.key));
        }
      }
    } catch {
      /* stays marked as sending; the next poll will pick it up if it landed */
    } finally {
      if (alive.current) setSending(false);
    }
  };

  return (
    <div ref={panelRef} className="space-y-4 animate-fadeIn scroll-mt-2">
      <div className="bg-white border border-[#E4DFD5] rounded-3xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#E4DFD5] bg-[#153F38] text-white">
          <div className="w-9 h-9 rounded-full bg-[#1F6F63] flex items-center justify-center shrink-0">
            <MessageCircle className="w-4.5 h-4.5 text-[#E8D5B5]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-fraunces text-base font-medium leading-tight">Instinct</p>
            <p className="text-[11px] text-[#CFE0DA] truncate">
              {synced ? 'Chat inside the app · replies are not instant' : 'Connecting to the chat…'}
            </p>
          </div>
          <button
            onClick={() => pull()}
            aria-label="Refresh"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div ref={listRef} className="px-4 py-5 space-y-3 bg-[#F6F3ED] h-[46vh] min-h-64 overflow-y-auto">
          {messages.length === 0 && (
            <p className="text-xs text-[#6B7075] text-center pt-8">No messages yet.</p>
          )}
          {messages.map(m => (
            <div key={m.key} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                  m.from === 'me'
                    ? 'bg-[#1F6F63] text-white rounded-br-md'
                    : 'bg-white text-[#22262B] border border-[#E4DFD5] rounded-bl-md'
                }`}
                dir="auto"
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
                <p className={`text-[10px] mt-1 ${m.from === 'me' ? 'text-[#CFE0DA]' : 'text-[#6B7075]'}`}>
                  {timeLabel(m.at)}
                  {m.pending ? ' · sending…' : ''}
                </p>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="px-4 py-3 border-t border-[#E4DFD5] bg-white space-y-2">
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={2}
              placeholder="Write to Instinct…"
              className="flex-1 resize-none px-4 py-2.5 rounded-2xl border border-[#E4DFD5] bg-[#F6F3ED] text-sm focus:outline-none focus:border-[#1F6F63]"
              dir="auto"
            />
            <button
              onClick={send}
              disabled={!draft.trim()}
              className={`shrink-0 flex items-center gap-1.5 text-xs font-bold py-2.5 px-4 rounded-full transition-all ${
                draft.trim()
                  ? 'bg-[#1F6F63] hover:bg-[#153F38] text-white'
                  : 'bg-[#E4DFD5] text-[#9A9E9F] cursor-not-allowed'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </div>
          <p className="text-[10.5px] text-[#6B7075] leading-relaxed">
            Your message stays in the app. A reply can take a minute or two; the thread refreshes on its own
            every few seconds.
          </p>
        </div>
      </div>
    </div>
  );
}
