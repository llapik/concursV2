const ROLES = ['Студент', 'Преподаватель', 'Другой участник'];
const ACTIVITIES = ['Занятие', 'Самостоятельная работа', 'Знакомство с модулем'];
const MAX_BYTES = 12_000;
const createTable = `CREATE TABLE IF NOT EXISTS feedback (
  receipt TEXT PRIMARY KEY, created_utc TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  role TEXT NOT NULL, activity TEXT NOT NULL, clarity INTEGER NOT NULL,
  completed INTEGER NOT NULL, comment TEXT NOT NULL
)`;

function valid(data) {
  return data && typeof data.receipt === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.receipt) &&
    ROLES.includes(data.role) && ACTIVITIES.includes(data.activity) &&
    Number.isInteger(data.clarity) && data.clarity >= 1 && data.clarity <= 5 &&
    Number.isInteger(data.completed) && data.completed >= 0 && data.completed <= 6 &&
    typeof data.comment === 'string' && data.comment.length <= 1000;
}

async function feedback(request, db) {
  const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' };
  const origin = request.headers.get('Origin');
  const reply = (status, body = {}) => Response.json(body, { status, headers });
  if (origin && origin !== new URL(request.url).origin && origin !== 'https://llapik.github.io') return reply(403);
  if (origin) headers['Access-Control-Allow-Origin'] = origin;
  if (request.method === 'OPTIONS') {
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    return new Response(null, { status: 204, headers });
  }
  if (request.method !== 'POST') return reply(405);
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return reply(415);
  if (Number(request.headers.get('Content-Length')) > MAX_BYTES) return reply(413);
  let data;
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply(400);
    const decoder = new TextDecoder();
    let size = 0;
    let text = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BYTES) { await reader.cancel(); return reply(413); }
      text += decoder.decode(value, { stream: true });
    }
    data = JSON.parse(text + decoder.decode());
  } catch { return reply(400); }
  if (!valid(data)) return reply(400);
  const receipt = data.receipt.toLowerCase();
  const values = [data.role, data.activity, data.clarity, data.completed, data.comment.trim()];
  const [, , result] = await db.batch([
    db.prepare(createTable),
    db.prepare('INSERT INTO feedback(receipt,role,activity,clarity,completed,comment) VALUES (?,?,?,?,?,?) ON CONFLICT(receipt) DO NOTHING').bind(receipt, ...values),
    db.prepare('SELECT role, activity, clarity, completed, comment FROM feedback WHERE receipt=?').bind(receipt),
  ]);
  const row = result.results[0];
  const fields = ['role', 'activity', 'clarity', 'completed', 'comment'];
  if (!fields.every((key, i) => row[key] === values[i])) return reply(409, { existing: true, receipt });
  return reply(200, { saved: true, receipt });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/feedback') return feedback(request, env.DB);
    if (url.pathname.startsWith('/api/')) return new Response(null, { status: 404 });
    if (url.pathname === '/concursV2' || url.pathname.startsWith('/concursV2/')) {
      url.pathname = url.pathname.slice('/concursV2'.length) || '/';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  },
};
