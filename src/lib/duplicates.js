// Wyszukiwanie książek wpisanych kilka razy (ten sam tytuł i autor).

const fold = (s) =>
  String(s || '').toLocaleLowerCase('pl').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')
    .replace(/[^\p{L}\p{N}]+/gu, '');

export function duplicateKey(book) {
  const author = String(book.autor || '').split(',')[0];
  return `${fold(book.tytul)}|${fold(author)}`;
}

// Data, według której ustalamy kolejność czytań (najwcześniejsze = „pierwsze czytanie”).
const readDate = (b) => b.data_rozpoczecia || b.data_zakonczenia || '';

// Zwraca grupy powtórzeń: { key, entries (od najwcześniejszego), root, unlinked }.
// Grupy, w których wszystkie późniejsze wpisy są już powiązane jako ponowne czytanie, są pomijane.
export function findDuplicateGroups(books, ignored = []) {
  const map = new Map();
  books.forEach((b, index) => {
    if (!b.tytul) return;
    const key = duplicateKey(b);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push({ b, index });
  });
  const groups = [];
  for (const [key, list] of map) {
    if (list.length < 2 || ignored.includes(key)) continue;
    const entries = list
      .sort((x, y) => {
        const dx = readDate(x.b), dy = readDate(y.b);
        if (dx && dy && dx !== dy) return dx < dy ? -1 : 1;
        if (dx !== dy) return dx ? -1 : 1; // z datą przed bez daty
        return x.index - y.index;
      })
      .map((x) => x.b);
    const ids = new Set(entries.map((b) => b.id));
    const root = entries.find((b) => !b.ponowne || !ids.has(b.ponowne)) || entries[0];
    const unlinked = entries.filter((b) => b !== root && !ids.has(b.ponowne));
    if (!unlinked.length) continue;
    groups.push({ key, entries, root, unlinked });
  }
  return groups.sort((a, b) => a.root.tytul.localeCompare(b.root.tytul, 'pl'));
}
