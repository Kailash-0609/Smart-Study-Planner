const StudySchedule = require('../models/StudySchedule');
const Subject = require('../models/Subject');
const Topic = require('../models/Topic');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const pick = require('../utils/pick');
const { generateSchedule, autoAdjust } = require('../services/scheduler');
const { createNotification } = require('../services/notificationService');
const { isDateStr, isTimeStr, toMin } = require('../utils/dates');

const populate = (q) => q.populate('subject', 'name color').populate('topic', 'name difficulty status');

// Throws if the slot overlaps another slot on the same day.
async function assertNoOverlap(userId, date, startTime, duration, ignoreId) {
  const start = toMin(startTime), end = start + duration;
  const others = await StudySchedule.find({ user: userId, date, ...(ignoreId ? { _id: { $ne: ignoreId } } : {}) }).lean();
  const clash = others.find((o) => start < toMin(o.startTime) + o.durationMinutes && toMin(o.startTime) < end);
  if (clash) throw httpError(409, `This time overlaps another session at ${clash.startTime}`);
}

exports.list = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  const { from, to } = req.query;
  if (from || to) filter.date = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
  res.json(await populate(StudySchedule.find(filter).sort('date startTime')));
});

exports.generate = asyncHandler(async (req, res) => {
  const result = await generateSchedule(req.user);
  let msg = `Schedule generated: ${result.created} session(s) planned.`;
  if (result.unscheduled) msg += ` ${result.unscheduled} session(s) did not fit before the exams. Increase your daily study hours in Settings.`;
  await createNotification(req.user._id, 'schedule', msg);
  res.json({ ...result, message: msg });
});

exports.autoAdjust = asyncHandler(async (req, res) => res.json(await autoAdjust(req.user)));

exports.create = asyncHandler(async (req, res) => {
  const { subject, topic, date, startTime, durationMinutes, type } = req.body;
  if (!(await Subject.findOne({ _id: subject, user: req.user._id }))) throw httpError(404, 'Subject not found');
  if (topic && !(await Topic.findOne({ _id: topic, user: req.user._id, subject }))) throw httpError(404, 'Topic not found in this subject');
  if (!isDateStr(date)) throw httpError(400, 'Enter a valid date');
  if (!isTimeStr(startTime)) throw httpError(400, 'Enter a valid start time');
  const dur = Number(durationMinutes);
  if (!dur || dur < 5) throw httpError(400, 'Duration must be at least 5 minutes');
  await assertNoOverlap(req.user._id, date, startTime, dur);
  const slot = await StudySchedule.create({ user: req.user._id, subject, topic: topic || null, date, startTime, durationMinutes: dur, type: type === 'revision' ? 'revision' : 'study', manual: true });
  res.status(201).json(await populate(StudySchedule.findById(slot._id)));
});

exports.update = asyncHandler(async (req, res) => {
  const slot = await StudySchedule.findOne({ _id: req.params.id, user: req.user._id });
  if (!slot) throw httpError(404, 'Session not found');
  const data = pick(req.body, ['date', 'startTime', 'durationMinutes', 'status', 'type']);
  if (data.date !== undefined && !isDateStr(data.date)) throw httpError(400, 'Enter a valid date');
  if (data.startTime !== undefined && !isTimeStr(data.startTime)) throw httpError(400, 'Enter a valid start time');
  if (data.status !== undefined && !['planned', 'completed', 'missed'].includes(data.status)) throw httpError(400, 'Invalid status');
  const moved = ['date', 'startTime', 'durationMinutes'].some((k) => data[k] !== undefined && String(data[k]) !== String(slot[k]));
  slot.set(data);
  if (moved) {
    await assertNoOverlap(req.user._id, slot.date, slot.startTime, slot.durationMinutes, slot._id);
    slot.manual = true; // keep manual edits when the schedule is regenerated
  }
  await slot.save();
  res.json(await populate(StudySchedule.findById(slot._id)));
});

exports.remove = asyncHandler(async (req, res) => {
  const slot = await StudySchedule.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!slot) throw httpError(404, 'Session not found');
  res.json({ message: 'Session removed' });
});
