// Creates a demo student with sample subjects/topics and a generated timetable.
// Run:  npm run seed      Login:  demo@student.com / demo123
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Subject = require('./models/Subject');
const Topic = require('./models/Topic');
const StudySchedule = require('./models/StudySchedule');
const StudySession = require('./models/StudySession');
const Notification = require('./models/Notification');
const { generateSchedule } = require('./services/scheduler');
const { todayStr, addDays } = require('./utils/dates');

const SAMPLE = [
  { name: 'Data Structures', color: '#0f766e', exam: 9, topics: [['Arrays & Linked Lists', 'Easy', 60], ['Trees & Graphs', 'Hard', 120], ['Sorting Algorithms', 'Medium', 90], ['Hashing', 'Medium', 60]] },
  { name: 'Database Systems', color: '#c2410c', exam: 14, topics: [['ER Modelling', 'Easy', 45], ['SQL Queries', 'Medium', 90], ['Normalization', 'Hard', 100], ['Transactions', 'Hard', 90]] },
  { name: 'Operating Systems', color: '#4338ca', exam: 20, topics: [['Process Scheduling', 'Medium', 80], ['Memory Management', 'Hard', 110], ['File Systems', 'Easy', 50]] },
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const old = await User.findOne({ email: 'demo@student.com' });
  if (old) {
    await Promise.all([Subject, Topic, StudySchedule, StudySession, Notification].map((M) => M.deleteMany({ user: old._id })));
    await old.deleteOne();
  }
  const user = await User.create({ name: 'Demo Student', email: 'demo@student.com', password: 'demo123', university: 'Sample University', course: 'B.E. Computer Science', semester: '5', dailyStudyHours: 4 });
  for (const s of SAMPLE) {
    const subject = await Subject.create({ user: user._id, name: s.name, color: s.color, description: `${s.name} - end semester exam`, examDate: new Date(addDays(todayStr(), s.exam)) });
    await Topic.insertMany(s.topics.map(([name, difficulty, estimatedMinutes]) => ({ user: user._id, subject: subject._id, name, difficulty, estimatedMinutes })));
  }
  const r = await generateSchedule(user);
  console.log(`Seeded demo user (demo@student.com / demo123) with ${r.created} planned sessions.`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
