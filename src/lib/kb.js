import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KB_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'kb');

// slug -> filename, so diagnose.js can cite a specific article deterministically
// instead of re-deriving "which doc applies" with fuzzy search every time.
const ARTICLES = {
  'srm-traffic-imbalance': 'traffic-imbalance.md',
  'liquid-asset-error': 'liquid-asset-error.md',
  'common-concern-faq': 'common-concerns.md',
  'missing-analytics-data': 'missing-analytics-data.md',
  'verify-test-working': 'verify-test-working.md',
  'collaborate-with-support': 'support-collaboration.md',
  'how-traffic-splits': 'traffic-splitting.md',
  'how-data-is-tracked': 'analytics-attribution.md',
};

let cache = null;

function loadAll() {
  if (cache) return cache;
  const files = readdirSync(KB_DIR).filter((f) => f.endsWith('.md'));
  cache = files.map((file) => {
    const text = readFileSync(join(KB_DIR, file), 'utf8');
    const title = text.match(/^# (.+)$/m)?.[1] ?? file;
    const slug = Object.entries(ARTICLES).find(([, fname]) =>
      file.endsWith(fname)
    )?.[0];
    return { slug, file, title, text };
  });
  return cache;
}

/** Deterministic citation lookup — diagnose.js already knows which doc applies. */
function getArticle(slug) {
  const article = loadAll().find((a) => a.slug === slug);
  if (!article) throw new Error(`unknown KB slug: ${slug}`);
  return article;
}

/**
 * Fallback keyword search for free-text tickets that don't map cleanly onto
 * the structured decision tree (diagnose.js still tries the decision tree first).
 */
function searchArticles(query, limit = 3) {
  const terms = query.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const scored = loadAll().map((article) => {
    const haystack = (article.title + ' ' + article.text).toLowerCase();
    const score = terms.reduce(
      (s, term) => s + (haystack.includes(term) ? 1 : 0),
      0
    );
    return { ...article, score };
  });
  return scored
    .filter((a) => a.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export { getArticle, searchArticles, ARTICLES };
