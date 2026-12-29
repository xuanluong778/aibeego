'use client';

import { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ClipboardPaste,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  OPINION_TOPIC_GROUPS,
  getOpinionTopicGroup,
  pickRandomOpinionSubtopics,
} from '@/lib/opinion-topic-themes';
import type {
  OpinionStance,
  OpinionWritingStyle,
  PersonalFormState,
} from '@/types/content-marketing';
import {
  OPINION_LENGTH_OPTIONS,
  OPINION_PRONOUN_OPTIONS,
  OPINION_SIMPLE_STANCE_CARDS,
  OPINION_WRITING_STYLE_OPTIONS,
} from '@/types/content-marketing';

export type PersonalOpinionFormProps = {
  form: PersonalFormState;
  onChange: (patch: Partial<PersonalFormState>) => void;
  onAnalyze?: () => void;
  analyzing?: boolean;
  analyzeMsg?: string;
  analyzeError?: string;
  onSaveVoice?: () => void;
  savingVoice?: boolean;
  voiceMsg?: string;
  onSuggestField?: (
    field: 'summary' | 'debateIssue',
  ) => Promise<{ options: string[]; source: 'ai' | 'template' }>;
  suggestingField?: 'summary' | 'debateIssue' | null;
};

function looksLikeSingleUrl(value: string): boolean {
  const trimmed = value.trim();
  return /^https?:\/\/\S+$/i.test(trimmed);
}

function looksLikeVideoUrl(value: string): boolean {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return false;
  return (
    trimmed.includes('/reel/') ||
    trimmed.includes('/reels/') ||
    trimmed.includes('/watch') ||
    trimmed.includes('/videos/') ||
    trimmed.includes('/share/r/') ||
    trimmed.includes('/share/v/') ||
    trimmed.includes('fb.watch') ||
    trimmed.includes('tiktok.com') ||
    trimmed.includes('youtube.com/shorts') ||
    trimmed.includes('youtube.com/watch') ||
    trimmed.includes('youtu.be/')
  );
}

