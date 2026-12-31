import test from 'node:test';
import assert from 'node:assert';
import { createLetter, readOrDeleteLetter } from '../netlify/lib/letters.mjs';

function memoryStore() {
  const data = new Map();
  return {
    data,
    set: async (key, value) => data.set(key, value),
    setJSON: async (key, value) => data.set(key, JSON.stringify(value)),
    get: async (key, { type }) => (!data.has(key) ? null : type === 'json' ? JSON.parse(data.get(key)) : data.get(key)),
    delete: async (key) => data.delete(key),
  };
}
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]);
const letter = { recipient: 'Ana', message: 'Hi\nthere 💙', sender: 'Ben' };

function post(photos, body = letter, headers) {
  const form = new FormData();
  form.append('letter', JSON.stringify(body));
  for (const bytes of photos) form.append('photo', new Blob([bytes]), 'p.jpg');
  return new Request('https://site.test/api/letters', { method: 'POST', body: form, headers });
}
const req = (method = 'GET', key) => new Request('https://site.test/x', { method, headers: key ? { 'x-delete-key': key } : {} });

test('stores, reads and deletes a letter with photos', async () => {
  const store = memoryStore();
  const made = await createLetter(post([jpeg, jpeg]), store);
  assert.strictEqual(made.status, 201);
  const { id, deleteKey } = await made.json();

  const read = await (await readOrDeleteLetter(req(), store, { id })).json();
  assert.strictEqual(read.letter.message, letter.message);
  assert.strictEqual(read.photos, 2);
  assert.strictEqual(read.deleteHash, undefined);

  const photo = await readOrDeleteLetter(req(), store, { id, n: '1' });
  assert.deepStrictEqual(new Uint8Array(await photo.arrayBuffer()), jpeg);
  assert.strictEqual((await readOrDeleteLetter(req(), store, { id, n: '2' })).status, 404);

  assert.strictEqual((await readOrDeleteLetter(req('DELETE', 'wrong'), store, { id })).status, 403);
  assert.strictEqual((await readOrDeleteLetter(req('DELETE', deleteKey), store, { id })).status, 200);
  assert.strictEqual(store.data.size, 0);
  assert.strictEqual((await readOrDeleteLetter(req(), store, { id })).status, 404);
});

test('rejects bad uploads without storing anything', async () => {
  const store = memoryStore();
  const cases = [
    [post([]), 400], [post([jpeg, jpeg, jpeg, jpeg, jpeg, jpeg]), 400],
    [post([new TextEncoder().encode('<svg/>')]), 415],
    [post([new Uint8Array(701 * 1024).fill(0xff)]), 413],
    [post([jpeg], { recipient: 'x' }), 400],
    [post([jpeg], letter, { origin: 'https://evil.test' }), 403],
  ];
  for (const [request, status] of cases) assert.strictEqual((await createLetter(request, store)).status, status);
  assert.strictEqual(store.data.size, 0);
});
