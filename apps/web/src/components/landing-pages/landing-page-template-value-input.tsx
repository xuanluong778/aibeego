'use client';

import { useLayoutEffect, useRef } from 'react';
import {
  parseTemplateVnd,
  templateContentControlError,
  type TemplateContentProposal,
  type TemplateContentSlot,
} from '@marketingspa/shared';
import { LandingPageTemplateScheduleInput } from './landing-page-template-schedule-input';
import { templateSlotPlaceholder } from './landing-page-template-sidebar';

export function LandingPageTemplateValueInput({
  slot,
  proposal,
  disabled,
  onChange,
  onEditFacts,
  timezone,
}: {
  slot: TemplateContentSlot;
  proposal: TemplateContentProposal;
  disabled: boolean;
  onChange: (text: string) => void;
  onEditFacts: () => void;
  timezone?: string;
}) {
  const value = proposal.text ?? (proposal.status === 'unchanged' ? slot.current : ''),
    controlled = !!proposal.priceControlled;
  const error = value ? templateContentControlError(slot, value) : '';
  const price =
    ['Countdown', 'Pricing'].includes(slot.blockType) &&
    ['price', 'originalPrice'].includes(slot.field);
  const short =
    price ||
    [
      'headline',
      'title',
      'name',
      'eyebrow',
      'kicker',
      'ctaLabel',
      'submitLabel',
      'label',
      'placeholder',
      'seo.title',
      'period',
    ].includes(slot.field);
  const ariaLabel = `Sửa ${slot.label} ${slot.id}`;
  const inputId = `lp-tpl-${slot.id}`;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  function fitText() {
    const node = textareaRef.current;
    if (!node || !node.getBoundingClientRect().width) return;
    node.style.height = 'auto';
    node.style.height = `${Math.max(78, node.scrollHeight + 2)}px`;
  }
  useLayoutEffect(fitText, [value]);
  useLayoutEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    let width = -1;
    const observer = new ResizeObserver(() => {
      const next = node.getBoundingClientRect().width;
      if (next !== width) {
        width = next;
        fitText();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [slot.id]);
  return (
    <div className="lp-template-ai-value-input">
      {slot.blockType === 'Countdown' && slot.field === 'endsAt' ? (
        <LandingPageTemplateScheduleInput
          inputId={inputId}
          value={value}
          onChange={onChange}
          disabled={disabled || controlled}
          timezone={timezone}
        />
      ) : slot.blockType === 'Countdown' && slot.field === 'clockMode' ? (
        <select
          id={inputId}
          aria-label={ariaLabel}
          value={['timer', 'offer'].includes(value) ? value : ''}
          disabled={disabled || controlled}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="" disabled>
            Chọn cách hiển thị
          </option>
          <option value="timer">Đếm ngược đến ngày đã chọn</option>
          <option value="offer">Chỉ hiển thị ưu đãi</option>
        </select>
      ) : short ? (
        <input
          id={inputId}
          aria-label={ariaLabel}
          maxLength={slot.maxLength}
          value={value}
          disabled={disabled}
          readOnly={controlled}
          inputMode={price ? 'numeric' : undefined}
          placeholder={templateSlotPlaceholder(slot)}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => {
            if (!price || controlled) return;
            try {
              const amount = parseTemplateVnd(value);
              if (amount) onChange(amount.toLocaleString('vi-VN'));
            } catch {
              /* Keep the entered value and its error. */
            }
          }}
        />
      ) : (
        <textarea
          ref={textareaRef}
          id={inputId}
          aria-label={ariaLabel}
          maxLength={slot.maxLength}
          value={value}
          disabled={disabled}
          readOnly={controlled}
          placeholder={templateSlotPlaceholder(slot)}
          rows={3}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {error && (
        <small className="lp-template-ai-control-error" role="alert">
          {error}
        </small>
      )}
      {controlled && !slot.locked && (
        <button
          type="button"
          className="lp-template-ai-edit-facts"
          data-action="edit-price-facts"
          disabled={disabled}
          onClick={onEditFacts}
        >
          Sửa giá / lịch ở Thông tin ↗
        </button>
      )}
    </div>
  );
}