export function PersonalOpinionForm({
  form,
  onChange,
  onAnalyze,
  analyzing,
  analyzeMsg,
  analyzeError,
  onSaveVoice,
  savingVoice,
  voiceMsg,
}: PersonalOpinionFormProps) {
  const [pasteHint, setPasteHint] = useState('');
  const [showExtractedEditor, setShowExtractedEditor] = useState(false);
  const [showTopicSuggester, setShowTopicSuggester] = useState(false);
  const storyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  const sourceMode = form.opinionSourceMode === 'url' ? 'url' : 'paste';
  const theme =
    getOpinionTopicGroup(form.opinionThemeId) ||
    OPINION_TOPIC_GROUPS[1] ||
    OPINION_TOPIC_GROUPS[0] ||
    null;
  const suggestedSubtopics = form.opinionSuggestedSubtopics ?? [];

  const activeStanceCard: OpinionStance =
    form.opinionStance === 'disagree'
      ? 'disagree'
      : form.opinionStance === 'neutral' || form.opinionStance === 'multi'
        ? 'neutral'
        : 'agree';

  const activeWritingStyle: OpinionWritingStyle = form.opinionWritingStyle || 'expert';

  const hasAnySource = Boolean(
    form.opinionSourceText.trim() || form.opinionSourceUrl.trim() || form.opinionSummary.trim(),
  );

  const wordCount = form.opinionSourceText.trim().split(/\s+/).filter(Boolean).length;
  const isVideoLink = looksLikeVideoUrl(form.opinionSourceUrl);
  const isVideoExtracted = form.opinionSourceType === 'video_analyzed';
  const activeSuggestedViewpoint =
    activeStanceCard === 'disagree'
      ? form.opinionSuggestedViewpoints?.disagree
      : activeStanceCard === 'neutral'
        ? form.opinionSuggestedViewpoints?.neutral
        : form.opinionSuggestedViewpoints?.agree;

  const handleQuickPaste = async () => {
    setPasteHint('');
    try {
      if (!navigator.clipboard?.readText) {
        throw new Error('CLIPBOARD_UNAVAILABLE');
      }
      const clipText = (await navigator.clipboard.readText()).trim();
      if (!clipText) {
        setPasteHint('Bộ nhớ tạm đang trống — bạn hãy copy câu chuyện hoặc đường link trước nhé.');
        return;
      }
      if (looksLikeSingleUrl(clipText)) {
        const urlChanged = clipText !== form.opinionSourceUrl.trim();
        onChange({
          opinionSourceMode: 'url',
          opinionSourceUrl: clipText,
          opinionUseCustomStory: true,
          ...(urlChanged
            ? {
                opinionSourceText: '',
                opinionExtractedTitle: '',
                opinionSourceType: '',
                opinionSuggestedViewpoints: undefined,
                opinionSummary: '',
                opinionDebateIssue: '',
                opinionConfirmedFacts: [],
                opinionUnverifiedClaims: [],
              }
            : {}),
        });
        setPasteHint(
          looksLikeVideoUrl(clipText)
            ? 'Đã dán link video! Bấm "Đọc nội dung video" hoặc bấm Viết theo quan điểm của tôi để AI nghe video & viết ngay.'
            : 'Đã dán đường link! Bạn có thể bấm "Đọc nội dung link" hoặc bấm Viết bài ngay.',
        );
      } else {
        onChange({
          opinionSourceMode: 'paste',
          opinionSourceText: clipText,
          opinionSourceType: 'paste',
          opinionSuggestedViewpoints: undefined,
          opinionSummary: clipText.slice(0, 500),
          opinionDebateIssue: '',
          opinionUseCustomStory: true,
        });
        setPasteHint('Đã dán nội dung câu chuyện thành công!');
      }
      setTimeout(() => setPasteHint(''), 3500);
    } catch {
      if (sourceMode === 'url') {
        urlInputRef.current?.focus();
      } else {
        storyTextareaRef.current?.focus();
      }
      setPasteHint(
        'Trình duyệt cần quyền dán — bạn hãy nhấn Ctrl+V (hoặc chạm giữ chọn Dán) vào ô bên dưới nhé.',
      );
      setTimeout(() => setPasteHint(''), 4500);
    }
  };

  const handleClearSource = () => {
    onChange({
      opinionSourceUrl: '',
      opinionSourceText: '',
      opinionExtractedTitle: '',
      opinionSourceType: '',
      opinionSuggestedViewpoints: undefined,
      opinionSummary: '',
      opinionDebateIssue: '',
      opinionConfirmedFacts: [],
      opinionUnverifiedClaims: [],
      opinionSubtopic: '',
      opinionSelectedTitle: '',
    });
    setShowExtractedEditor(false);
    setPasteHint('');
  };

  const rerollSubtopics = (groupId?: string, exclude?: string[]) => {
    const targetId = groupId || theme?.id || 'sibling_bond';
    let next = pickRandomOpinionSubtopics(targetId, {
      minCount: 5,
      maxCount: 7,
      exclude,
    });
    if (next.length < 5) {
      next = pickRandomOpinionSubtopics(targetId, { minCount: 5, maxCount: 7 });
    }
    onChange({
      opinionThemeId: targetId,
      opinionSuggestedSubtopics: next,
    });
  };

  return (
    <div className="space-y-5" data-testid="opinion-3step-form">
      {/* ================= BƯỚC 1: ĐƯA CÂU CHUYỆN VÀO ĐÂY ================= */}
      <div className="space-y-3" data-testid="opinion-step-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-xs font-bold text-white">
              1
            </span>
            <Label className="text-sm font-bold text-slate-900">
              Đưa câu chuyện hoặc đường link vào đây
            </Label>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              data-testid="opinion-quick-paste-btn"
              onClick={() => void handleQuickPaste()}
              className="h-7 border-[#0A3D31] bg-[#0A3D31] px-2.5 text-xs font-semibold text-white hover:bg-[#0C4A3B] hover:text-white"
            >
              <ClipboardPaste className="mr-1.5 h-3.5 w-3.5 text-white" />
              Dán nhanh
            </Button>
            {hasAnySource ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                data-testid="opinion-clear-source-btn"
                onClick={handleClearSource}
                className="h-7 border-slate-300 px-2 text-xs text-slate-700 hover:bg-slate-100"
              >
                <X className="mr-1 h-3.5 w-3.5" />
                Xóa
              </Button>
            ) : null}
          </div>
        </div>

        {pasteHint ? (
          <p className="rounded-md border border-emerald-500/40 bg-emerald-950/30 px-2.5 py-1.5 text-xs text-emerald-200">
            {pasteHint}
          </p>
        ) : null}

        {/* 2 Big Source Mode Tabs */}
        <div
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#2B5648] bg-[#0C261E] p-1"
          role="group"
          aria-label="Chọn cách đưa câu chuyện vào"
        >
          <button
            type="button"
            data-testid="opinion-tab-paste"
            aria-pressed={sourceMode === 'paste'}
            onClick={() => onChange({ opinionSourceMode: 'paste' })}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition sm:text-sm',
              sourceMode === 'paste'
                ? 'bg-[#F97316] text-white shadow-sm'
                : 'text-white/80 hover:bg-white/5 hover:text-white',
            )}
          >
            <ClipboardPaste className="h-4 w-4 shrink-0" />
            <span>Dán nội dung chuyện</span>
          </button>
          <button
            type="button"
            data-testid="opinion-tab-url"
            aria-pressed={sourceMode === 'url'}
            onClick={() => onChange({ opinionSourceMode: 'url' })}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition sm:text-sm',
              sourceMode === 'url'
                ? 'bg-[#F97316] text-white shadow-sm'
                : 'text-white/80 hover:bg-white/5 hover:text-white',
            )}
          >
            <Link2 className="h-4 w-4 shrink-0" />
            <span>Dán đường link</span>
          </button>
        </div>

        {sourceMode === 'paste' ? (
          <div className="space-y-1.5">
            <Textarea
              ref={storyTextareaRef}
              data-testid="opinion-story-textarea"
              rows={5}
              value={form.opinionSourceText}
              placeholder="Copy câu chuyện, bài viết hoặc tình huống bạn muốn phân tích rồi dán vào đây... (VD: Chuyện ba mẹ mất sớm, người anh nuôi em ăn học đến ngày tốt nghiệp Học viện Kỹ thuật Quân sự người anh bật khóc...)"
              onChange={(e) => {
                const val = e.target.value;
                onChange({
                  opinionSourceText: val,
                  opinionSummary: val.slice(0, 600),
                  opinionUseCustomStory: true,
                });
              }}
            />
            {looksLikeSingleUrl(form.opinionSourceText) ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-[#123A2B] px-3 py-2 text-xs text-emerald-100">
                <span>
                  Hệ thống nhận thấy bạn vừa dán một <strong>đường link</strong>. Khi bấm viết bài,
                  hệ thống sẽ tự đọc nội dung link này!
                </span>
                <button
                  type="button"
                  className="font-bold text-[#FFA366] underline"
                  onClick={() => {
                    const url = form.opinionSourceText.trim();
                    onChange({
                      opinionSourceMode: 'url',
                      opinionSourceUrl: url,
                      opinionSourceText: '',
                      opinionSummary: '',
                    });
                  }}
                >
                  Chuyển sang ô Link
                </button>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Hệ thống chỉ dựa vào ý chính của nội dung bạn dán để phân tích và viết ra góc nhìn
                riêng — viết khác hoàn toàn câu chữ gốc để không bị trùng lặp bản quyền.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                ref={urlInputRef}
                type="url"
                data-testid="opinion-url-input"
                value={form.opinionSourceUrl}
                onChange={(e) => {
                  const nextUrl = e.target.value;
                  const changed = nextUrl.trim() !== form.opinionSourceUrl.trim();
                  onChange({
                    opinionSourceUrl: nextUrl,
                    ...(changed
                      ? {
                          opinionSourceText: '',
                          opinionExtractedTitle: '',
                          opinionSourceType: '',
                          opinionSuggestedViewpoints: undefined,
                          opinionSummary: '',
                          opinionDebateIssue: '',
                          opinionConfirmedFacts: [],
                          opinionUnverifiedClaims: [],
                        }
                      : {}),
                  });
                }}
                placeholder="Dán link video (Facebook Reel, TikTok, YouTube...), bài báo (VnExpress, Dân Trí...), bài viết..."
                className="sm:flex-1"
              />
              <Button
                type="button"
                variant="secondary"
                data-testid="opinion-fetch-url-btn"
                disabled={!form.opinionSourceUrl.trim() || analyzing}
                onClick={onAnalyze}
                className="shrink-0 border border-[#00E073]/70 bg-[#0A3D31] text-white hover:bg-[#0E4F3F] hover:text-white"
              >
                {analyzing ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-1.5 h-4 w-4" />
                )}
                {analyzing
                  ? isVideoLink
                    ? 'Đang nghe & đọc video...'
                    : 'Đang đọc link...'
                  : isVideoLink
                    ? 'Đọc nội dung video'
                    : 'Đọc nội dung link'}
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Bạn chỉ cần dán link video / bài viết rồi bấm thẳng nút{' '}
              <strong>Tạo bài viết &amp; Kịch bản</strong> ở dưới — hệ thống chỉ dựa vào nội dung
              video để phân tích và viết ra <strong>góc nhìn mới của riêng bạn</strong> (không lấy
              nguyên lời video, tránh bản quyền).
            </p>

            {/* Extracted Link / Video Preview Box */}
            {form.opinionSourceText.trim() && !analyzeError ? (
              <div
                data-testid="opinion-url-extracted-card"
                className="space-y-2 rounded-xl border border-emerald-500/40 bg-[#123A2B] p-3 text-xs text-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-emerald-300">
                    {isVideoExtracted
                      ? `🎬 Đã nghe lời kể & đọc chữ từ Video (${wordCount} từ)`
                      : `✅ Đã trích xuất nội dung từ đường link (${wordCount} từ)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowExtractedEditor((v) => !v)}
                    className="font-semibold text-[#FFA366] underline"
                  >
                    {showExtractedEditor ? 'Thu gọn ngữ liệu' : 'Xem ngữ liệu gốc'}
                  </button>
                </div>
                {form.opinionExtractedTitle &&
                form.opinionExtractedTitle.trim().toLowerCase() !== 'facebook' ? (
                  <p className="font-semibold text-white">{form.opinionExtractedTitle}</p>
                ) : null}
                {!showExtractedEditor ? (
                  <p className="line-clamp-3 text-white/85">
                    {form.opinionSummary || form.opinionSourceText.slice(0, 260)}
                  </p>
                ) : (
                  <Textarea
                    rows={5}
                    value={form.opinionSourceText}
                    onChange={(e) =>
                      onChange({
                        opinionSourceText: e.target.value,
                        opinionSummary: e.target.value.slice(0, 600),
                      })
                    }
                  />
                )}
                <p className="border-t border-emerald-500/25 pt-1.5 text-[11px] text-emerald-200/90">
                  🛡️ Chế độ chống bản quyền: AI chỉ mượn ý tứ chủ đề để viết góc nhìn độc bản của
                  riêng bạn — không chép lại lời kể hay cấu trúc video gốc.
                </p>
              </div>
            ) : null}

            {/* Friendly Guidance if Link is Private / Requires Manual Paste */}
            {analyzeError ? (
              <div
                data-testid="opinion-url-fallback-box"
                className="space-y-2 rounded-xl border border-amber-400/50 bg-amber-950/40 p-3 text-xs text-amber-100"
              >
                <p className="font-semibold text-amber-200">⚠️ {analyzeError}</p>
                <Textarea
                  rows={3}
                  value={form.opinionSourceText}
                  onChange={(e) =>
                    onChange({
                      opinionSourceText: e.target.value,
                      opinionSummary: e.target.value.slice(0, 600),
                    })
                  }
                  placeholder="Copy chữ của bài viết / câu chuyện hoặc tóm tắt 2–3 câu dán vào đây để AI phân tích ngay..."
                />
              </div>
            ) : analyzeMsg ? (
              <p className="text-xs text-emerald-300">{analyzeMsg}</p>
            ) : null}
          </div>
        )}

        {/* Collapsible Topic Bank for Users Without a Ready Story */}
        <div className="pt-0.5">
          <button
            type="button"
            data-testid="opinion-toggle-topic-bank"
            onClick={() => {
              const nextOpen = !showTopicSuggester;
              setShowTopicSuggester(nextOpen);
              if (nextOpen && suggestedSubtopics.length === 0) {
                rerollSubtopics(
                  form.opinionThemeId === 'clip_life_comment'
                    ? 'sibling_bond'
                    : form.opinionThemeId,
                );
              }
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 hover:underline"
          >
            <span>💡 Chưa có sẵn câu chuyện? Chọn nhanh từ kho 15 nhóm chủ đề đời sống</span>
            <ChevronDown
              className={cn('h-3.5 w-3.5 transition-transform', showTopicSuggester && 'rotate-180')}
            />
          </button>

          {showTopicSuggester ? (
            <div className="mt-2.5 space-y-2.5 rounded-xl border border-[#2C584A] bg-[#103025] p-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Select
                  value={
                    form.opinionThemeId && form.opinionThemeId !== 'clip_life_comment'
                      ? form.opinionThemeId
                      : 'sibling_bond'
                  }
                  onValueChange={(v) => rerollSubtopics(v)}
                >
                  <SelectTrigger className="sm:flex-1">
                    <SelectValue placeholder="Chọn nhóm chủ đề đời sống" />
                  </SelectTrigger>
                  <SelectContent>
                    {OPINION_TOPIC_GROUPS.filter((g) => g.id !== 'clip_life_comment').map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    rerollSubtopics(
                      form.opinionThemeId === 'clip_life_comment'
                        ? 'sibling_bond'
                        : form.opinionThemeId,
                      suggestedSubtopics,
                    )
                  }
                  className="shrink-0 border-[#0A3D31] bg-[#0A3D31] text-white hover:bg-[#0C4A3B] hover:text-white"
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5 text-white" />
                  Đổi gợi ý khác
                </Button>
              </div>

              {suggestedSubtopics.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {suggestedSubtopics.map((topic) => {
                    const active = form.opinionSubtopic === topic;
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() =>
                          onChange({
                            opinionSourceMode: 'paste',
                            opinionSubtopic: topic,
                            opinionSourceText: topic,
                            opinionSummary: topic,
                            opinionUseCustomStory: false,
                          })
                        }
                        className={cn(
                          'max-w-full rounded-full border border-[#0A3D31] bg-[#0A3D31] px-3 py-1.5 text-left text-xs transition',
                          active
                            ? 'text-[#F97316] ring-1 ring-[#F97316]'
                            : 'text-white hover:brightness-110',
                        )}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* ================= BƯỚC 2: QUAN ĐIỂM CÁ NHÂN ================= */}
      <div className="space-y-3 border-t border-[#285345] pt-4" data-testid="opinion-step-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-xs font-bold text-white">
            2
          </span>
          <Label className="text-sm font-bold text-slate-900">
            Quan điểm cá nhân của bạn về câu chuyện này?
          </Label>
        </div>

        <div
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          role="radiogroup"
          aria-label="Chọn quan điểm cá nhân"
        >
          {OPINION_SIMPLE_STANCE_CARDS.map((card) => {
            const active = activeStanceCard === card.value;
            return (
              <button
                key={card.value}
                type="button"
                role="radio"
                aria-checked={active}
                data-testid={`opinion-stance-${card.value}`}
                onClick={() => onChange({ opinionStance: card.value })}
                className={cn(
                  'relative flex flex-col items-start rounded-xl border p-3 text-left transition focus-visible:outline-none',
                  active
                    ? 'border-2 border-[#F97316] bg-[#18493A] shadow-sm'
                    : 'border-[#2F5C4D] bg-[#0E2A20] hover:border-[#498773] hover:bg-[#133629]',
                )}
              >
                {active ? (
                  <span className="absolute right-2.5 top-2.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#F97316] text-[10px] font-bold text-white">
                    <Check className="h-3 w-3" />
                  </span>
                ) : null}
                <span
                  className={cn(
                    'pr-5 text-xs font-bold sm:text-sm',
                    active ? 'text-[#F97316]' : 'text-white',
                  )}
                >
                  {card.icon} {card.label}
                </span>
                <span className="mt-1 text-xs leading-snug text-white/80">{card.description}</span>
              </button>
            );
          })}
        </div>

        {activeSuggestedViewpoint ? (
          <div
            data-testid="opinion-suggested-viewpoint-box"
            className="rounded-xl border border-[#2F5C4D] bg-[#103327] p-2.5 text-xs text-white/90"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-emerald-300">
                💡 Gợi ý hướng lập luận cá nhân theo lựa chọn của bạn:
              </span>
              {form.opinionThesis.trim() !== activeSuggestedViewpoint ? (
                <button
                  type="button"
                  onClick={() => onChange({ opinionThesis: activeSuggestedViewpoint })}
                  className="font-semibold text-[#FFA366] underline"
                >
                  Đưa vào ô ý riêng để sửa thêm
                </button>
              ) : null}
            </div>
            <p className="mt-1 leading-relaxed text-white/85">{activeSuggestedViewpoint}</p>
          </div>
        ) : null}

        <div className="space-y-1">
          <Input
            data-testid="opinion-optional-thesis"
            value={form.opinionThesis}
            onChange={(e) => onChange({ opinionThesis: e.target.value })}
            placeholder="✍️ Ý riêng bạn muốn nhấn thêm (Không bắt buộc — bỏ trống hệ thống vẫn tự viết sâu theo quan điểm trên)"
          />
        </div>
      </div>

      {/* ================= BƯỚC 3: XƯNG HÔ & PHONG CÁCH VĂN PHONG ================= */}
      <div className="space-y-3 border-t border-[#285345] pt-4" data-testid="opinion-step-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-xs font-bold text-white">
            3
          </span>
          <Label className="text-sm font-bold text-slate-900">
            Chọn Xưng hô &amp; Phong cách văn phong
          </Label>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-muted-foreground">
            Cách xưng hô trong bài viết:
          </span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Chọn xưng hô">
            {OPINION_PRONOUN_OPTIONS.map((opt) => {
              const active = form.opinionPronoun === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  data-testid={`opinion-pronoun-${opt.value}`}
                  onClick={() => onChange({ opinionPronoun: opt.value })}
                  className={cn(
                    'rounded-full border border-[#0A3D31] bg-[#0A3D31] px-3 py-1.5 text-xs font-medium transition sm:text-sm',
                    active
                      ? 'font-bold text-[#F97316] ring-1 ring-[#F97316] ring-offset-1 ring-offset-[#2E594F]'
                      : 'text-white hover:brightness-110',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-muted-foreground">
            Phong cách văn phong:
          </span>
          <div
            className="flex flex-wrap gap-1.5"
            role="radiogroup"
            aria-label="Chọn phong cách văn phong"
          >
            {OPINION_WRITING_STYLE_OPTIONS.map((style) => {
              const active = activeWritingStyle === style.value;
              return (
                <button
                  key={style.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={style.hint}
                  data-testid={`opinion-style-${style.value}`}
                  onClick={() => {
                    const intensityMap: Record<
                      OpinionWritingStyle,
                      PersonalFormState['opinionIntensity']
                    > = {
                      expert: 'deep',
                      emotional: 'emotional',
                      sharp: 'frank',
                      casual: 'gentle',
                      inspirational: 'motivational',
                    };
                    onChange({
                      opinionWritingStyle: style.value,
                      opinionIntensity: intensityMap[style.value],
                    });
                  }}
                  className={cn(
                    'rounded-full border border-[#0A3D31] bg-[#0A3D31] px-3 py-1.5 text-xs font-medium transition sm:text-sm',
                    active
                      ? 'font-bold text-[#F97316] ring-1 ring-[#F97316] ring-offset-1 ring-offset-[#2E594F]'
                      : 'text-white hover:brightness-110',
                  )}
                >
                  {style.icon} {style.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            {OPINION_WRITING_STYLE_OPTIONS.find((s) => s.value === activeWritingStyle)?.hint}
          </p>
        </div>
      </div>

      {/* ================= TÙY CHỌN NÂNG CAO (THU GỌN MẶC ĐỊNH) ================= */}
      <details
        data-testid="opinion-advanced-options"
        className="rounded-xl border border-[#2B5547] bg-[#103025] p-3 text-xs"
      >
        <summary className="cursor-pointer select-none font-semibold text-white/90">
          ⚙️ Tùy chọn nâng cao (Độ dài bài viết · Ẩn tên nhân vật · Giọng văn mẫu) — Không bắt buộc
        </summary>
        <div className="mt-3 space-y-3 border-t border-[#285345] pt-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Độ dài bài viết</Label>
              <Select
                value={form.opinionLength}
                onValueChange={(v) =>
                  onChange({ opinionLength: v as PersonalFormState['opinionLength'] })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OPINION_LENGTH_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label} ({o.hint})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end pb-1">
              <label
                htmlFor="opinion-hide-names"
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#2C5647] bg-[#0E271E] px-3 py-2 text-xs text-white"
              >
                <input
                  id="opinion-hide-names"
                  type="checkbox"
                  className="h-4 w-4"
                  checked={form.opinionHideNames}
                  onChange={(e) => onChange({ opinionHideNames: e.target.checked })}
                />
                <span>Ẩn tên thật (gọi Nhân vật A / B)</span>
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Cụm từ quen thuộc bạn hay dùng</Label>
            <Input
              value={form.opinionCommonPhrases}
              onChange={(e) => onChange({ opinionCommonPhrases: e.target.value })}
              placeholder="Ví dụ: thẳng thắn mà nói · ngẫm kỹ lại · điều cốt lõi là"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Câu mở đầu quen thuộc</Label>
              <Input
                value={form.opinionOpeningPhrases}
                onChange={(e) => onChange({ opinionOpeningPhrases: e.target.value })}
                placeholder="Ví dụ: Chia sẻ thật với mọi người"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Câu kết quen thuộc</Label>
              <Input
                value={form.opinionClosingPhrases}
                onChange={(e) => onChange({ opinionClosingPhrases: e.target.value })}
                placeholder="Ví dụ: Góc nhìn của bạn thế nào?"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Từ không muốn xuất hiện</Label>
            <Input
              value={form.opinionAvoidWords}
              onChange={(e) => onChange({ opinionAvoidWords: e.target.value })}
              placeholder="Cách nhau bằng dấu phẩy"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">
              Đoạn văn mẫu của bạn (AI học nhịp viết, không sao chép y nguyên)
            </Label>
            <Textarea
              rows={3}
              value={form.opinionSampleParagraph}
              onChange={(e) => onChange({ opinionSampleParagraph: e.target.value })}
              placeholder="Dán một đoạn bài viết cũ của bạn để AI bắt đúng giọng..."
            />
          </div>

          {onSaveVoice ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={onSaveVoice}
                disabled={savingVoice}
                className="border border-[#0A3D31] bg-[#0A3D31] text-white hover:bg-[#0C4A3B]"
              >
                <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                {savingVoice ? 'Đang lưu…' : 'Lưu giọng văn cá nhân'}
              </Button>
              {voiceMsg ? <span className="text-xs text-emerald-300">{voiceMsg}</span> : null}
            </div>
          ) : null}
        </div>
      </details>
    </div>
  );
}

export default PersonalOpinionForm;
