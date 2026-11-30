// Verifies the scheduling algorithm with in-memory stand-ins for the Mongoose models.
const Module = require('module');
const { addDays, todayStr } = require('../utils/dates');
const today = todayStr();
const mk = (o) => ({ ...o, save: async () => {} });
const subjects = [{ _id: 's1', name: 'DS', examDate: new Date(addDays(today, 9)) }, { _id: 's2', name: 'OS', examDate: new Date(addDays(today, 20)) }];
const topics = [
  mk({ _id: 't1', subject: 's1', name: 'Trees', difficulty: 'Hard', estimatedMinutes: 120, status: 'pending', missedCount: 0, actualMinutes: 0 }),
  mk({ _id: 't2', subject: 's1', name: 'Arrays', difficulty: 'Easy', estimatedMinutes: 60, status: 'pending', missedCount: 0, actualMinutes: 0 }),
  mk({ _id: 't3', subject: 's2', name: 'Memory', difficulty: 'Hard', estimatedMinutes: 110, status: 'pending', missedCount: 0, actualMinutes: 0 }),
  mk({ _id: 't4', subject: 's2', name: 'Files', difficulty: 'Easy', estimatedMinutes: 50, status: 'pending', missedCount: 0, actualMinutes: 0 }),
];
let inserted = [];
const q = (arr) => ({ lean: async () => arr, then: (r) => r(arr) });
const fake = {
  '../models/Subject': { find: () => q(subjects) },
  '../models/Topic': { find: (f) => { const r = f && f.status ? topics.filter((t) => t.status !== 'completed') : topics; return { lean: async () => r, then: (res) => res(r) }; }, updateOne: async () => {} },
  '../models/StudySchedule': { deleteMany: async () => {}, find: () => q([]), insertMany: async (d) => { inserted = d; } },
  './notificationService': { createNotification: async () => {} },
};
const orig = Module._load;
Module._load = function (req, parent, ...a) { if (fake[req]) return fake[req]; return orig.call(this, req, parent, ...a); };
const { generateSchedule } = require('../services/scheduler');
(async () => {
  const user = { _id: 'u', dailyStudyHours: 4, studyStartHour: 9, revisionDays: 2, maxTopicsPerDay: 3 };
  const r = await generateSchedule(user);
  console.log('result', r);
  const byDay = {};
  inserted.forEach((s) => (byDay[s.date] = byDay[s.date] || []).push(s));
  const m = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
  let ok = true;
  Object.entries(byDay).forEach(([d, l]) => {
    const total = l.reduce((a, s) => a + s.durationMinutes, 0);
    const tps = new Set(l.filter((s) => s.topic).map((s) => s.topic)).size;
    l.sort((a, b) => m(a.startTime) - m(b.startTime));
    for (let i = 1; i < l.length; i++) if (m(l[i].startTime) < m(l[i - 1].startTime) + l[i - 1].durationMinutes) { ok = false; console.log('OVERLAP', d); }
    if (total > 240 || tps > 3) { ok = false; console.log('LIMIT', d, total, tps); }
  });
  const first = (id) => inserted.filter((s) => s.topic === id).map((s) => s.date + s.startTime).sort()[0];
  console.log('Trees(Hard,exam+9) before Arrays(Easy):', first('t1') <= first('t2'));
  console.log('DS topics all end before exam:', inserted.filter((s) => s.subject === 's1' && s.type === 'study').every((s) => s.date < addDays(today, 9)));
  console.log('revision slots:', inserted.filter((s) => s.type === 'revision').map((s) => `${s.subject}@${s.date}`).join(', '));
  console.log('days used:', Object.keys(byDay).length, 'sessions:', inserted.length, 'invariants ok:', ok);
})();
