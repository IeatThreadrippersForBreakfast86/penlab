import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { EditorsRegion } from './components/EditorsRegion';
import { LibraryDialog } from './components/LibraryDialog';
import { PensDialog } from './components/PensDialog';
import { PreviewPane } from './components/PreviewPane';
import { ShareDialog } from './components/ShareDialog';
import { Toast, type ToastMessage } from './components/Toast';
import { TopBar } from './components/TopBar';
import { WorkBar } from './components/WorkBar';
import { STARTER_PEN, createBlankPen } from './data/templates';
import { copyText, downloadFile } from './lib/browser';
import {
  buildExportDocument,
  buildPreviewDocument,
  compilePen,
} from './lib/compile';
import {
  isCssLanguage,
  isHtmlLanguage,
  isJsLanguage,
  languageLabel,
} from './lib/languages';
import {
  buildShareUrl,
  clearAddressHash,
  loadPens,
  loadSettings,
  makeId,
  MAX_SAVED_PENS,
  penSignature,
  persistPens,
  persistSettings,
  readShareHash,
  slugify,
  snapshotOf,
} from './lib/pen';
import type {
  AnyLanguage,
  CompileIssue,
  CustomLink,
  EditorPane,
  HtmlLanguage,
  CssLanguage,
  JsLanguage,
  Layout,
  LogEntry,
  LogLevel,
  ModalKind,
  PenSnapshot,
  PreviewStatus,
  SavedPen,
  Settings,
  Theme,
  ToastTone,
} from './lib/types';

interface InitialState {
  pen: PenSnapshot;
  fromShare: boolean;
  badShare: boolean;
}

function buildInitialState(): InitialState {
  if (window.location.hash.startsWith('#pen=')) {
    const shared = readShareHash(window.location.hash);
    if (shared) return { pen: shared, fromShare: true, badShare: false };
    return { pen: STARTER_PEN, fromShare: false, badShare: true };
  }
  return { pen: STARTER_PEN, fromShare: false, badShare: false };
}

function issueLogs(issues: CompileIssue[]): LogEntry[] {
  const now = Date.now();
  return issues.map((issue) => ({
    id: makeId('log'),
    level: 'compile',
    source: issue.source,
    text: issue.message,
    time: now,
  }));
}

function buildSourceBundle(pen: PenSnapshot): string {
  const htmlLabel = languageLabel('html', pen.htmlLang);
  const cssLabel = languageLabel('css', pen.cssLang);
  const jsLabel = languageLabel('js', pen.jsLang);
  const jsComment = pen.jsLang === 'coffeescript' ? '#' : '//';
  return [
    `<!-- ${htmlLabel} -->\n${pen.html}`,
    `/* ${cssLabel} */\n${pen.css}`,
    `${jsComment} ${jsLabel}\n${pen.js}`,
  ].join('\n\n');
}

const EDITOR_DELAY_MS = 420;

