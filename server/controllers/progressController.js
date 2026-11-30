const Subject = require('../models/Subject');
const Topic = require('../models/Topic');
const StudySchedule = require('../models/StudySchedule');
const StudySession = require('../models/StudySession');
const asyncHandler = require('../utils/asyncHandler');
const { todayStr, localStr, examStr, addDays, diffDays } = require('../utils/dates');

// One endpoint feeds both the Dashboard and the Progress page.
exports.summary = asyncHandler(async (req, res) => {
  const uid = req.user._id, today = todayStr();
  const [subjects, topics, slots, sessions] = await Promise.all([
    Subject.find({ user: uid }).lean(),
    Topic.find({ user: uid }).lean(),
    StudySchedule.find({ user: uid }).populate('subject', 'name color').populate('topic', 'name').sort('startTime').lean(),
    StudySession.find({ user: uid, status: 'completed' }).populate('subject', 'name').populate('topic', 'name').sort('-endedAt').lean(),
  ]);

  const completedTopics = topics.filter((t) => t.status === 'completed').length;
  const subjectProgress = subjects.map((s) => {
    const own = topics.filter((t) => String(t.subject) === String(s._id));
    const done = own.filter((t) => t.status === 'completed').length;
    return {
      _id: s._id, name: s.name, color: s.color, total: own.length, completed: done,
      percent: own.length ? Math.round((done / own.length) * 100) : 0,
      estimatedMinutes: own.reduce((a, t) => a + t.estimatedMinutes, 0),
      actualMinutes: Math.round(own.reduce((a, t) => a + (t.actualMinutes || 0), 0)),
    };
  });
  const pct = (id) => subjectProgress.find((p) => String(p._id) === String(id))?.percent || 0;

  const upcomingExams = subjects
    .map((s) => ({ _id: s._id, name: s.name, color: s.color, examDate: examStr(s.examDate), daysLeft: diffDays(today, examStr(s.examDate)), percent: pct(s._id) }))
    .filter((e) => e.daysLeft >= 0).sort((a, b) => a.daysLeft - b.daysLeft);

  // Study time per day from recorded sessions
  const perDay = {};
  sessions.forEach((s) => { const d = localStr(new Date(s.endedAt)); perDay[d] = (perDay[d] || 0) + s.durationSeconds; });
  const sumDays = (from, n) => { let t = 0; for (let i = 0; i < n; i++) t += perDay[addDays(from, i)] || 0; return t; };
  const hours = (sec) => Math.round((sec / 3600) * 100) / 100;
  const daily = [], weekly = [];
  for (let i = 6; i >= 0; i--) { const d = addDays(today, -i); daily.push({ date: d, label: d.slice(5), hours: hours(perDay[d] || 0) }); }
  for (let w = 3; w >= 0; w--) { const from = addDays(today, -(w * 7 + 6)); weekly.push({ label: `Week of ${from.slice(5)}`, hours: hours(sumDays(from, 7)) }); }

  const totalSeconds = sessions.reduce((a, s) => a + s.durationSeconds, 0);
  const estimatedVsActual = topics.filter((t) => t.actualMinutes > 0)
    .sort((a, b) => b.actualMinutes - a.actualMinutes).slice(0, 8)
    .map((t) => ({ name: t.name.length > 16 ? `${t.name.slice(0, 15)}…` : t.name, estimated: t.estimatedMinutes, actual: Math.round(t.actualMinutes) }));

  res.json({
    totals: {
      subjects: subjects.length, topics: topics.length, completedTopics, pendingTopics: topics.length - completedTopics,
      completionPercent: topics.length ? Math.round((completedTopics / topics.length) * 100) : 0,
      totalSeconds, todaySeconds: perDay[today] || 0, weekSeconds: sumDays(addDays(today, -6), 7),
    },
    tasks: {
      completed: slots.filter((s) => s.status === 'completed').length,
      pending: slots.filter((s) => s.status === 'planned').length,
      missed: slots.filter((s) => s.status === 'missed').length,
    },
    todayTasks: slots.filter((s) => s.date === today),
    upcomingExams, subjectProgress, daily, weekly, estimatedVsActual,
    history: sessions.slice(0, 30),
  });
});
