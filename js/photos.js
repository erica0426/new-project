/* Shrinks a chosen picture to a small JPEG before it is uploaded. This also drops location data. */
(function (root) {
  'use strict';
  const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_INPUT = 25 * 1024 * 1024;
  const MAX_OUTPUT = 650 * 1024;

  function load(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });
  }

  async function prepare(file) {
    if (!TYPES.includes(file.type)) throw new Error(`${file.name}: please choose a JPG, PNG or WebP picture.`);
    if (file.size > MAX_INPUT) throw new Error(`${file.name}: this picture is over 25 MB.`);
    const source = URL.createObjectURL(file);
    try {
      const image = await load(source).catch(() => { throw new Error(`${file.name}: this picture could not be read.`); });
      for (let side = 1600; side >= 400; side = Math.round(side * 0.8)) {
        const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#fbf6ea'; // behind transparent areas
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
        if (blob && blob.size <= MAX_OUTPUT) return { blob, url: URL.createObjectURL(blob) };
      }
      throw new Error(`${file.name}: this picture could not be made small enough.`);
    } finally {
      URL.revokeObjectURL(source);
    }
  }

  root.LetterPhotos = { prepare, MAX: 5 };
})(this);
