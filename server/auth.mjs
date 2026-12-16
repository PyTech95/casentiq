import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { get, meta, now, run } from './db.mjs';

const N = 2 ** 15, opt = { N, r: 8, p: 1, maxmem: 128 * N * 8 * 2 };
export const sha = (s) => createHash('sha256').update(s).digest('hex');
export const hashPassword = (pw) => { const salt = randomBytes(16); return `${salt.toString('hex')}:${scryptSync(pw.normalize('NFKC'), salt, 32, opt).toString('hex')}`; };
export const checkPassword = (pw, stored) => {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(scryptSync(String(pw).normalize('NFKC'), Buffer.from(salt, 'hex'), 32, opt), Buffer.from(hash, 'hex'));
};
export const dummy = hashPassword(randomBytes(12).toString('hex')); // so a wrong name takes as long as a wrong password

const LIFE = 14 * 864e5;
export const startSession = (userId) => {
  const token = randomBytes(32).toString('base64url');
  run('DELETE FROM sessions WHERE expires<?', Date.now());
  run('INSERT INTO sessions VALUES(?,?,?,?)', sha(token), userId, now(), Date.now() + LIFE);
  run('UPDATE users SET last_login=? WHERE id=?', now(), userId);
  return token;
};
export const cookie = (token, secure) => `cq_admin=${token}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${token ? LIFE / 1000 : 0}${secure ? '; Secure' : ''}`;
export const readToken = (req) => /(?:^|;\s*)cq_admin=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
export const currentUser = (req) => {
  const t = readToken(req);
  if (!t) return null;
  const s = get('SELECT u.id,u.name,u.login,u.role,s.expires,s.hash FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=? AND s.expires>?', sha(t), Date.now());
  if (s && s.expires - Date.now() < LIFE / 2) run('UPDATE sessions SET expires=? WHERE hash=?', Date.now() + LIFE, s.hash);
  return s ?? null;
};

// One-time setup link: `npm run admin:link` prints it on the server. It works once, for one hour, or for HOURS=1 to 72.
export const makeSetup = (hours = 1) => { const code = randomBytes(20).toString('hex'); meta.set('setup', { hash: sha(code), until: Date.now() + Math.min(72, Math.max(1, hours || 1)) * 36e5 }); return code; };
export const setupOk = (code) => { const s = meta.get('setup'); return !!s && s.until > Date.now() && typeof code === 'string' && timingSafeEqual(Buffer.from(sha(code)), Buffer.from(s.hash)); };
