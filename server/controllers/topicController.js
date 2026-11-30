const Topic = require('../models/Topic');
const Subject = require('../models/Subject');
const StudySchedule = require('../models/StudySchedule');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const pick = require('../utils/pick');
const { setTopicStatus } = require('../services/topicService');
const { updatePriorities } = require('../services/scheduler');

const FIELDS = ['name', 'description', 'difficulty', 'estimatedMinutes'];

exports.list = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.subject) filter.subject = req.query.subject;
  if (req.query.status) filter.status = req.query.status;
  res.json(await Topic.find(filter).populate('subject', 'name color examDate').sort('createdAt'));
});

exports.create = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.body.subject, user: req.user._id });
  if (!subject) throw httpError(404, 'Subject not found');
  const topic = await Topic.create({ ...pick(req.body, FIELDS), subject: subject._id, user: req.user._id });
  await updatePriorities(req.user._id);
  res.status(201).json(await Topic.findById(topic._id).populate('subject', 'name color examDate'));
});

exports.update = asyncHandler(async (req, res) => {
  const topic = await Topic.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, pick(req.body, FIELDS), { new: true, runValidators: true });
  if (!topic) throw httpError(404, 'Topic not found');
  await updatePriorities(req.user._id);
  res.json(await Topic.findById(topic._id).populate('subject', 'name color examDate'));
});

exports.setStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['pending', 'in-progress', 'completed'].includes(status)) throw httpError(400, 'Status must be pending, in-progress or completed');
  const topic = await Topic.findOne({ _id: req.params.id, user: req.user._id });
  if (!topic) throw httpError(404, 'Topic not found');
  await setTopicStatus(topic, status);
  res.json(await Topic.findById(topic._id).populate('subject', 'name color examDate'));
});

exports.remove = asyncHandler(async (req, res) => {
  const topic = await Topic.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!topic) throw httpError(404, 'Topic not found');
  await StudySchedule.deleteMany({ topic: topic._id, status: 'planned' });
  res.json({ message: 'Topic deleted' });
});
