import { useEffect, useRef } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CircleX,
  Info,
  LoaderCircle,
  Maximize2,
  Minimize2,
  RotateCw,
  Terminal,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import type { CompileIssue, LogEntry, PreviewStatus } from '../lib/types';

interface PreviewPaneProps {
  frameRef: { current: HTMLIFrameElement | null };
  frameKey: string;
  documentHtml: string;
  empty: boolean;
  status: PreviewStatus;
  issues: CompileIssue[];
  logs: LogEntry[];
  consoleOpen: boolean;
  fullscreen: boolean;
  onToggleConsole: () => void;
  onClearLogs: () => void;
  onReload: () => void;
  onToggleFullscreen: () => void;
  onFrameLoad: () => void;
}

function formatClock(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function LogIcon({ level }: { level: LogEntry['level'] }) {
  if (level === 'error' || level === 'compile') {
    return <CircleX size={13} strokeWidth={2.2} aria-hidden="true" />;
  }
  if (level === 'warn') {
    return <TriangleAlert size={13} strokeWidth={2.2} aria-hidden="true" />;
  }
  if (level === 'info') {
    return <Info size={13} strokeWidth={2.2} aria-hidden="true" />;
  }
  return <Terminal size={12} strokeWidth={2.2} aria-hidden="true" />;
}

export function PreviewPane({
  frameRef,
  frameKey,
  documentHtml,
  empty,
  status,
  issues,
  logs,
  consoleOpen,
  fullscreen,
  onToggleConsole,
  onClearLogs,
  onReload,
  onToggleFullscreen,
  onFrameLoad,
}: PreviewPaneProps) {
  const consoleBodyRef = useRef<HTMLDivElement>(null);
  const errorCount = logs.filter((entry) => entry.level === 'error' || entry.level === 'compile').length;
  const warnCount = logs.filter((entry) => entry.level === 'warn').length;

  let statusKind: 'live' | 'updating' | 'error' | 'paused' = 'live';
  let statusLabel = 'Live';
  if (status === 'paused') {
    statusKind = 'paused';
    statusLabel = 'Paused';
  } else if (status === 'updating' || status === 'idle') {
    statusKind = 'updating';
    statusLabel = 'Updating';
  } else if (logs.some((entry) => entry.level === 'error')) {
    statusKind = 'error';
    statusLabel = 'Error';
  }

  useEffect(() => {
    const body = consoleBodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [logs, consoleOpen]);

  const firstIssue = issues[0];
  const paused = status === 'paused';
  const starting = (status === 'updating' || status === 'idle') && (!documentHtml || empty);
  const showOverlay = !documentHtml || paused || empty;

  return (
    <section
      className={`preview-panel${fullscreen ? ' is-fullscreen' : ''}`}
      aria-label="Live preview"
    >
      <header className="preview-head">
        <div className="preview-head__left">
          <span className="window-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="preview-title">Preview</span>
          <span
            className={`preview-status preview-status--${statusKind}`}
            role="status"
            aria-live="polite"
          >
            {statusKind === 'updating' ? (
              <LoaderCircle size={11} className="spin" aria-hidden="true" />
            ) : (
              <span className="preview-status__dot" aria-hidden="true" />
            )}
            {statusLabel}
          </span>
        </div>

        <div className="preview-head__actions">
          <button
            type="button"
            className="icon-btn icon-btn--small"
            onClick={onReload}
            title="Reload preview"
            aria-label="Reload preview"
          >
            <RotateCw size={15} strokeWidth={2.1} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--small"
            onClick={onToggleFullscreen}
            title={fullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen preview'}
            aria-label={fullscreen ? 'Exit fullscreen preview' : 'Fullscreen preview'}
            aria-pressed={fullscreen}
          >
            {fullscreen ? (
              <Minimize2 size={15} strokeWidth={2.1} aria-hidden="true" />
            ) : (
              <Maximize2 size={15} strokeWidth={2.1} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <div className="preview-stage">
        {documentHtml && (
          <iframe
            key={frameKey}
            ref={frameRef}
            className="preview-frame"
            title="Pen preview"
            sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-pointer-lock"
            srcDoc={documentHtml}
            onLoad={onFrameLoad}
          />
        )}

        {showOverlay && (
          <div
            className={`preview-overlay${paused ? ' preview-overlay--paused' : ''}`}
            role={paused ? 'alert' : 'status'}
          >
            {paused ? (
              <div className="preview-message preview-message--error">
                <span className="preview-message__icon preview-message__icon--error">
                  <CircleX size={20} strokeWidth={2.1} aria-hidden="true" />
                </span>
                <strong>Preview paused</strong>
                <p>
                  Fix the {firstIssue?.source ?? 'compile'} error to run this pen again.
                  {issues.length > 1 ? ` ${issues.length} errors in total.` : ''}
                </p>
                {firstIssue && (
                  <code className="preview-message__snippet">{firstIssue.message}</code>
                )}
                {!consoleOpen && (
                  <button type="button" className="btn btn--small" onClick={onToggleConsole}>
                    Show console
                  </button>
                )}
              </div>
            ) : starting ? (
              <div className="preview-message">
                <LoaderCircle size={22} className="spin preview-message__spinner" aria-hidden="true" />
                <strong>Starting preview…</strong>
                <p>Compiling your code in the browser.</p>
              </div>
            ) : (
              <div className="preview-message">
                <span className="preview-message__icon">
                  <Terminal size={20} strokeWidth={2} aria-hidden="true" />
                </span>
                <strong>Your preview appears here.</strong>
                <p>Start typing in any editor. Your pen runs automatically as you type.</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="console-dock">
        <div className="console-bar">
          <button
            type="button"
            className="console-toggle"
            onClick={onToggleConsole}
            aria-expanded={consoleOpen}
            aria-controls="preview-console"
          >
            <Terminal size={13} strokeWidth={2.2} aria-hidden="true" />
            <span>Console</span>
            {errorCount > 0 && (
              <span className="console-count console-count--error" title={`${errorCount} errors`}>
                {errorCount}
              </span>
            )}
            {warnCount > 0 && (
              <span className="console-count console-count--warn" title={`${warnCount} warnings`}>
                {warnCount}
              </span>
            )}
            {errorCount === 0 && warnCount === 0 && logs.length > 0 && (
              <span className="console-count" title={`${logs.length} messages`}>
                {logs.length}
              </span>
            )}
            <span className="console-toggle__chevron" aria-hidden="true">
              {consoleOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </span>
          </button>

          {logs.length > 0 && (
            <button
              type="button"
              className="console-clear"
              onClick={onClearLogs}
              title="Clear console"
            >
              <Trash2 size={12} strokeWidth={2.1} aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {consoleOpen && (
          <div
            ref={consoleBodyRef}
            className="console-body"
            id="preview-console"
            role="log"
            aria-label="Console output"
          >
            {logs.length === 0 ? (
              <div className="console-empty">
                <Terminal size={15} strokeWidth={2} aria-hidden="true" />
                <span>
                  No logs yet. Use <code>console.log()</code> in your JS to inspect values.
                </span>
              </div>
            ) : (
              logs.map((entry) => (
                <div key={entry.id} className={`console-row console-row--${entry.level}`}>
                  <span className="console-row__icon">
                    <LogIcon level={entry.level} />
                  </span>
                  <span className="console-row__text">
                    {entry.level === 'compile' && (
                      <span className="console-row__tag">{entry.source} error</span>
                    )}
                    {entry.text}
                  </span>
                  <time
                    className="console-row__time"
                    dateTime={new Date(entry.time).toISOString()}
                  >
                    {formatClock(entry.time)}
                  </time>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </section>
  );
}
