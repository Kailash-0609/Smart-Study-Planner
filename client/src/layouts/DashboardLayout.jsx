import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const NAV = [
  ['/dashboard', 'bi-speedometer2', 'Dashboard'], ['/subjects', 'bi-journal-bookmark', 'Subjects'], ['/topics', 'bi-list-check', 'Topics'],
  ['/timetable', 'bi-table', 'Timetable'], ['/calendar', 'bi-calendar3', 'Calendar'], ['/timer', 'bi-stopwatch', 'Study timer'],
  ['/progress', 'bi-graph-up-arrow', 'Progress'], ['/notifications', 'bi-bell', 'Notifications'],
  ['/profile', 'bi-person-circle', 'Profile'], ['/settings', 'bi-gear', 'Settings'],
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const shown = useRef(new Set());

  useEffect(() => { setOpen(false); }, [location.pathname]);

  // Poll for notifications every minute; show browser notifications if the user allowed them.
  useEffect(() => {
    let stop = false;
    const poll = async () => {
      try {
        const { data } = await api.get('/notifications');
        if (stop) return;
        setUnread(data.unread);
        if (user.browserNotifications && 'Notification' in window && Notification.permission === 'granted') {
          data.items.filter((n) => !n.read && !shown.current.has(n._id)).slice(0, 3).forEach((n) => {
            shown.current.add(n._id);
            new Notification('Smart Study Planner', { body: n.message });
          });
        }
      } catch { /* ignore polling errors */ }
    };
    poll();
    const id = setInterval(poll, 60000);
    return () => { stop = true; clearInterval(id); };
  }, [user.browserNotifications, location.pathname]);

  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand"><i className="bi bi-mortarboard-fill me-2" />Smart Study Planner</div>
        <nav>
          {NAV.map(([to, icon, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link-item ${isActive ? 'active' : ''}`}>
              <i className={`bi ${icon}`} /> {label}
              {label === 'Notifications' && unread > 0 && <span className="badge rounded-pill bg-danger ms-auto">{unread}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="user-box">
          <div className="fw-semibold text-white text-truncate">{user.name}</div>
          <div className="text-truncate mb-2">{user.email}</div>
          <button className="btn btn-sm btn-outline-light w-100" onClick={() => { logout(); navigate('/'); }}><i className="bi bi-box-arrow-left me-1" />Log out</button>
        </div>
      </aside>
      {open && <div className="modal-backdrop fade show d-lg-none" style={{ zIndex: 1035 }} onClick={() => setOpen(false)} />}
      <div className="main-area">
        <div className="topbar">
          <button className="btn btn-sm btn-outline-light" onClick={() => setOpen(true)} aria-label="Open menu"><i className="bi bi-list fs-5" /></button>
          <strong>Smart Study Planner</strong>
        </div>
        <main className="content"><Outlet /></main>
      </div>
    </>
  );
}
