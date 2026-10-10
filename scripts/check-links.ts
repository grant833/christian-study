import { validateAll } from './validate.js';
import { CITATION_REQUIRED, type Relation } from '../schema/index.js';

/**
 * Human-readable link + citation report. Fails (exit 1) on hard errors so it
 * can double as a CI gate; warnings and stats are informational.
 */
const { byId, errors, warnings } = validateAll();

console.log(`\nStudy Atlas — content report`);
console.log(`${'='.repeat(48)}`);
console.log(`entities loaded: ${byId.size}`);

// Edge + citation stats.
let edges = 0;
let cited = 0;
let publishedKnowledge = 0;
let draft = 0;
for (const le of byId.values()) {
  edges += (le.entity.relations as Relation[]).length;
  if (le.entity.status === 'draft') draft++;
  if (CITATION_REQUIRED.has(le.type)) {
    if (le.entity.status === 'published') publishedKnowledge++;
    if (le.entity.citations.length || le.entity.quotes.length) cited++;
  }
}
console.log(`relations:       ${edges}`);
console.log(`published (cite-required): ${publishedKnowledge}   drafts: ${draft}`);
console.log(`entries with ≥1 citation/quote: ${cited}`);

if (warnings.length) {
  console.log(`\n⚠ ${warnings.length} warning(s):`);
  for (const w of warnings) console.log(`  ⚠ ${w.file}: ${w.message}`);
}

if (errors.length) {
  console.log(`\n✗ ${errors.length} error(s):`);
  for (const e of errors) console.log(`  ✗ ${e.file}: ${e.message}`);
  console.log('');
  process.exit(1);
}

console.log(`\n✓ no broken links, duplicate slugs, or missing citations.\n`);
