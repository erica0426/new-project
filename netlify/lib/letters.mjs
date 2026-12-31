/* Storage logic for letters with photos. The store is passed in so it can be tested without Netlify. */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import Codec from '../../js/codec.js';

export const MAX_PHOTOS = 5;
export const MAX_PHOTO_BYTES = 700 * 1024;
const MAX_BODY = 4 * 1024 * 1024;
const ID = /^[A-Za-z0-9_-]{22}$/;

const json = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const fail = (status, error) => json(status, { error });
const hash = (key) => createHash('sha256').update(key).digest();

export async function createLetter(request, store) {
  if (request.method !== 'POST') return fail(405, 'Method not allowed.');
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return fail(403, 'Not allowed.');
  if (Number(request.headers.get('content-length')) > MAX_BODY) return fail(413, 'The photos are too large.');

  let letter;
  let files;
  try {
    const form = await request.formData();
    const text = form.get('letter');
    if (typeof text !== 'string' || text.length > 20000) throw new Error();
    letter = Codec.clean(JSON.parse(text));
    files = form.getAll('photo');
  } catch {
    return fail(400, 'The letter could not be read.');
  }
  const problem = Codec.validate(letter);
  if (problem) return fail(400, problem.message);
  if (files.length < 1 || files.length > MAX_PHOTOS) return fail(400, `Add 1 to ${MAX_PHOTOS} photos.`);

  const photos = [];
  for (const file of files) {
    if (typeof file === 'string' || file.size > MAX_PHOTO_BYTES) return fail(413, 'A photo is too large.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    // The browser converts every photo to JPEG, so nothing else is accepted.
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return fail(415, 'Photos must be JPEG images.');
    photos.push(bytes);
  }

  const id = randomBytes(16).toString('base64url');
  const deleteKey = randomBytes(24).toString('base64url');
  for (const [i, bytes] of photos.entries()) await store.set(`${id}/photo-${i}`, bytes.buffer);
  // Written last: a letter only exists once all of its photos are saved.
  await store.setJSON(`${id}/letter`, {
    letter, photos: photos.length, deleteHash: hash(deleteKey).toString('hex'), created: new Date().toISOString(),
  });
  return json(201, { id, deleteKey });
}

export async function readOrDeleteLetter(request, store, { id, n }) {
  const missing = () => fail(404, 'This letter does not exist. The sender may have deleted it.');
  if (!ID.test(id || '')) return missing();
  const record = await store.get(`${id}/letter`, { type: 'json' });
  if (!record) return missing();

  if (request.method === 'GET' && n === undefined) return json(200, { letter: record.letter, photos: record.photos });

  if (request.method === 'GET') {
    if (!/^[0-4]$/.test(n) || Number(n) >= record.photos) return missing();
    const bytes = await store.get(`${id}/photo-${n}`, { type: 'arrayBuffer' });
    if (!bytes) return missing();
    return new Response(bytes, {
      headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=3600' },
    });
  }

  if (request.method === 'DELETE' && n === undefined) {
    const given = hash(request.headers.get('x-delete-key') || '');
    if (!timingSafeEqual(given, Buffer.from(record.deleteHash, 'hex'))) return fail(403, 'That delete link is not correct.');
    await store.delete(`${id}/letter`);
    for (let i = 0; i < record.photos; i++) await store.delete(`${id}/photo-${i}`);
    return json(200, { deleted: true });
  }

  return fail(405, 'Method not allowed.');
}
