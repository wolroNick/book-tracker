import { useState } from 'react';
import Modal from './Modal.jsx';
import NotesEditor from './NotesEditor.jsx';
import { useI18n } from '../i18n/index.jsx';

// Edycja jednego cytatu (albo dodanie nowego) bez otwierania całego formularza.
export function QuoteEditDialog({ quote, onSave, onDelete, onClose }) {
  const { t, errorText } = useI18n();
  const isNew = !quote;
  const [text, setText] = useState(quote?.text || '');
  const [page, setPage] = useState(quote?.page || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dirty = text !== (quote?.text || '') || page !== (quote?.page || '');

  const requestClose = () => {
    if (busy) return false;
    if (dirty && !window.confirm(t('unsavedConfirm'))) return false;
    onClose();
    return true;
  };
  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isNew ? t('quoteAdd') : t('quoteEdit')}
      onClose={requestClose}
      footer={
        <>
          {!isNew && (
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy}
              onClick={() => window.confirm(t('quoteDeleteConfirm')) && run(onDelete)}
            >
              {t('quoteDelete')}
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={requestClose} disabled={busy}>{t('cancel')}</button>
          <button type="button" className="btn btn-primary" disabled={busy || !text.trim()} onClick={() => run(() => onSave(text.trim(), page))}>
            {busy ? t('saving') : t('save')}
          </button>
        </>
      }
    >
      <label className="field">
        <span>{t('quoteText')}</span>
        <textarea rows={6} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={t('quoteTextPlaceholder')} />
      </label>
      <label className="field quote-page-field">
        <span>{t('quotePage')}</span>
        <input type="text" inputMode="numeric" value={page} onChange={(e) => setPage(e.target.value.replace(/[^\d]/g, ''))} />
      </label>
      {error && <p className="msg msg-error">{error}</p>}
    </Modal>
  );
}

// Edycja samych notatek (bez cytatów).
export function NotesEditDialog({ text: initial, onSave, onClose }) {
  const { t, errorText } = useI18n();
  const [text, setText] = useState(initial || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dirty = text !== (initial || '');

  const requestClose = () => {
    if (busy) return false;
    if (dirty && !window.confirm(t('unsavedConfirm'))) return false;
    onClose();
    return true;
  };
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await onSave(text);
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={initial ? t('notesEditTitle') : t('notesAdd')}
      onClose={requestClose}
      wide
      footer={
        <>
          <span className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={requestClose} disabled={busy}>{t('cancel')}</button>
          <button type="button" className="btn btn-primary" onClick={save} disabled={busy || !dirty}>
            {busy ? t('saving') : t('save')}
          </button>
        </>
      }
    >
      <NotesEditor value={text} onChange={setText} startInEdit hideQuoteButton />
      {error && <p className="msg msg-error">{error}</p>}
    </Modal>
  );
}
