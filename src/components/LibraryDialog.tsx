import { useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Check, Library, Plus, Search, Trash2, X } from 'lucide-react';
import { Modal } from './Modal';
import { LIBRARIES } from '../data/libraries';
import { MAX_CUSTOM_LINKS, makeId, normalizeHttpsUrl } from '../lib/pen';
import type { CustomLink, LinkKind } from '../lib/types';

interface LibraryDialogProps {
  selectedIds: string[];
  customLinks: CustomLink[];
  onToggleLibrary: (id: string) => void;
  onAddCustomLink: (link: CustomLink) => void;
  onRemoveCustomLink: (id: string) => void;
  onClose: () => void;
}


export function LibraryDialog({
  selectedIds,
  customLinks,
  onToggleLibrary,
  onAddCustomLink,
  onRemoveCustomLink,
  onClose,
}: LibraryDialogProps) {
  const [search, setSearch] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customKind, setCustomKind] = useState<LinkKind>('js');
  const [customError, setCustomError] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const query = search.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!query) return LIBRARIES;
    return LIBRARIES.filter((library) =>
      [library.name, library.description, library.category, ...library.tags]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }, [query]);

  const handleAddCustom = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanUrl = normalizeHttpsUrl(customUrl);
    if (!cleanUrl) {
      setCustomError('Enter a full link that starts with https://');
      return;
    }
    if (customLinks.length >= MAX_CUSTOM_LINKS) {
      setCustomError(`You can add up to ${MAX_CUSTOM_LINKS} custom links.`);
      return;
    }
    if (customLinks.some((link) => link.url === cleanUrl)) {
      setCustomError('That link is already in your list.');
      return;
    }
    onAddCustomLink({ id: makeId('link'), url: cleanUrl, kind: customKind });
    setCustomUrl('');
    setCustomError('');
  };

  return (
    <Modal titleId="library-dialog-title" size="lg" onClose={onClose}>
      <div className="modal-head">
        <div className="modal-head__title">
          <span className="modal-head__icon">
            <Library size={17} strokeWidth={2.1} aria-hidden="true" />
          </span>
          <div>
            <h2 id="library-dialog-title">Add libraries</h2>
            <p>Pick from the list or add a CDN link. Changes apply right away.</p>
          </div>
        </div>
        <button
          type="button"
          className="icon-btn modal-close"
          data-modal-close
          onClick={onClose}
          aria-label="Close libraries"
        >
          <X size={17} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <div className="library-search">
        <Search size={16} strokeWidth={2.1} aria-hidden="true" />
        <input
          ref={searchRef}
          data-modal-autofocus
          type="text"
          inputMode="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search React, Bootstrap, Tailwind, Three.js…"
          aria-label="Search libraries"
          autoComplete="off"
          spellCheck={false}
        />
        {search && (
          <button
            type="button"
            className="library-search__clear"
            onClick={() => {
              setSearch('');
              searchRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            <X size={14} strokeWidth={2.2} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="modal-scroll library-scroll">
        <div className="library-result-line">
          {query
            ? `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'} for “${search.trim()}”`
            : `${LIBRARIES.length} libraries, loaded from a CDN`}
        </div>

        {filtered.length === 0 ? (
          <div className="library-empty">
            <p>No libraries match “{search.trim()}”.</p>
            <button type="button" className="btn btn--small" onClick={() => setSearch('')}>
              Clear search
            </button>
          </div>
        ) : (
          <div className="library-grid">
            {filtered.map((library) => {
              const selected = selectedIds.includes(library.id);
              return (
                <button
                  key={library.id}
                  type="button"
                  className={`library-card${selected ? ' is-selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => onToggleLibrary(library.id)}
                >
                  <span
                    className="library-card__logo"
                    style={{ backgroundColor: library.color } as CSSProperties}
                    aria-hidden="true"
                  >
                    {library.initials}
                  </span>
                  <span className="library-card__body">
                    <span className="library-card__top">
                      <span className="library-card__name">{library.name}</span>
                      <span className="library-card__category">{library.category}</span>
                    </span>
                    <span className="library-card__description">{library.description}</span>
                  </span>
                  <span className="library-card__check" aria-hidden="true">
                    {selected ? (
                      <Check size={13} strokeWidth={3} />
                    ) : (
                      <Plus size={13} strokeWidth={2.4} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <section className="custom-links" aria-labelledby="custom-links-title">
          <div className="custom-links__head">
            <h3 id="custom-links-title">Custom CDN link</h3>
            <span>Loaded before your code, like the libraries above.</span>
          </div>

          <form className="custom-form" onSubmit={handleAddCustom} noValidate>
            <label className="sr-only" htmlFor="custom-cdn-url">
              Custom CDN link
            </label>
            <input
              id="custom-cdn-url"
              type="url"
              className="text-input"
              value={customUrl}
              onChange={(event) => {
                setCustomUrl(event.target.value);
                if (customError) setCustomError('');
              }}
              placeholder="https://cdn.example.com/library.js"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={customError ? true : undefined}
              aria-describedby={customError ? 'custom-link-error' : undefined}
            />
            <div className="kind-toggle" role="group" aria-label="Custom link type">
              <button
                type="button"
                className={customKind === 'js' ? 'is-active' : ''}
                aria-pressed={customKind === 'js'}
                onClick={() => setCustomKind('js')}
              >
                JS
              </button>
              <button
                type="button"
                className={customKind === 'css' ? 'is-active' : ''}
                aria-pressed={customKind === 'css'}
                onClick={() => setCustomKind('css')}
              >
                CSS
              </button>
            </div>
            <button type="submit" className="btn btn--small btn--primary">
              <Plus size={14} strokeWidth={2.4} aria-hidden="true" />
              <span>Add link</span>
            </button>
          </form>

          {customError && (
            <p className="form-error" id="custom-link-error" role="alert">
              {customError}
            </p>
          )}

          {customLinks.length > 0 && (
            <ul className="custom-link-list">
              {customLinks.map((link) => (
                <li key={link.id} className="custom-link-item">
                  <span className={`asset-badge asset-badge--${link.kind}`}>
                    {link.kind === 'css' ? 'CSS' : 'JS'}
                  </span>
                  <span className="custom-link-item__url" title={link.url}>
                    {link.url}
                  </span>
                  <button
                    type="button"
                    className="icon-btn icon-btn--tiny"
                    onClick={() => onRemoveCustomLink(link.id)}
                    aria-label={`Remove ${link.url}`}
                    title="Remove link"
                  >
                    <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="modal-foot">
        <span className="modal-foot__note">
          {selectedIds.length} {selectedIds.length === 1 ? 'library' : 'libraries'} selected
          {customLinks.length > 0 ? ` · ${customLinks.length} custom` : ''}
        </span>
        <div className="modal-foot__actions">
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
