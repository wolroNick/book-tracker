import { useMemo, useState } from 'react';
import Modal from './Modal.jsx';
import BookCover from './BookCover.jsx';
import { useI18n } from '../i18n/index.jsx';
import { findDuplicateGroups } from '../lib/duplicates.js';
import { load, save } from '../lib/storage.js';

const IGNORED_KEY = 'bt.dupIgnored';

// Przegląd książek wpisanych kilka razy: powiązanie jako ponowne czytanie, usunięcie lub pozostawienie.
export default function DuplicatesDialog({ books, canLink, onLink, onDelete, onClose }) {
  const { t, lang, errorText } = useI18n();
  const [ignored, setIgnored] = useState(() => load(IGNORED_KEY, []));
  const [busyKey, setBusyKey] = useState(null);
  const [error, setError] = useState('');
  const groups = useMemo(() => findDuplicateGroups(books, ignored), [books, ignored]);

  const dateText = (d) =>
    /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T12:00:00`).toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const datesOf = (b) => {
    const from = dateText(b.data_rozpoczecia);
    const to = dateText(b.data_zakonczenia);
    if (from && to) return `${from} – ${to}`;
    return to || from || t('dupNoDates');
  };

  const run = async (key, fn) => {
    setBusyKey(key);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusyKey(null);
    }
  };

  const ignore = (key) => {
    const next = [...ignored, key];
    setIgnored(next);
    save(IGNORED_KEY, next);
  };

  return (
    <Modal title={t('dupTitle')} onClose={onClose} wide>
      <p className="hint">{t('dupIntro')}</p>
      {error && <p className="msg msg-error">{error}</p>}

      {groups.length === 0 ? (
        <p className="msg msg-ok">{t('dupNone')}</p>
      ) : (
        <ul className="dup-groups">
          {groups.map((g) => (
            <li key={g.key} className="dup-group">
              <div className="dup-head">
                <strong>{g.root.tytul}</strong>
                {g.root.autor && <span className="muted">{g.root.autor}</span>}
              </div>
              {(() => {
                // Te same daty w dwóch wpisach = najpewniej pomyłkowo wpisana dwa razy.
                const sig = g.entries.map((b) => `${b.data_rozpoczecia}|${b.data_zakonczenia}`);
                const same = sig.some((x, i) => x !== '|' && sig.indexOf(x) !== i);
                return same ? <p className="msg dup-warn">{t('dupSameDates')}</p> : null;
              })()}
              <ul className="dup-entries">
                {g.entries.map((b, i) => (
                  <li key={b.id} className="dup-entry">
                    <BookCover book={b} className="dup-cover" />
                    <span className="dup-info">
                      <span className="dup-line">
                        <span className={`status-chip status-${b.status.replace(/\s/g, '-')}`}>{t(`status.${b.status}`)}</span>
                        {i === 0 ? <span className="dup-tag">{t('dupFirst')}</span> : g.unlinked.includes(b) ? null : <span className="dup-tag">🔁 {t('reread')}</span>}
                      </span>
                      <span className="dup-dates">{datesOf(b)}</span>
                      <span className="muted">
                        {[b.ocena && `★ ${b.ocena}`, b.forma && t(`form.${b.forma}`), b.notatki && t('dupHasNotes')].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-small btn-danger"
                      disabled={busyKey === g.key}
                      onClick={() => window.confirm(t('dupDeleteConfirm', { title: b.tytul, dates: datesOf(b) })) && run(g.key, () => onDelete(b.id))}
                    >
                      {t('delete')}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="dup-actions">
                {canLink && (
                  <button
                    type="button"
                    className="btn btn-primary btn-small"
                    disabled={busyKey === g.key}
                    onClick={() => run(g.key, () => onLink(g))}
                  >
                    🔁 {t('dupLink')}
                  </button>
                )}
                <button type="button" className="btn btn-ghost btn-small" disabled={busyKey === g.key} onClick={() => ignore(g.key)}>
                  {t('dupIgnore')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
