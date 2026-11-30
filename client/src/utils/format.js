// Small date/time helpers shared by the pages. Dates are plain "YYYY-MM-DD" strings.
export const pad = (n) => String(n).padStart(2, '0');
export const dateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return dateStr(d); };
export const fmtDate = (s) => parseDate(s).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtLong = (s) => parseDate(s).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const isoDay = (iso) => iso.slice(0, 10); // API exam dates arrive as ISO strings
export const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000);
export const mondayOf = (s) => addDays(s, -((parseDate(s).getDay() + 6) % 7));
export const fmtDuration = (sec) => { const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); return h ? `${h}h ${m}m` : `${m}m`; };
export const fmtMinutes = (min) => fmtDuration(min * 60);
export const clock = (sec) => `${pad(Math.floor(sec / 3600))}:${pad(Math.floor((sec % 3600) / 60))}:${pad(Math.floor(sec % 60))}`;
export const endTime = (start, dur) => { const t = Number(start.slice(0, 2)) * 60 + Number(start.slice(3)) + dur; return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`; };
export const priorityClass = { High: 'danger', Medium: 'warning', Low: 'success' };
export const statusClass = { pending: 'secondary', 'in-progress': 'info', completed: 'success' };
