// What this visitor has already seen, so it is still there next time.
export const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
export const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };
