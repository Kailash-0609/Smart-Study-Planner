// End-to-end API smoke test. Start the server first (npm run dev), then run: npm test
// Needs Node 18+ (built-in fetch).
const BASE = process.env.API_URL || 'http://localhost:5000/api';
let token = '', passed = 0, failed = 0;

async function call(method, path, body) {
  const res = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
function check(name, cond) { cond ? passed++ : failed++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`); }
const dayStr = (n) => { const d = new Date(Date.now() + n * 86400000); return d.toISOString().slice(0, 10); };

(async () => {
  const email = `test${Date.now()}@example.com`;
  let r = await call('POST', '/auth/register', { name: 'Tester', email, password: 'secret12' });
  check('register', r.status === 201); token = r.data.token;
  r = await call('POST', '/auth/register', { name: 'Tester', email, password: 'secret12' });
  check('duplicate email rejected', r.status === 409);
  r = await call('POST', '/auth/login', { email, password: 'wrong' });
  check('wrong password rejected', r.status === 401);
  r = await call('GET', '/subjects'); check('subjects list', r.status === 200);
  const saved = token; token = '';
  r = await call('GET', '/subjects'); check('protected route needs token', r.status === 401); token = saved;

  r = await call('POST', '/subjects', { name: 'Maths', examDate: dayStr(10) }); check('create subject', r.status === 201);
  const subject = r.data._id;
  r = await call('POST', '/subjects', { name: '' }); check('invalid subject rejected', r.status === 400);
  r = await call('POST', '/topics', { subject, name: 'Calculus', difficulty: 'Hard', estimatedMinutes: 120 }); check('create topic', r.status === 201);
  const topic = r.data._id;
  await call('POST', '/topics', { subject, name: 'Algebra', difficulty: 'Easy', estimatedMinutes: 40 });

  r = await call('POST', '/schedule/generate'); check('generate schedule', r.status === 200 && r.data.created > 0);
  r = await call('GET', '/schedule'); check('schedule has sessions', r.data.length > 0);
  const slots = r.data;
  const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  check('no overlapping sessions', slots.every((a) => slots.every((b) => a._id === b._id || a.date !== b.date ||
    mins(a.startTime) + a.durationMinutes <= mins(b.startTime) || mins(b.startTime) + b.durationMinutes <= mins(a.startTime))));
  const hard = slots.find((s) => s.topic?.name === 'Calculus'), easy = slots.find((s) => s.topic?.name === 'Algebra');
  check('harder topic is scheduled first', hard && easy && `${hard.date}${hard.startTime}` <= `${easy.date}${easy.startTime}`);

  r = await call('POST', '/sessions/start', { subject, topic }); check('start timer', r.status === 201);
  const sid = r.data._id;
  r = await call('POST', '/sessions/start', { subject, topic }); check('second active session blocked', r.status === 409);
  r = await call('PUT', `/sessions/${sid}/pause`); check('pause', r.data.status === 'paused');
  r = await call('PUT', `/sessions/${sid}/resume`); check('resume', r.data.status === 'running');
  r = await call('PUT', `/sessions/${sid}/stop`, { completeTopic: true }); check('stop and save', r.data.status === 'completed');
  r = await call('GET', '/progress'); check('progress updated', r.data.totals.completedTopics === 1 && r.data.totals.completionPercent === 50);
  r = await call('GET', '/notifications'); check('notifications generated', Array.isArray(r.data.items));
  r = await call('PUT', '/profile', { name: 'Tester 2', dailyStudyHours: 99 }); check('profile validation', r.status === 400);
  r = await call('DELETE', `/subjects/${subject}`); check('delete subject', r.status === 200);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('Could not reach the API. Is the server running?', e.message); process.exit(1); });
