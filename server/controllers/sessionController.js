const StudySession = require('../models/StudySession');
const StudySchedule = require('../models/StudySchedule');
const Subject = require('../models/Subject');
const Topic = require('../models/Topic');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { setTopicStatus } = require('../services/topicService');

const populate = (q) => q.populate('subject', 'name color').populate('topic', 'name estimatedMinutes difficulty');

async function mine(req) {
  const s = await StudySession.findOne({ _id: req.params.id, user: req.user._id });
  if (!s) throw httpError(404, 'Session not found');
  return s;
}
const elapsedNow = (s) => s.accumulatedSeconds + (s.status === 'running' ? (Date.now() - s.lastResumedAt.getTime()) / 1000 : 0);

exports.list = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  res.json(await populate(StudySession.find({ user: req.user._id, status: 'completed' }).sort('-endedAt').limit(limit)));
});

exports.active = asyncHandler(async (req, res) => {
  res.json(await populate(StudySession.findOne({ user: req.user._id, status: { $in: ['running', 'paused'] } })));
});

exports.start = asyncHandler(async (req, res) => {
  if (await StudySession.findOne({ user: req.user._id, status: { $in: ['running', 'paused'] } })) {
    throw httpError(409, 'Finish your current study session before starting a new one');
  }
  let { subject, topic, schedule } = req.body;
  let estimated = 0;
  if (schedule) {
    const slot = await StudySchedule.findOne({ _id: schedule, user: req.user._id });
    if (!slot) throw httpError(404, 'Scheduled session not found');
    subject = slot.subject; topic = slot.topic; estimated = slot.durationMinutes;
  }
  if (!(await Subject.findOne({ _id: subject, user: req.user._id }))) throw httpError(400, 'Choose a subject');
  if (topic) {
    const t = await Topic.findOne({ _id: topic, user: req.user._id, subject });
    if (!t) throw httpError(404, 'Topic not found in this subject');
    if (!estimated) estimated = t.estimatedMinutes;
    if (t.status === 'pending') await setTopicStatus(t, 'in-progress');
  }
  const s = await StudySession.create({ user: req.user._id, subject, topic: topic || null, schedule: schedule || null, estimatedMinutes: estimated });
  res.status(201).json(await populate(StudySession.findById(s._id)));
});

exports.pause = asyncHandler(async (req, res) => {
  const s = await mine(req);
  if (s.status !== 'running') throw httpError(400, 'Session is not running');
  s.accumulatedSeconds = elapsedNow(s); s.status = 'paused';
  await s.save();
  res.json(await populate(StudySession.findById(s._id)));
});

exports.resume = asyncHandler(async (req, res) => {
  const s = await mine(req);
  if (s.status !== 'paused') throw httpError(400, 'Session is not paused');
  s.status = 'running'; s.lastResumedAt = new Date();
  await s.save();
  res.json(await populate(StudySession.findById(s._id)));
});

// Stops the timer, saves the actual time, and updates the topic / timetable automatically.
exports.stop = asyncHandler(async (req, res) => {
  const s = await mine(req);
  if (s.status === 'completed') throw httpError(400, 'Session already finished');
  s.accumulatedSeconds = elapsedNow(s);
  s.durationSeconds = Math.round(s.accumulatedSeconds);
  s.status = 'completed'; s.endedAt = new Date();
  await s.save();
  if (s.schedule) await StudySchedule.updateOne({ _id: s.schedule, user: req.user._id }, { status: 'completed' });
  if (s.topic) {
    const topic = await Topic.findOne({ _id: s.topic, user: req.user._id });
    if (topic) {
      topic.actualMinutes = Math.round((topic.actualMinutes + s.durationSeconds / 60) * 10) / 10;
      await topic.save();
      if (req.body.completeTopic) await setTopicStatus(topic, 'completed');
    }
  }
  res.json(await populate(StudySession.findById(s._id)));
});

exports.remove = asyncHandler(async (req, res) => {
  const s = await StudySession.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!s) throw httpError(404, 'Session not found');
  res.json({ message: 'Session deleted' });
});
