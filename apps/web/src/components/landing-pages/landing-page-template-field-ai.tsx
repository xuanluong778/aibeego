'use client';

import { useEffect, useRef, useState } from 'react';
import {
  templateContentActionLabel,
  validateTemplateContentProposals,
  type LandingPageInlineAiFieldKind,
  type TemplateContentBrief,
  type TemplateContentProposal,
  type TemplateContentSlot,
} from '@marketingspa/shared';
import { apiClient } from '@/lib/api-client';

function fieldKind(slot: TemplateContentSlot): LandingPageInlineAiFieldKind | null {
  if (slot.field === 'seo.title') return 'seo.title';
  if (slot.field === 'seo.metaDescription') return 'seo.metaDescription';
  if (slot.role === 'cta') return 'ctaLabel';
  if (slot.collection === 'fields')
    return slot.field === 'label' ? 'field.label' : 'field.placeholder';
  if (slot.collection === 'items') {
    const kinds: Record<string, LandingPageInlineAiFieldKind> = {
      title: 'item.title',
      description: 'item.description',
      question: 'item.question',
      answer: 'item.answer',
    };
    return kinds[slot.field] || null;
  }
  if (slot.field === 'headline') return 'headline';
  if (slot.field === 'subheadline') return 'subheadline';
  if (slot.role === 'description' || slot.role === 'benefit') return 'body';
  return null;
}

