import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEKDAYS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'];

function isoToDmy(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return '';
  return `${d}/${m}/${y}`;
}

function toIsoDate(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getInitialMonth(value) {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m] = value.split('-').map(Number);
    return { year: y, month: m - 1 };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function DatePickerField({ value, onChange, hasError = false, alignRight = false }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, openUpward: false });
  const [view, setView] = useState(() => getInitialMonth(value));
  const [todayIso] = useState(() => {
    const t = new Date();
    return toIsoDate(t.getFullYear(), t.getMonth(), t.getDate());
  });
  const containerRef = useRef(null);
  const popoverRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      const inInput = containerRef.current?.contains(e.target);
      const inPopover = popoverRef.current?.contains(e.target);
      if (!inInput && !inPopover) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const toggleOpen = () => {
    if (!open && containerRef.current) {
      setView(getInitialMonth(value));
      const rect = containerRef.current.getBoundingClientRect();
      const popoverHeight = 296;
      const popoverWidth = 264;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < popoverHeight && rect.top > popoverHeight;
      const left = alignRight
        ? Math.max(12, rect.right - popoverWidth)
        : Math.min(rect.left, window.innerWidth - popoverWidth - 12);
      const top = openUpward ? rect.top - 6 : rect.bottom + 6;
      setCoords({ top, left, openUpward });
    }
    setOpen((prev) => !prev);
  };

  const prevMonth = () => {
    setView((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: prev.month - 1 }
    );
  };

  const nextMonth = () => {
    setView((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: prev.month + 1 }
    );
  };

  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const firstDayJs = new Date(view.year, view.month, 1).getDay();
  const leadingEmpty = (firstDayJs + 6) % 7;

  const cells = [];
  for (let i = 0; i < leadingEmpty; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(d);
  }

  return (
    <div className="date-picker-wrap" ref={containerRef}>
      <div className="date-picker-input-box">
        <input
          type="text"
          readOnly
          className={`form-input ${hasError ? 'input-error' : ''}`}
          placeholder="dd/mm/aaaa"
          value={isoToDmy(value)}
          onClick={toggleOpen}
          style={{ cursor: 'pointer', paddingRight: value ? 56 : 34 }}
        />
        {value && (
          <button
            type="button"
            className="date-clear-btn"
            aria-label="Limpiar fecha"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
          >
            <X size={13} />
          </button>
        )}
        <button
          type="button"
          className="date-icon-btn"
          aria-label="Elegir fecha"
          onClick={toggleOpen}
        >
          <Calendar size={15} />
        </button>
      </div>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            className="date-picker-popover portal-popover"
            style={{
              position: 'fixed',
              left: coords.left,
              top: coords.top,
              bottom: 'auto',
              zIndex: 1300,
              backgroundColor: '#ffffff',
              transform: coords.openUpward ? 'translateY(-100%)' : 'none',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="date-picker-header">
              <button
                type="button"
                className="btn-icon"
                onClick={prevMonth}
                aria-label="Mes anterior"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="date-picker-month">
                {MONTHS_ES[view.month]} {view.year}
              </span>
              <button
                type="button"
                className="btn-icon"
                onClick={nextMonth}
                aria-label="Mes siguiente"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            <div className="date-picker-weekdays">
              {WEEKDAYS_ES.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>

            <div className="date-picker-grid">
              {cells.map((day, idx) => {
                if (!day) return <span key={`empty-${idx}`} />;
                const iso = toIsoDate(view.year, view.month, day);
                const isSelected = value === iso;
                const isToday = todayIso === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    className={`date-picker-day ${isSelected ? 'selected' : ''} ${
                      isToday ? 'today' : ''
                    }`}
                    onClick={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="date-picker-footer">
              <button
                type="button"
                className="date-picker-link"
                onClick={() => {
                  onChange(todayIso);
                  setOpen(false);
                }}
              >
                Hoy
              </button>
              {value && (
                <button
                  type="button"
                  className="date-picker-link muted"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
