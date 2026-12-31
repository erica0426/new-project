# A Letter for You 💙

A love letter generator: write a letter, get a link, send it. Plain HTML, CSS and JavaScript,
with up to 5 photos per letter.
Text-only letters need no server. Letters with photos are stored with Netlify Functions and Netlify Blobs.

## Publish it on Netlify

Photos need the site to be deployed **from GitHub**. Netlify Drop (drag and drop) and GitHub Pages only
support text-only letters.

1. In Netlify choose **Add new project → Import an existing project → GitHub**, then this repository
   and the `main` branch.
2. Keep the settings it reads from `netlify.toml`, and deploy. No keys or environment variables are needed.
3. Open the site, make a test letter with a photo, and open its link on another phone.

Already have a Drop site and want to keep its address? Link the repository to that project in its
build settings instead of creating a new one. Letters already sent keep working at the same address.

## Run it locally

```bash
npm install
```

```bash
npx netlify-cli dev
```

Run the tests:

```bash
npm test
```

## Send a letter

1. Tap **Create Your Letter**, fill it in and add up to 5 photos.
2. Tap **Preview My Letter**, then **Generate My Letter Link**.
3. Send the letter link. If it has photos, also save the **private delete link** for yourself.

## Photos

JPG, PNG and WebP, up to 25 MB each before resizing. Your browser converts each to a JPEG of at most
650 KB (longest side up to 1600 px), which also removes location data. Photos are uploaded only when
you generate the link, and stored in your site's Netlify Blobs store. Refreshing the creator page
before generating clears the chosen photos.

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

## How long links last

| Question | Text-only letter (`#letter=`) | Letter with photos (`#id=`) |
| --- | --- | --- |
| Where it is kept | Inside the link | On your Netlify site |
| Expires automatically? | No | No |
| Survives closing the browser or changing devices? | Yes, keep the link | Yes, keep the link |
| Can the creator delete it? | No | Yes, with the private delete link |
| Needs the website online? | Yes | Yes |

Neither needs your computer to be on, Claude to be open, or a Claude account.

"No expiry" is not "permanent". Links stop working if the site is removed or renamed, the Netlify
account is closed, the site is paused for running out of free credits, or Netlify changes its terms.
Keep your own copy of the photos.

## Free plan limits

Figures from third-party summaries in December 2026; confirm them on https://www.netlify.com/pricing/.
The free plan has 300 credits a month, shared by everything: about 15 credits per production deploy
(each push to `main`), 20 per GB of bandwidth, 10 per GB-hour of function time and 2 per 10,000
requests. When credits run out, sites pause until the next month. A letter with 5 large photos is about
3 MB each time it is opened.

## Limitations

- **Anyone with a link can read that letter and see its photos.** Nothing is encrypted.
- **Anyone who visits your site can upload letters.** Uploads are limited to 10 a minute per visitor,
  which slows abuse but does not prevent it. Watch your usage.
- **No editing after sending.** A changed letter needs a new link.
- **Lost delete link:** it cannot be recovered. The site owner would have to remove the stored data.
- Text links get long (message limit 5,000 characters) and some apps cut them off.
- Long text-only letters need a reasonably recent browser (for example Safari 16.4 or newer).

## Files

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css` | Views and look |
| `js/app.js` | Interface, photos, envelope, music, sharing |
| `js/codec.js` | Validation and link encoding |
| `js/photos.js` | Resizes pictures before upload |
| `netlify/` | Stores, serves and deletes letters with photos |
| `tests/` | Tests for the link format and storage |