export default function App() {
  const initialRef = useRef<InitialState | null>(null);
  if (initialRef.current === null) initialRef.current = buildInitialState();
  const initial = initialRef.current;

  const [name, setName] = useState(initial.pen.name);
  const [html, setHtml] = useState(initial.pen.html);
  const [css, setCss] = useState(initial.pen.css);
  const [js, setJs] = useState(initial.pen.js);
  const [htmlLang, setHtmlLang] = useState<HtmlLanguage>(initial.pen.htmlLang);
  const [cssLang, setCssLang] = useState<CssLanguage>(initial.pen.cssLang);
  const [jsLang, setJsLang] = useState<JsLanguage>(initial.pen.jsLang);
  const [libraries, setLibraries] = useState<string[]>([...initial.pen.libraries]);
  const [customLinks, setCustomLinks] = useState<CustomLink[]>(
    initial.pen.customLinks.map((link) => ({ ...link })),
  );
  const [activePane, setActivePane] = useState<EditorPane>('html');
  const [editorEpoch, setEditorEpoch] = useState(0);

  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [pens, setPens] = useState<SavedPen[]>(loadPens);
  const pensRef = useRef<SavedPen[]>(pens);
  pensRef.current = pens;

  const [currentPenId, setCurrentPenId] = useState<string | null>(null);
  const [savedSignature, setSavedSignature] = useState(() => penSignature(initial.pen));
  const [modal, setModal] = useState<ModalKind>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [autoSaveFailed, setAutoSaveFailed] = useState(false);

  const [previewDocument, setPreviewDocument] = useState('');
  const [frameNonce, setFrameNonce] = useState('');
  const [previewStatus, setPreviewStatus] = useState<PreviewStatus>('idle');
  const [compileIssues, setCompileIssues] = useState<CompileIssue[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [consoleOpen, setConsoleOpen] = useState<boolean>(
    () => window.matchMedia('(min-width: 1100px) and (min-height: 640px)').matches,
  );
  const [refreshTick, setRefreshTick] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const latestRunRef = useRef('');
  const runSequenceRef = useRef(0);
  const skipDebounceRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const storageWarnedRef = useRef(false);
  const nameRef = useRef(name);
  nameRef.current = name;

  const snapshot = useMemo<PenSnapshot>(
    () => ({
      name,
      html,
      css,
      js,
      htmlLang,
      cssLang,
      jsLang,
      libraries,
      customLinks,
    }),
    [name, html, css, js, htmlLang, cssLang, jsLang, libraries, customLinks],
  );

  const signature = useMemo(() => penSignature(snapshot), [snapshot]);
  const isDirty = signature !== savedSignature;

  const compileInput = useMemo(
    () => ({
      html,
      css,
      js,
      htmlLang,
      cssLang,
      jsLang,
      libraries,
      customLinks,
    }),
    [html, css, js, htmlLang, cssLang, jsLang, libraries, customLinks],
  );

  const notify = useCallback((message: string, tone: ToastTone = 'default') => {
    setToast({ id: Date.now(), message, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    [],
  );

  const applySnapshot = useCallback((pen: PenSnapshot) => {
    setName(pen.name);
    setHtml(pen.html);
    setCss(pen.css);
    setJs(pen.js);
    setHtmlLang(pen.htmlLang);
    setCssLang(pen.cssLang);
    setJsLang(pen.jsLang);
    setLibraries([...pen.libraries]);
    setCustomLinks(pen.customLinks.map((link) => ({ ...link })));
    setEditorEpoch((value) => value + 1);
    setAutoSaveFailed(false);
  }, []);

  // Theme, settings, and pen title follow the app state.
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    persistSettings(settings);
  }, [settings]);

  useEffect(() => {
    document.title = `${name.trim() || 'Untitled pen'} — Penlab`;
  }, [name]);

  useEffect(() => {
    if (initialRef.current?.fromShare || initialRef.current?.badShare) {
      clearAddressHash();
    }
    if (initialRef.current?.fromShare) {
      notify('Opened shared pen', 'success');
    } else if (initialRef.current?.badShare) {
      notify('That share link could not be read.', 'error');
    }
    // Only run for the first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Messages from the sandboxed preview.
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const frame = frameRef.current;
      if (!frame || event.source !== frame.contentWindow) return;
      const data = event.data as
        | {
            source?: unknown;
            runId?: unknown;
            type?: unknown;
            level?: unknown;
            text?: unknown;
          }
        | null;
      if (
        !data ||
        data.source !== 'penlab-preview' ||
        data.runId !== latestRunRef.current
      ) {
        return;
      }
      if (data.type === 'escape') {
        setFullscreen(false);
        return;
      }
      if (data.type === 'clear') {
        setLogs([]);
        return;
      }
      if (data.type === 'console' && typeof data.text === 'string') {
        const level: LogLevel =
          data.level === 'error' ||
          data.level === 'warn' ||
          data.level === 'info' ||
          data.level === 'debug'
            ? data.level
            : 'log';
        const entry: LogEntry = {
          id: makeId('log'),
          level,
          source: 'console',
          text: data.text,
          time: Date.now(),
        };
        setLogs((previous) => {
          const next = [...previous, entry];
          return next.length > 150 ? next.slice(next.length - 150) : next;
        });
        if (level === 'error') setConsoleOpen(true);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Debounced auto-run. Every run gets a fresh id so late results are ignored.
  useEffect(() => {
    const runId = `run-${++runSequenceRef.current}`;
    latestRunRef.current = runId;
    setPreviewStatus('updating');

    const delay = skipDebounceRef.current ? 0 : EDITOR_DELAY_MS;
    skipDebounceRef.current = false;

    const timer = window.setTimeout(async () => {
      const result = await compilePen({
        ...compileInput,
        name: nameRef.current,
      });
      if (latestRunRef.current !== runId) return;

      if (result.issues.length > 0) {
        setCompileIssues(result.issues);
        setLogs(issueLogs(result.issues));
        setPreviewStatus('paused');
        setConsoleOpen(true);
        return;
      }

      setCompileIssues([]);
      setLogs([]);
      setPreviewDocument(
        buildPreviewDocument({
          result,
          libraryIds: compileInput.libraries,
          customLinks: compileInput.customLinks,
          title: nameRef.current.trim() || 'Penlab preview',
          runId,
        }),
      );
      setFrameNonce(runId);
      setPreviewStatus('updating');
    }, delay);

    return () => window.clearTimeout(timer);
  }, [compileInput, refreshTick]);

  const handleFrameLoad = useCallback((runId: string) => {
    if (runId === latestRunRef.current) {
      setPreviewStatus((previous) => (previous === 'paused' ? previous : 'live'));
    }
  }, []);

  const saveCurrentSilently = useCallback((): boolean => {
    if (!currentPenId || signature === savedSignature) return true;
    const existing = pensRef.current.find((pen) => pen.id === currentPenId);
    if (!existing) return true;

    const cleanSnapshot: PenSnapshot = {
      ...snapshot,
      name: name.trim() || existing.name,
    };
    const savedPen: SavedPen = {
      ...cleanSnapshot,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: Date.now(),
    };
    const next = pensRef.current.map((pen) =>
      pen.id === existing.id ? savedPen : pen,
    );

    if (!persistPens(next)) {
      setAutoSaveFailed(true);
      if (!storageWarnedRef.current) {
        storageWarnedRef.current = true;
        notify(
          'Browser storage is full. Use Share or Download to keep this pen.',
          'error',
        );
      }
      return false;
    }

    storageWarnedRef.current = false;
    setAutoSaveFailed(false);
    pensRef.current = next;
    setPens(next);
    setSavedSignature(penSignature(cleanSnapshot));
    return true;
  }, [currentPenId, signature, savedSignature, snapshot, name, notify]);

  // Flush saved pens, or ask before replacing an unsaved draft.
  const prepareToReplace = useCallback(
    (confirmMessage: string): boolean => {
      if (currentPenId) return saveCurrentSilently();
      if (!isDirty) return true;
      return window.confirm(confirmMessage);
    },
    [currentPenId, isDirty, saveCurrentSilently],
  );

  // A pasted share link opens without a reload, using the same guard as New and Open.
  useEffect(() => {
    const handleHashChange = () => {
      if (!window.location.hash.startsWith('#pen=')) return;
      const shared = readShareHash(window.location.hash);
      clearAddressHash();
      if (!shared) {
        notify('That share link could not be read.', 'error');
        return;
      }
      if (!prepareToReplace('Discard your unsaved changes and open this shared pen?')) {
        notify('Kept your current pen.');
        return;
      }
      applySnapshot(shared);
      setCurrentPenId(null);
      setSavedSignature(penSignature(shared));
      setActivePane('html');
      setModal(null);
      notify('Opened shared pen', 'success');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [applySnapshot, notify, prepareToReplace]);

  // Saved pens update on their own after the first save.
  useEffect(() => {
    if (!currentPenId || signature === savedSignature || !name.trim()) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      saveCurrentSilently();
    }, 420);
    return () => window.clearTimeout(timer);
  }, [currentPenId, signature, savedSignature, name, saveCurrentSilently]);

  const handleSave = useCallback(() => {
    if (modal) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      nameInputRef.current?.focus();
      notify('Give your pen a name before saving.', 'error');
      return;
    }

    const cleanSnapshot: PenSnapshot = { ...snapshot, name: trimmedName };
    const now = Date.now();
    const existing = currentPenId
      ? pensRef.current.find((pen) => pen.id === currentPenId)
      : undefined;

    let next: SavedPen[];
    let savedId: string;

    if (existing) {
      const savedPen: SavedPen = {
        ...cleanSnapshot,
        id: existing.id,
        createdAt: existing.createdAt,
        updatedAt: now,
      };
      next = pensRef.current.map((pen) => (pen.id === existing.id ? savedPen : pen));
      savedId = existing.id;
    } else {
      savedId = makeId('pen');
      const savedPen: SavedPen = {
        ...cleanSnapshot,
        id: savedId,
        createdAt: now,
        updatedAt: now,
      };
      next = [savedPen, ...pensRef.current]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, MAX_SAVED_PENS);
    }

    if (!persistPens(next)) {
      setAutoSaveFailed(true);
      notify(
        'Browser storage is full. Use Share or Download to keep this pen.',
        'error',
      );
      return;
    }

    storageWarnedRef.current = false;
    setAutoSaveFailed(false);
    pensRef.current = next;
    setPens(next);
    setCurrentPenId(savedId);
    setSavedSignature(penSignature(cleanSnapshot));
    if (name !== trimmedName) setName(trimmedName);
    notify(existing ? 'Pen saved' : 'Saved to this browser', 'success');
  }, [modal, name, snapshot, currentPenId, notify]);

  // Ctrl/Cmd+S saves, just like a desktop editor.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        event.key.toLowerCase() === 's'
      ) {
        event.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSave]);

  // Esc leaves fullscreen preview.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && fullscreen && !modal) {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fullscreen, modal]);

  // Keep keyboard focus inside the fullscreen preview by disabling the rest of the app.
  useEffect(() => {
    const regions = document.querySelectorAll<HTMLElement>(
      '.topbar, .workbar, .editors-region',
    );
    regions.forEach((region) => {
      if (fullscreen) region.setAttribute('inert', '');
      else region.removeAttribute('inert');
    });
    return () => {
      regions.forEach((region) => region.removeAttribute('inert'));
    };
  }, [fullscreen]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((previous) => {
      const next = { ...previous, ...patch };
      if (typeof patch.fontSize === 'number') {
        next.fontSize = Math.min(22, Math.max(11, patch.fontSize));
      }
      return next;
    });
  }, []);

  const handleValueChange = useCallback((pane: EditorPane, value: string) => {
    if (pane === 'html') setHtml(value);
    else if (pane === 'css') setCss(value);
    else setJs(value);
  }, []);

  const handleLanguageChange = useCallback((pane: EditorPane, language: AnyLanguage) => {
    if (pane === 'html' && isHtmlLanguage(language)) setHtmlLang(language);
    else if (pane === 'css' && isCssLanguage(language)) setCssLang(language);
    else if (pane === 'js' && isJsLanguage(language)) setJsLang(language);
  }, []);

  const handleSelectPane = useCallback((pane: EditorPane) => {
    setActivePane(pane);
    window.requestAnimationFrame(() => {
      const editor = document.querySelector<HTMLElement>(`#pane-${pane} .cm-content`);
      editor?.focus({ preventScroll: true });
    });
  }, []);

  const handleActivatePane = useCallback((pane: EditorPane) => {
    setActivePane(pane);
  }, []);

  const handleCopyPane = useCallback(
    async (pane: EditorPane) => {
      const content = pane === 'html' ? html : pane === 'css' ? css : js;
      const language = pane === 'html' ? htmlLang : pane === 'css' ? cssLang : jsLang;
      const label = languageLabel(pane, language);
      if (!content) {
        notify(`There is no ${label} code to copy yet.`);
        return;
      }
      const copied = await copyText(content);
      notify(
        copied ? `Copied ${label} to the clipboard` : `Copy failed. Select the ${label} code and copy it manually.`,
        copied ? 'success' : 'error',
      );
    },
    [html, css, js, htmlLang, cssLang, jsLang, notify],
  );

  const handleCopyAll = useCallback(async () => {
    const copied = await copyText(buildSourceBundle(snapshot));
    notify(
      copied
        ? 'Copied HTML, CSS and JS to the clipboard'
        : 'Copy failed. Select the code in each editor and copy it manually.',
      copied ? 'success' : 'error',
    );
  }, [snapshot, notify]);

  const handleDownload = useCallback(async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const result = await compilePen(snapshot);
      if (result.issues.length > 0) {
        setCompileIssues(result.issues);
        setLogs(issueLogs(result.issues));
        setPreviewStatus('paused');
        setConsoleOpen(true);
        notify('Fix the compile errors before downloading.', 'error');
        return;
      }
      const title = name.trim() || 'Penlab pen';
      const exportHtml = buildExportDocument(
        result,
        snapshot.libraries,
        snapshot.customLinks,
        title,
      );
      downloadFile(`${slugify(title)}.html`, exportHtml, 'text/html;charset=utf-8');
      notify('Downloaded one HTML file', 'success');
    } catch {
      notify('Something went wrong while building the HTML file.', 'error');
    } finally {
      setDownloading(false);
    }
  }, [downloading, snapshot, name, notify]);

  const handleReload = useCallback(() => {
    skipDebounceRef.current = true;
    setRefreshTick((value) => value + 1);
  }, []);

  const handleNew = useCallback(() => {
    if (
      !prepareToReplace('Discard your unsaved changes and start a new pen?')
    ) {
      return;
    }
    const blank = createBlankPen();
    applySnapshot(blank);
    setCurrentPenId(null);
    setSavedSignature(penSignature(blank));
    setActivePane('html');
    setModal(null);
    clearAddressHash();
    notify('New blank pen ready');
  }, [prepareToReplace, applySnapshot, notify]);

  const handleOpenPen = useCallback(
    (id: string) => {
      const target = pensRef.current.find((pen) => pen.id === id);
      if (!target) return;
      if (id === currentPenId) {
        setModal(null);
        return;
      }
      if (!prepareToReplace('Discard your unsaved changes and open this pen?')) {
        return;
      }
      applySnapshot(snapshotOf(target));
      setCurrentPenId(target.id);
      setSavedSignature(penSignature(target));
      setActivePane('html');
      setModal(null);
      clearAddressHash();
      notify(`Opened “${target.name}”`, 'success');
    },
    [currentPenId, prepareToReplace, applySnapshot, notify],
  );

  const handleDeletePen = useCallback(
    (id: string): boolean => {
      const target = pensRef.current.find((pen) => pen.id === id);
      if (!target) return true;
      const confirmed = window.confirm(
        `Delete “${target.name}”? This cannot be undone.`,
      );
      if (!confirmed) return true;
      const next = pensRef.current.filter((pen) => pen.id !== id);
      if (!persistPens(next)) return false;
      pensRef.current = next;
      setPens(next);
      if (currentPenId === id) {
        setCurrentPenId(null);
        setSavedSignature('__deleted__');
      }
      return true;
    },
    [currentPenId],
  );

  const handleToggleLibrary = useCallback((id: string) => {
    setLibraries((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  }, []);

  const handleAddCustomLink = useCallback((link: CustomLink) => {
    setCustomLinks((previous) => [...previous, link]);
  }, []);

  const handleRemoveCustomLink = useCallback((id: string) => {
    setCustomLinks((previous) => previous.filter((link) => link.id !== id));
  }, []);

  const handleLayoutChange = useCallback(
    (layout: Layout) => updateSettings({ layout }),
    [updateSettings],
  );
  const handleThemeChange = useCallback(
    (theme: Theme) => updateSettings({ theme }),
    [updateSettings],
  );
  const handleFontSizeChange = useCallback(
    (fontSize: number) => updateSettings({ fontSize }),
    [updateSettings],
  );

  let saveLabel = 'Draft';
  let saveTone: 'saved' | 'saving' | 'draft' | 'unsaved' = 'draft';
  if (currentPenId) {
    if (!isDirty) {
      saveLabel = 'Saved';
      saveTone = 'saved';
    } else if (!name.trim()) {
      saveLabel = 'Unsaved';
      saveTone = 'unsaved';
    } else if (autoSaveFailed) {
      saveLabel = 'Not saved';
      saveTone = 'unsaved';
    } else {
      saveLabel = 'Saving…';
      saveTone = 'saving';
    }
  } else if (isDirty) {
    saveLabel = 'Unsaved';
    saveTone = 'unsaved';
  }

  const shareUrl = useMemo(
    () => (modal === 'share' ? buildShareUrl(snapshot) : ''),
    [modal, snapshot],
  );

  const libraryCount = libraries.length + customLinks.length;
  const appStyle = {
    '--editor-font-size': `${settings.fontSize}px`,
  } as CSSProperties;

  return (
    <div className="app" style={appStyle} data-theme-ready="true">
      <TopBar
        name={name}
        onNameChange={setName}
        nameInputRef={nameInputRef}
        saveLabel={saveLabel}
        saveTone={saveTone}
        onNew={handleNew}
        onOpenPens={() => setModal('pens')}
        onSave={handleSave}
        onShare={() => setModal('share')}
        onCopyAll={handleCopyAll}
        onDownload={handleDownload}
        downloading={downloading}
      />

      <main className="workspace-shell">
        <WorkBar
          layout={settings.layout}
          theme={settings.theme}
          fontSize={settings.fontSize}
          libraryCount={libraryCount}
          onLayoutChange={handleLayoutChange}
          onThemeChange={handleThemeChange}
          onFontSizeChange={handleFontSizeChange}
          onOpenLibraries={() => setModal('libraries')}
        />

        <div className={`workspace layout-${settings.layout}`}>
          <EditorsRegion
            key={editorEpoch}
            activePane={activePane}
            values={{ html, css, js }}
            languages={{ html: htmlLang, css: cssLang, js: jsLang }}
            onSelectPane={handleSelectPane}
            onActivatePane={handleActivatePane}
            onValueChange={handleValueChange}
            onLanguageChange={handleLanguageChange}
            onCopyPane={handleCopyPane}
          />

          <PreviewPane
            frameRef={frameRef}
            frameKey={frameNonce}
            documentHtml={previewDocument}
            empty={!html.trim() && !css.trim() && !js.trim()}
            status={previewStatus}
            issues={compileIssues}
            logs={logs}
            consoleOpen={consoleOpen}
            fullscreen={fullscreen}
            onToggleConsole={() => setConsoleOpen((value) => !value)}
            onClearLogs={() => setLogs([])}
            onReload={handleReload}
            onToggleFullscreen={() => setFullscreen((value) => !value)}
            onFrameLoad={() => handleFrameLoad(frameNonce)}
          />
        </div>
      </main>

      {modal === 'libraries' && (
        <LibraryDialog
          selectedIds={libraries}
          customLinks={customLinks}
          onToggleLibrary={handleToggleLibrary}
          onAddCustomLink={handleAddCustomLink}
          onRemoveCustomLink={handleRemoveCustomLink}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'pens' && (
        <PensDialog
          pens={pens}
          currentPenId={currentPenId}
          onOpen={handleOpenPen}
          onDelete={handleDeletePen}
          onNew={handleNew}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'share' && (
        <ShareDialog shareUrl={shareUrl} onClose={() => setModal(null)} />
      )}

      <Toast toast={toast} />
    </div>
  );
}
