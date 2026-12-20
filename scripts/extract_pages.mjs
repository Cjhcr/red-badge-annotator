import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const ANCHORS = [
  { page: 37, chapter: 5, anchor: 'gun-locks clicked.', displayEnd: 'gun-locks clicked.' },
  { page: 38, chapter: 5, anchor: 'to begin—before he', displayEnd: 'to begin—before he' },
  { page: 39, chapter: 5, anchor: 'well-meaning cow worried', displayEnd: 'well-meaning cow worried' },
  { page: 40, chapter: 5, anchor: 'shoulder and fired', displayEnd: 'shoulder and fired' },
  { page: 41, chapter: 5, anchor: 'joint splintered by', displayEnd: 'joint splintered by' },
  { page: 42, chapter: 5, anchor: 'directly at him.', displayEnd: 'directly at him.' },
  { page: 43, chapter: 5, anchor: 'so much devilment.', displayEnd: 'so much devilment.' },

  { page: 44, chapter: 6, anchor: 'luxuriously on', displayEnd: 'luxuriously on' },
  { page: 45, chapter: 6, anchor: 'was all a mistake.', displayEnd: 'was all a mistake.' },
  { page: 46, chapter: 6, anchor: 'to be gobbled.', displayEnd: 'to be gobbled.' },
  { page: 47, chapter: 6, anchor: 'view the appalling', displayEnd: 'view the appalling' },
  { page: 48, chapter: 6, anchor: "the other battery's", displayEnd: "the other battery's" },
  { page: 49, chapter: 6, anchor: 'to be much', displayEnd: 'to be much' },
  { page: 50, chapter: 6, anchor: 'the first messenger,', displayEnd: 'the first messenger,' },
  { page: 51, chapter: 6, anchor: 'joy on horseback.', displayEnd: 'joy on horseback.' },

  { page: 52, chapter: 7, anchor: 'The brittle blue', displayEnd: 'The brittle blue' },
  { page: 53, chapter: 7, anchor: 'it was always calling', displayEnd: 'it was always calling' },
  { page: 54, chapter: 7, anchor: 'look about him he', displayEnd: 'look about him he' },
  { page: 55, chapter: 7, anchor: 'He was pursued', displayEnd: 'He was pursued' },
  { page: 56, chapter: 7, anchor: 'guarding edifice.', displayEnd: 'guarding edifice.' },

  { page: 57, chapter: 8, anchor: 'hearing the foreign', displayEnd: 'hearing the foreign' },
  { page: 58, chapter: 8, anchor: 'for a moment. His eyes', displayEnd: 'for a moment. His eyes' },
  { page: 59, chapter: 8, anchor: 'and quavering voice:', displayEnd: 'and quavering voice:' },
  { page: 60, chapter: 8, anchor: 'The melancholy march', displayEnd: 'The melancholy march' },
  { page: 61, chapter: 8, anchor: 'got square at it.', displayEnd: 'got square at it.' },
  { page: 62, chapter: 8, anchor: 'him in astonishment.', displayEnd: 'him in astonishment.' },

  { page: 63, chapter: 9, anchor: 'the passion of his wounds.', displayEnd: 'the passion of his wounds.' },
  { page: 64, chapter: 9, anchor: 'in a shaking whisper:', displayEnd: 'in a shaking whisper—' },
  { page: 65, chapter: 9, anchor: 'five minutes—yeh', displayEnd: 'five minutes—yeh' },
  { page: 66, chapter: 9, anchor: 'Leave me be for a minnit.”', displayEnd: 'Leave me be fer a minnit.”' },
  { page: 67, chapter: 9, anchor: 'of his awful face.', displayEnd: 'of his awful face.' },
  { page: 68, chapter: 9, anchor: 'the sky like a wafer.', displayEnd: 'the sky like a wafer.' },

  { page: 69, chapter: 10, anchor: 'die,” he said.', displayEnd: 'die,” he said.' },
  { page: 70, chapter: 10, anchor: "we was a-fightin'", displayEnd: "we was a-fightin’" },
  { page: 71, chapter: 10, anchor: 'with desperate menace.', displayEnd: 'with desperate menace.' },
  { page: 72, chapter: 10, anchor: 'not keep his crime', displayEnd: 'not keep his crime' },
  { page: 73, chapter: 10, anchor: 'power of vigilance.', displayEnd: 'power of vigilance.' },

  { page: 74, chapter: 11, anchor: 'of a serpent.', displayEnd: 'of a serpent.' },
  { page: 75, chapter: 11, anchor: 'desperate figure', displayEnd: ', desperate figure' },
  { page: 76, chapter: 11, anchor: 'through some lies.', displayEnd: 'through some lies.' },
  { page: 77, chapter: 11, anchor: 'men of courage,', displayEnd: 'men of courage,' },
  { page: 78, chapter: 11, anchor: 'despicable, he', displayEnd: 'despicable, he' },
  { page: 79, chapter: 11, anchor: 'of a fine tale', displayEnd: 'of a fine tale' },
  { page: 80, chapter: 11, anchor: 'a slang phrase.', displayEnd: 'a slang phrase.' },

  { page: 81, chapter: 12, anchor: 'hymn, but', displayEnd: 'hymn, but' },
  { page: 82, chapter: 12, anchor: 'He adroitly', displayEnd: 'He adroitly' },
  { page: 83, chapter: 12, anchor: 'The officer', displayEnd: 'The officer' },
  { page: 84, chapter: 12, anchor: 'with anxiety,', displayEnd: 'with anxiety,' },
  { page: 85, chapter: 12, anchor: 'bad way, boy?”', displayEnd: 'bad way, boy?”' },
  { page: 86, chapter: 12, anchor: "an' while we", displayEnd: "an’ while we" },
  { page: 87, chapter: 12, anchor: 'once seen his face.', displayEnd: 'once seen his face.' },
];

