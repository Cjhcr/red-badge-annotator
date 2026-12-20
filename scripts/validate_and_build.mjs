import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

const ALLOWED_SUBLABELS = {
  pers_anthro: new Set(['Pers.', 'Anthro.']),
  theme: new Set(['T: Courage', 'T: Self-pres', 'T: Nat', 'T: Manliness', 'T: Innocence']),
  motif: new Set(['M: Youth/Mat', 'M: Noise/Sil', 'M: Animal', 'M: Bro', 'M: Red']),
  realism: new Set([
    'Realism: vernacular',
    'Realism: complex char./guilt',
    'Realism: detail',
    'Realism: deflating',
    'Realism: 3rd limited',
    'Realism: syntax/mood',
  ]),
};

const ANIMAL_BAN_RE = /\b(cow|dogs|parrot|sheeplike|animal-like|rabbit|chicken|panther|lamblike|dragons|monster)\b/i;

function countWords(s) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

function main() {
  const skeleton = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'pages_skeleton.json'), 'utf8'));
  const merged = {};
  for (const ch of [5, 6, 7, 8, 9, 10, 11, 12]) {
    const chData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `annotations_ch${ch}.json`), 'utf8'));
    Object.assign(merged, chData);
  }

  const errors = [];
  let totalMarks = 0;
  let totalCore = 0;
  let totalVocab = 0;

  const builtPages = skeleton.map((pageObj) => {
    let pageMarks = 0;
    let pageCore = 0;

    const paragraphs = pageObj.paragraphs.map((p) => {
      const ann = merged[p.id];
      if (!ann) {
        errors.push(`[${p.id}] Missing annotation entry`);
        return { ...p, plot: 'MISSING', bracket: false, vocab: [], marks: [] };
      }

      // 1. Validate plot
      const plot = (ann.plot || '').trim();
      const plotWords = countWords(plot);
      if (!plot) errors.push(`[${p.id}] Empty plot`);
      if (plotWords > 4) errors.push(`[${p.id}] Plot exceeds 4 words (${plotWords}): "${plot}"`);
      if (plot.endsWith('.')) errors.push(`[${p.id}] Plot ends with period: "${plot}"`);

      // 2. Validate marks & compute exact non-overlapping spans
      const spans = [];
      const validatedMarks = (ann.marks || []).map((m, idx) => {
        if (!ALLOWED_SUBLABELS[m.category]) {
          errors.push(`[${p.id}] Mark #${idx + 1} invalid category: "${m.category}"`);
        } else if (!ALLOWED_SUBLABELS[m.category].has(m.sublabel)) {
          errors.push(`[${p.id}] Mark #${idx + 1} invalid sublabel "${m.sublabel}" for category "${m.category}"`);
        }
        if (m.tier !== 'core' && m.tier !== 'detail') {
          errors.push(`[${p.id}] Mark #${idx + 1} invalid tier: "${m.tier}"`);
        }
        const whyWords = countWords(m.why || '');
        if (whyWords < 2 || whyWords > 7) {
          errors.push(`[${p.id}] Mark #${idx + 1} why word count (${whyWords}) out of 2-7: "${m.why}"`);
        }
        if (m.category === 'pers_anthro' && ANIMAL_BAN_RE.test(m.quote)) {
          errors.push(`[${p.id}] Mark #${idx + 1} forbidden animal word in pers_anthro: "${m.quote}"`);
        }

        const start = p.text.indexOf(m.quote);
        if (start < 0) {
          errors.push(`[${p.id}] Mark #${idx + 1} quote NOT exact substring: "${m.quote}"`);
          return { ...m, start: -1, end: -1 };
        }
        const end = start + m.quote.length;
        for (const prev of spans) {
          if (Math.max(start, prev.start) < Math.min(end, prev.end)) {
            errors.push(`[${p.id}] Overlapping marks: "${prev.quote}" [${prev.start},${prev.end}] vs "${m.quote}" [${start},${end}]`);
          }
        }
        spans.push({ start, end, quote: m.quote });
        pageMarks++;
        totalMarks++;
        if (m.tier === 'core') {
          pageCore++;
          totalCore++;
        }
        return { ...m, start, end };
      });

      // Sort marks by text appearance order and assign page-local index later
      validatedMarks.sort((a, b) => a.start - b.start);

      // 3. Validate vocab
      const validatedVocab = (ann.vocab || []).map((v) => {
        const start = p.text.indexOf(v.word);
        if (start < 0) {
          errors.push(`[${p.id}] Vocab NOT exact substring: "${v.word}"`);
        }
        const defWords = countWords(v.def || '');
        if (defWords < 1 || defWords > 5) {
          errors.push(`[${p.id}] Vocab def too long (${defWords}): "${v.def}"`);
        }
        totalVocab++;
        return { ...v, start, end: start >= 0 ? start + v.word.length : -1 };
      });

      return {
        ...p,
        plot,
        bracket: Boolean(ann.bracket),
        vocab: validatedVocab,
        marks: validatedMarks,
      };
    });

    // Assign sequential mark numbers per page (1..N)
    let markNum = 1;
    for (const p of paragraphs) {
      for (const m of p.marks) {
        m.num = markNum++;
      }
    }

    // 4. Density check
    if (paragraphs.length >= 4) {
      if (pageMarks < 10) errors.push(`[p.${pageObj.page}] Too few marks (${pageMarks} < 10) for ${paragraphs.length}P page`);
      if (pageCore < 5) errors.push(`[p.${pageObj.page}] Too few core marks (${pageCore} < 5) for ${paragraphs.length}P page`);
    } else if (pageMarks < 3) {
      errors.push(`[p.${pageObj.page}] Too few marks (${pageMarks} < 3)`);
    }

    return {
      ...pageObj,
      stats: { totalMarks: pageMarks, coreMarks: pageCore },
      paragraphs,
    };
  });

  if (errors.length > 0) {
    console.error(`VALIDATION FAILED (${errors.length} error(s)):`);
    for (const e of errors) console.error('  -', e);
    process.exit(1);
  }

  const bundleObj = {
    meta: {
      title: 'The Red Badge of Courage',
      author: 'Stephen Crane',
      edition: 'Collins Classics',
      chapters: 'Ch. 5–12',
      pageRange: 'p. 37–87',
      totalPages: builtPages.length,
      totalParagraphs: builtPages.reduce((s, p) => s + p.paragraphs.length, 0),
      totalMarks,
      totalCore,
      totalVocab,
    },
    pages: builtPages,
  };

  const bundleJs = `window.RED_BADGE_DATA = ${JSON.stringify(bundleObj)};\n`;
  fs.writeFileSync(path.join(DATA_DIR, 'bundle.js'), bundleJs, 'utf8');

  console.log(`VALIDATION PASSED!`);
  console.log(`Pages: ${bundleObj.meta.totalPages} | Paragraphs: ${bundleObj.meta.totalParagraphs} | Marks: ${totalMarks} (Core: ${totalCore}) | Vocab: ${totalVocab}`);
  for (const p of builtPages) {
    console.log(`  p.${p.page}: ${p.paragraphs.length}P, ${p.stats.totalMarks} marks (${p.stats.coreMarks} core)`);
  }

  // Build single-file shareable HTML if web files exist
  const indexHtmlPath = path.join(ROOT, 'index.html');
  const stylesPath = path.join(ROOT, 'styles.css');
  const appPath = path.join(ROOT, 'app.js');
  if (fs.existsSync(indexHtmlPath) && fs.existsSync(stylesPath) && fs.existsSync(appPath)) {
    let html = fs.readFileSync(indexHtmlPath, 'utf8');
    const css = fs.readFileSync(stylesPath, 'utf8');
    const js = fs.readFileSync(appPath, 'utf8');
    html = html.replace(/<link rel="stylesheet" href="styles\.css(?:\?[^"]*)?">/, () => `<style>\n${css}\n</style>`);
    html = html.replace(/<script src="data\/bundle\.js(?:\?[^"]*)?"><\/script>/, () => `<script>\n${bundleJs}\n</script>`);
    html = html.replace(/<script src="app\.js(?:\?[^"]*)?"><\/script>/, () => `<script>\n${js}\n</script>`);
    fs.writeFileSync(path.join(ROOT, 'red-badge-ch5-8-share.html'), html, 'utf8');
    console.log(`Built standalone shareable file: red-badge-ch5-8-share.html`);
  }
}

main();
