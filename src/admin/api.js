let onSignedOut = () => {};
export const whenSignedOut = (fn) => (onSignedOut = fn);

export async function api(path, { method = 'GET', data, raw, type } = {}) {
  let r;
  try {
    r = await fetch(`/api/admin${path}`, { method, headers: { 'X-Casentiq': '1', ...(raw ? { 'Content-Type': type } : data ? { 'Content-Type': 'application/json' } : {}) }, body: raw ?? (data ? JSON.stringify(data) : method === 'GET' ? undefined : '{}') });
  } catch {
    throw new Error('The store server did not answer. Check your internet connection.');
  }
  const out = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/login') onSignedOut();
  if (!r.ok) throw new Error(out.error || 'That did not work. Please try again.');
  return out;
}
export const post = (p, data) => api(p, { method: 'POST', data });
export const put = (p, data) => api(p, { method: 'PUT', data });
export const patch = (p, data) => api(p, { method: 'PATCH', data });
export const del = (p) => api(p, { method: 'DELETE' });

/** Shrink a photo in the browser before sending it, so the shop stays fast */
export async function upload(file) {
  if (!/^image\//.test(file.type)) throw new Error('Choose a picture file');
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('This picture could not be opened. Try a JPG or PNG.'); });
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  let blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.88));
  if (!blob) blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  return (await api('/upload', { method: 'POST', raw: blob, type: blob.type })).url;
}