export function LandingPageTemplateFieldAi({
  pageId,
  slot,
  proposal,
  brief,
  contextKey,
  blockContext,
  disabled,
  sourceReceipt,
  onChoose,
}: {
  pageId: string;
  slot: TemplateContentSlot;
  proposal: TemplateContentProposal;
  brief: TemplateContentBrief;
  contextKey: string;
  blockContext: string;
  disabled: boolean;
  sourceReceipt: boolean;
  onChoose: (value: TemplateContentProposal) => void;
}) {
  const kind = fieldKind(slot),
    value = proposal.text || '';
  const supported =
    [
      'Hero',
      'Benefits',
      'Features',
      'Product',
      'Gallery',
      'Process',
      'FAQ',
      'LeadForm',
      'CTA',
      'Footer',
      'SEO',
    ].includes(slot.blockType) &&
    !['price', 'policy', 'review', 'schedule', 'fact'].includes(slot.role);
  const available =
    !!kind &&
    supported &&
    slot.kind === 'text' &&
    !proposal.priceControlled &&
    !slot.locked &&
    !sourceReceipt;
  const [options, setOptions] = useState<TemplateContentProposal[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef<AbortController | null>(null),
    ticket = useRef(0),
    mounted = useRef(true);
  const latest = useRef({ value, contextKey, blockContext });
  const optionSnapshot = useRef<{ value: string; contextKey: string; blockContext: string } | null>(
    null,
  );
  latest.current = { value, contextKey, blockContext };
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      ticket.current++;
      pending.current?.abort();
    };
  }, []);
  useEffect(() => {
    ticket.current++;
    pending.current?.abort();
    pending.current = null;
    optionSnapshot.current = null;
    setLoading(false);
    setOptions([]);
    setMessage('');
  }, [contextKey, blockContext, disabled, slot.id]);

  function cancel() {
    ticket.current++;
    pending.current?.abort();
    pending.current = null;
    optionSnapshot.current = null;
    setLoading(false);
    setOptions([]);
    setMessage('Đã hủy. Nội dung bạn nhập được giữ nguyên.');
  }
  async function suggest() {
    if (!available || disabled || pending.current) return;
    setOptions([]);
    setMessage('');
    if (slot.role === 'cta') {
      const text = templateContentActionLabel(slot, brief);
      optionSnapshot.current = { ...latest.current };
      setOptions([{ slotId: slot.id, text, status: 'ready', source: 'fallback' }]);
      setMessage('Nhãn gợi ý khớp hành động hiện tại của nút. Không đổi nơi nút dẫn tới.');
      return;
    }
    const controller = new AbortController(),
      request = { ...latest.current },
      token = ++ticket.current;
    pending.current = controller;
    setLoading(true);
    try {
      const response = await apiClient<{
        options: string[];
        source: 'ai' | 'fallback';
        warning?: string;
      }>(`/landing-pages/${pageId}/ai-suggest-field`, {
        method: 'POST',
        signal: controller.signal,
        body: JSON.stringify({
          action: 'suggest_3',
          fieldKind: kind,
          currentContent: request.value,
          blockType: slot.blockType,
          pageGoal: brief.goal === 'sales' ? 'sales' : 'consult',
          blockContext: request.blockContext,
          useBusinessProfile: false,
        }),
      });
      if (!mounted.current || controller.signal.aborted || token !== ticket.current) return;
      if (JSON.stringify(latest.current) !== JSON.stringify(request)) {
        setMessage('Nội dung đã đổi trong lúc tạo gợi ý. Hãy gọi lại để dùng thông tin mới.');
        return;
      }
      const raw = [
        ...new Set(
          (response.options || [])
            .filter((text): text is string => typeof text === 'string')
            .map((text) => text.trim()),
        ),
      ];
      const safe = raw
        .map(
          (text) =>
            validateTemplateContentProposals(
              { proposals: [{ slotId: slot.id, text, status: 'ready' }] },
              [slot],
              brief,
            )[0],
        )
        .filter(
          (p): p is TemplateContentProposal =>
            !!p && p.source === 'ai' && !p.validationIssue && p.status === 'ready',
        );
      if (raw.length !== 3 || safe.length !== 3) {
        setMessage(
          'Chưa có đủ 3 gợi ý đạt kiểm chứng dữ kiện. Nội dung hiện tại được giữ nguyên; bổ sung thông tin hoặc thử lại.',
        );
        return;
      }
      optionSnapshot.current = request;
      setOptions(
        safe.map((p) => ({ ...p, source: response.source === 'fallback' ? 'fallback' : 'ai' })),
      );
      setMessage(
        response.warning ||
          (response.source === 'fallback'
            ? '3 gợi ý dự phòng — hãy chọn cách diễn đạt phù hợp.'
            : 'Chọn 1 trong 3 gợi ý. Chỉ sửa đề xuất, chưa áp dụng vào bản nháp.'),
      );
    } catch (error) {
      if (mounted.current && !controller.signal.aborted && token === ticket.current)
        setMessage(
          error instanceof Error
            ? error.message
            : 'Chưa tạo được gợi ý. Thử lại, nội dung đang nhập vẫn được giữ.',
        );
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        if (mounted.current) setLoading(false);
      }
    }
  }
  if (!available) return null;
  return (
    <div className="lp-template-ai-field-ai" data-template-field-ai={slot.id}>
      <button
        type="button"
        className="lp-template-ai-field-ai-trigger"
        data-field-suggest={slot.id}
        disabled={disabled || loading}
        onClick={() => void suggest()}
      >
        {loading ? 'Đang gợi ý…' : slot.role === 'cta' ? 'Gợi ý nút' : '✦ Gợi ý AI'}
      </button>
      {(loading || message || options.length > 0) && (
        <div
          className="lp-template-ai-field-ai-options"
          role="region"
          aria-label={`Gợi ý cho ${slot.label}`}
        >
          <div className="lp-template-ai-field-ai-head">
            <span role="status" aria-live="polite">
              {loading ? 'Đang chuẩn bị gợi ý…' : message}
            </span>
            <button type="button" onClick={cancel}>
              {loading ? 'Hủy' : 'Đóng'}
            </button>
          </div>
          {options.map((option, index) => (
            <button
              key={index}
              type="button"
              data-field-choice={index}
              disabled={disabled}
              onClick={() => {
                if (loading || disabled) return;
                if (
                  !optionSnapshot.current ||
                  JSON.stringify(optionSnapshot.current) !== JSON.stringify(latest.current)
                ) {
                  setOptions([]);
                  setMessage('Nội dung đã đổi. Hãy gọi lại gợi ý, không ghi đè phần bạn vừa sửa.');
                  return;
                }
                onChoose(option);
                setOptions([]);
                optionSnapshot.current = null;
                setMessage('Đã chọn gợi ý. Bấm Dùng nội dung này để áp dụng vào bản nháp.');
              }}
            >
              {option.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
