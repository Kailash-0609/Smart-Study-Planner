const Subject = require('../models/Subject');
const Topic = require('../models/Topic');
const StudySchedule = require('../models/StudySchedule');
const StudySession = require('../models/StudySession');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const pick = require('../utils/pick');

const FIELDS = ['name', 'description', 'examDate', 'color'];
const checkDate = (v) => { if (v !== undefined && isNaN(new Date(v))) throw httpError(400, 'Enter a valid exam date'); };

exports.list = asyncHandler(async (req, res) => {
  const subjects = await Subject.find({ user: req.user._id }).sort('examDate').lean();
  const counts = await Topic.aggregate([
    { $match: { user: req.user._id } },
    { $group: { _id: '$subject', total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } },
  ]);
  const map = {};
  counts.forEach((c) => { map[String(c._id)] = c; });
  res.json(subjects.map((s) => ({ ...s, topicCount: map[String(s._id)]?.total || 0, completedCount: map[String(s._id)]?.done || 0 })));
});

exports.create = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  checkDate(data.examDate);
  res.status(201).json(await Subject.create({ ...data, user: req.user._id }));
});

exports.update = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  checkDate(data.examDate);
  const subject = await Subject.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, data, { new: true, runValidators: true });
  if (!subject) throw httpError(404, 'Subject not found');
  res.json(subject);
});

exports.remove = asyncHandler(async (req, res) => {
  const subject = await Subject.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!subject) throw httpError(404, 'Subject not found');
  await Promise.all([
    Topic.deleteMany({ subject: subject._id }),
    StudySchedule.deleteMany({ subject: subject._id }),
    StudySession.deleteMany({ subject: subject._id }),
  ]);
  res.json({ message: 'Subject and its topics deleted' });
});
