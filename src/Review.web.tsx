/// <reference types="expo/types/global" />
import React, { useEffect, useRef, useState } from 'react';
import { useAppContext } from './context/AppContext';
import './review.css';

const screens: Record<string, string> = {
  dashboard: 'Accueil',
  summary: 'Bilan de séance',
  programs: 'Programmes',
  history: 'Historique',
  profile: 'Profil',
  checkin: 'Check-in articulaire',
  workout: 'Séance',
  'program-builder': 'Éditeur de programme',
};
type Note = { id: string; screen: string; target: string; text: string };
const key = 'plusultra.review.v1';

function readNotes(): Note[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(data))
      return data.filter(
        (n) => n && ['id', 'screen', 'target', 'text'].every((field) => typeof n[field] === 'string')
      );
  } catch {
    // The browser may have disabled storage.
  }
  return [];
}

export default function Review({ children }: React.PropsWithChildren) {
  if (typeof window === 'undefined' || !new URLSearchParams(location.search).has('annoter')) {
    return children;
  }
  return <Workspace>{children}</Workspace>;
}

function Workspace({ children }: React.PropsWithChildren) {
  const { state } = useAppContext();
  const [notes, setNotes] = useState(readNotes);
  const [picking, setPicking] = useState(false);
  const [draft, setDraft] = useState<Note | null>(null);
  const [message, setMessage] = useState('');
  const [fallback, setFallback] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const screen = screens[state.screen] ?? state.screen;

  useEffect(() => {
    if (!picking) return;
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPicking(false);
    };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [picking]);

  function open(note: Note | null) {
    setPicking(false);
    setDraft(note);
    setMessage('');
    setFallback('');
    dialog.current?.showModal();
  }

  function select(event: React.MouseEvent) {
    if (!picking) return;
    event.stopPropagation();
    event.preventDefault();
    const el = ((event.target as Element).closest('[aria-label], [placeholder]') ??
      event.target) as HTMLElement;
    const label = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.innerText || '';
    const target = label.trim().split('\n')[0].slice(0, 85) || 'Zone de l’écran';
    open({ id: crypto.randomUUID(), screen, target, text: '' });
  }

  function save(next: Note[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setNotes(next);
      dialog.current?.close();
    } catch {
      setMessage('Enregistrement impossible. Vérifie le stockage de ce navigateur.');
    }
  }

  async function copyNotes() {
    const text = notes.map((n, i) => `${i + 1}. ${n.screen} · ${n.target} — ${n.text}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Notes copiées. Colle-les dans la conversation.');
    } catch {
      setFallback(text);
      setMessage('Sélectionne le texte pour le copier manuellement.');
    }
  }

  return (
    <div className="review" lang="fr">
      <header>
        <strong>{picking ? 'Clique sur un élément' : 'Aperçu mobile'}</strong>
        <button onClick={() => open(null)}>Notes ({notes.length})</button>
        <button className="primary" aria-pressed={picking} onClick={() => setPicking(!picking)}>
          {picking ? 'Annuler' : 'Annoter'}
        </button>
      </header>
      <main
        className={picking ? 'picking' : ''}
        onClickCapture={select}
        onPointerDownCapture={
          picking
            ? (e) => {
                e.preventDefault();
                e.stopPropagation();
              }
            : undefined
        }
        onTouchStartCapture={picking ? (e) => e.stopPropagation() : undefined}
      >
        {children}
      </main>
      <dialog ref={dialog} aria-label={draft ? 'Annotation' : 'Mes notes'}>
        {draft ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.text.trim() || !draft.target.trim()) return;
              save([...notes.filter((n) => n.id !== draft.id), draft]);
            }}
          >
            <h2>{draft.screen}</h2>
            <label>
              Élément
              <input
                required
                value={draft.target}
                onChange={(e) => setDraft({ ...draft, target: e.target.value })}
              />
            </label>
            <label>
              Commentaire
              <textarea
                autoFocus
                required
                rows={4}
                value={draft.text}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              />
            </label>
            <footer>
              {notes.some((n) => n.id === draft.id) && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Supprimer cette note ?'))
                      save(notes.filter((n) => n.id !== draft.id));
                  }}
                >
                  Supprimer
                </button>
              )}
              <button type="button" onClick={() => dialog.current?.close()}>
                Annuler
              </button>
              <button className="primary" disabled={!draft.text.trim() || !draft.target.trim()}>
                Enregistrer
              </button>
            </footer>
          </form>
        ) : (
          <>
            <h2>Mes notes</h2>
            <p>
              {notes.length
                ? 'Notes enregistrées dans ce navigateur. Clique sur une note pour la modifier.'
                : 'Clique sur « Annoter », puis sur un élément de l’application pour ajouter ta première note.'}
            </p>
            {notes.map((n) => (
              <button className="note" key={n.id} onClick={() => open(n)}>
                <b>
                  {n.screen} · {n.target}
                </b>
                {n.text}
              </button>
            ))}
            <footer>
              <button onClick={() => dialog.current?.close()}>Fermer</button>
              {notes.length > 0 && (
                <button className="primary" onClick={copyNotes}>
                  Copier pour ChatGPT
                </button>
              )}
            </footer>
            {fallback && (
              <textarea
                aria-label="Notes à copier"
                readOnly
                value={fallback}
                onFocus={(e) => e.target.select()}
              />
            )}
          </>
        )}
        {message && <p role="status">{message}</p>}
      </dialog>
    </div>
  );
}
