import api, { errMsg } from '../services/api';
import useFetch from '../hooks/useFetch';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import Alert from '../components/Alert';
import { useState } from 'react';

const ICON = { exam: 'bi-calendar-event text-danger', today: 'bi-sun text-warning', overdue: 'bi-exclamation-triangle text-danger', session: 'bi-stopwatch text-info', schedule: 'bi-arrow-repeat text-primary', revision: 'bi-book text-success' };

export default function Notifications() {
  const { data, loading, error, reload } = useFetch('/notifications');
  const [err, setErr] = useState('');
  const run = async (fn) => { setErr(''); try { await fn(); reload(); } catch (e) { setErr(errMsg(e)); } };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h2 className="page-title mb-0">Notifications</h2>
        {data?.unread > 0 && <button className="btn btn-outline-primary btn-sm" onClick={() => run(() => api.put('/notifications/read-all'))}>Mark all as read</button>}
      </div>
      <Alert>{error || err}</Alert>
      {loading ? <Loader /> : data.items.length === 0 ? (
        <div className="card"><EmptyState icon="bi-bell-slash" title="You're all caught up" text="Reminders for exams, today's tasks, overdue topics and schedule changes appear here." /></div>
      ) : (
        <div className="list-group">
          {data.items.map((n) => (
            <div key={n._id} className={`list-group-item d-flex align-items-start gap-3 ${n.read ? '' : 'bg-white border-start border-4 border-warning'}`}>
              <i className={`bi ${ICON[n.type]} fs-5`} />
              <div className="flex-grow-1">
                <div className={n.read ? 'text-secondary' : 'fw-semibold'}>{n.message}</div>
                <div className="small text-secondary">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
              {!n.read && <button className="btn btn-sm btn-outline-secondary" onClick={() => run(() => api.put(`/notifications/${n._id}/read`))}>Mark read</button>}
              <button className="btn btn-sm btn-outline-danger" aria-label="Delete" onClick={() => run(() => api.delete(`/notifications/${n._id}`))}><i className="bi bi-trash" /></button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
