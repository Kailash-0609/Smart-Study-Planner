import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  ['bi-magic', 'Plans itself', 'Enter your subjects, topics and exam dates. The planner builds a day-by-day timetable around your free hours.'],
  ['bi-speedometer', 'Hard topics first', 'Closer exams and harder topics get more time and earlier slots, with revision days before every exam.'],
  ['bi-arrow-repeat', 'Fixes missed days', 'Skipped a session? It is marked as missed and moved to your next free slots automatically.'],
  ['bi-stopwatch', 'Real study time', 'Start, pause and stop a timer, then compare your estimate with the time you actually studied.'],
  ['bi-bar-chart-line', 'See your progress', 'Charts show completion by subject, daily and weekly study hours, and what is still pending.'],
  ['bi-bell', 'Gentle reminders', 'Get reminders for exams, today\'s tasks, overdue topics and revision sessions.'],
];

export default function Landing() {
  const { user } = useAuth();
  return (
    <>
      <nav className="navbar navbar-dark" style={{ background: 'var(--ink)' }}>
        <div className="container">
          <span className="navbar-brand fw-bold"><i className="bi bi-mortarboard-fill me-2 text-warning" />Smart Study Planner</span>
          <div className="d-flex gap-2">
            {user ? <Link to="/dashboard" className="btn btn-warning btn-sm">Open dashboard</Link> : <>
              <Link to="/login" className="btn btn-outline-light btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-warning btn-sm">Sign up</Link>
            </>}
          </div>
        </div>
      </nav>
      <header className="hero">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <h1>Stop cramming the night before.</h1>
              <p className="lead mt-3 mb-4" style={{ color: '#c3d8d3' }}>Tell Smart Study Planner what you need to learn and when your exams are. It builds your timetable, tracks what you really studied, and re-plans whatever you miss.</p>
              <Link to={user ? '/dashboard' : '/register'} className="btn btn-warning btn-lg me-2">Create your plan</Link>
              {!user && <Link to="/login" className="btn btn-outline-light btn-lg">I have an account</Link>}
            </div>
            <div className="col-lg-5">
              <div className="card text-dark">
                <div className="card-body">
                  <div className="small text-secondary mb-2">Today</div>
                  {[['#0f766e', '09:00', 'Trees & Graphs', '60 min'], ['#c2410c', '10:10', 'Normalization', '60 min'], ['#4338ca', '11:20', 'Revision: Operating Systems', '30 min']].map(([c, t, n, d]) => (
                    <div key={n} className="slot" style={{ '--c': c }}><div className="fw-semibold">{n}</div><div className="small text-secondary">{t} &middot; {d}</div></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <section className="container py-5">
        <div className="row g-4">
          {FEATURES.map(([icon, title, text]) => (
            <div className="col-md-6 col-lg-4 feature" key={title}>
              <i className={`bi ${icon}`} />
              <h5 className="mt-2">{title}</h5>
              <p className="text-secondary mb-0">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <footer className="text-center text-secondary small py-4 border-top">Smart Study Planner &middot; MERN stack academic mini-project</footer>
    </>
  );
}
