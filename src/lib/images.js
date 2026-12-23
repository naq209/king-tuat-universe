import { supabase } from './supabase.js';

// Vercel only serves /_vercel/image on a deployment, so local runs use originals.
const canOptimize = import.meta.env.PROD && !/^(localhost|127\.|\[::1\])/.test(window.location.hostname);

export function originalUrl(path) {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return supabase ? supabase.storage.from('memories').getPublicUrl(path).data.publicUrl : '';
}

export function sizedUrl(path, width) {
  const url = originalUrl(path);
  if (!canOptimize || !url || !url.includes('.supabase.co/')) return url;
  return `/_vercel/image?url=${encodeURIComponent(url)}&w=${width}&q=78`;
}

// If the optimizer is unavailable (quota, format), show the original instead.
export function fallbackToOriginal(path) {
  return e => {
    const url = originalUrl(path);
    if (e.currentTarget.dataset.fallback || !url) return;
    e.currentTarget.dataset.fallback = '1';
    e.currentTarget.src = url;
  };
}

const cache = new Map();

function load(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const done = () => resolve({ src, ratio: image.naturalWidth / image.naturalHeight || 4 / 3, image });
      image.decode ? image.decode().then(done, done) : done();
    };
    image.onerror = reject;
    image.src = src;
  });
}

// Resolves to {src, ratio, image}. Keeping `image` referenced keeps it decoded.
export function preload(path, width = 1600) {
  const key = `${path}@${width}`;
  if (!cache.has(key)) {
    const sized = sizedUrl(path, width);
    const original = originalUrl(path);
    cache.set(key, load(sized)
      .catch(() => (sized === original ? Promise.reject(new Error('image')) : load(original)))
      .catch(() => { cache.delete(key); return { src: original, ratio: 4 / 3, image: null }; }));
  }
  return cache.get(key);
}

// Phone photos are 3–10 MB. Shrink them in the browser before uploading.
export async function shrinkImage(file, max = 2200) {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 900_000) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const encode = type => new Promise(resolve => canvas.toBlob(resolve, type, 0.86));
    let blob = await encode('image/webp');
    // Safari silently returns PNG when it cannot encode WebP.
    if (!blob || blob.type !== 'image/webp') blob = file.type === 'image/png' ? null : await encode('image/jpeg');
    if (!blob || blob.size >= file.size) return file;
    const ext = blob.type === 'image/webp' ? '.webp' : '.jpg';
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + ext, { type: blob.type });
  } catch {
    return file;
  }
}
