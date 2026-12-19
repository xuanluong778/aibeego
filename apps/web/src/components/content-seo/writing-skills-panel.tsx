'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/content-seo-api';
import type { ContentAiWritingSkillItem, WritingSkillPresetItem } from './types';

const CATEGORY_META: Record<string, { label: string; color: string }> = {
  seo: { label: 'Chuẩn SEO', color: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300' },
  sales: { label: 'Bán hàng', color: 'border-amber-500/35 bg-amber-500/12 text-amber-300' },
  review: { label: 'Review / So sánh', color: 'border-sky-500/35 bg-sky-500/12 text-sky-300' },
  tutorial: { label: 'Hướng dẫn', color: 'border-violet-500/35 bg-violet-500/12 text-violet-300' },
  brand: { label: 'Thương hiệu / PR', color: 'border-rose-500/35 bg-rose-500/12 text-rose-300' },
  news: { label: 'Tin tức', color: 'border-cyan-500/35 bg-cyan-500/12 text-cyan-300' },
  custom: { label: 'Tùy chỉnh', color: 'border-slate-500/35 bg-slate-500/12 text-slate-300' },
};

type SkillFormState = {
  id?: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  personaRole: string;
  writingTone: string;
  targetAudience: string;
  structureRules: string;
  styleGuidelines: string;
  doRules: string;
  dontRules: string;
  outputTemplate: string;
  exampleSnippet: string;
  appliesToBrief: boolean;
  isDefault: boolean;
  isActive: boolean;
};

const EMPTY_FORM: SkillFormState = {
  name: '',
  slug: '',
  category: 'seo',
  description: '',
  personaRole: '',
  writingTone: '',
  targetAudience: '',
  structureRules: '',
  styleGuidelines: '',
  doRules: '',
  dontRules: '',
  outputTemplate: '',
  exampleSnippet: '',
  appliesToBrief: true,
  isDefault: false,
  isActive: true,
};

function formatCompiledSkillMarkdown(form: SkillFormState): string {
  const esc = (v: string) => (v || '').replace(/"/g, '\\"').replace(/\r?\n/g, ' ');
  const fm = [
    '---',
    `name: "${esc(form.name || 'Skill mới')}"`,
    form.slug ? `slug: "${esc(form.slug)}"` : null,
    `category: "${esc(form.category || 'seo')}"`,
    `description: "${esc(form.description)}"`,
    form.writingTone ? `tone: "${esc(form.writingTone)}"` : null,
    `applies_to_brief: ${form.appliesToBrief ? 'true' : 'false'}`,
    '---',
  ]
    .filter(Boolean)
    .join('\n');

  const sections: Array<[string, string]> = [
    ['Vai trò AI (Persona)', form.personaRole],
    ['Đối tượng độc giả (Target Audience)', form.targetAudience],
    ['Quy tắc cấu trúc bài viết (Structure)', form.structureRules],
    ['Hướng dẫn phong cách & nghiệp vụ (Instructions)', form.styleGuidelines],
    ['Những điều BẮT BUỘC làm (Do)', form.doRules],
    ["Những điều TUYỆT ĐỐI TRÁNH (Don't)", form.dontRules],
    ['Mẫu bố cục / CTA / Snippet (Output Template)', form.outputTemplate],
    ['Đoạn văn mẫu tham khảo (Example)', form.exampleSnippet],
  ];

  const body = sections
    .filter(([, val]) => Boolean(val.trim()))
    .map(([h, val]) => `## ${h}\n\n${val.trim()}`)
    .join('\n\n');

  return `${fm}\n\n# ${form.name || 'Skill mới'}\n\n${body}`;
}

export function WritingSkillsPanel({
  llmProvider,
  selectedSkillId,
  onUseSkillInSingle,
  onSkillsChanged,
}: {
  llmProvider: string;
  selectedSkillId: string;
  onUseSkillInSingle: (skillId: string) => void;
  onSkillsChanged: () => Promise<void>;
}) {
  const [skills, setSkills] = useState<ContentAiWritingSkillItem[]>([]);
  const [presets, setPresets] = useState<WritingSkillPresetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Editor modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'basic' | 'structure' | 'rules' | 'preview'>('basic');
  const [form, setForm] = useState<SkillFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // AI Draft Modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiGoal, setAiGoal] = useState('');
  const [aiIndustry, setAiIndustry] = useState('');
  const [aiCategory, setAiCategory] = useState('seo');
  const [aiTone, setAiTone] = useState('');
  const [aiAudience, setAiAudience] = useState('');
  const [aiSampleText, setAiSampleText] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  // Import Markdown Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importMd, setImportMd] = useState('');
  const [importCustomName, setImportCustomName] = useState('');
  const [importSetDefault, setImportSetDefault] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
  const mdFileRef = useRef<HTMLInputElement>(null);

  const loadSkills = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<{
        items: ContentAiWritingSkillItem[];
        presets: WritingSkillPresetItem[];
      }>('/content-ai/skills');
      setSkills(Array.isArray(res.items) ? res.items : []);
      setPresets(Array.isArray(res.presets) ? res.presets : []);
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không tải được danh sách Skill',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((s) => {
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.writingTone.toLowerCase().includes(q)
      );
    });
  }, [skills, search, categoryFilter]);

  function openCreateEditor() {
    setForm({ ...EMPTY_FORM });
    setEditorTab('basic');
    setEditorOpen(true);
  }

  function openEditEditor(skill: ContentAiWritingSkillItem) {
    setForm({
      id: skill.id,
      name: skill.name || '',
      slug: skill.slug || '',
      category: skill.category || 'seo',
      description: skill.description || '',
      personaRole: skill.personaRole || '',
      writingTone: skill.writingTone || '',
      targetAudience: skill.targetAudience || '',
      structureRules: skill.structureRules || '',
      styleGuidelines: skill.styleGuidelines || '',
      doRules: skill.doRules || '',
      dontRules: skill.dontRules || '',
      outputTemplate: skill.outputTemplate || '',
      exampleSnippet: skill.exampleSnippet || '',
      appliesToBrief: skill.appliesToBrief ?? true,
      isDefault: Boolean(skill.isDefault),
      isActive: Boolean(skill.isActive),
    });
    setEditorTab('basic');
    setEditorOpen(true);
  }

  async function handleSaveSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setMsg({ type: 'err', text: 'Tên Skill viết bài không được để trống.' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        category: form.category,
        description: form.description,
        personaRole: form.personaRole,
        writingTone: form.writingTone,
        targetAudience: form.targetAudience,
        structureRules: form.structureRules,
        styleGuidelines: form.styleGuidelines,
        doRules: form.doRules,
        dontRules: form.dontRules,
        outputTemplate: form.outputTemplate,
        exampleSnippet: form.exampleSnippet,
        appliesToBrief: form.appliesToBrief,
        isDefault: form.isDefault,
        isActive: form.isActive,
      };
      if (form.id) {
        await api(`/content-ai/skills/${form.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setMsg({ type: 'ok', text: `Đã cập nhật Skill "${form.name.trim()}".` });
      } else {
        await api('/content-ai/skills', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMsg({ type: 'ok', text: `Đã tạo Skill "${form.name.trim()}".` });
      }
      setEditorOpen(false);
      await loadSkills();
      await onSkillsChanged();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể lưu Skill',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleDefault(skill: ContentAiWritingSkillItem) {
    setBusyId(skill.id);
    setMsg(null);
    try {
      const nextId = skill.isDefault ? null : skill.id;
      await api('/content-ai/skills/default', {
        method: 'POST',
        body: JSON.stringify({ skillId: nextId }),
      });
      setMsg({
        type: 'ok',
        text: skill.isDefault
          ? `Đã bỏ mặc định "${skill.name}".`
          : `Đã đặt "${skill.name}" làm Skill mặc định khi viết bài.`,
      });
      await loadSkills();
      await onSkillsChanged();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không cập nhật được mặc định',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(skill: ContentAiWritingSkillItem) {
    setBusyId(skill.id);
    setMsg(null);
    try {
      await api(`/content-ai/skills/${skill.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !skill.isActive }),
      });
      await loadSkills();
      await onSkillsChanged();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể đổi trạng thái Skill',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCloneSkill(skill: ContentAiWritingSkillItem) {
    setBusyId(skill.id);
    setMsg(null);
    try {
      await api(`/content-ai/skills/${skill.id}/clone`, { method: 'POST' });
      setMsg({ type: 'ok', text: `Đã nhân bản "${skill.name}".` });
      await loadSkills();
      await onSkillsChanged();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể nhân bản Skill',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteSkill(id: string) {
    setBusyId(id);
    setMsg(null);
    try {
      await api(`/content-ai/skills/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      setMsg({ type: 'ok', text: 'Đã xóa Skill.' });
      await loadSkills();
      await onSkillsChanged();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể xóa Skill',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleExportMarkdown(skill: ContentAiWritingSkillItem) {
    setBusyId(skill.id);
    try {
      const res = await api<{ filename: string; markdown: string }>(
        `/content-ai/skills/${skill.id}/export`,
      );
      const blob = new Blob([res.markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename || `${skill.slug || 'skill'}.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMsg({ type: 'ok', text: `Đã tải file ${res.filename}.` });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không export được Markdown',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleInstallPreset(preset: WritingSkillPresetItem) {
    setBusyId(preset.slug);
    setMsg(null);
    try {
      await api(`/content-ai/skills/presets/${preset.slug}/install`, { method: 'POST' });
      setMsg({
        type: 'ok',
        text: `Đã thêm Skill "${preset.name}" vào bộ Skill của bạn — có thể chỉnh sửa tự do.`,
      });
      await loadSkills();
      await onSkillsChanged();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không cài được mẫu Skill',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleAiGenerateDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!aiGoal.trim()) {
      setMsg({ type: 'err', text: 'Vui lòng mô tả mục tiêu / phong cách Skill muốn AI tạo.' });
      return;
    }
    setAiBusy(true);
    setMsg(null);
    try {
      const res = await api<{ draft: Partial<SkillFormState> }>('/content-ai/skills/ai-generate', {
        method: 'POST',
        body: JSON.stringify({
          goal: aiGoal.trim(),
          industry: aiIndustry.trim() || undefined,
          category: aiCategory,
          writingTone: aiTone.trim() || undefined,
          targetAudience: aiAudience.trim() || undefined,
          sampleText: aiSampleText.trim() || undefined,
          llmProvider,
        }),
      });
      setAiModalOpen(false);
      setForm({
        ...EMPTY_FORM,
        name: res.draft.name || '',
        category: res.draft.category || aiCategory || 'seo',
        description: res.draft.description || '',
        personaRole: res.draft.personaRole || '',
        writingTone: res.draft.writingTone || aiTone || '',
        targetAudience: res.draft.targetAudience || aiAudience || '',
        structureRules: res.draft.structureRules || '',
        styleGuidelines: res.draft.styleGuidelines || '',
        doRules: res.draft.doRules || '',
        dontRules: res.draft.dontRules || '',
        outputTemplate: res.draft.outputTemplate || '',
        exampleSnippet: res.draft.exampleSnippet || '',
        appliesToBrief: res.draft.appliesToBrief ?? true,
        isDefault: false,
        isActive: true,
      });
      setEditorTab('basic');
      setEditorOpen(true);
      setMsg({
        type: 'info',
        text: 'AI đã dựng xong bản nháp Skill — kiểm tra lại rồi bấm Lưu Skill.',
      });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể tạo Skill bằng AI',
      });
    } finally {
      setAiBusy(false);
    }
  }

  async function handleImportMarkdown(e: React.FormEvent) {
    e.preventDefault();
    if (!importMd.trim()) {
      setMsg({ type: 'err', text: 'Hãy dán nội dung SKILL.md hoặc chọn file .md trước.' });
      return;
    }
    setImportBusy(true);
    setMsg(null);
    try {
      const created = await api<ContentAiWritingSkillItem>('/content-ai/skills/import-markdown', {
        method: 'POST',
        body: JSON.stringify({
          markdown: importMd,
          name: importCustomName.trim() || undefined,
          isDefault: importSetDefault,
        }),
      });
      setImportModalOpen(false);
      setImportMd('');
      setImportCustomName('');
      setImportSetDefault(false);
      setMsg({ type: 'ok', text: `Đã import Skill "${created.name}" thành công.` });
      await loadSkills();
      await onSkillsChanged();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không import được SKILL.md',
      });
    } finally {
      setImportBusy(false);
    }
  }

  function handleMdFilePick(file?: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportMd(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  return (
    <div className="space-y-4">
      {/* Header card */}
      <section className="rounded-2xl border border-emerald-500/25 bg-[#072227]/90 p-5 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-[#00e676]">
              ✦ Writing Skill Studio
            </div>
            <h2 className="mt-2 text-lg font-extrabold text-white">
              Bộ Skill viết bài riêng cho Content AI
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Đóng gói sẵn vai trò AI, giọng văn, bố cục chuẩn, quy tắc Do / Don&apos;t và văn phong
              mẫu (tương thích chuẩn <code>SKILL.md</code>). Khi viết bài lẻ, viết hàng loạt hay
              Auto Update, AI sẽ kết hợp Skill bạn chọn cùng Knowledge Base trong phần Cài đặt.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateEditor}
              className="rounded-xl bg-[#00e676] px-4 py-2 text-xs font-extrabold text-slate-950 shadow hover:brightness-110"
            >
              + Tạo Skill mới
            </button>
            <button
              type="button"
              onClick={() => setAiModalOpen(true)}
              className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
            >
              ✦ Tạo Skill bằng AI
            </button>
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/15"
            >
              ⬇ Import SKILL.md
            </button>
          </div>
        </div>
      </section>

      {msg && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            msg.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-200'
              : msg.type === 'err'
                ? 'border-rose-500/40 bg-rose-500/12 text-rose-200'
                : 'border-sky-500/40 bg-sky-500/12 text-sky-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Search & filter bar */}
      <div className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'Tất cả'],
                ...Object.entries(CATEGORY_META).map(([k, v]) => [k, v.label]),
              ] as const
            ).map(([catKey, catLabel]) => (
              <button
                key={catKey}
                type="button"
                onClick={() => setCategoryFilter(catKey)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  categoryFilter === catKey
                    ? 'bg-[#00e676] text-slate-950'
                    : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                }`}
              >
                {catLabel}
              </button>
            ))}
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm Skill theo tên, giọng văn..."
            className="w-full rounded-xl border border-white/15 bg-[#080e1a] px-3 py-1.5 text-xs text-white outline-none focus:border-[#00e676] sm:w-64"
          />
        </div>

        {/* My Skills Grid */}
        {loading ? (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 text-center text-xs text-slate-400">
            Đang tải danh sách Skill...
          </div>
        ) : filteredSkills.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center space-y-2">
            <div className="text-sm font-bold text-white">
              {skills.length === 0
                ? 'Bạn chưa tạo Skill viết bài nào'
                : 'Không có Skill khớp bộ lọc hiện tại'}
            </div>
            <p className="text-xs text-slate-400">
              {skills.length === 0
                ? 'Bấm "+ Tạo Skill mới", "✦ Tạo Skill bằng AI", hoặc cài nhanh 1 mẫu gợi ý ngay bên dưới.'
                : 'Thử xóa từ khóa tìm kiếm hoặc chọn nhóm "Tất cả".'}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredSkills.map((sk) => {
              const cat = (CATEGORY_META[sk.category] || CATEGORY_META.custom)!;
              const isSelectedInSingle = selectedSkillId === sk.id;
              return (
                <div
                  key={sk.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    sk.isDefault
                      ? 'border-emerald-500/45 bg-emerald-950/20'
                      : 'border-white/10 bg-[#080e1a]/90 hover:border-white/25'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="truncate text-sm font-extrabold text-white">{sk.name}</h3>
                          {sk.isDefault && (
                            <span className="rounded-full bg-[#00e676] px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                              Mặc định
                            </span>
                          )}
                          {!sk.isActive && (
                            <span className="rounded-full border border-slate-500/40 bg-slate-700/40 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                              Đang tắt
                            </span>
                          )}
                          {isSelectedInSingle && (
                            <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                              Đang chọn viết
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${cat.color}`}
                          >
                            {cat.label}
                          </span>
                          <span>Đã dùng: {sk.usageCount} bài</span>
                          {sk.appliesToBrief && <span>· Áp dụng Brief/Outline</span>}
                        </div>
                      </div>
                    </div>

                    {sk.description && (
                      <p className="line-clamp-2 text-xs text-slate-300">{sk.description}</p>
                    )}

                    {sk.writingTone && (
                      <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-slate-300">
                        <strong className="text-slate-200">Giọng văn:</strong> {sk.writingTone}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
                    {sk.isActive && (
                      <button
                        type="button"
                        onClick={() => onUseSkillInSingle(sk.id)}
                        className="rounded-lg bg-[#00e676] px-2.5 py-1 text-[11px] font-extrabold text-slate-950 hover:brightness-110"
                      >
                        Dùng viết bài
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === sk.id}
                      onClick={() => void handleToggleDefault(sk)}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50"
                    >
                      {sk.isDefault ? 'Bỏ mặc định' : 'Đặt mặc định'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditEditor(sk)}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      disabled={busyId === sk.id}
                      onClick={() => void handleToggleActive(sk)}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-50"
                    >
                      {sk.isActive ? 'Tạm tắt' : 'Bật lại'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === sk.id}
                      onClick={() => void handleCloneSkill(sk)}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-50"
                    >
                      Nhân bản
                    </button>
                    <button
                      type="button"
                      disabled={busyId === sk.id}
                      onClick={() => void handleExportMarkdown(sk)}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-50"
                    >
                      Export .md
                    </button>
                    {confirmDeleteId === sk.id ? (
                      <div className="ml-auto flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyId === sk.id}
                          onClick={() => void handleDeleteSkill(sk.id)}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500"
                        >
                          Xác nhận xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-white/15 px-2 py-1 text-[11px] text-slate-300"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(sk.id)}
                        className="ml-auto rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Starter Presets Section */}
      <section className="rounded-2xl border border-white/10 bg-[#0d1526]/95 p-5 space-y-3">
        <div>
          <h3 className="text-sm font-extrabold text-white">
            Kho mẫu Skill gợi ý (Cài 1 chạm để tùy chỉnh)
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Các khung chuẩn thực chiến theo từng mục tiêu nội dung — bấm cài để thêm thành bản riêng
            và sửa theo thương hiệu của bạn.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {presets.map((preset) => {
            const cat = (CATEGORY_META[preset.category] || CATEGORY_META.custom)!;
            return (
              <div
                key={preset.slug}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#080e1a]/80 p-3.5"
              >
                <div className="space-y-1.5">
                  <span
                    className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${cat.color}`}
                  >
                    {cat.label}
                  </span>
                  <div className="text-xs font-extrabold text-white">{preset.name}</div>
                  <p className="text-[11px] leading-relaxed text-slate-400">{preset.description}</p>
                </div>
                <button
                  type="button"
                  disabled={busyId === preset.slug}
                  onClick={() => void handleInstallPreset(preset)}
                  className="mt-3 w-full rounded-lg border border-emerald-500/35 bg-emerald-500/10 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
                >
                  {busyId === preset.slug ? 'Đang cài...' : '+ Cài vào bộ Skill'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* SKILL EDITOR MODAL */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0f172a] text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  {form.id ? `Chỉnh sửa Skill: ${form.name}` : 'Tạo Skill viết bài mới'}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Các phần bỏ trống sẽ không bị ép vào prompt — chỉ cần điền đúng những quy tắc bạn
                  muốn AI tuân theo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 border-b border-white/10 bg-[#0b1322] px-5 py-2.5">
              {(
                [
                  ['basic', '1. Định hướng & Giọng văn'],
                  ['structure', '2. Cấu trúc & Hướng dẫn viết'],
                  ['rules', "3. Do / Don't & Văn phong mẫu"],
                  ['preview', '4. Xem trước SKILL.md'],
                ] as const
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setEditorTab(tabId)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    editorTab === tabId
                      ? 'bg-[#00e676] text-slate-950'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveSkill} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
                {editorTab === 'basic' && (
                  <>
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-300">
                          Tên Skill (bắt buộc)
                        </label>
                        <input
                          required
                          value={form.name}
                          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                          placeholder="VD: Chuyên gia tư vấn giải pháp SME - Chuẩn E-E-A-T"
                          className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-300">
                          Nhóm Skill
                        </label>
                        <select
                          value={form.category}
                          onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                          className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-sm text-white outline-none focus:border-[#00e676]"
                        >
                          {Object.entries(CATEGORY_META).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        Mô tả ngắn (Khi nào nên dùng Skill này)
                      </label>
                      <input
                        value={form.description}
                        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                        placeholder="VD: Dùng cho bài dịch vụ chuyên sâu cần sự tin cậy y khoa nhẹ nhàng và CTA đặt lịch."
                        className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white outline-none focus:border-[#00e676]"
                      />
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-300">
                          Giọng văn (Tone of Voice)
                        </label>
                        <input
                          value={form.writingTone}
                          onChange={(e) => setForm((f) => ({ ...f, writingTone: e.target.value }))}
                          placeholder="VD: Chuyên gia tận tâm, dễ hiểu, không phô trương"
                          className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-xs text-white outline-none focus:border-[#00e676]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-300">
                          Slug định danh (tự động nếu để trống)
                        </label>
                        <input
                          value={form.slug}
                          onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                          placeholder="chuyen-gia-tu-van-giai-phap"
                          className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#00e676]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        Vai trò AI nhập vai (Persona)
                      </label>
                      <textarea
                        rows={3}
                        value={form.personaRole}
                        onChange={(e) => setForm((f) => ({ ...f, personaRole: e.target.value }))}
                        placeholder="VD: Bạn là Chuyên gia tư vấn có 8 năm kinh nghiệm triển khai thực tế tại Việt Nam..."
                        className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-xs text-white outline-none focus:border-[#00e676]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        Đối tượng độc giả mục tiêu
                      </label>
                      <textarea
                        rows={2}
                        value={form.targetAudience}
                        onChange={(e) => setForm((f) => ({ ...f, targetAudience: e.target.value }))}
                        placeholder="VD: Chủ doanh nghiệp SME đang tìm giải pháp tự động hóa marketing, ngại thuật ngữ kỹ thuật phức tạp."
                        className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-xs text-white outline-none focus:border-[#00e676]"
                      />
                    </div>

                    <div className="flex flex-wrap gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                      <label className="inline-flex items-center gap-2 text-slate-200">
                        <input
                          type="checkbox"
                          checked={form.appliesToBrief}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, appliesToBrief: e.target.checked }))
                          }
                          className="h-4 w-4 accent-[#00e676]"
                        />
                        Áp dụng cả khi AI gợi ý Title, Meta, Từ khóa phụ & Outline
                      </label>
                      <label className="inline-flex items-center gap-2 text-slate-200">
                        <input
                          type="checkbox"
                          checked={form.isDefault}
                          onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
                          className="h-4 w-4 accent-[#00e676]"
                        />
                        Đặt làm Skill mặc định
                      </label>
                      <label className="inline-flex items-center gap-2 text-slate-200">
                        <input
                          type="checkbox"
                          checked={form.isActive}
                          onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                          className="h-4 w-4 accent-[#00e676]"
                        />
                        Kích hoạt Skill
                      </label>
                    </div>
                  </>
                )}

                {editorTab === 'structure' && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        Quy tắc cấu trúc bài viết (Structure / Outline Blueprint)
                      </label>
                      <textarea
                        rows={5}
                        value={form.structureRules}
                        onChange={(e) => setForm((f) => ({ ...f, structureRules: e.target.value }))}
                        placeholder={`1. Mở bài 2 đoạn đi thẳng vào vấn đề.\n2. H2 đầu tiên giải thích bản chất + bảng tóm tắt.\n3. Thân bài chia bước / tiêu chí rõ ràng.\n4. FAQ 4-5 câu và Kết luận.`}
                        className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-xs text-white outline-none focus:border-[#00e676]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        Hướng dẫn viết chi tiết (Instructions / Quy tắc hành văn)
                      </label>
                      <textarea
                        rows={6}
                        value={form.styleGuidelines}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, styleGuidelines: e.target.value }))
                        }
                        placeholder="Nhập hướng dẫn chi tiết cách triển khai lập luận, ví dụ thực tế, cách dùng bảng/list, mật độ từ khóa..."
                        className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-xs text-white outline-none focus:border-[#00e676]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        Mẫu Callout / Khung CTA / Snippet HTML ưu tiên (tùy chọn)
                      </label>
                      <textarea
                        rows={3}
                        value={form.outputTemplate}
                        onChange={(e) => setForm((f) => ({ ...f, outputTemplate: e.target.value }))}
                        placeholder="<blockquote><strong>Mẹo chuyên gia:</strong> ...</blockquote>"
                        className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 font-mono text-xs text-white outline-none focus:border-[#00e676]"
                      />
                    </div>
                  </>
                )}

                {editorTab === 'rules' && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-emerald-300">
                        Những điều BẮT BUỘC làm (Do Rules)
                      </label>
                      <textarea
                        rows={5}
                        value={form.doRules}
                        onChange={(e) => setForm((f) => ({ ...f, doRules: e.target.value }))}
                        placeholder="- Luôn đưa ít nhất 1 bảng so sánh hoặc checklist thực tế.\n- Nhắc tên thương hiệu tự nhiên ở phần giải pháp."
                        className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-xs text-white outline-none focus:border-[#00e676]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-rose-300">
                        Những điều TUYỆT ĐỐI TRÁNH (Don&apos;t Rules)
                      </label>
                      <textarea
                        rows={5}
                        value={form.dontRules}
                        onChange={(e) => setForm((f) => ({ ...f, dontRules: e.target.value }))}
                        placeholder={`- Không mở bài bằng "Trong thời đại 4.0..." hay "Ngày nay..."\n- Không cam kết chữa khỏi 100%.\n- Không bịa số liệu chưa kiểm chứng.`}
                        className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-xs text-white outline-none focus:border-[#00e676]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        Đoạn văn mẫu (Few-shot Style Anchor — giúp AI bắt đúng nhịp viết)
                      </label>
                      <textarea
                        rows={4}
                        value={form.exampleSnippet}
                        onChange={(e) => setForm((f) => ({ ...f, exampleSnippet: e.target.value }))}
                        placeholder="Dán 1 đoạn văn 2-4 câu chuẩn giọng văn thương hiệu của bạn để AI học theo nhịp câu và cách dùng từ..."
                        className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-xs text-white outline-none focus:border-[#00e676]"
                      />
                    </div>
                  </>
                )}

                {editorTab === 'preview' && (
                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">
                      Nội dung Skill dạng <code>SKILL.md</code> chuẩn hóa:
                    </div>
                    <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#080e1a] p-4 font-mono text-xs text-emerald-200">
                      {formatCompiledSkillMarkdown(form)}
                    </pre>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-white/10 bg-[#0b1322] px-5 py-3">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/10"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#00e676] px-5 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-50"
                >
                  {saving ? 'Đang lưu...' : form.id ? 'Lưu thay đổi' : 'Tạo Skill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI SKILL GENERATOR MODAL */}
      {aiModalOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setAiModalOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#0f172a] p-5 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-white">✦ Tạo Skill viết bài bằng AI</h3>
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAiGenerateDraft} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-300">
                  Mô tả mục tiêu Skill bạn muốn AI thiết kế (bắt buộc)
                </label>
                <textarea
                  required
                  rows={3}
                  value={aiGoal}
                  onChange={(e) => setAiGoal(e.target.value)}
                  placeholder="VD: Viết bài phân tích giải pháp cho doanh nghiệp vừa và nhỏ, giọng khách quan, dẫn chứng rõ ràng, cuối bài mời đăng ký tư vấn."
                  className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-white outline-none focus:border-[#00e676]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-300">
                    Ngành hàng / Lĩnh vực
                  </label>
                  <input
                    value={aiIndustry}
                    onChange={(e) => setAiIndustry(e.target.value)}
                    placeholder="VD: Thẩm mỹ / BĐS / Phần mềm SaaS"
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-300">Nhóm Skill</label>
                  <select
                    value={aiCategory}
                    onChange={(e) => setAiCategory(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white"
                  >
                    {Object.entries(CATEGORY_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-300">
                    Giọng văn mong muốn
                  </label>
                  <input
                    value={aiTone}
                    onChange={(e) => setAiTone(e.target.value)}
                    placeholder="VD: Chuyên gia, ấm áp, thuyết phục"
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-300">
                    Độc giả mục tiêu
                  </label>
                  <input
                    value={aiAudience}
                    onChange={(e) => setAiAudience(e.target.value)}
                    placeholder="VD: Nữ văn phòng 25-40 tuổi"
                    className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-300">
                  Văn bản mẫu để AI học giọng văn (tùy chọn)
                </label>
                <textarea
                  rows={3}
                  value={aiSampleText}
                  onChange={(e) => setAiSampleText(e.target.value)}
                  placeholder="Dán một đoạn bài viết ưng ý của bạn (nếu có)..."
                  className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAiModalOpen(false)}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 font-bold text-slate-300"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={aiBusy}
                  className="rounded-xl bg-[#00e676] px-4 py-2 font-extrabold text-slate-950 disabled:opacity-50"
                >
                  {aiBusy ? 'AI đang thiết kế...' : 'Tạo bản nháp Skill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IMPORT SKILL.MD MODAL */}
      {importModalOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setImportModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0f172a] p-5 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-white">
                ⬇ Import Skill từ SKILL.md / Markdown
              </h3>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleImportMarkdown} className="mt-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#080e1a] p-3">
                <span className="text-slate-300">
                  Chọn file <code>.md</code> / <code>SKILL.md</code> hoặc dán trực tiếp bên dưới:
                </span>
                <input
                  ref={mdFileRef}
                  type="file"
                  accept=".md,.txt,.markdown"
                  data-theme-preserve
                  onChange={(e) => handleMdFilePick(e.target.files?.[0])}
                  className="text-[11px] text-slate-200 file:mr-2 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#00e676] file:px-3 file:py-1 file:font-bold file:text-black [&::file-selector-button]:!text-black [&::file-selector-button]:[-webkit-text-fill-color:#000000]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-300">
                  Tên ghi đè (tùy chọn — bỏ trống sẽ tự lấy từ file)
                </label>
                <input
                  value={importCustomName}
                  onChange={(e) => setImportCustomName(e.target.value)}
                  placeholder="VD: Skill SEO Bất động sản"
                  className="w-full rounded-xl border border-white/20 bg-[#080e1a] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-300">Nội dung SKILL.md</label>
                <textarea
                  required
                  rows={10}
                  value={importMd}
                  onChange={(e) => setImportMd(e.target.value)}
                  placeholder={`---\nname: "Chuyên gia SEO Nha khoa"\ndescription: "Viết bài tư vấn chuẩn y khoa, dễ hiểu"\ntone: "Tận tâm, khách quan"\n---\n\n## Vai trò AI\nBạn là bác sĩ tư vấn...\n\n## Bắt buộc làm (Do)\n- Nêu rõ đối tượng phù hợp`}
                  className="w-full rounded-xl border border-white/20 bg-[#080e1a] p-3 font-mono text-xs text-white outline-none focus:border-[#00e676]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-slate-200">
                <input
                  type="checkbox"
                  checked={importSetDefault}
                  onChange={(e) => setImportSetDefault(e.target.checked)}
                  className="h-4 w-4 accent-[#00e676]"
                />
                Đặt làm Skill mặc định ngay sau khi import
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 font-bold text-slate-300"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={importBusy}
                  className="rounded-xl bg-[#00e676] px-4 py-2 font-extrabold text-slate-950 disabled:opacity-50"
                >
                  {importBusy ? 'Đang import...' : 'Import thành Skill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
