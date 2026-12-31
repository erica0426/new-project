const test = require('node:test');
const assert = require('node:assert');
const Codec = require('../js/codec.js');

const letter = {
  recipient: 'Zoë 💙', greeting: 'Mahal kong', title: '<b>Hi</b> & "bye" #1?',
  message: 'Line one\n\n  indented\n<script>alert(1)</script> 愛 %20',
  closing: 'Love,\nalways', sender: "D'Arcy", music: 'https://example.com/a song.mp3?x=1&y=2#t',
};

test('round-trips a letter through a URL-safe token', async () => {
  const token = await Codec.encode(letter);
  assert.match(token, /^1\.[A-Za-z0-9_-]+$/);
  assert.deepStrictEqual(await Codec.decode(token), letter);
});

test('compresses long letters', async () => {
  const long = { ...letter, message: 'I miss you so much. '.repeat(240).trim() };
  const token = await Codec.encode(long);
  assert.ok(token.startsWith('2.'));
  assert.deepStrictEqual(await Codec.decode(token), long);
});

test('rejects invalid input', async () => {
  await assert.rejects(Codec.encode({ ...letter, sender: '  ' }), Codec.LetterError);
  await assert.rejects(Codec.encode({ ...letter, music: 'javascript:alert(1)' }), Codec.LetterError);
  await assert.rejects(Codec.encode({ ...letter, music: 'http://example.com/a.mp3' }), Codec.LetterError);
  await assert.rejects(Codec.encode({ ...letter, message: 'x'.repeat(5001) }), Codec.LetterError);
});

test('rejects damaged, oversized and malicious tokens', async () => {
  const good = await Codec.encode(letter);
  const json = (value) => '1.' + Buffer.from(JSON.stringify(value)).toString('base64url');
  for (const bad of ['', 'hello', '3.abcd', '1.!!!', good.slice(0, -10), '2.AAAA', '1.' + 'A'.repeat(20000),
    json({}), json(null), json(['a']), json(['a', '', '', 'b', '', 'c', 'javascript:alert(1)'])]) {
    await assert.rejects(Codec.decode(bad), Codec.LetterError, bad.slice(0, 40));
  }
});

test('recognises YouTube video links', async () => {
  for (const url of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5', 'https://youtu.be/dQw4w9WgXcQ?si=abc',
    'https://m.youtube.com/shorts/dQw4w9WgXcQ', 'https://music.youtube.com/watch?v=dQw4w9WgXcQ']) {
    assert.strictEqual(Codec.youTubeId(url), 'dQw4w9WgXcQ', url);
  }
  assert.strictEqual(Codec.youTubeId('https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ'), '');
  assert.strictEqual(Codec.youTubeId('https://example.com/song.mp3'), '');
  await assert.rejects(Codec.encode({ ...letter, music: 'https://youtube.com/playlist?list=abc' }), Codec.LetterError);
});
