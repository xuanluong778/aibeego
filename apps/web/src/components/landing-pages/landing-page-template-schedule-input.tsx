'use client';

import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { vi } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import {
  TEMPLATE_CONTENT_TIMEZONE,
  templateScheduleLocal,
  templateScheduleToIso,
} from '@marketingspa/shared';

export function LandingPageTemplateScheduleInput({
  value,
  onChange,
  disabled,
  timezone = TEMPLATE_CONTENT_TIMEZONE,
  label = 'Ngày giờ kết thúc ưu đãi',
  onFocus,
  inputId,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  timezone?: string;
  label?: string;
  onFocus?: () => void;
  inputId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState(() => templateScheduleLocal(value, timezone));
  const [error, setError] = useState('');
  useEffect(() => {
    setLocal(templateScheduleLocal(value, timezone));
    setError('');
  }, [value, timezone]);
  const [day, time = '09:00'] = local.split('T');
  const selected = day ? new Date(`${day}T12:00:00`) : undefined;
  function update(datePart: string, timePart: string) {
    const next = `${datePart}T${timePart}`;
    setLocal(next);
    if (!datePart || !timePart) {
      onChange('');
      return;
    }
    try {
      onChange(templateScheduleToIso(next, timezone));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ngày giờ không hợp lệ.');
    }
  }
  return (
    <div
      className="lp-template-ai-date-input"
      data-template-schedule={value}
      onFocusCapture={onFocus}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        id={inputId}
        type="button"
        className="lp-template-ai-date-trigger"
        aria-label={label}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
      >
        <CalendarDays size={16} />
        <span>
          {day
            ? `${day.split('-').reverse().join('/')} · ${time || 'Chọn giờ'}`
            : 'Chọn ngày và giờ'}
        </span>
        <span aria-hidden="true">⌄</span>
      </button>
      <small>
        {timezone === TEMPLATE_CONTENT_TIMEZONE
          ? 'Giờ Việt Nam · Asia/Ho_Chi_Minh'
          : `Múi giờ Spa · ${timezone}`}
      </small>
      {open && (
        <div className="lp-template-ai-calendar" role="group" aria-label="Lịch chọn ngày kết thúc">
          <Calendar
            mode="single"
            captionLayout="dropdown"
            startMonth={new Date(2020, 0)}
            endMonth={new Date(Math.max(2050, new Date().getFullYear() + 10), 11)}
            locale={vi}
            disabled={disabled}
            labels={{ labelNext: () => 'Tháng sau', labelPrevious: () => 'Tháng trước' }}
            selected={selected}
            defaultMonth={selected}
            onSelect={(date) => {
              if (date)
                update(
                  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
                  time || '09:00',
                );
            }}
          />
          <label>
            Giờ kết thúc
            <input
              type="time"
              aria-label="Giờ kết thúc ưu đãi"
              value={time}
              disabled={disabled}
              onChange={(event) => update(day || '', event.target.value)}
            />
          </label>
          <div className="lp-template-ai-date-actions">
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setLocal('');
                onChange('');
              }}
            >
              Xóa lịch
            </button>
            <button type="button" onClick={() => setOpen(false)}>
              Xong
            </button>
          </div>
        </div>
      )}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
