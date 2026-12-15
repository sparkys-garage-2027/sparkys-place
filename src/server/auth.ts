import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
  scrypt,
} from 'node:crypto';
import { decode, encode, type Bucket } from './storage.js';

const authFile = 'staff/owner.bin';
const maxAge = 8 * 60 * 60;
export type Keys = { secret: string; setupHash: string };
export const digest = (val: string | Uint8Array) => createHash('sha256').update(val).digest('hex');
export function equal(a: string, b: string) {
  const one = Buffer.from(a);
  const two = Buffer.from(b);
  return one.length === two.length && timingSafeEqual(one, two);
}
function derive(secret: string, context: string) {
  return createHmac('sha256', Buffer.from(secret, 'hex')).update(context).digest();
}

export function encrypt(keys: Keys, key: string, value: unknown) {
  const nonce = randomBytes(12);
  const aes = createCipheriv('aes-256-gcm', derive(keys.secret, 'encrypted-data'), nonce);
  aes.setAAD(Buffer.from(key));
  const data = Buffer.concat([aes.update(encode(value)), aes.final()]);
  return Buffer.concat([nonce, aes.getAuthTag(), data]);
}
export function decrypt<T>(keys: Keys, key: string, bytes: Uint8Array) {
  const aes = createDecipheriv('aes-256-gcm', derive(keys.secret, 'encrypted-data'), bytes.subarray(0, 12));
  aes.setAAD(Buffer.from(key));
  aes.setAuthTag(bytes.subarray(12, 28));
  return decode<T>(Buffer.concat([aes.update(bytes.subarray(28)), aes.final()]));
}
function hashPassword(password: string, salt: string) {
  return new Promise<string>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (err, out) =>
      err ? reject(err) : resolve(out.toString('hex')),
    );
  });
}
type StaffSession = { hash: string; expires: number };
// Records created before server-side logout have no session list. Passwords still work.
type Account = { salt: string; hashed: string; sessions?: StaffSession[] };
type Owner = { account: Account; revision: string };
async function existing(store: Bucket, keys: Keys) {
  const file = await store.read(authFile);
  if (!file) return null;
  return { account: decrypt<Account>(keys, authFile, file.bytes), revision: file.revision };
}
const newPassword = async (pwd: string) => {
  const salt = randomBytes(20).toString('hex');
  return { salt, hashed: await hashPassword(pwd, salt) };
};
const cookieName = '__Host-sparkys';
const cookie = (value: string, ttl: number) =>
  cookieName + '=' + value + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + ttl;
export const expired = cookie('', 0);
function sessionHash(req: Request) {
  const token = req.headers
    .get('cookie')
    ?.split(/;\s*/)
    .find((c) => c.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1);
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? digest(token) : null;
}
function active(account: Account, hash: string) {
  return account.sessions?.some((item) => item.expires > Date.now() && equal(item.hash, hash)) ?? false;
}
export async function session(store: Bucket, keys: Keys, req: Request) {
  const hash = sessionHash(req);
  if (!hash) return false;
  const owner = await existing(store, keys);
  return !!owner && active(owner.account, hash);
}
export async function needsSetup(store: Bucket) {
  return !(await store.read(authFile));
}

// Retry only session edits and only while the verified password record is unchanged.
async function updateSessions(
  store: Bucket,
  keys: Keys,
  owner: Owner,
  update: (sessions: StaffSession[]) => StaffSession[],
) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const sessions = (owner.account.sessions ?? []).filter((item) => item.expires > Date.now());
    const account = { ...owner.account, sessions: update(sessions) };
    if (await store.write(authFile, encrypt(keys, authFile, account), owner.revision)) return true;
    const current = await existing(store, keys);
    if (!current || current.account.salt !== owner.account.salt) return false;
    owner = current;
  }
  throw new Error('Concurrent staff updates');
}
export async function logout(store: Bucket, keys: Keys, req: Request) {
  const hash = sessionHash(req);
  if (!hash) return;
  const owner = await existing(store, keys);
  if (!owner || !active(owner.account, hash)) return;
  await updateSessions(store, keys, owner, (sessions) => sessions.filter((item) => item.hash !== hash));
}
export async function authenticate(
  store: Bucket,
  keys: Keys,
  mode: 'setup' | 'login' | 'change',
  input: Record<string, unknown>,
  req: Request,
) {
  const password = input.password;
  if (typeof password !== 'string' || password.length < 14 || password.length > 150) return null;
  if (mode !== 'login' && (!password.trim() || equal(digest(password.trim()), keys.setupHash))) return null;
  if (mode === 'setup') {
    const code = typeof input.code === 'string' && input.code.trim();
    if (!code || !equal(digest(code), keys.setupHash)) return null;
  }
  const saved = await existing(store, keys);
  if (mode === 'setup') {
    if (saved) return null;
  } else {
    if (!saved) return null;
    if (mode === 'change') {
      const hash = sessionHash(req);
      if (!hash || !active(saved.account, hash)) return null;
    }
    const current = mode === 'change' ? input.current : password;
    if (
      typeof current !== 'string' ||
      current.length < 14 ||
      current.length > 150 ||
      !equal(saved.account.hashed, await hashPassword(current, saved.account.salt))
    )
      return null;
  }

  const token = randomBytes(32).toString('base64url');
  const issued = { hash: digest(token), expires: Date.now() + maxAge * 1000 };
  if (mode === 'login' && saved) {
    // Rotate this browser's session and retain a bounded set of other signed-in devices.
    const previous = sessionHash(req);
    const registered = await updateSessions(store, keys, saved, (sessions) =>
      sessions
        .filter((item) => item.hash !== previous)
        .concat(issued)
        .slice(-16),
    );
    if (!registered) return null;
  } else {
    const account = { ...(await newPassword(password)), sessions: [issued] };
    // Creation is insert-only. Changing the password atomically revokes every previous session.
    if (!(await store.write(authFile, encrypt(keys, authFile, account), saved?.revision ?? null)))
      return null;
  }
  return cookie(token, maxAge);
}
