/* Turns a letter into a URL-safe string and back. No DOM access, so it is testable in Node. */
(function (root) {
  'use strict';

  // Field order is part of the link format: only ever append new fields.
  const FIELDS = ['recipient', 'greeting', 'title', 'message', 'closing', 'sender', 'music'];
  const LIMITS = { recipient: 60, greeting: 60, title: 100, message: 5000, closing: 300, sender: 60, music: 500 };
  const REQUIRED = ['recipient', 'message', 'sender'];
  const MAX_TOKEN = 16000;      // longest link payload we create or accept
  const MAX_BYTES = 40000;      // cap on decompressed data
  const COMPRESS_OVER = 1500;   // short letters stay uncompressed so older browsers can read them

  class LetterError extends Error {}

  function isHttpsUrl(value) {
    try { return new URL(value).protocol === 'https:'; } catch { return false; }
  }

  // Returns the video id for a YouTube link, or '' for any other address.
  function youTubeId(value) {
    let url;
    try { url = new URL(value); } catch { return ''; }
    const host = url.hostname.replace(/^(www|m|music)\./, '');
    let id = '';
    if (host === 'youtu.be') id = url.pathname.split('/')[1];
    else if (host === 'youtube.com') {
      const [, first, second] = url.pathname.split('/');
      if (first === 'watch') id = url.searchParams.get('v');
      else if (['shorts', 'embed', 'live'].includes(first)) id = second;
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id || '') ? id : '';
  }

  function isYouTube(value) {
    try { return /(^|\.)(youtube\.com|youtu\.be)$/.test(new URL(value).hostname); } catch { return false; }
  }

  function clean(input) {
    const letter = {};
    for (const key of FIELDS) {
      const value = typeof input[key] === 'string' ? input[key] : '';
      letter[key] = value.replace(/\r\n?/g, '\n').trim();
    }
    return letter;
  }

  function validate(letter) {
    for (const key of REQUIRED) {
      if (!letter[key]) return { field: key, message: 'Please fill in the recipient, the message and your name.' };
    }
    for (const key of FIELDS) {
      if (letter[key].length > LIMITS[key]) return { field: key, message: `The ${key} is too long.` };
    }
    if (letter.music && !isHttpsUrl(letter.music)) {
      return { field: 'music', message: 'The music link must be a full address starting with https://' };
    }
    if (isYouTube(letter.music) && !youTubeId(letter.music)) {
      return { field: 'music', message: 'Paste the link of one YouTube video, not a playlist or channel.' };
    }
    return null;
  }

  function toBase64Url(bytes) {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(text) {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  }

  async function pipe(bytes, transform, limit) {
    const reader = new Blob([bytes]).stream().pipeThrough(transform).getReader();
    const chunks = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) { await reader.cancel(); throw new LetterError('This letter is too large to open.'); }
      chunks.push(value);
    }
    return new Uint8Array(await new Blob(chunks).arrayBuffer());
  }

  // Token format: "1.<base64url JSON>" or "2.<base64url deflated JSON>".
  async function encode(input) {
    const letter = clean(input);
    const problem = validate(letter);
    if (problem) throw new LetterError(problem.message);

    const bytes = new TextEncoder().encode(JSON.stringify(FIELDS.map((key) => letter[key])));
    let token = '1.' + toBase64Url(bytes);
    if (token.length > COMPRESS_OVER && typeof CompressionStream === 'function') {
      const packed = '2.' + toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw'), Infinity));
      if (packed.length < token.length) token = packed;
    }
    if (token.length > MAX_TOKEN) throw new LetterError('This letter is too long to fit in a link. Please shorten it.');
    return token;
  }

  async function decode(token) {
    const damaged = 'The link looks incomplete or damaged. Ask the sender to copy the whole link again.';
    if (typeof token !== 'string' || token.length > MAX_TOKEN) throw new LetterError(damaged);
    const match = /^([12])\.([A-Za-z0-9_-]+)$/.exec(token);
    if (!match) throw new LetterError(damaged);
    if (match[1] === '2' && typeof DecompressionStream !== 'function') {
      throw new LetterError('This browser is too old to open this letter. Please update it or try another browser.');
    }
    try {
      let bytes = fromBase64Url(match[2]);
      if (match[1] === '2') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_BYTES);
      const list = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!Array.isArray(list)) throw new LetterError(damaged);
      const letter = clean(Object.fromEntries(FIELDS.map((key, i) => [key, list[i]])));
      if (validate(letter)) throw new LetterError(damaged);
      return letter;
    } catch (error) {
      throw error instanceof LetterError ? error : new LetterError(damaged);
    }
  }

  const api = { FIELDS, LIMITS, MAX_TOKEN, LetterError, youTubeId, clean, validate, encode, decode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LetterCodec = api;
})(this);
