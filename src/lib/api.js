export async function send(path, data, method = 'POST') {
  let r;
  try {
    r = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  } catch {
    throw new Error('We could not reach the store. Check your connection and try again.');
  }
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out.error || 'That did not work. Please try again.');
  return out;
}
