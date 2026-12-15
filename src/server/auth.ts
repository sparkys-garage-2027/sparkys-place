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
type Account = { salt: string; hashed: string };
async function existing(store: Bucket, keys: Keys) {
  const file = await store.read(authFile);
  if (!file) return null;
  return { account: decrypt<Account>(keys, authFile, file.bytes), revision: file.revision };
}
const newPassword = async (pwd: string) => {
  const salt = randomBytes(20).toString('hex');
  return { salt, hashed: await hashPassword(pwd, salt) };
};
const sign = (keys: Keys, value: string) =>
  createHmac('sha256', derive(keys.secret, 'staff-session')).update(value).digest('base64url');
const cookieName = '__Host-sparkys';
const cookie = (value: string, ttl: number) =>
  cookieName + '=' + value + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + ttl;
export const expired = cookie('', 0);
export async function session(store: Bucket, keys: Keys, req: Request) {
  const token = req.headers
    .get('cookie')
    ?.split(/;\s*/)
    .find((c) => c.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1);
  if (!token) return false;
  const [expiration, mac, ...extra] = token.split('.');
  if (extra.length || !expiration || !mac || !Number.isSafeInteger(+expiration) || +expiration < Date.now())
    return false;
  const saved = await existing(store, keys);
  return !!saved && equal(mac, sign(keys, expiration + '.' + saved.account.salt));
}
export async function needsSetup(store: Bucket) {
  return !(await store.read(authFile));
}
export async function authenticate(
  store: Bucket,
  keys: Keys,
  mode: 'setup' | 'login' | 'change',
  input: Record<string, unknown>,
) {
  const password = input.password;
  if (typeof password !== 'string' || password.length < 14 || password.length > 150) return null;
  const saved = await existing(store, keys);
  let account: Account;
  if (mode === 'setup') {
    if (saved || typeof input.code !== 'string' || !equal(digest(input.code.trim()), keys.setupHash))
      return null;
    account = await newPassword(password);
    if (!(await store.write(authFile, encrypt(keys, authFile, account), null))) return null;
  } else {
    if (!saved) return null;
    const current = mode === 'change' ? input.current : password;
    if (
      typeof current !== 'string' ||
      current.length > 150 ||
      !equal(saved.account.hashed, await hashPassword(current, saved.account.salt))
    )
      return null;
    account = saved.account;
    if (mode === 'change') {
      account = await newPassword(password);
      if (!(await store.write(authFile, encrypt(keys, authFile, account), saved.revision))) return null;
    }
  }
  const expiration = String(Date.now() + maxAge * 1000);
  return cookie(expiration + '.' + sign(keys, expiration + '.' + account.salt), maxAge);
}
