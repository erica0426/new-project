(function () {
  'use strict';

  const Codec = window.LetterCodec;
  const DRAFT_KEY = 'letter-draft';
  const PREFIX = '#letter=';
  const Photos = window.LetterPhotos;
  let photos = [];      // prepared pictures, kept in memory until the link is generated
  let preparing = 0;
  let uploaded = null;  // avoids uploading the same letter twice
  const $ = (selector) => document.querySelector(selector);
  const form = $('#form');
  let audio = null;
  let routeId = 0;

  /* ---------- helpers ---------- */

  // All letter text goes through textContent, so it can never run as HTML.
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function readForm() {
    return Codec.clean(Object.fromEntries(new FormData(form)));
  }

  function saveDraft() {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(Object.fromEntries(new FormData(form)))); } catch { /* private mode */ }
  }

  function loadDraft() {
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY)) || {};
      for (const key of Codec.FIELDS) if (typeof draft[key] === 'string') form.elements[key].value = draft[key];
    } catch { /* nothing saved */ }
  }

  /* ---------- letter rendering ---------- */

  function memories(urls) {
    const section = el('section', 'memories');
    section.append(el('h3', '', 'Our Memories 📸'));
    const grid = el('div', 'grid');
    urls.forEach((url, i) => {
      const frame = el('figure', 'frame');
      const image = el('img');
      image.src = url;
      image.alt = `Memory ${i + 1} of ${urls.length}`;
      frame.append(image);
      grid.append(frame);
    });
    section.append(grid);
    return section;
  }

  function paper(letter, urls = []) {
    const node = el('article', 'paper');
    if (letter.title) node.append(el('h2', 'paper-title', letter.title));
    node.append(
      el('p', 'greeting', `${letter.greeting || 'Dear'} ${letter.recipient || '…'},`),
      el('p', 'message', letter.message || 'Your words will appear here…'),
    );
    if (urls.length) node.append(memories(urls));
    if (letter.closing) node.append(el('p', 'closing', letter.closing));
    node.append(el('p', 'signature', letter.sender || '…'));
    return node;
  }

  function stopMusic() {
    if (!audio) return;
    audio.pause();
    audio = null;
  }

  // The audio file is only requested after a tap (the envelope or the play button).
  function player(url) {
    const box = el('div', 'player');
    const button = el('button', 'play', '▶');
    button.type = 'button';
    button.setAttribute('aria-label', 'Play music');
    const label = el('span', 'player-label', 'A song for this letter');
    label.setAttribute('role', 'status');
    box.append(button, label, el('span', 'note', '♫'));

    let mine = null;
    const show = (playing) => {
      button.textContent = playing ? '❚❚' : '▶';
      button.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
      box.classList.toggle('playing', playing);
    };
    const fail = () => {
      show(false);
      label.textContent = "This music link couldn't be played.";
    };

    button.addEventListener('click', () => {
      if (!mine || mine !== audio) {
        stopMusic();
        mine = audio = new Audio(url);
        mine.loop = true;
        mine.addEventListener('play', () => show(true));
        mine.addEventListener('pause', () => show(false));
        mine.addEventListener('error', fail);
      }
      if (mine.paused) {
        label.textContent = 'A song for this letter';
        mine.play().catch((error) => { if (!['AbortError', 'NotAllowedError'].includes(error.name)) fail(); });
      } else {
        mine.pause();
      }
    });
    return box;
  }

  // YouTube's own player, added after the envelope opens. Some phones still need a tap on it.
  function youTubePlayer(id) {
    const frame = el('iframe', 'video');
    frame.title = 'A song for this letter';
    frame.referrerPolicy = 'strict-origin-when-cross-origin'; // YouTube refuses to play without it
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.allowFullscreen = true;
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
    return frame;
  }

  function experience(container, letter, urls) {
    const envelope = el('button', 'envelope openable');
    envelope.type = 'button';
    envelope.setAttribute('aria-label', `Open the letter for ${letter.recipient}`);
    const sheet = el('span', 'env-letter');
    sheet.append(el('span', 'env-to', `For ${letter.recipient}`));
    envelope.append(el('span', 'env-back'), sheet, el('span', 'env-front'), el('span', 'env-flap'), el('span', 'seal', '♥'));

    const hint = el('p', 'hint', 'Tap the envelope to open');
    const reveal = el('div', 'reveal');
    reveal.hidden = true;
    const videoId = Codec.youTubeId(letter.music);
    if (letter.music && !videoId) reveal.append(player(letter.music));
    reveal.append(paper(letter, urls));

    envelope.addEventListener('click', () => {
      envelope.classList.add('open');
      envelope.disabled = true;
      reveal.querySelector('.play')?.click(); // start the song while this still counts as a tap
      hint.hidden = true;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => {
        if (!envelope.isConnected) return;
        envelope.hidden = true;
        reveal.hidden = false;
        if (videoId) reveal.prepend(youTubePlayer(videoId));
        reveal.tabIndex = -1;
        reveal.focus({ preventScroll: true });
        burst();
      }, still ? 0 : 1900);
    });

    container.replaceChildren(envelope, hint, reveal);
  }

  /* ---------- decorations ---------- */

  function particle(className, symbol) {
    const node = el('span', className, symbol);
    node.style.left = `${Math.random() * 96}%`;
    node.style.fontSize = `${0.7 + Math.random()}rem`;
    node.style.animationDelay = `${Math.random() * -18}s`;
    node.style.animationDuration = `${12 + Math.random() * 10}s`;
    return node;
  }

  function decorate() {
    for (let i = 0; i < 14; i++) $('#sky').append(particle('heart', '♥'));
    for (let i = 0; i < 14; i++) {
      const spark = particle('sparkle', '✦');
      spark.style.top = `${Math.random() * 96}%`;
      spark.style.animationDuration = `${2 + Math.random() * 3}s`;
      $('#sky').append(spark);
    }
  }

  function burst() {
    for (let i = 0; i < 12; i++) {
      const heart = particle('heart burst', '♥');
      heart.style.animationDelay = `${Math.random()}s`;
      heart.style.animationDuration = `${3 + Math.random() * 2}s`;
      heart.addEventListener('animationend', () => heart.remove());
      $('#sky').append(heart);
    }
  }

  /* ---------- photos ---------- */

  function dropPhoto(photo) {
    URL.revokeObjectURL(photo.url);
    photos = photos.filter((other) => other !== photo);
  }

  function renderThumbs() {
    $('#thumbs').replaceChildren(...photos.map((photo, i) => {
      const item = el('li');
      const image = el('img');
      image.src = photo.url;
      image.alt = `Photo ${i + 1}`;
      const replace = el('button', 'small', 'Replace');
      replace.type = 'button';
      replace.addEventListener('click', () => {
        $('#replace').onchange = () => addPhotos($('#replace'), photo);
        $('#replace').click();
      });
      const remove = el('button', 'small', 'Remove');
      remove.type = 'button';
      remove.addEventListener('click', () => { dropPhoto(photo); renderThumbs(); });
      item.append(image, replace, remove);
      return item;
    }));
    updateLive();
  }

  async function addPhotos(input, replacing) {
    const files = [...input.files];
    input.value = '';
    const problems = [];
    preparing++;
    $('#photo-error').textContent = '';
    for (const file of files) {
      if (!replacing && photos.length >= Photos.MAX) { problems.push(`You can add up to ${Photos.MAX} photos.`); break; }
      try {
        const photo = await Photos.prepare(file);
        const at = photos.indexOf(replacing);
        if (at >= 0) { URL.revokeObjectURL(replacing.url); photos[at] = photo; }
        else if (photos.length < Photos.MAX) photos.push(photo);
      } catch (error) {
        problems.push(error.message);
      }
      renderThumbs();
    }
    preparing--;
    $('#photo-error').textContent = problems.join(' ');
  }

  $('#photos').addEventListener('change', () => addPhotos($('#photos')));

  /* ---------- creator ---------- */

  function updateLive() {
    const letter = readForm();
    $('#live').replaceChildren(paper(letter, photos.map((photo) => photo.url)));
    $('#count').textContent = `${form.elements.message.value.length} / ${Codec.LIMITS.message} characters`;
  }

  function showFormError(problem) {
    $('#form-error').textContent = problem.message;
    for (const field of form.elements) field.removeAttribute('aria-invalid');
    const field = form.elements[problem.field];
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  }

  form.addEventListener('input', (event) => {
    if (event.target.type === 'file') return;
    event.target.removeAttribute('aria-invalid');
    $('#form-error').textContent = '';
    saveDraft();
    updateLive();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const problem = Codec.validate(readForm());
    if (problem) showFormError(problem);
    else if (preparing) $('#form-error').textContent = 'Your photos are still being prepared. Try again in a moment.';
    else location.hash = '#/preview';
  });

  function newLetter() {
    form.reset();
    for (const photo of [...photos]) dropPhoto(photo);
    uploaded = null;
    $('#photo-error').textContent = '';
    renderThumbs();
    $('#form-error').textContent = '';
    for (const field of form.elements) field.removeAttribute('aria-invalid');
    try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* private mode */ }
    if (location.hash === '#/create') route();
    else location.hash = '#/create';
  }

  for (const button of document.querySelectorAll('[data-action="new"]')) button.addEventListener('click', newLetter);

  /* ---------- sharing ---------- */

  async function api(path, options) {
    let response;
    try { response = await fetch(path, options); } catch { throw new Codec.LetterError('Could not reach the site. Check your connection and try again.'); }
    const body = await response.json().catch(() => null);
    if (response.ok && body) return body;
    if (response.status === 429) throw new Codec.LetterError('Too many tries. Please wait a minute and try again.');
    if (body && body.error) throw new Codec.LetterError(body.error);
    throw new Codec.LetterError("Photo storage isn't available on this copy of the site. It needs the Netlify setup described in the README.");
  }

  async function upload(letter) {
    const signature = JSON.stringify([letter, photos.map((photo) => photo.url)]);
    if (uploaded && uploaded.signature === signature) return uploaded;
    const data = new FormData();
    data.append('letter', JSON.stringify(letter));
    photos.forEach((photo, i) => data.append('photo', photo.blob, `photo-${i}.jpg`));
    const { id, deleteKey } = await api('/api/letters', { method: 'POST', body: data });
    uploaded = { signature, id, deleteKey };
    return uploaded;
  }

  $('#generate').addEventListener('click', async () => {
    const started = routeId;
    const button = $('#generate');
    button.disabled = true;
    button.textContent = photos.length ? 'Uploading photos…' : 'Making your link…';
    $('#link-error').textContent = '';
    try {
      const base = location.href.split('#')[0];
      const letter = readForm();
      let link;
      let deleteLink = '';
      if (photos.length) {
        const saved = await upload(letter);
        link = `${base}#id=${saved.id}`;
        deleteLink = `${base}#delete=${saved.id}.${saved.deleteKey}`;
      } else {
        link = base + PREFIX + await Codec.encode(letter);
      }
      if (started !== routeId) return;
      $('#link').value = link;
      $('#open-link').href = link;
      $('#delete-link').value = deleteLink;
      $('#delete-box').hidden = !deleteLink;
      const notes = [];
      if (location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname)) {
        notes.push('This copy of the site is running on your own computer, so this link will not work for anyone else. Publish the site first (see the README).');
      }
      if (link.length > 2000) notes.push(`This is a long link (${link.length} characters). Some apps may cut it off, so test it by sending it to yourself first.`);
      notes.push(deleteLink
        ? 'Anyone who has this link can read the letter and see the photos. It does not expire on its own.'
        : 'Anyone who has this link can read the letter. It does not expire on its own, and it cannot be deleted or disabled.');
      $('#link-note').textContent = notes.join(' ');
      $('#status').textContent = '';
      $('#share').hidden = false;
      $('#share').scrollIntoView({ block: 'nearest' });
    } catch (error) {
      if (started === routeId) $('#link-error').textContent = error instanceof Codec.LetterError ? error.message : 'Something went wrong while making the link.';
    } finally {
      button.disabled = false;
      button.textContent = 'Generate My Letter Link';
    }
  });

  async function copy(input) {
    let copied = false;
    try {
      await navigator.clipboard.writeText(input.value);
      copied = true;
    } catch {
      input.select();
      copied = document.execCommand('copy');
    }
    $('#status').textContent = copied ? 'Link copied 💙' : 'Press and hold the link to copy it.';
  }

  $('#copy').addEventListener('click', () => copy($('#link')));
  $('#copy-delete').addEventListener('click', () => copy($('#delete-link')));

  $('#confirm-delete').addEventListener('click', async () => {
    const [id, key] = location.hash.slice('#delete='.length).split('.');
    try {
      await api(`/api/letters/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-delete-key': key || '' } });
      $('#delete-message').textContent = 'Deleted. The link no longer works.';
      $('#confirm-delete').hidden = true;
    } catch (error) {
      $('#delete-message').textContent = error.message;
    }
  });

  if (navigator.share) {
    $('#native-share').hidden = false;
    $('#native-share').addEventListener('click', async () => {
      try {
        await navigator.share({ title: 'A Letter for You 💙', text: 'I wrote you a letter 💙', url: $('#link').value });
      } catch (error) {
        if (error.name !== 'AbortError') $('#status').textContent = "Sharing didn't work. Use Copy Link instead.";
      }
    });
  }

  /* ---------- routing ---------- */

  function show(name) {
    for (const view of document.querySelectorAll('.view')) view.hidden = view.id !== `view-${name}`;
    scrollTo(0, 0);
    $(`#view-${name} h1`).focus({ preventScroll: true });
  }

  async function route() {
    const id = ++routeId;
    const hash = location.hash;
    stopMusic();
    for (const node of document.querySelectorAll('.experience')) node.replaceChildren();
    $('#share').hidden = true;
    $('#link-error').textContent = '';

    if (hash.startsWith(PREFIX)) {
      for (const view of document.querySelectorAll('.view')) view.hidden = true;
      try {
        const letter = await Codec.decode(hash.slice(PREFIX.length));
        if (id !== routeId) return;
        experience($('#shared-experience'), letter);
        show('letter');
      } catch (error) {
        if (id !== routeId) return;
        $('#broken-reason').textContent = error.message;
        show('broken');
      }
    } else if (hash.startsWith('#id=')) {
      for (const view of document.querySelectorAll('.view')) view.hidden = true;
      try {
        const path = `/api/letters/${encodeURIComponent(hash.slice(4))}`;
        const data = await api(path);
        if (id !== routeId) return;
        const urls = Array.from({ length: data.photos }, (_, i) => `${path}/photos/${i}`);
        experience($('#shared-experience'), Codec.clean(data.letter), urls);
        show('letter');
      } catch (error) {
        if (id !== routeId) return;
        $('#broken-reason').textContent = error.message;
        show('broken');
      }
    } else if (hash.startsWith('#delete=')) {
      $('#delete-message').textContent = 'The letter and its photos will be removed, and its link will stop working. This cannot be undone.';
      $('#confirm-delete').hidden = false;
      show('delete');
    } else if (hash === '#/create') {
      updateLive();
      show('create');
    } else if (hash === '#/preview') {
      const letter = readForm();
      if (Codec.validate(letter)) { location.replace('#/create'); return; }
      experience($('#preview-experience'), letter, photos.map((photo) => photo.url));
      show('preview');
    } else {
      show('home');
    }
  }

  addEventListener('hashchange', route);
  decorate();
  loadDraft();
  route();
})();
