# Word lists

English words by CEFR level (A1 to C2), used for the word of the day. These
files are **not** under the repository's MIT License.

- `words-cefrj.json` (A1 to B2) is taken from *The CEFR-J Wordlist Version 1.5*,
  compiled by Yukio Tono, Tokyo University of Foreign Studies, retrieved from
  <https://github.com/openlanguageprofiles/olp-en-cefrj>. It's free for research
  and commercial use as long as it's cited. Copyright Tono Laboratory, TUFS.
- `words-octanove.json` (C1 and C2) is adapted from the *Octanove Vocabulary
  Profile C1/C2 (ver 1.0)* by [Octanove Labs](http://www.octanove.com/), from the
  same repository, and is under
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Changes from the originals: only lower-case nouns, verbs, adjectives and adverbs
are kept, in their US spelling and at their lowest level. Words that don't suit a
word of the day are left out.

Rebuild both files with `node scripts/make-word-lists.mjs <cache.json> --no-check`.
Without `--no-check`, it also drops words the Free Dictionary API doesn't have,
which takes well over an hour. The current files haven't been checked; the app
offers a Google search for a word with no definition.
