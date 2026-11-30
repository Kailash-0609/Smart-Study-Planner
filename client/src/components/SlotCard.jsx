import { endTime } from '../utils/format';

// One study/revision slot in the timetable, with optional action buttons.
export default function SlotCard({ slot, onDone, onEdit, onDelete, showDate }) {
  const done = slot.status === 'completed';
  return (
    <div className={`slot ${done ? 'done' : ''} ${slot.status === 'missed' ? 'missed' : ''}`} style={{ '--c': slot.subject?.color }}>
      <div className="d-flex justify-content-between align-items-start gap-2">
        <div>
          <div className="slot-title fw-semibold">{slot.type === 'revision' ? 'Revision: ' : ''}{slot.topic?.name || slot.subject?.name}</div>
          <div className="small text-secondary">
            {showDate && <>{slot.date} &middot; </>}{slot.startTime} - {endTime(slot.startTime, slot.durationMinutes)} ({slot.durationMinutes} min)
            {slot.topic && <> &middot; {slot.subject?.name}</>}
          </div>
          <span className={`badge bg-${slot.type === 'revision' ? 'warning text-dark' : 'primary'} me-1`}>{slot.type}</span>
          {slot.status === 'missed' && <span className="badge bg-danger">missed</span>}
          {done && <span className="badge bg-success">completed</span>}
          {slot.manual && <span className="badge bg-light text-dark border">manual</span>}
        </div>
        <div className="btn-group btn-group-sm flex-shrink-0">
          {onDone && <button className={`btn btn-outline-${done ? 'secondary' : 'success'}`} title={done ? 'Mark as planned' : 'Mark as done'} onClick={() => onDone(slot)}><i className={`bi ${done ? 'bi-arrow-counterclockwise' : 'bi-check-lg'}`} /></button>}
          {onEdit && <button className="btn btn-outline-primary" title="Edit" onClick={() => onEdit(slot)}><i className="bi bi-pencil" /></button>}
          {onDelete && <button className="btn btn-outline-danger" title="Remove" onClick={() => onDelete(slot)}><i className="bi bi-trash" /></button>}
        </div>
      </div>
    </div>
  );
}
