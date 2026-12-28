// Spotify as a song source for the vinyl: a track link gives the cover and title
// (oEmbed, no key) and plays through Spotify's embed. Without a Spotify login,
// visitors hear the 30-second preview.
const PATTERN = /(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?|spotify:)(track|album|playlist|episode)[/:]([A-Za-z0-9]{10,})/;

export function spotifyTrack(link) {
  const m = String(link || '').match(PATTERN);
  return m ? { url: `https://open.spotify.com/${m[1]}/${m[2]}`, uri: `spotify:${m[1]}:${m[2]}` } : null;
}

export async function spotifyInfo(url) {
  const response = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`);
  if (!response.ok) throw new Error('Spotify không trả lời.');
  const data = await response.json();
  return { title: data.title || '', cover: data.thumbnail_url || '' };
}

let api = null;
export function loadSpotifyApi() {
  if (api) return api;
  api = new Promise((resolve, reject) => {
    const before = window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady = IFrameAPI => { before?.(IFrameAPI); resolve(IFrameAPI); };
    const script = document.createElement('script');
    script.src = 'https://open.spotify.com/embed/iframe-api/v1';
    script.async = true;
    script.onerror = () => { api = null; reject(new Error('Spotify could not load')); };
    document.body.appendChild(script);
  });
  return api;
}
