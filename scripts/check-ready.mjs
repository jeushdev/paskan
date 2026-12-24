// Runs before every deploy: stops if something the public needs is still missing.
import { existsSync, readFileSync } from 'node:fs';
const FILE = 'wrangler.production.jsonc';
if (!existsSync(FILE)) {
  console.error(
    `Not ready to go online: copy wrangler.jsonc to ${FILE}, then fill in CONTACT and database_id.`,
  );
  process.exit(1);
}
const config = readFileSync(FILE, 'utf8'),
  missing = [];
if (/"CONTACT":\s*""/.test(config))
  missing.push(
    `CONTACT in ${FILE} is empty. The privacy notice must say who runs Paskan and how to reach them.`,
  );
if (/"database_id":\s*"0000/.test(config)) missing.push(`database_id in ${FILE} is still the placeholder.`);
if (missing.length) {
  console.error('Not ready to go online:\n- ' + missing.join('\n- '));
  process.exit(1);
}
