import {
  Children,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { Avatar, Badge, Button, IconButton, type BadgeTone } from './components.js';
import { Spinner } from './data.js';
import { Disclosure } from './layout.js';
import { Icon } from './icons.js';
import { cx } from './cx.js';

/* Agent chat: presentational and controlled. The app owns the messages, the network and the
   model; these draw them, keep the transcript where the person wants it and say the right
   things to a screen reader. */

interface ChatContextValue {
  /** Says a finished message once, politely. */
  announce: (text: string) => void;
  /** False while the panel draws its first messages, so history is not read out. */
  ready: RefObject<boolean>;
  /** The composer's field, for focus to come back to. */
  composer: RefObject<HTMLElement | null>;
}

const ChatContext = createContext<ChatContextValue | null>(null);

/** Puts focus in the composer's text field, wherever the app's field puts its textbox. */
function focusField(root: HTMLElement | null | undefined) {
  const field = root?.querySelector<HTMLElement>('textarea, [contenteditable="true"], input:not([type="hidden"]):not([type="file"])');
  field?.focus();
}

/** How close to the bottom still counts as at the bottom, so a pixel of rounding never unpins. */
const PIN_SLACK = 32;

export interface ChatPanelProps {
  /** Names the transcript for assistive technology, such as "Conversation with the assistant". */
  label: string;
  /** A title and buttons across the top, such as a heading and "New chat". Leave it out inside a SidePanel, which has its own. */
  header?: ReactNode;
  /** The messages, tool calls and notices, oldest first. */
  children?: ReactNode;
  /** Shown in place of the transcript while there are no messages, such as an EmptyState and SuggestedPrompts. */
  empty?: ReactNode;
  /** A ChatComposer, kept at the bottom. */
  composer?: ReactNode;
  /** True while the agent is answering. Escape inside the panel then calls onInterrupt. */
  working?: boolean;
  /** Stops the agent. Called by Escape while working; the composer's Stop calls it too. */
  onInterrupt?: () => void;
  /** docked is a narrow column with a border, for beside a page; full fills its container. */
  layout?: 'docked' | 'full';
  /** The button that shows once the person scrolls up. */
  jumpLabel?: string;
  className?: string;
}

/**
 * An agent conversation: an optional header, the transcript and the composer. The transcript
 * follows new words to the bottom while the person is there, and stays put once they scroll
 * up to read, with a "Jump to latest" button to come back. A screen reader hears each
 * assistant message once it is complete, never every streamed word. Escape anywhere in the
 * panel stops the agent while it works. Give it a height: it fills its container.
 */
export function ChatPanel({ label, header, children, empty, composer, working = false, onInterrupt, layout = 'full', jumpLabel = 'Jump to latest', className }: ChatPanelProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const ready = useRef(false);
  const [away, setAway] = useState(false);
  const [said, setSaid] = useState({ text: '', n: 0 });
  const hasMessages = Children.toArray(children).length > 0;

  const announce = useCallback((text: string) => {
    const t = text.replace(/\s+/g, ' ').trim();
    if (t) setSaid((s) => ({ text: t, n: s.n + 1 }));
  }, []);
  const context = useMemo<ChatContextValue>(() => ({ announce, ready, composer: composerRef }), [announce]);

  const toBottom = () => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  useLayoutEffect(() => {
    toBottom();
  }, []);

  useEffect(() => {
    ready.current = true;
  }, []);

  // Follow every change to the transcript (a new message, a streamed word, a picture that
  // loaded, a card that opened) while pinned; otherwise offer the way back.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const follow = () => {
      if (pinned.current) toBottom();
      else setAway(el.scrollHeight - el.scrollTop - el.clientHeight > PIN_SLACK);
    };
    const mo = new MutationObserver(follow);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(follow);
    ro?.observe(el);
    if (log.current) ro?.observe(log.current);
    return () => {
      mo.disconnect();
      ro?.disconnect();
    };
  }, [hasMessages]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= PIN_SLACK;
    pinned.current = atBottom;
    setAway(!atBottom);
  };

  const jump = () => {
    pinned.current = true;
    toBottom();
    setAway(false);
    scroller.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Escape' || e.defaultPrevented || !working || !onInterrupt) return;
    // Taken here, so a SidePanel around the chat does not also close.
    e.preventDefault();
    onInterrupt();
    focusField(composerRef.current);
  };

  return (
    <ChatContext.Provider value={context}>
      <div className={cx('cn-chat', className)} data-layout={layout} data-working={working ? 'true' : undefined} onKeyDown={onKeyDown}>
        {header ? <div className="cn-chat-head">{header}</div> : null}
        <div className="cn-chat-stage">
          {/* Focusable so the keyboard can scroll it. Not a live region: the announcer below speaks for it. */}
          <div ref={scroller} className="cn-chat-scroll" role="region" aria-label={label} tabIndex={0} onScroll={onScroll}>
            {hasMessages ? (
              <div ref={log} className="cn-chat-log">
                {children}
              </div>
            ) : (
              <div className="cn-chat-empty">{empty}</div>
            )}
          </div>
          {away && hasMessages ? (
            <Button size="sm" icon="arrowDown" className="cn-chat-jump" onClick={jump}>
              {jumpLabel}
            </Button>
          ) : null}
        </div>
        {composer ? (
          <div ref={composerRef} className="cn-chat-foot">
            {composer}
          </div>
        ) : null}
        <div className="cn-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          {said.text ? <span key={said.n}>{said.text}</span> : null}
        </div>
      </div>
    </ChatContext.Provider>
  );
}

