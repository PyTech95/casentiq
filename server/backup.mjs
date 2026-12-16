// Copies the live database to DATA_DIR/backups, one file a day, and keeps the last 14.
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const data = resolve(process.env.DATA_DIR || '.data'), dir = join(data, 'backups');
mkdirSync(dir, { recursive: true });
const file = join(dir, `store-${new Date().toISOString().slice(0, 10)}.db`);
rmSync(file, { force: true });
const db = new DatabaseSync(join(data, 'store.db'));
db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
db.close();
for (const old of readdirSync(dir).filter((f) => /^store-.*\.db$/.test(f)).sort().slice(0, -14)) rmSync(join(dir, old));
console.log(`Saved ${file}`);
