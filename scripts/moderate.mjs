// For whoever runs Paskan. See reported pages, or take one down. Add --local to try it on your own computer.
//   npm run reports            npm run takedown -- some-link
import { spawnSync } from 'node:child_process';
const [what, ...rest] = process.argv.slice(2),
  where = rest.includes('--local') ? ['--local'] : ['--remote', '-c', 'wrangler.production.jsonc'],
  slug = rest.find((x) => !x.startsWith('--'));
const run = (sql) => {
  const r = spawnSync(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', ...where, '--yes', '--command', sql],
    { stdio: 'inherit' },
  );
  process.exit(r.status ?? 1);
};
if (what === 'reports')
  run(
    "SELECT t.slug AS link, r.reason, COUNT(*) AS times, datetime(MAX(r.created_at) / 1000, 'unixepoch', '+8 hours') AS latest FROM reports r JOIN trees t ON t.id = r.tree_id GROUP BY t.id, r.reason ORDER BY times DESC LIMIT 50",
  );
else if (what === 'takedown' && /^[a-z0-9-]{2,20}$/.test(slug || '')) {
  const tree = `(SELECT tree_id FROM links WHERE slug = '${slug}')`,
    year = Date.now() + 365 * 864e5;
  run(
    [
      `INSERT OR REPLACE INTO retired (slug, key_hash, expires_at) SELECT slug, '', ${year} FROM links WHERE tree_id = ${tree}`,
      ...['claims', 'cards', 'reports'].map((x) => `DELETE FROM ${x} WHERE tree_id = ${tree}`),
      `DELETE FROM trees WHERE id = ${tree}`,
      `DELETE FROM links WHERE tree_id NOT IN (SELECT id FROM trees)`,
    ].join('; '),
  );
} else {
  console.error('Use: npm run reports, or npm run takedown -- some-link');
  process.exit(1);
}
