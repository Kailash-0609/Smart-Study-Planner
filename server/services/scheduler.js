/*
 * SMART SCHEDULING ENGINE
 * -----------------------
 * Step 1  Priority score per topic   = difficultyWeight * (10 / daysLeftToExam) + 1.5 * missedCount
 *         (closer exam + harder topic + previously missed => higher score => scheduled first)
 * Step 2  Study time per topic        = estimatedMinutes * difficultyMultiplier - minutes already studied
 *         (Easy x1.0, Medium x1.2, Hard x1.5), split into sessions of at most 60 minutes.
 * Step 3  Revision slots (30 min) are reserved on the last N days before each exam.
 * Step 4  Topics are placed day by day, earliest free day first, with these rules:
 *         - never more than the user's daily study hours,
 *         - never more than "max topics per day" different topics on one day,
 *         - sessions never overlap (each starts after the previous one + a 10 minute break),
 *         - study must finish before the revision window if there is enough time.
 * Completed slots and manual slots are preserved when the schedule is regenerated.
 */
const Subject = require('../models/Subject');
const Topic = require('../models/Topic');
const StudySchedule = require('../models/StudySchedule');
const { createNotification } = require('./notificationService');
const { todayStr, examStr, addDays, diffDays, toMin, hhmm } = require('../utils/dates');

const DIFF = { Easy: { w: 1, m: 1 }, Medium: { w: 1.5, m: 1.2 }, Hard: { w: 2, m: 1.5 } };
const MAX_CHUNK = 60, BREAK = 10, REVISION_MIN = 30, DAY_END = 22 * 60;
const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);

const topicScore = (topic, daysLeft) => DIFF[topic.difficulty].w * (10 / Math.max(daysLeft, 1)) + 1.5 * (topic.missedCount || 0);
const scoreToPriority = (s) => (s >= 4 ? 'High' : s >= 1.5 ? 'Medium' : 'Low');

// Recalculates Low/Medium/High priority for every unfinished topic.
async function updatePriorities(userId) {
  const today = todayStr();
  const subjects = await Subject.find({ user: userId }).lean();
  const byId = {};
  subjects.forEach((s) => { byId[String(s._id)] = s; });
  const topics = await Topic.find({ user: userId, status: { $ne: 'completed' } });
  for (const t of topics) {
    const s = byId[String(t.subject)];
    if (!s) continue;
    const p = scoreToPriority(topicScore(t, diffDays(today, examStr(s.examDate))));
    if (p !== t.priority) { t.priority = p; await t.save(); }
  }
}

async function generateSchedule(user) {
  const uid = user._id, today = todayStr();
  await updatePriorities(uid);
  // Remove only future automatic slots that are still planned. Completed/manual/missed slots stay.
  await StudySchedule.deleteMany({ user: uid, date: { $gte: today }, status: 'planned', manual: false });

  const subjects = (await Subject.find({ user: uid }).lean()).filter((s) => examStr(s.examDate) > today);
  const topics = await Topic.find({ user: uid }).lean();
  const existing = await StudySchedule.find({ user: uid, date: { $gte: today } }).lean();

  const cap = user.dailyStudyHours * 60, maxTopics = user.maxTopicsPerDay, startMin = user.studyStartHour * 60;
  const now = new Date();
  const nowMin = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 15) * 15;
  const load = {};
  const day = (d) => load[d] || (load[d] = { used: 0, topics: new Set(), end: d === today ? Math.max(startMin, nowMin) : startMin });
  existing.forEach((e) => {
    const l = day(e.date);
    l.used += e.durationMinutes;
    if (e.topic) l.topics.add(String(e.topic));
    l.end = Math.max(l.end, toMin(e.startTime) + e.durationMinutes + BREAK);
  });

  // Try to fit a block on a day. Returns the start minute, or null when the day is full.
  const place = (d, dur, topicId) => {
    const l = day(d);
    if (l.used + dur > cap || l.end + dur > DAY_END) return null;
    if (topicId && !l.topics.has(String(topicId)) && l.topics.size >= maxTopics) return null;
    const start = l.end;
    l.used += dur; l.end += dur + BREAK;
    if (topicId) l.topics.add(String(topicId));
    return start;
  };

  const docs = [];
  let unscheduled = 0;

  // Revision slots first (they are tied to the days just before each exam)
  for (const s of subjects) {
    if (!topics.some((t) => String(t.subject) === String(s._id))) continue;
    const exam = examStr(s.examDate);
    for (let i = 1; i <= user.revisionDays; i++) {
      let d = addDays(exam, -i), start = null;
      if (d < today) continue;
      while (d >= today && start === null) { start = place(d, REVISION_MIN, null); if (start === null) d = addDays(d, -1); }
      if (start !== null) docs.push({ user: uid, subject: s._id, topic: null, date: d, startTime: hhmm(start), durationMinutes: REVISION_MIN, type: 'revision' });
    }
  }

  // Study units sorted by priority score
  const units = [];
  for (const t of topics.filter((x) => x.status !== 'completed')) {
    const s = subjects.find((x) => String(x._id) === String(t.subject));
    if (!s) continue;
    const exam = examStr(s.examDate);
    units.push({ t, s, exam, score: topicScore(t, diffDays(today, exam)) });
  }
  units.sort((a, b) => b.score - a.score || a.exam.localeCompare(b.exam));

  for (const u of units) {
    let remaining = Math.max(round5(u.t.estimatedMinutes * DIFF[u.t.difficulty].m - (u.t.actualMinutes || 0)), 15);
    const lastDay = addDays(u.exam, -1);
    let softLast = addDays(u.exam, -1 - user.revisionDays);
    if (softLast < today) softLast = lastDay; // not enough time for a revision buffer
    while (remaining > 0) {
      const dur = Math.min(MAX_CHUNK, remaining);
      let placed = false;
      for (const limit of [softLast, lastDay]) {
        for (let d = today; d <= limit && !placed; d = addDays(d, 1)) {
          const start = place(d, dur, u.t._id);
          if (start !== null) {
            docs.push({ user: uid, subject: u.s._id, topic: u.t._id, date: d, startTime: hhmm(start), durationMinutes: dur, type: 'study' });
            placed = true;
          }
        }
        if (placed) break;
      }
      if (!placed) { unscheduled++; break; }
      remaining -= dur;
    }
  }

  if (docs.length) await StudySchedule.insertMany(docs);
  return { created: docs.length, unscheduled };
}

// Marks yesterday-or-older planned sessions as missed, bumps topic priority and re-plans.
async function autoAdjust(user) {
  const today = todayStr();
  const missed = await StudySchedule.find({ user: user._id, date: { $lt: today }, status: 'planned' });
  if (!missed.length) return { adjusted: false, missed: 0 };
  for (const slot of missed) {
    slot.status = 'missed';
    await slot.save();
    if (slot.topic && slot.type === 'study') {
      await Topic.updateOne({ _id: slot.topic, status: { $ne: 'completed' } }, { $inc: { missedCount: 1 } });
    }
  }
  const result = await generateSchedule(user);
  await createNotification(user._id, 'schedule',
    `Schedule adjusted: ${missed.length} missed session(s) were moved to your upcoming study slots.`, `adjust-${today}`);
  return { adjusted: true, missed: missed.length, ...result };
}

module.exports = { generateSchedule, autoAdjust, updatePriorities };
