// Creates in-app notifications. A "key" makes each reminder unique so it is never repeated.
const Notification = require('../models/Notification');
const StudySchedule = require('../models/StudySchedule');
const StudySession = require('../models/StudySession');
const Subject = require('../models/Subject');
const Topic = require('../models/Topic');
const { todayStr, examStr, diffDays } = require('../utils/dates');

async function createNotification(userId, type, message, key = null) {
  if (key) {
    await Notification.updateOne({ user: userId, key }, { $setOnInsert: { user: userId, type, message, key } }, { upsert: true });
  } else {
    await Notification.create({ user: userId, type, message });
  }
}

// Looks at the user's data and creates any reminders that are due right now.
async function generateReminders(userId) {
  const today = todayStr();

  // 1. Upcoming examinations (7, 3 and 1 day warnings)
  const subjects = await Subject.find({ user: userId }).lean();
  for (const s of subjects) {
    const left = diffDays(today, examStr(s.examDate));
    if (left >= 0 && left <= 7) {
      const band = left <= 1 ? 1 : left <= 3 ? 3 : 7;
      const when = left === 0 ? 'today' : left === 1 ? 'tomorrow' : `in ${left} days`;
      await createNotification(userId, 'exam', `Exam reminder: ${s.name} is ${when}.`, `exam-${s._id}-${band}`);
    }
  }

  // 2. Today's tasks and revision reminders
  const todays = await StudySchedule.find({ user: userId, date: today, status: 'planned' }).populate('subject', 'name').lean();
  const study = todays.filter((t) => t.type === 'study');
  if (study.length) await createNotification(userId, 'today', `You have ${study.length} study session(s) planned for today.`, `today-${today}`);
  for (const r of todays.filter((t) => t.type === 'revision')) {
    await createNotification(userId, 'revision', `Revision session today: ${r.subject?.name || 'subject'}.`, `rev-${today}-${r._id}`);
  }

  // 3. Overdue topics (a planned session was missed and the topic is still not completed)
  const overdue = await Topic.find({ user: userId, status: { $ne: 'completed' }, missedCount: { $gt: 0 } }).lean();
  for (const t of overdue) {
    await createNotification(userId, 'overdue', `Overdue topic: "${t.name}" was missed ${t.missedCount} time(s).`, `overdue-${t._id}-${t.missedCount}`);
  }

  // 4. Study sessions left running/paused for more than 30 minutes
  const stale = await StudySession.find({ user: userId, status: { $in: ['running', 'paused'] }, updatedAt: { $lt: new Date(Date.now() - 30 * 60000) } }).lean();
  for (const s of stale) {
    await createNotification(userId, 'session', 'You have an unfinished study session. Open the timer to finish it.', `sess-${s._id}`);
  }
}

module.exports = { createNotification, generateReminders };
