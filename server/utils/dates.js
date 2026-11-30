// Date helpers. Study slots store dates as plain "YYYY-MM-DD" strings to avoid timezone bugs.
const pad = (n) => String(n).padStart(2, '0');
const localStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => localStr(new Date());
const examStr = (d) => new Date(d).toISOString().slice(0, 10); // exam dates are saved as UTC midnight
const parts = (s) => s.split('-').map(Number);
const addDays = (s, n) => { const [y, m, d] = parts(s); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const diffDays = (a, b) => { const t = (s) => { const [y, m, d] = parts(s); return Date.UTC(y, m - 1, d); }; return Math.round((t(b) - t(a)) / 86400000); };
const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s));
const isTimeStr = (s) => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const hhmm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

module.exports = { localStr, todayStr, examStr, addDays, diffDays, isDateStr, isTimeStr, toMin, hhmm };