/* Messages */

export type ChatMessageFrom = 'person' | 'assistant' | 'system';

export interface ChatMessageProps {
  /** person is the one at the keyboard, on the right in the accent tint; system is a quiet notice across the middle. */
  from: ChatMessageFrom;
  /** Who said it, shown above the message and read before it, such as "You" or "Assistant". */
  author: string;
  /** Initials for the avatar. Defaults to the author's first letter. Not drawn on a system notice. */
  initials?: string;
  /** When it was said, shown as hours and minutes. */
  time?: Date;
  /** The locale the time is written in. Defaults to "en-US", never the machine's, so a server and a browser draw the same text. */
  locale?: string;
  /** The time zone the time is written in, such as "UTC". Defaults to "UTC", never the machine's, so a server and a browser draw the same text; pass the viewer's zone to show local time. */
  timeZone?: string;
  /** Writes the time yourself, replacing `locale` and `timeZone`. */
  formatTime?: (time: Date) => string;
  /** True while the words are still arriving: draws a caret and holds the announcement until it is complete. */
  streaming?: boolean;
  /** The text a Copy button copies, such as the reply's Markdown. Leave it out for no Copy button. */
  copyText?: string;
  /** What went wrong, such as "The reply stopped part way." Shown under the message. */
  error?: ReactNode;
  /** Adds Retry beside the error. */
  onRetry?: () => void;
  /** The words: plain text, or RichText from @canopy-design/rich-text for an assistant's Markdown. */
  children?: ReactNode;
  className?: string;
}

const DEFAULT_LOCALE = 'en-US';
const DEFAULT_ZONE = 'UTC';
const clockFormats = new Map<string, Intl.DateTimeFormat>();
function formatClock(time: Date, locale: string, timeZone: string): string {
  try {
    const key = `${locale}|${timeZone}`;
    let fmt = clockFormats.get(key);
    if (!fmt) {
      fmt = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone });
      clockFormats.set(key, fmt);
    }
    return fmt.format(time);
  } catch {
    return time.toISOString().slice(11, 16);
  }
}

/**
 * One turn of an agent conversation. Put it in a ChatPanel, which reads an assistant or system
 * message aloud once it is complete: when streaming turns false, or when it arrives whole.
 */