function anchorToRegex(anchor) {
  // Handle gun-locks vs Gun locks, curly quotes/apostrophes, em-dashes, and line wraps
  const escaped = anchor
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/['\u2018\u2019]/g, "['\\u2018\\u2019]")
    .replace(/["\u201C\u201D]/g, '["\\u201C\\u201D]')
    .replace(/[-\u2014]/g, '\\s*(?:[-\\u2014]+|\\s+)\\s*')
    .replace(/\s+/g, '\\s+');
  return new RegExp(escaped, 'gi');
}

async function main() {
  const cachePath = path.join(DATA_DIR, 'pg73.txt');
  let raw;
  if (fs.existsSync(cachePath)) {
    raw = fs.readFileSync(cachePath, 'utf8');
  } else {
    const res = await fetch('https://www.gutenberg.org/cache/epub/73/pg73.txt');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    raw = await res.text();
    fs.writeFileSync(cachePath, raw, 'utf8');
  }

  // Skip TOC in first 2000 chars
  const offsetBase = 2000;
  const body = raw.slice(offsetBase);
  const c5 = body.indexOf('Chapter V.');
  const c13 = body.indexOf('Chapter XIII.');
  if (c5 < 0 || c13 < 0) {
    throw new Error(`Could not locate Chapter V. (${c5}) or Chapter XIII. (${c13})`);
  }

  const ch5to12 = body.slice(c5, c13);
  const pages = [];
  let cursor = 0;
  let prevEndedMidPara = false;

  for (const item of ANCHORS) {
    const re = anchorToRegex(item.anchor);
    re.lastIndex = cursor;
    const match = re.exec(ch5to12);
    if (!match) {
      throw new Error(`Anchor not found for p.${item.page}: "${item.anchor}" from cursor ${cursor}`);
    }
    const endIdx = match.index + match[0].length;
    let slice = ch5to12.slice(cursor, endIdx);

    // Check if the next character after endIdx in ch5to12 is NOT a paragraph break
    const afterSlice = ch5to12.slice(endIdx, endIdx + 6);
    const endsMidPara = !/^(\s*\r?\n\s*\r?\n|\s*$)/.test(afterSlice);

    // Extract optional chapter header
    let chapterHeader = null;
    const trimmedLeading = slice.replace(/^\s+/, '');
    const chapMatch = trimmedLeading.match(/^(Chapter\s+[IVX]+\.)\s*/);
    if (chapMatch) {
      const romanToNum = { V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
      const rom = chapMatch[1].replace('Chapter ', '').replace('.', '');
      chapterHeader = `CHAPTER ${romanToNum[rom] || rom}`;
      slice = trimmedLeading.slice(chapMatch[0].length);
    }

    // Split into paragraph blocks on double newlines
    const rawBlocks = slice.split(/\r?\n\s*\r?\n/).map((b) => b.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').replace(/_([^_]+)_/g, '$1').trim()).filter(Boolean);

    const paragraphs = rawBlocks.map((text, idx) => ({
      id: `p${item.page}-${idx + 1}`,
      pIndex: idx + 1,
      isContinuation: idx === 0 && prevEndedMidPara,
      text,
    }));

    pages.push({
      page: item.page,
      chapter: item.chapter,
      chapterHeader,
      endAnchor: item.displayEnd,
      paragraphs,
    });

    cursor = endIdx;
    prevEndedMidPara = endsMidPara;
  }

  const tail = ch5to12.slice(cursor).trim();
  const outPath = path.join(DATA_DIR, 'pages_skeleton.json');
  fs.writeFileSync(outPath, JSON.stringify(pages, null, 2), 'utf8');

  const totalParas = pages.reduce((sum, p) => sum + p.paragraphs.length, 0);
  console.log(`Extracted ${pages.length} pages (p.${pages[0].page}–p.${pages[pages.length - 1].page}), ${totalParas} paragraph blocks.`);
  console.log(`Remaining tail chars after p.${pages[pages.length - 1].page}: ${tail.length} ("${tail}")`);
  for (const p of pages) {
    const first = p.paragraphs[0]?.text.slice(0, 35) || '';
    const last = p.paragraphs[p.paragraphs.length - 1]?.text.slice(-35) || '';
    console.log(`p.${p.page} (Ch.${p.chapter}, ${p.paragraphs.length}P${p.paragraphs[0]?.isContinuation ? ', cont' : ''}): "${first}" ... "${last}"`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
