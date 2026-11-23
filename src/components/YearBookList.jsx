import { useMemo, useState } from 'react';
import { useI18n } from '../i18n/index.jsx';
import BookCover from './BookCover.jsx';
import { compareReading } from '../lib/books.js';
import { yearOf } from '../lib/stats.js';

const VISIBLE = 10; // ile pozycji pokazać przed „Pokaż wszystkie”

// Lista książek przeczytanych w wybranym roku (albo wszystkich, pogrupowanych latami).
export default function YearBookList({ books, year, forma, onOpen }) {
  const { t, lang } = useI18n();
  const [expanded, setExpanded] = useState(false);

  const list = useMemo(() => {
    const read = books
      .map((b, i) => ({ b, i }))
      .filter(({ b }) => b.status === 'przeczytane')
      .filter(({ b }) => !forma || b.forma === forma)
      .filter(({ b }) => year === 'all' || yearOf(b.data_zakonczenia) === year);
    read.sort((x, y) => compareReading(x.b, y.b, x.i, y.i));
    return read.map(({ b }) => b);
  }, [books, year, forma]);

  if (!list.length) return null;

  const shown = expanded ? list : list.slice(0, VISIBLE);
  const dateText = (d) =>
    /^\d{4}-\d{2}-\d{2}$/.test(d)
      ? new Date(`${d}T12:00:00`).toLocaleDateString(lang, { day: 'numeric', month: 'short', ...(year === 'all' ? { year: 'numeric' } : {}) })
      : '';

  // Dla „Wszystkich lat” – nagłówek przy każdym nowym roku.
  let lastYear = null;
  const rows = [];
  for (const b of shown) {
    if (year === 'all') {
      const y = yearOf(b.data_zakonczenia) || 'none';
      if (y !== lastYear) {
        const n = list.filter((x) => (yearOf(x.data_zakonczenia) || 'none') === y).length;
        rows.push(
          <li key={`y-${y}`} className="yb-year">
            <span className="serif">{y === 'none' ? t('ybNoDate') : y}</span>
            <span className="muted">{t('nBooks', { n })}</span>
          </li>,
        );
        lastYear = y;
      }
    }
    rows.push(
      <li key={b.id}>
        <button type="button" className="yb-row" onClick={() => onOpen(b)}>
          <BookCover book={b} className="yb-cover" />
          <span className="yb-main">
            <span className="yb-title">{b.tytul}{b.ponowne && <span title={t('reread')}> 🔁</span>}</span>
            {b.autor && <span className="yb-author">{b.autor}</span>}
          </span>
          <span className="yb-side">
            {b.ocena && <span className="yb-rating">★ {b.ocena}</span>}
            {dateText(b.data_zakonczenia) && <span className="yb-date">{dateText(b.data_zakonczenia)}</span>}
          </span>
        </button>
      </li>,
    );
  }

  return (
    <section className="card">
      <div className="card-head">
        <h3>{year === 'all' ? t('ybTitleAll') : t('ybTitle', { year })}</h3>
        <span className="muted">{t('nBooks', { n: list.length })}</span>
      </div>
      <ul className="yb-list">{rows}</ul>
      {list.length > VISIBLE && (
        <button type="button" className="btn btn-ghost yb-more" onClick={() => setExpanded(!expanded)}>
          {expanded ? t('ybLess') : t('ybMore', { n: list.length })}
        </button>
      )}
    </section>
  );
}
