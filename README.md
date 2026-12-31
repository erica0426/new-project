# A Letter for You 💙

A love letter generator: write a letter, get a link, send it. Plain HTML, CSS and JavaScript,
with no build step, no packages and no backend.

## Run it

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Links made on localhost only work on your own computer.

Run the tests (Node 20 or newer):

```bash
node --test
```

## Publish it (free)

Any static host works. Upload the whole folder, keeping its structure.

- **Netlify Drop:** go to https://app.netlify.com/drop and drag the folder in. Sign in to keep the site.
- **GitHub Pages:** push these files to a repository, then Settings → Pages → Deploy from a branch →
  your default branch, `/ (root)`. On a free GitHub account the repository must be public.
- **Cloudflare Pages or Vercel:** import the repository, with no build command and the root as output folder.

## Send a letter

1. Open your published site and tap **Create Your Letter**.
2. Fill in the form, then tap **Preview My Letter**.
3. Tap **Generate My Letter Link**, then **Copy Link** or **Share**.
4. Send the link. The reader taps the envelope; no account is needed.

## Music

Paste one of these:

- **A YouTube video link** (`youtube.com/watch?v=…`, `youtu.be/…` or Shorts). The reader sees YouTube's
  player above the letter. It tries to start by itself; if the phone blocks it, the reader taps play. Some videos cannot be embedded, and YouTube may show ads.
  YouTube is contacted once the envelope is opened.
- **A direct `https://` link to an audio file** (MP3 or M4A). Spotify pages and most cloud drive "share"
  links are web pages, not audio files. A file on your device cannot travel in the link; upload it to
  public hosting first.

Music starts when the reader taps the envelope, never when the page first loads.
Only share music you have the right to share.

## Limitations

- **The link is the letter.** Its text is encoded, not encrypted: anyone with the link can read it.
  The part after `#` is not sent to the web host, but it can be kept in browser history and by the
  apps you send it through.
- **No editing or deleting after sending.** A changed letter needs a new link.
- **Links get long.** The message limit is 5,000 characters. Some apps cut off or refuse very long
  links, so test a long one first.
- **The site must stay online** at the same address, or old links stop working.
- Long letters are compressed and need a reasonably recent browser (for example Safari 16.4 or newer).
- The fonts load from Google Fonts, with system fonts as a fallback.

## Want short links?

That needs somewhere to store letters. Free tiers that could do it include Supabase, Firebase
(Firestore) and Cloudflare Workers with KV; check their current limits. None is set up here. A backend
would also need access rules, rate limits and a way to delete letters.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The views: home, creator, preview, shared letter, broken link |
| `styles.css` | Look and animations |
| `js/codec.js` | Validation and link encoding |
| `js/app.js` | Interface, envelope, music, sharing |
| `tests/codec.test.js` | Tests for the link format |
