// Keep this file free of Astro and `@/` imports, the tests run it directly with Node.

export interface SearchDocument {
  id: string;
  title: string;
  description: string;
  tags: string[];
  body: string;
  date: Date;
}

export interface SearchResult {
  id: string;
  title: string;
  /** Escaped HTML, with the matching words wrapped in `<mark>`. Empty when only the tags matched. */
  snippet: string;
}

interface Word {
  value: string;
  start: number;
  end: number;
}

interface Field {
  text: string;
  words: Word[];
}

type FieldName = "title" | "tags" | "description" | "body";

interface IndexedDocument {
  id: string;
  title: string;
  date: number;
  fields: Record<FieldName, Field>;
}

export interface SearchIndex {
  documents: IndexedDocument[];
  vocabulary: Set<string>;
}

/** The indexed words a query word stands for, and how good each one is. */
type Matches = Map<string, number>;

const FIELD_WEIGHTS: Record<FieldName, number> = { title: 8, tags: 4, description: 2, body: 1 };
const FIELD_NAMES = Object.keys(FIELD_WEIGHTS) as FieldName[];
const SNIPPET_FIELDS = ["body", "description", "title"] as const satisfies FieldName[];

const WHOLE_WORD = 3;
const PREFIX = 2;
const TYPO = 1;

const MIN_TYPO_LENGTH = 4;
const MAX_RESULTS = 20;
const SNIPPET_WORDS = 10;
const SNIPPET_WORDS_BEFORE = 4;

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const getWords = (text: string): Word[] =>
  Array.from(text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu), match => ({
    value: fold(match[0]),
    start: match.index,
    end: match.index + match[0].length,
  }));

const createField = (text: string): Field => {
  const cleanText = text.replace(/\s+/g, " ").trim();
  return { text: cleanText, words: getWords(cleanText) };
};

export function createIndex(documents: SearchDocument[]): SearchIndex {
  const indexed = documents.map<IndexedDocument>(({ id, title, description, tags, body, date }) => ({
    id,
    title,
    date: date.getTime(),
    fields: {
      title: createField(title),
      tags: createField(tags.join(" ")),
      description: createField(description),
      body: createField(body),
    },
  }));

  const vocabulary = new Set(
    indexed.flatMap(({ fields }) => FIELD_NAMES.flatMap(name => fields[name].words.map(w => w.value))),
  );

  return { documents: indexed, vocabulary };
}

/** Whether one missing, extra, wrong or swapped letter turns one word into the other. */
export function isOneEditAway(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;

  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;

  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  const isWrongLetter = a.slice(i + 1) === b.slice(i + 1);
  const isSwapped = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  return isWrongLetter || isSwapped;
}

function findMatches(term: string, vocabulary: Set<string>): Matches {
  const matches: Matches = new Map();

  for (const word of vocabulary) {
    if (word === term) matches.set(word, WHOLE_WORD);
    else if (term.length > 1 && word.startsWith(term)) matches.set(word, PREFIX);
  }
  if (matches.size || term.length < MIN_TYPO_LENGTH) return matches;

  for (const word of vocabulary) {
    if (isOneEditAway(term, word)) matches.set(word, TYPO);
  }
  return matches;
}

/** Best match of a query word in the document, 0 when it isn't there. */
const scoreTerm = ({ fields }: IndexedDocument, matches: Matches): number =>
  FIELD_NAMES.reduce((best, name) => {
    const quality = fields[name].words.reduce((max, { value }) => Math.max(max, matches.get(value) ?? 0), 0);
    return Math.max(best, quality * FIELD_WEIGHTS[name]);
  }, 0);

const escapeHTML = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function createSnippet({ fields }: IndexedDocument, isMatch: (word: Word) => boolean): string {
  const name = SNIPPET_FIELDS.find(f => fields[f].words.some(isMatch));
  if (!name) return "";

  const { text, words } = fields[name];
  const first = Math.max(0, words.findIndex(isMatch) - SNIPPET_WORDS_BEFORE);
  const visible = words.slice(first, first + SNIPPET_WORDS);
  const isStart = first === 0;
  const isEnd = first + SNIPPET_WORDS >= words.length;

  let cursor = isStart ? 0 : visible[0].start;
  let snippet = isStart ? "" : "…";
  for (const word of visible) {
    const value = escapeHTML(text.slice(word.start, word.end));
    snippet += escapeHTML(text.slice(cursor, word.start)) + (isMatch(word) ? `<mark>${value}</mark>` : value);
    cursor = word.end;
  }
  return snippet + (isEnd ? escapeHTML(text.slice(cursor)) : "…");
}

export function searchIndex({ documents, vocabulary }: SearchIndex, query: string): SearchResult[] {
  const terms = [...new Set(getWords(query).map(w => w.value))];
  if (!terms.length) return [];

  const matchesByTerm = terms.map(term => findMatches(term, vocabulary));
  const isMatch = ({ value }: Word) => matchesByTerm.some(matches => matches.has(value));

  return documents
    .map(document => ({ document, scores: matchesByTerm.map(matches => scoreTerm(document, matches)) }))
    .filter(({ scores }) => scores.every(Boolean))
    .map(({ document, scores }) => ({ document, score: scores.reduce((sum, s) => sum + s, 0) }))
    .sort(
      (a, b) =>
        b.score - a.score || b.document.date - a.document.date || a.document.id.localeCompare(b.document.id, "en"),
    )
    .slice(0, MAX_RESULTS)
    .map(({ document }) => ({
      id: document.id,
      title: document.title,
      snippet: createSnippet(document, isMatch),
    }));
}
