/**
 * Builds src/data/words-*.json, the words by CEFR level behind the word of the day.
 *
 *   node scripts/make-word-lists.mjs <cache.json> [--no-check]
 *
 * Each word is checked against the dictionary the app uses, and dropped if it
 * isn't there. The API allows 450 requests per 5 minutes, so a full run takes
 * well over an hour. Results are kept in the cache file, so it can be resumed.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

const SOURCE = 'https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/';
const SOURCES = [
  { csv: 'cefrj-vocabulary-profile-1.5.csv', out: 'words-cefrj.json', levels: ['A1', 'A2', 'B1', 'B2'] },
  { csv: 'octanove-vocabulary-profile-c1c2-1.0.csv', out: 'words-octanove.json', levels: ['C1', 'C2'] },
];
const DICTIONARY_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const OUT_DIR = new URL('../src/data/', import.meta.url);
const REQUEST_INTERVAL_MS = 700;

/** Words worth learning on their own, not "the", "of" or "because". */
const PARTS_OF_SPEECH = new Set(['noun', 'verb', 'adjective', 'adverb']);

/** Not something to be greeted with as the word of the day. */
const UNSUITABLE = new Set([
  ...'bomber bombing breast corpse cripple crippling damn gay gypsy idiot kill killer killing lust massacre'.split(' '),
  ...'murder murderer naked queer racism racist rape retard sex sexism sexual sexy slaughter slave slavery'.split(' '),
  ...'suicide terrorism terrorist torture torturous tramp virginal'.split(' '),
  'mass murderer',
]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Words by level. A word listed at several levels keeps the lowest. */
async function readWords() {
  const levelOf = new Map();
  for (const { csv, levels } of SOURCES) {
    const response = await fetch(SOURCE + csv);
    if (!response.ok) throw new Error(`${csv}: HTTP ${response.status}`);
    const rows = (await response.text()).split(/\r?\n/).slice(1);
    for (const level of levels) {
      for (const row of rows) {
        const [headword, pos, cefr] = row.split(',').map((cell) => cell.trim());
        if (cefr !== level || !PARTS_OF_SPEECH.has(pos)) continue;
        const word = headword.split('/')[0].trim();
        // Lower-case only: skips names, months and abbreviations.
        if (!/^[a-z][a-z' -]*[a-z]$/.test(word) || UNSUITABLE.has(word)) continue;
        if (!levelOf.has(word)) levelOf.set(word, level);
      }
    }
  }
  return levelOf;
}

async function isInDictionary(word) {
  for (;;) {
    const nextRequest = sleep(REQUEST_INTERVAL_MS);
    try {
      const response = await fetch(DICTIONARY_URL + encodeURIComponent(word), { signal: AbortSignal.timeout(20_000) });
      if (response.ok || response.status === 404) {
        await nextRequest;
        return response.ok;
      }
      console.log(`${word}: HTTP ${response.status}, waiting a minute`);
    } catch (error) {
      console.log(`${word}: ${error}, waiting a minute`);
    }
    await sleep(60_000);
  }
}

async function check(words, cachePath) {
  const found = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, 'utf8')) : {};
  const save = () => {
    writeFileSync(`${cachePath}.tmp`, JSON.stringify(found));
    renameSync(`${cachePath}.tmp`, cachePath);
  };
  const todo = words.filter((word) => !(word in found));
  console.log(`${todo.length} words to check`);
  for (const [i, word] of todo.entries()) {
    found[word] = await isInDictionary(word);
    if (i % 25 === 0) save();
    if (i % 500 === 0) console.log(`${i}/${todo.length}`);
  }
  save();
  return found;
}

const [cachePath, flag] = process.argv.slice(2);
if (!cachePath) throw new Error('Usage: node scripts/make-word-lists.mjs <cache.json> [--no-check]');
const levelOf = await readWords();
const found = flag === '--no-check' ? {} : await check([...levelOf.keys()], cachePath);

mkdirSync(OUT_DIR, { recursive: true });
for (const { out, levels } of SOURCES) {
  const lines = levels.map((level) => {
    const words = [...levelOf].filter(([word, l]) => l === level && found[word] !== false).map(([word]) => word);
    console.log(level, words.length);
    return `  "${level}": ${JSON.stringify(words.sort())}`;
  });
  writeFileSync(new URL(out, OUT_DIR), `{\n${lines.join(',\n')}\n}\n`);
}
