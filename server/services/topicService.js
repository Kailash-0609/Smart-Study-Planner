// Shared logic for changing a topic's status (used by the topic API and the study timer).
const StudySchedule = require('../models/StudySchedule');
const { updatePriorities } = require('./scheduler');
const { todayStr } = require('../utils/dates');

async function setTopicStatus(topic, status) {
  topic.status = status;
  topic.completedAt = status === 'completed' ? new Date() : null;
  await topic.save();
  if (status === 'completed') {
    const today = todayStr();
    // Nothing left to plan for a finished topic; older unfinished slots are closed as completed.
    await StudySchedule.deleteMany({ topic: topic._id, status: 'planned', date: { $gte: today } });
    await StudySchedule.updateMany({ topic: topic._id, status: 'planned', date: { $lt: today } }, { status: 'completed' });
  }
  await updatePriorities(topic.user);
  return topic;
}

module.exports = { setTopicStatus };