export function ChatMessage({ from, author, initials, time, locale = DEFAULT_LOCALE, timeZone = DEFAULT_ZONE, formatTime, streaming = false, copyText, error, onRetry, children, className }: ChatMessageProps) {
  const chat = useContext(ChatContext);
  const body = useRef<HTMLElement>(null);
  const problem = useRef<HTMLSpanElement>(null);
  const seen = useRef(false);
  const was = useRef(streaming);

  useEffect(() => {
    const first = !seen.current;
    seen.current = true;
    const finished = !first && was.current && !streaming;
    was.current = streaming;
    if (!chat || from === 'person' || streaming) return;
    if (finished || (first && chat.ready.current)) chat.announce(`${author}: ${body.current?.textContent ?? ''}`);
    // Only the change from streaming to complete, or arriving complete, says anything.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streaming]);

  const hadError = useRef(Boolean(error));
  useEffect(() => {
    const now = Boolean(error);
    if (now && !hadError.current && chat) chat.announce(`${author}: ${problem.current?.textContent ?? ''}`);
    hadError.current = now;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  const stamp = time ? (
    <time className="cn-chat-time" dateTime={time.toISOString()}>
      {formatTime ? formatTime(time) : formatClock(time, locale, timeZone)}
    </time>
  ) : null;

  if (from === 'system') {
    return (
      <div className={cx('cn-chat-msg', className)} data-from="system">
        <div className="cn-chat-notice">
          <span className="cn-visually-hidden">{author}: </span>
          <span ref={body as RefObject<HTMLSpanElement>}>{children}</span>
          {stamp}
        </div>
      </div>
    );
  }

  return (
    <article className={cx('cn-chat-msg', className)} data-from={from} aria-busy={streaming || undefined}>
      <Avatar initials={initials ?? author.slice(0, 1)} />
      <div className="cn-chat-msg-main">
        <div className="cn-chat-meta">
          <span className="cn-chat-author">{author}</span>
          {stamp}
        </div>
        <div ref={body as RefObject<HTMLDivElement>} className="cn-chat-body">
          {children}
          {streaming ? <span className="cn-chat-caret" aria-hidden="true" /> : null}
        </div>
        {error ? (
          <div className="cn-chat-error">
            <Icon name="danger" size={15} />
            <span ref={problem}>{error}</span>
            {onRetry ? (
              <Button size="sm" icon="refresh" onClick={onRetry}>
                Retry
              </Button>
            ) : null}
          </div>
        ) : null}
        {copyText != null && !streaming ? (
          <div className="cn-chat-actions">
            <CopyButton text={copyText} />
          </div>
        ) : null}
      </div>
    </article>
  );
}

function CopyButton({ text }: { text: string }) {
  const chat = useContext(ChatContext);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  const copy = () => {
    const clip = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clip) return;
    clip.writeText(text).then(
      () => {
        setCopied(true);
        chat?.announce('Copied');
      },
      () => chat?.announce('Could not copy'),
    );
  };
  // The name stays the same so voice control keeps finding it; the check mark and the announcement say it worked.
  return <IconButton icon={copied ? 'check' : 'copy'} label="Copy message" onClick={copy} />;
}

/* Tool calls */

export type ToolCallStatus = 'running' | 'done' | 'failed' | 'approval';

const TOOL_STATUS: Record<ToolCallStatus, { tone: BadgeTone; label: string }> = {
  running: { tone: 'neutral', label: 'Running' },
  done: { tone: 'success', label: 'Done' },
  failed: { tone: 'danger', label: 'Failed' },
  approval: { tone: 'warning', label: 'Needs approval' },
};

export interface ToolCallCardProps {
  /** What the agent is doing, in words, such as "Search transactions". */
  name: string;
  /** The arguments in a line, such as "“coffee” in March". */
  summary?: ReactNode;
  status: ToolCallStatus;
  /** Replaces the status badge's words, such as "Waiting for you". */
  statusLabel?: string;
  /** The result or the full arguments, shown when the card is opened. Without it the card does not open. */
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** With status approval: lets the action go ahead. */
  onApprove?: () => void;
  /** With status approval: turns the action down. */
  onReject?: () => void;
  approveLabel?: string;
  rejectLabel?: string;
  className?: string;
}

/**
 * One tool call the agent made: its name, what it was given, how it went, and the result
 * folded away. With status approval it asks the person first, with Approve and Reject buttons
 * named for the action so several cards stay apart.
 */
export function ToolCallCard({
  name,
  summary,
  status,
  statusLabel,
  children,
  open,
  defaultOpen,
  onOpenChange,
  onApprove,
  onReject,
  approveLabel = 'Approve',
  rejectLabel = 'Reject',
  className,
}: ToolCallCardProps) {
  const s = TOOL_STATUS[status];
  const lead =
    status === 'running' ? (
      <span className="cn-toolcall-lead">
        <Spinner size="sm" />
      </span>
    ) : (
      <span className="cn-toolcall-lead" aria-hidden="true">
        <Icon name="tool" size={15} />
      </span>
    );
  const badge = (
    <Badge tone={s.tone} icon={status === 'running' ? false : undefined}>
      {statusLabel ?? s.label}
    </Badge>
  );
  const approval =
    status === 'approval' && (onApprove || onReject) ? (
      <div className="cn-toolcall-approval">
        {onApprove ? (
          <Button size="sm" variant="primary" icon="check" aria-label={`${approveLabel}: ${name}`} onClick={onApprove}>
            {approveLabel}
          </Button>
        ) : null}
        {onReject ? (
          <Button size="sm" aria-label={`${rejectLabel}: ${name}`} onClick={onReject}>
            {rejectLabel}
          </Button>
        ) : null}
      </div>
    ) : null;
  return (
    <div className={cx('cn-toolcall', className)} data-status={status}>
      {children != null ? (
        <Disclosure size="sm" title={name} meta={summary} lead={lead} actions={badge} open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
          <div className="cn-toolcall-body">{children}</div>
        </Disclosure>
      ) : (
        <div className="cn-toolcall-head">
          {lead}
          <span className="cn-disclosure-text">
            <span className="cn-disclosure-title">{name}</span>
            {summary ? <span className="cn-disclosure-meta">{summary}</span> : null}
          </span>
          {badge}
        </div>
      )}
      {approval}
    </div>
  );
}

/* Suggested prompts */

export interface SuggestedPrompt {
  /** What the button says. */
  label: string;
  /** What is sent, when it differs from the label. */
  prompt?: string;
}

export interface SuggestedPromptsProps {
  prompts: (string | SuggestedPrompt)[];
  /** Called with the prompt to send or to put in the composer. */
  onPick: (prompt: string) => void;
  label?: string;
  className?: string;
}

/** A row of starting points, for an empty chat or after a reply. */
export function SuggestedPrompts({ prompts, onPick, label = 'Suggested prompts', className }: SuggestedPromptsProps) {
  if (!prompts.length) return null;
  return (
    <ul className={cx('cn-chat-prompts', className)} aria-label={label}>
      {prompts.map((p) => {
        const item = typeof p === 'string' ? { label: p } : p;
        return (
          <li key={item.label}>
            <button type="button" className="cn-chat-prompt" onClick={() => onPick(item.prompt ?? item.label)}>
              <Icon name="sparkle" size={14} />
              <span>{item.label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/* Dictation */

export type DictationError = 'denied' | 'unsupported' | 'no-speech' | 'network' | 'other';

export interface DictationHandlers {
  /** The microphone is open. Adapters that cannot tell may skip it. */
  onStart?: () => void;
  /** Words heard so far that may still change. An empty string clears them. */
  onInterim: (text: string) => void;
  /** Words that will not change, to put in the message. */
  onFinal: (text: string) => void;
  onError: (error: DictationError) => void;
  /** The session is over, after stop() or on its own. */
  onEnd: () => void;
}

export interface DictationSession {
  /** Stop listening; words already heard still arrive through onFinal. */
  stop: () => void;
}

/**
 * Where dictation comes from. Canopy ships webSpeechDictation; an app with its own
 * transcription (a server, a native bridge) writes one with the same shape.
 */
export interface DictationAdapter {
  isSupported: () => boolean;
  start: (handlers: DictationHandlers, options: { lang?: string }) => DictationSession | Promise<DictationSession>;
}

// The parts of the Web Speech API this uses. Not every TypeScript DOM library has them yet.
interface SpeechAlternative {
  transcript: string;
}
interface SpeechResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechAlternative;
}
interface SpeechResultEvent {
  resultIndex: number;
  results: { readonly length: number; [index: number]: SpeechResult };
}
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function speechRecognition(): SpeechRecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Dictation from the browser's own speech recognition (the Web Speech API), where it has one. */
export function webSpeechDictation(): DictationAdapter {
  return {
    isSupported: () => Boolean(speechRecognition()),
    start(handlers, { lang }) {
      const Ctor = speechRecognition();
      if (!Ctor) throw new Error('unsupported');
      const r = new Ctor();
      r.continuous = true;
      r.interimResults = true;
      if (lang) r.lang = lang;
      r.onstart = () => handlers.onStart?.();
      r.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i]!;
          const words = res[0]?.transcript ?? '';
          if (res.isFinal) handlers.onFinal(words);
          else interim += words;
        }
        handlers.onInterim(interim);
      };
      r.onerror = (e) => {
        // aborted follows our own stop(), so it is not a problem to report.
        if (e.error === 'aborted') return;
        handlers.onError(
          e.error === 'not-allowed' || e.error === 'service-not-allowed'
            ? 'denied'
            : e.error === 'no-speech'
              ? 'no-speech'
              : e.error === 'network'
                ? 'network'
                : e.error === 'language-not-supported'
                  ? 'unsupported'
                  : 'other',
        );
      };
      r.onend = () => handlers.onEnd();
      r.start();
      return { stop: () => r.stop() };
    },
  };
}

export type DictationStatus = 'idle' | 'starting' | 'listening' | 'unsupported' | 'denied' | 'error';

export interface UseDictationOptions {
  /** Called with each piece of finished words. */
  onFinal: (text: string) => void;
  /** Defaults to webSpeechDictation(). */
  adapter?: DictationAdapter;
  /** A BCP 47 language such as "en-GB". Defaults to the browser's. */
  lang?: string;
}

export interface DictationControls {
  status: DictationStatus;
  /** Words heard that may still change, to show while listening. */
  interim: string;
  /** Whether the adapter can run here. */
  supported: boolean;
  /** The last error, when status is error, denied or unsupported. */
  error: DictationError | null;
  start: () => void;
  stop: () => void;
  toggle: () => void;
}

const deniedError = (e: unknown) => e instanceof Error && (e.name === 'NotAllowedError' || e.name === 'SecurityError' || e.message === 'denied');

/**
 * Runs dictation: start, stop, the words heard so far and a clear state for a blocked
 * microphone or a browser without speech recognition. Pass an adapter for server
 * transcription; the default uses the Web Speech API.
 */
export function useDictation({ onFinal, adapter, lang }: UseDictationOptions): DictationControls {
  const fallback = useMemo(() => webSpeechDictation(), []);
  const source = adapter ?? fallback;
  const [status, setStatus] = useState<DictationStatus>('idle');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<DictationError | null>(null);
  const [supported, setSupported] = useState(true);
  const session = useRef<DictationSession | null>(null);
  const run = useRef(0);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  useEffect(() => {
    setSupported(source.isSupported());
  }, [source]);

  const fail = (e: DictationError) => {
    setError(e);
    setInterim('');
    setStatus(e === 'denied' ? 'denied' : e === 'unsupported' ? 'unsupported' : 'error');
  };

  const start = () => {
    if (session.current || status === 'starting') return;
    if (!source.isSupported()) {
      setSupported(false);
      fail('unsupported');
      return;
    }
    const id = ++run.current;
    const live = () => run.current === id;
    let ended = false;
    setError(null);
    setInterim('');
    setStatus('starting');
    const handlers: DictationHandlers = {
      onStart: () => live() && setStatus('listening'),
      onInterim: (t) => live() && setInterim(t),
      onFinal: (t) => {
        if (live()) setInterim('');
        const words = t.trim();
        if (words) onFinalRef.current(words);
      },
      onError: (e) => live() && fail(e),
      onEnd: () => {
        ended = true;
        if (!live()) return;
        session.current = null;
        setInterim('');
        setStatus((s) => (s === 'listening' || s === 'starting' ? 'idle' : s));
      },
    };
    Promise.resolve()
      .then(() => source.start(handlers, { lang }))
      .then(
        (s) => {
          if (!live() || ended) {
            if (!live()) s.stop();
            return;
          }
          session.current = s;
          setStatus((now) => (now === 'starting' ? 'listening' : now));
        },
        (e: unknown) => {
          if (live()) fail(deniedError(e) ? 'denied' : e instanceof Error && e.message === 'unsupported' ? 'unsupported' : 'other');
        },
      );
  };

  const stop = () => {
    run.current++;
    session.current?.stop();
    session.current = null;
    setInterim('');
    setStatus((s) => (s === 'listening' || s === 'starting' ? 'idle' : s));
  };

  // Close the microphone when the component goes away.
  useEffect(
    () => () => {
      run.current++;
      session.current?.stop();
    },
    [],
  );

  const listening = status === 'listening' || status === 'starting';
  return { status, interim, supported, error, start, stop, toggle: listening ? stop : start };
}

export interface DictationButtonProps {
  dictation: DictationControls;
  label?: string;
  disabled?: boolean;
  className?: string;
}

/** The microphone toggle. Pressed while listening. Pressing it where dictation cannot run says why instead. */
export function DictationButton({ dictation, label = 'Dictate', disabled, className }: DictationButtonProps) {
  const listening = dictation.status === 'listening' || dictation.status === 'starting';
  return (
    <button
      type="button"
      className={cx('cn-icon-btn', 'cn-chat-mic', className)}
      aria-label={label}
      title={label}
      aria-pressed={listening}
      data-unavailable={!dictation.supported || dictation.status === 'denied' ? 'true' : undefined}
      disabled={disabled}
      onClick={dictation.toggle}
    >
      <Icon name="mic" size={17} />
    </button>
  );
}

const DICTATION_MESSAGES: Partial<Record<DictationStatus, string>> = {
  starting: 'Starting the microphone…',
  listening: 'Listening…',
  denied: 'The microphone is blocked. Allow it in your browser’s site settings, then try again.',
  unsupported: 'Dictation is not available in this browser. Try another browser, or type instead.',
};

const DICTATION_ERRORS: Record<DictationError, string> = {
  denied: DICTATION_MESSAGES.denied!,
  unsupported: DICTATION_MESSAGES.unsupported!,
  'no-speech': 'Nothing was heard. Try again a little closer to the microphone.',
  network: 'Dictation lost its connection. Try again.',
  other: 'Dictation stopped. Try again.',
};

/** What dictation is doing, in words, under the composer. Announced when it changes; the words heard are shown, not read out. */
export function DictationStatusText({ dictation, className }: { dictation: DictationControls; className?: string }) {
  const message = dictation.status === 'error' ? DICTATION_ERRORS[dictation.error ?? 'other'] : DICTATION_MESSAGES[dictation.status];
  const problem = dictation.status === 'denied' || dictation.status === 'unsupported' || dictation.status === 'error';
  return (
    <div className={cx('cn-chat-dictation', className)} data-problem={problem ? 'true' : undefined}>
      <span role="status">{message ?? ''}</span>
      {dictation.interim ? (
        <span className="cn-chat-interim" aria-hidden="true">
          {dictation.interim}
        </span>
      ) : null}
    </div>
  );
}

/* Composer */

/** What ChatComposer hands its field. The props match RichTextField's, so `renderField={(f) => <RichTextField {...f} tools="basic" />}` works. */
export interface ChatComposerFieldProps {
  label: string;
  hideLabel: true;
  value: string;
  onChange: (value: string) => void;
  /** Enter sends. */
  onSubmit: () => void;
  placeholder?: string;
  disabled?: boolean;
}

export interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  /** Sends what is typed. Still called while working, so the app chooses to queue the message or interrupt with it. */
  onSend: () => void;
  /** True while the agent answers: Stop shows in place of Send (and beside it once there is something to send). */
  working?: boolean;
  /** Stops the agent. */
  onInterrupt?: () => void;
  /** Whether there is something to send. Defaults to the text not being blank; pass true when only files are attached. */
  canSend?: boolean;
  /** Names the field for assistive technology. */
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Files waiting to go, above the field, such as AttachedFiles from @canopy-design/rich-text. */
  attachments?: ReactNode;
  /** Buttons at the start of the row under the field, such as Attach. */
  tools?: ReactNode;
  /** Adds the microphone: true for the browser's speech recognition, or your own adapter. */
  dictation?: boolean | DictationAdapter;
  /** A BCP 47 language for dictation. */
  lang?: string;
  /** Draws the text field. Defaults to a plain text box that grows to eight lines. */
  renderField?: (field: ChatComposerFieldProps) => ReactNode;
  sendLabel?: string;
  stopLabel?: string;
  className?: string;
}

/** Joins dictated words onto what is typed, with one space between. */
export function appendDictation(value: string, words: string) {
  if (!words) return value;
  if (!value || /\s$/.test(value)) return value + words;
  return `${value} ${words}`;
}

function PlainField({ label, value, onChange, onSubmit, placeholder, disabled }: ChatComposerFieldProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      className="cn-input cn-chat-textarea"
      rows={1}
      aria-label={label}
      placeholder={placeholder}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        // Shift+Enter breaks the line; Enter while an input method is composing finishes the word.
        if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
        e.preventDefault();
        onSubmit();
      }}
    />
  );
}

/**
 * The message box of an agent chat: a field where Enter sends and Shift+Enter breaks the
 * line, files above it, tools and the microphone under it, and Send, which becomes Stop while
 * the agent works. The person can keep typing while it works. Focus goes back to the field
 * after Send or Stop.
 */
export function ChatComposer({
  value,
  onChange,
  onSend,
  working = false,
  onInterrupt,
  canSend,
  label = 'Message',
  placeholder = 'Ask anything',
  disabled,
  attachments,
  tools,
  dictation,
  lang,
  renderField,
  sendLabel = 'Send',
  stopLabel = 'Stop',
  className,
}: ChatComposerProps) {
  const root = useRef<HTMLDivElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const adapter = typeof dictation === 'object' ? dictation : undefined;
  const voice = useDictation({ adapter, lang, onFinal: (words) => onChangeRef.current(appendDictation(valueRef.current, words)) });
  const sendable = !disabled && (canSend ?? value.trim() !== '');

  const send = () => {
    if (!sendable) return;
    if (voice.status === 'listening' || voice.status === 'starting') voice.stop();
    onSend();
    focusField(root.current);
  };
  const interrupt = () => {
    onInterrupt?.();
    // Stop goes away once the agent stops, so focus moves on to somewhere useful.
    focusField(root.current);
  };

  const field: ChatComposerFieldProps = { label, hideLabel: true, value, onChange, onSubmit: send, placeholder, disabled };
  const showStop = working && onInterrupt;
  return (
    <div ref={root} className={cx('cn-chat-composer', className)} data-disabled={disabled ? 'true' : undefined}>
      {attachments ? <div className="cn-chat-attachments">{attachments}</div> : null}
      <div className="cn-chat-field">{renderField ? renderField(field) : <PlainField {...field} />}</div>
      <div className="cn-chat-bar">
        <div className="cn-chat-tools">
          {tools}
          {dictation ? <DictationButton dictation={voice} disabled={disabled} /> : null}
        </div>
        <div className="cn-chat-send">
          {showStop ? (
            <Button size="sm" variant="dark" icon="stop" onClick={interrupt}>
              {stopLabel}
            </Button>
          ) : null}
          {!showStop || value.trim() !== '' || canSend ? (
            <Button size="sm" variant="primary" icon="send" onClick={send} disabled={!sendable}>
              {sendLabel}
            </Button>
          ) : null}
        </div>
      </div>
      {dictation ? <DictationStatusText dictation={voice} /> : null}
    </div>
  );
}
