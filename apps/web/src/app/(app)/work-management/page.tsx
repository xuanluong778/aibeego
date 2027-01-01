'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronDown,
  ChevronRight,
  GripVertical,
  MoreHorizontal,
  Settings2,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { LoadingState, ErrorState, EmptyState } from '@/components/shared/page-state';
import { ResponsiveTabBar } from '@/components/shared/responsive-tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  useWorkProjects,
  useWorkProject,
  useCreateWorkProject,
  useCreateWorkTask,
  useUpdateWorkTask,
  useMoveWorkTask,
  useCopyWorkTask,
  useArchiveWorkTask,
  useSoftDeleteWorkTask,
  useUpdateWorkColumn,
} from '@/hooks/use-work-management';
import { useWorkRoster, useWorkContext } from '@/hooks/use-work-management';
import { workWorkspaceId, workKey } from '@/lib/work-context';
import { hasPermission } from '@/hooks/use-auth';
import { WorkEmployeePicker } from '@/components/work-management/work-employee-picker';
import { PRIORITY_LABELS, type WorkTask } from '@/types/work-management';
import { cn } from '@/lib/utils';
import { formatDateTime } from '@/lib/format';
import { useT } from '@/i18n/i18n-provider';
import {
  WorkDocumentsPanel,
  WorkTaskDetailDialog,
} from '@/components/work-management/work-task-collab';
import { WorkManagementSubNav } from '@/components/work-management/work-management-subnav';
import { WorkProjectSettingsDialog } from '@/components/work-management/work-project-settings-dialog';
import { WorkTaskBoardCard } from '@/components/work-management/work-task-board-card';
import { WorkTaskActionsMenu } from '@/components/work-management/work-task-actions-menu';
import { WorkKanbanColumnAdd } from '@/components/work-management/work-kanban-column-add';
import { matchesWorkDeadline } from '@/lib/work-board-filters';

const WORK_LAST_PROJECT_ID = 'work-management:lastProjectId';

function readInitialProjectId(): string | null {
  if (typeof window === 'undefined') return null;
  const fromUrl = new URLSearchParams(window.location.search).get('projectId');
  if (fromUrl) return fromUrl;
  try {
    return localStorage.getItem(WORK_LAST_PROJECT_ID + workKey().join(':'));
  } catch {
    return null;
  }
}

function readInitialWorkflow(): string {
  // Không khôi phục lọc giai đoạn cũ (vd. Hoàn thành) — tránh ẩn thẻ / nhầm cột
  return 'all';
}

export default function WorkManagementPage() {
  const t = useT();
  return (
    <Suspense fallback={<LoadingState message={t('work.loadingWork')} />}>
      <WorkManagementBoard />
    </Suspense>
  );
}

function WorkManagementBoard() {
  const t = useT();
  const userQ = useWorkContext();
  const canCreateProject = hasPermission(userQ.data, 'work.project.write');
  const canWriteTask = hasPermission(userQ.data, 'work.task.write');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const taskIdParam = searchParams.get('taskId');

  const [includeArchived, setIncludeArchived] = useState(false);
  const [projectSettingsOpen, setProjectSettingsOpen] = useState(false);
  /** `all` | `open` | `key:NEW` | `key:DONE` … — lọc theo giai đoạn (columnKey), không phải ẩn thẻ ở cột khác vô lý */
  const [workflowFilter, setWorkflowFilter] = useState<string>(readInitialWorkflow);
  const projectsQ = useWorkProjects(includeArchived);
  const createProject = useCreateWorkProject();
  const createTask = useCreateWorkTask();
  const updateTask = useUpdateWorkTask();
  const moveTask = useMoveWorkTask();
  const copyTask = useCopyWorkTask();
  const archiveTask = useArchiveWorkTask();
  const deleteTask = useSoftDeleteWorkTask();
  const employeesQ = useWorkRoster();

  const [projectId, setProjectId] = useState<string | null>(readInitialProjectId);
  const projectQ = useWorkProject(projectId);
  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [deadlineFilter, setDeadlineFilter] = useState<string>('all');
  const [quickAddColumnId, setQuickAddColumnId] = useState<string | null>(null);
  const [quickAddTitle, setQuickAddTitle] = useState('');
  const [projectCreateError, setProjectCreateError] = useState<string | null>(null);
  const [taskFormError, setTaskFormError] = useState<string | null>(null);
  const [taskActionError, setTaskActionError] = useState<string | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<WorkTask | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropCol, setDropCol] = useState<string | null>(null);
  const [targetColumnId, setTargetColumnId] = useState<string | undefined>(undefined);
  const [docsOpen, setDocsOpen] = useState(false);
  const [mobileColumnId, setMobileColumnId] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [projectDialog, setProjectDialog] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');

  const [taskDialog, setTaskDialog] = useState(false);
  const [editTask, setEditTask] = useState<WorkTask | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [detailSnapshot, setDetailSnapshot] = useState<WorkTask | null>(null);
  const [renameColumnId, setRenameColumnId] = useState<string | null>(null);
  const [renameColumnName, setRenameColumnName] = useState('');
  const updateColumn = useUpdateWorkColumn();

  const [form, setForm] = useState({
    title: '',
    description: '',
    assignerId: '',
    assigneeIds: [] as string[],
    watcherIds: [] as string[],
    startDate: '',
    deadline: '',
    priority: 'MEDIUM',
    labels: '',
    progress: 0,
    checklistText: '',
    customFields: {} as Record<string, any>,
  });

  const projects = useMemo(() => projectsQ.data ?? [], [projectsQ.data]);
  const employees = employeesQ.data?.items ?? [];
  const firstProjectId = projects[0]?.id;

  const patchBoardUrl = useCallback(
    (patch: { projectId?: string | null; workflow?: string; taskId?: string | null }) => {
      if (typeof window !== 'undefined' && window.location.pathname !== '/work-management') {
        return;
      }
      const params = new URLSearchParams(
        typeof window !== 'undefined' ? window.location.search : searchParams.toString(),
      );
      if (patch.projectId !== undefined) {
        if (patch.projectId) params.set('projectId', patch.projectId);
        else params.delete('projectId');
      }
      if (patch.workflow !== undefined) {
        if (patch.workflow && patch.workflow !== 'all') params.set('workflow', patch.workflow);
        else params.delete('workflow');
      }
      if (patch.taskId !== undefined) {
        if (patch.taskId) params.set('taskId', patch.taskId);
        else params.delete('taskId');
      }
      const qs = params.toString();
      const nextUrl = qs ? `${pathname}?${qs}` : pathname;
      if (typeof window !== 'undefined') {
        const currentUrl = `${window.location.pathname}${window.location.search}`;
        if (currentUrl !== nextUrl) {
          window.history.replaceState(window.history.state, '', nextUrl);
        }
        return;
      }
      router.replace(nextUrl, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const selectProject = useCallback(
    (id: string) => {
      const selected = projects.find((p) => p.id === id);
      if (selected && selected.organizationId !== workWorkspaceId()) {
        window.location.assign(
          '/work-management?' +
            new URLSearchParams({ projectId: id, workspaceId: selected.organizationId }),
        );
        return;
      }
      setProjectId(id);
      try {
        localStorage.setItem(WORK_LAST_PROJECT_ID + workKey().join(':'), id);
      } catch {
        /* ignore */
      }
      patchBoardUrl({ projectId: id });
    },
    [patchBoardUrl, projects],
  );

  const urlProjectIdParam = searchParams.get('projectId');
  const prevUrlProjectIdRef = useRef<string | null>(urlProjectIdParam);

  useEffect(() => {
    if (!projects.length) return;
    if (
      urlProjectIdParam &&
      urlProjectIdParam !== prevUrlProjectIdRef.current &&
      urlProjectIdParam !== projectId &&
      projects.some((p) => p.id === urlProjectIdParam)
    ) {
      prevUrlProjectIdRef.current = urlProjectIdParam;
      setProjectId(urlProjectIdParam);
      try {
        localStorage.setItem(WORK_LAST_PROJECT_ID + workKey().join(':'), urlProjectIdParam);
      } catch {
        /* ignore */
      }
      return;
    }
    if (projectId && projects.some((p) => p.id === projectId)) {
      const urlPid = urlProjectIdParam;
      if (urlPid !== projectId) {
        try {
          localStorage.setItem(WORK_LAST_PROJECT_ID + workKey().join(':'), projectId);
        } catch {
          /* ignore */
        }
        prevUrlProjectIdRef.current = projectId;
        patchBoardUrl({ projectId });
      } else {
        prevUrlProjectIdRef.current = urlPid;
      }
      return;
    }
    if (firstProjectId) selectProject(firstProjectId);
  }, [projects, projectId, firstProjectId, selectProject, patchBoardUrl, urlProjectIdParam]);

  const setTaskIdInUrl = useCallback(
    (id: string | null) => {
      patchBoardUrl({ taskId: id });
    },
    [patchBoardUrl],
  );

  const setWorkflowFilterPersisted = useCallback(
    (value: string) => {
      setWorkflowFilter(value);
      patchBoardUrl({ workflow: value });
    },
    [patchBoardUrl],
  );

  useEffect(() => {
    setWorkflowFilter('all');
    const wf = searchParams.get('workflow');
    if (wf && wf !== 'all') patchBoardUrl({ workflow: 'all' });
  }, [patchBoardUrl, searchParams]);

  const openTaskDetail = useCallback(
    (task: WorkTask) => {
      setDetailSnapshot(task);
      setDetailTaskId(task.id);
      if (task.projectId && task.projectId !== projectId) selectProject(task.projectId);
      setTaskIdInUrl(task.id);
    },
    [projectId, selectProject, setTaskIdInUrl],
  );

  const closeTaskDetail = useCallback(() => {
    setDetailTaskId(null);
    setDetailSnapshot(null);
    setTaskIdInUrl(null);
  }, [setTaskIdInUrl]);

  // Deep link ?taskId= + browser back/forward (only close when taskIdParam transitions non-null -> null)
  const prevTaskIdParamRef = useRef<string | null>(taskIdParam);
  useEffect(() => {
    const prev = prevTaskIdParamRef.current;
    prevTaskIdParamRef.current = taskIdParam;
    if (taskIdParam) {
      setDetailTaskId(taskIdParam);
      const found = (projectQ.data?.tasks ?? []).find((t) => t.id === taskIdParam);
      if (found) {
        setDetailSnapshot(found);
        if (found.projectId) setProjectId(found.projectId);
      }
    } else if (prev) {
      setDetailTaskId(null);
      setDetailSnapshot(null);
    }
  }, [taskIdParam, projectQ.data?.tasks]);

  const columns = useMemo(() => projectQ.data?.columns ?? [], [projectQ.data?.columns]);

  useEffect(() => {
    if (workflowFilter === 'all' || workflowFilter === 'open') return;
    if (!workflowFilter.startsWith('key:')) {
      setWorkflowFilterPersisted('all');
      return;
    }
    const key = workflowFilter.slice(4);
    if (!columns.some((c) => c.key === key)) setWorkflowFilterPersisted('all');
  }, [columns, workflowFilter, setWorkflowFilterPersisted]);

  const tasks = useMemo(() => {
    let list = projectQ.data?.tasks ?? [];
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q) ||
          t.labels.some((l) => l.toLowerCase().includes(q)),
      );
    }
    if (priorityFilter !== 'all') {
      list = list.filter((t) => t.priority === priorityFilter);
    }
    if (assigneeFilter !== 'all') {
      list = list.filter((t) => (t.assignees ?? []).some((a) => a?.id === assigneeFilter));
    }
    list = list.filter((task) => matchesWorkDeadline(task, deadlineFilter));
    return list;
  }, [projectQ.data?.tasks, query, priorityFilter, assigneeFilter, deadlineFilter]);

  const columnIdSet = useMemo(() => new Set(columns.map((c) => c.id)), [columns]);

  const orphanTasks = useMemo(
    () => tasks.filter((t) => !columnIdSet.has(t.columnId)),
    [tasks, columnIdSet],
  );

  const tasksByColumn = useMemo(() => {
    const map: Record<string, WorkTask[]> = {};
    for (const c of columns) map[c.id] = [];
    for (const t of tasks) {
      if (!columnIdSet.has(t.columnId)) continue;
      map[t.columnId]!.push(t);
    }
    for (const id of Object.keys(map)) {
      map[id]!.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return map;
  }, [columns, tasks, columnIdSet]);

  // Full column list (unfiltered) to guarantee correct sortOrder calculation during drag-drop
  const allTasksByColumn = useMemo(() => {
    const map: Record<string, WorkTask[]> = {};
    for (const c of columns) map[c.id] = [];
    for (const t of projectQ.data?.tasks ?? []) {
      if (!map[t.columnId]) map[t.columnId] = [];
      map[t.columnId]!.push(t);
    }
    for (const id of Object.keys(map)) {
      map[id]!.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return map;
  }, [columns, projectQ.data?.tasks]);

  function cancelQuickAdd() {
    setQuickAddColumnId(null);
    setQuickAddTitle('');
  }

  function submitQuickAdd(columnId: string) {
    const title = quickAddTitle.trim();
    if (!projectId || !title || createTask.isPending || !canWriteTask) return;
    // Required project information must be entered in the complete form.
    if (projectQ.data?.customFieldDefs?.some((field) => field.required)) {
      openCreateTask(columnId);
      setForm((current) => ({ ...current, title }));
      cancelQuickAdd();
      return;
    }
    createTask.mutate(
      {
        projectId,
        columnId,
        title,
        priority: 'MEDIUM',
      },
      {
        onSuccess: (created) => {
          cancelQuickAdd();
          openTaskDetail(created);
        },
      },
    );
  }

  function openCreateTask(columnId?: string) {
    setTaskFormError(null);
    setEditTask(null);
    setTargetColumnId(columnId);
    setForm({
      title: '',
      description: '',
      assignerId: '',
      assigneeIds: [],
      watcherIds: [],
      startDate: '',
      deadline: '',
      priority: 'MEDIUM',
      labels: '',
      progress: 0,
      checklistText: '',
      customFields: {},
    });
    setTaskDialog(true);
  }

  function openEditTask(task: WorkTask) {
    setTaskFormError(null);
    setEditTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      assignerId: task.assignerId || '',
      assigneeIds: (task.assignees ?? []).filter((a) => a?.id).map((a) => a.id),
      watcherIds: (task.watchers ?? []).filter((w) => w?.id).map((w) => w.id),
      startDate: task.startDate || '',
      deadline: task.deadline || '',
      priority: task.priority || 'MEDIUM',
      labels: task.labels.join(', '),
      progress: task.progress,
      checklistText: task.checklist.map((c) => `${c.isDone ? '[x] ' : ''}${c.title}`).join('\n'),
      customFields: (task.customFields as Record<string, any>) || {},
    });
    setTaskDialog(true);
  }

  function saveTask() {
    if (!projectId || !form.title.trim() || createTask.isPending || updateTask.isPending) return;
    if (form.startDate && form.deadline && form.deadline < form.startDate) {
      setTaskFormError(
        'Hạn hoàn thành phải bằng hoặc sau ngày bắt đầu. Vui lòng kiểm tra lại hai ngày.',
      );
      return;
    }
    const missingField = projectQ.data?.customFieldDefs?.find(
      (field) =>
        field.required &&
        (form.customFields[field.id] == null || String(form.customFields[field.id]).trim() === ''),
    );
    if (missingField) {
      setTaskFormError(`Vui lòng nhập thông tin: ${missingField.name}.`);
      return;
    }
    setTaskFormError(null);
    const labels = form.labels
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const checklistLines = form.checklistText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({
        title: line.replace(/^\[x\]\s*/i, ''),
        isDone: /^\[x\]\s*/i.test(line),
      }));
    const unmatchedItems = [...(editTask?.checklist || [])];
    // Reserve unchanged rows first, then treat remaining rows as edits in their existing order.
    // This keeps hidden assignment/date metadata when a title is renamed in the text editor.
    const previousItems = checklistLines.map((line) => {
      const index = unmatchedItems.findIndex((item) => item.title.trim() === line.title);
      return index < 0 ? undefined : unmatchedItems.splice(index, 1)[0];
    });
    const checklist = checklistLines.map((line, i) => ({
      ...(previousItems[i] || unmatchedItems.shift() || {}),
      ...line,
      sortOrder: i,
    }));

    if (editTask) {
      updateTask.mutate(
        {
          id: editTask.id,
          expectedVersion: editTask.version,
          title: form.title.trim(),
          description: form.description,
          ...(editTask.capabilities?.manageMembers
            ? {
                assignerId: form.assignerId || null,
                assigneeIds: form.assigneeIds,
                watcherIds: form.watcherIds,
              }
            : {}),
          startDate: form.startDate || null,
          deadline: form.deadline || null,
          priority: form.priority,
          labels,
          progress: form.progress,
          ...(editTask.capabilities?.manageChecklist ? { checklist } : {}),
          customFields: form.customFields,
        },
        {
          onSuccess: () => setTaskDialog(false),
          onError: (error) => setTaskFormError(error.message),
        },
      );
    } else {
      createTask.mutate(
        {
          projectId,
          columnId: targetColumnId,
          title: form.title.trim(),
          description: form.description || undefined,
          assignerId: form.assignerId || undefined,
          assigneeIds: form.assigneeIds,
          watcherIds: form.watcherIds,
          startDate: form.startDate || undefined,
          deadline: form.deadline || undefined,
          priority: form.priority,
          labels,
          progress: form.progress,
          checklist,
          customFields: form.customFields,
        },
        {
          onSuccess: () => {
            setTaskDialog(false);
            setTargetColumnId(undefined);
          },
          onError: (error) => setTaskFormError(error.message),
        },
      );
    }
  }

  function onDrop(columnId: string) {
    if (!draggingId || !canWriteTask || projectQ.data?.isArchived) return;
    const fullList = allTasksByColumn[columnId] ?? [];
    moveTask.mutate({
      id: draggingId,
      expectedVersion: projectQ.data?.tasks.find((item) => item.id === draggingId)?.version,
      columnId,
      sortOrder: fullList.length,
    });
    setDraggingId(null);
    setDropCol(null);
  }

  async function runTaskAction(action: () => Promise<unknown>) {
    setTaskActionError(null);
    try {
      await action();
    } catch (error) {
      setTaskActionError(
        error instanceof Error ? error.message : 'Không thể thực hiện thao tác. Vui lòng thử lại.',
      );
    }
  }

  function moveTaskToColumn(task: WorkTask, columnId: string) {
    if (
      !canWriteTask ||
      !task.capabilities?.edit ||
      projectQ.data?.isArchived ||
      moveTask.isPending ||
      task.columnId === columnId
    )
      return;
    void runTaskAction(() =>
      moveTask.mutateAsync({
        id: task.id,
        expectedVersion: task.version,
        columnId,
        sortOrder: (allTasksByColumn[columnId] ?? []).length,
      }),
    );
  }

  if (projectsQ.isLoading) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={t('work.title')}
          description="Giao việc rõ ràng, theo dõi tiến độ và hoàn thành đúng hạn trong một nơi."
        />
        <WorkManagementSubNav />
        <LoadingState message={t('work.loadingProjects')} />
      </div>
    );
  }
  if (projectsQ.isError) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={t('work.title')}
          description="Giao việc rõ ràng, theo dõi tiến độ và hoàn thành đúng hạn trong một nơi."
        />
        <WorkManagementSubNav />
        <ErrorState onRetry={projectsQ.refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('work.title')}
        description="Giao việc rõ ràng, theo dõi tiến độ và hoàn thành đúng hạn trong một nơi."
      />

      <WorkManagementSubNav />

      {taskActionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <span>{taskActionError}</span>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Đóng thông báo"
            onClick={() => setTaskActionError(null)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-end md:gap-3">
        <div className="flex items-end gap-2 md:min-w-[220px] md:flex-1">
          <div className="min-w-0 flex-1 space-y-1">
            <Label className="text-sm md:text-base">Dự án</Label>
            <Select value={projectId ?? ''} onValueChange={selectProject}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn dự án" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                    {p._count?.tasks != null ? ` (${p._count.tasks})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {/* Mobile (< md): secondary project actions inside ⋯ dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-10 w-10 shrink-0 md:hidden"
                aria-label="Tùy chọn dự án"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onSelect={() => setIncludeArchived((v) => !v)}>
                {includeArchived ? '✓ ' : ''}Hiện dự án đã lưu
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!projectQ.data || !canCreateProject}
                onSelect={() => setProjectSettingsOpen(true)}
              >
                <Settings2 className="mr-2 h-4 w-4" /> Cài đặt dự án
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canCreateProject}
                onSelect={() => {
                  setProjectName('');
                  setProjectDesc('');
                  setProjectCreateError(null);
                  setProjectDialog(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" /> {t('work.createProject')}
              </DropdownMenuItem>
              {projectId ? (
                <DropdownMenuItem onSelect={() => setDocsOpen((v) => !v)}>
                  Tài liệu dự án ({docsOpen ? 'Ẩn' : 'Hiện'})
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Tablet & Desktop (md+): inline project actions preserved */}
        <label className="hidden items-center gap-2 text-sm min-h-[44px] md:flex">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
          />
          Hiện dự án đã lưu
        </label>
        <Button
          variant="outline"
          className="hidden min-h-[44px] md:inline-flex"
          disabled={!projectQ.data || !canCreateProject}
          onClick={() => setProjectSettingsOpen(true)}
        >
          <Settings2 className="h-4 w-4 mr-1" /> Cài đặt dự án
        </Button>
        <Button
          variant="outline"
          className="hidden min-h-[44px] md:inline-flex"
          disabled={!canCreateProject}
          onClick={() => {
            setProjectName('');
            setProjectDesc('');
            setProjectCreateError(null);
            setProjectDialog(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1" /> {t('work.createProject')}
        </Button>
        <Button
          className="hidden min-h-[44px] md:inline-flex"
          disabled={!projectId || !canWriteTask || projectQ.data?.isArchived}
          onClick={() => openCreateTask()}
        >
          <Plus className="h-4 w-4 mr-1" /> {t('work.createTaskTitle')}
        </Button>
      </div>

      <WorkProjectSettingsDialog
        project={projectQ.data ?? null}
        open={projectSettingsOpen}
        onOpenChange={setProjectSettingsOpen}
        onArchived={() => {
          setProjectId(null);
          projectsQ.refetch();
        }}
      />

      {projectId && (
        <div className={cn('rounded-lg border bg-muted/30', !docsOpen && 'hidden md:block')}>
          <button
            type="button"
            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm font-medium hover:bg-muted/50 transition-colors rounded-lg"
            onClick={() => setDocsOpen((v) => !v)}
            aria-expanded={docsOpen}
          >
            {docsOpen ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            )}
            Tài liệu dự án
          </button>
          {docsOpen && (
            <div className="px-2 pb-2">
              <WorkDocumentsPanel projectId={projectId} />
            </div>
          )}
        </div>
      )}

      {/* Search + Collapsible Filter Bar */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 md:flex-wrap md:gap-2">
          <div className="relative min-w-0 flex-1 md:min-w-[180px] md:max-w-xs">
            <Search className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground md:top-2.5" />
            <Input
              className="h-10 pl-9 md:h-9"
              placeholder={t('work.filterPlaceholder')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={mobileFiltersOpen}
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="h-10 shrink-0 gap-1 px-2.5 md:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Lọc
              {[
                priorityFilter !== 'all',
                assigneeFilter !== 'all',
                deadlineFilter !== 'all',
              ].filter(Boolean).length > 0
                ? ` (${[priorityFilter !== 'all', assigneeFilter !== 'all', deadlineFilter !== 'all'].filter(Boolean).length})`
                : ''}
            </span>
            <ChevronDown
              className={cn('h-3.5 w-3.5 transition-transform', mobileFiltersOpen && 'rotate-180')}
            />
          </Button>
          <Button
            size="sm"
            className="h-10 shrink-0 px-3 md:hidden"
            disabled={!projectId || !canWriteTask || projectQ.data?.isArchived}
            onClick={() => openCreateTask()}
          >
            <Plus className="mr-1 h-4 w-4" /> Việc
          </Button>

          <div
            className={cn(
              'grid w-full grid-cols-1 gap-2 pt-1 sm:grid-cols-3 md:flex md:w-auto md:flex-wrap md:items-center md:gap-2 md:pt-0',
              !mobileFiltersOpen && 'hidden md:flex',
            )}
          >
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="h-10 w-full md:h-9 md:w-[150px]">
                <SelectValue placeholder="Ưu tiên" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả ưu tiên</SelectItem>
                {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
              <SelectTrigger className="h-10 w-full md:h-9 md:w-[160px]">
                <SelectValue placeholder="Người thực hiện" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả người thực hiện</SelectItem>
                {employees.map((emp) => (
                  <SelectItem key={emp.id} value={emp.id}>
                    {emp.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={deadlineFilter} onValueChange={setDeadlineFilter}>
              <SelectTrigger className="h-10 w-full md:h-9 md:w-[150px]">
                <SelectValue placeholder="Deadline" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả deadline</SelectItem>
                <SelectItem value="overdue">Quá hạn</SelectItem>
                <SelectItem value="this_week">Tuần này</SelectItem>
                <SelectItem value="has_deadline">Có deadline</SelectItem>
              </SelectContent>
            </Select>
            {(query ||
              priorityFilter !== 'all' ||
              assigneeFilter !== 'all' ||
              deadlineFilter !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                className="h-9 gap-1"
                onClick={() => {
                  setQuery('');
                  setPriorityFilter('all');
                  setAssigneeFilter('all');
                  setDeadlineFilter('all');
                }}
              >
                <X className="h-3.5 w-3.5" /> Xóa bộ lọc
              </Button>
            )}
          </div>
        </div>
      </div>

      {!projectId && (
        <EmptyState
          title={t('work.noProjectSelected')}
          description={t('work.noProjectSelectedDesc')}
        />
      )}
      {projectQ.data && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-muted-foreground"
          role="status"
        >
          <span>
            Đang hiển thị {tasks.length}/{projectQ.data.tasks.length} công việc.
          </span>
          <span className="md:hidden">Bấm vào việc để mở chi tiết.</span>
        </div>
      )}

      {projectId && projectQ.isLoading && <LoadingState />}
      {projectId && projectQ.isError && <ErrorState onRetry={projectQ.refetch} />}

      {projectId &&
        projectQ.data &&
        (() => {
          const resolvedActiveColId =
            mobileColumnId &&
            (columns.some((c) => c.id === mobileColumnId) ||
              (mobileColumnId === '__orphan__' && orphanTasks.length > 0))
              ? mobileColumnId
              : (columns[0]?.id ?? (orphanTasks.length > 0 ? '__orphan__' : ''));
          const mobileColTabs = [
            ...columns.map((c) => ({
              value: c.id,
              label: `${c.name} (${(tasksByColumn[c.id] ?? []).length})`,
            })),
            ...(orphanTasks.length > 0
              ? [{ value: '__orphan__', label: `Khác (${orphanTasks.length})` }]
              : []),
          ];
          return (
            <div className="space-y-3">
              {mobileColTabs.length > 0 && (
                <div className="md:hidden">
                  <ResponsiveTabBar
                    value={resolvedActiveColId}
                    onValueChange={setMobileColumnId}
                    mobileLayout="overflow"
                    moreLabel="Cột khác"
                    ariaLabel="Cột công việc"
                    items={mobileColTabs}
                  />
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 pb-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[repeat(auto-fit,minmax(270px,1fr))] min-h-[min(60vh,560px)]">
                {columns.map((col) => {
                  const items = tasksByColumn[col.id] ?? [];
                  const activeOnMobile = resolvedActiveColId === col.id;
                  return (
                    <div
                      key={col.id}
                      className={cn(
                        !activeOnMobile && 'hidden md:flex',
                        'min-w-0 w-full rounded-xl border bg-muted/30 flex flex-col',
                        dropCol === col.id && 'ring-2 ring-primary',
                      )}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDropCol(col.id);
                      }}
                      onDragLeave={() => setDropCol(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        onDrop(col.id);
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b bg-background/60 rounded-t-xl">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold truncate">{col.name}</p>
                          <p className="text-[11px] text-muted-foreground">{items.length} việc</p>
                        </div>
                        <div className="flex items-center gap-0.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            title="Đổi tên cột"
                            onClick={() => {
                              setRenameColumnId(col.id);
                              setRenameColumnName(col.name);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            className="h-7 gap-1 px-2 text-xs font-semibold"
                            title="Thêm công việc"
                            disabled={
                              !canWriteTask || createTask.isPending || projectQ.data?.isArchived
                            }
                            onClick={() => {
                              setQuickAddColumnId(col.id);
                              setQuickAddTitle('');
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Thêm công việc</span>
                          </Button>
                        </div>
                      </div>
                      <div className="max-h-[min(55vh,480px)] overflow-y-auto p-2 space-y-2">
                        {items.map((task) => {
                          const canDragCard =
                            canWriteTask && !!task.capabilities?.edit && !projectQ.data?.isArchived;
                          return (
                            <div
                              key={task.id}
                              data-work-card={task.id}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (!draggingId || draggingId === task.id) return;
                                const fullList = allTasksByColumn[col.id] ?? [];
                                const targetIdx = fullList.findIndex((t) => t.id === task.id);
                                moveTask.mutate({
                                  id: draggingId,
                                  expectedVersion: projectQ.data?.tasks.find(
                                    (item) => item.id === draggingId,
                                  )?.version,
                                  columnId: col.id,
                                  sortOrder: targetIdx >= 0 ? targetIdx : fullList.length,
                                });
                                setDraggingId(null);
                                setDropCol(null);
                              }}
                              className={cn(
                                'rounded-lg border border-white/10 bg-card p-3 text-white shadow-sm cursor-pointer touch-manipulation',
                                draggingId === task.id && 'opacity-50',
                              )}
                              onClick={() => openTaskDetail(task)}
                            >
                              <div className="flex items-start gap-1">
                                <span
                                  role="button"
                                  tabIndex={-1}
                                  aria-label={`Kéo thả công việc: ${task.title}`}
                                  title="Kéo để di chuyển cột"
                                  draggable={canDragCard}
                                  onDragStart={(e) => {
                                    e.stopPropagation();
                                    setDraggingId(task.id);
                                    e.dataTransfer.setData('text/plain', task.id);
                                    e.dataTransfer.effectAllowed = 'move';
                                    const cardEl = e.currentTarget.closest('[data-work-card]');
                                    if (cardEl instanceof HTMLElement) {
                                      e.dataTransfer.setDragImage(cardEl, 24, 20);
                                    }
                                  }}
                                  onDragEnd={() => {
                                    setDraggingId(null);
                                    setDropCol(null);
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                  className={cn(
                                    '-m-1 mt-0.5 shrink-0 rounded p-1 text-muted-foreground',
                                    canDragCard
                                      ? 'cursor-grab active:cursor-grabbing hover:bg-white/10 hover:text-white'
                                      : 'opacity-40',
                                  )}
                                >
                                  <GripVertical className="h-4 w-4" aria-hidden />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <WorkTaskBoardCard
                                    task={task}
                                    projectNameFallback={projectQ.data?.name}
                                    onOpen={() => openTaskDetail(task)}
                                    onComplete={
                                      columns.some((c) => c.key === 'DONE') &&
                                      task.columnKey !== 'DONE' &&
                                      !task.completedAt &&
                                      canWriteTask &&
                                      !projectQ.data?.isArchived
                                        ? () => {
                                            const doneColumn = columns.find(
                                              (c) => c.key === 'DONE',
                                            );
                                            if (doneColumn) moveTaskToColumn(task, doneColumn.id);
                                          }
                                        : undefined
                                    }
                                    completionDisabled={moveTask.isPending}
                                  />
                                </div>
                                <div onClick={(e) => e.stopPropagation()}>
                                  <WorkTaskActionsMenu
                                    task={task}
                                    columns={columns}
                                    disabled={
                                      !canWriteTask ||
                                      !!projectQ.data?.isArchived ||
                                      moveTask.isPending ||
                                      copyTask.isPending ||
                                      archiveTask.isPending ||
                                      deleteTask.isPending
                                    }
                                    onEdit={() => openEditTask(task)}
                                    onMove={(columnId) => moveTaskToColumn(task, columnId)}
                                    onCopy={() => {
                                      void runTaskAction(() => copyTask.mutateAsync(task.id));
                                    }}
                                    onArchive={() => {
                                      void runTaskAction(() => archiveTask.mutateAsync(task.id));
                                    }}
                                    onDelete={() => {
                                      setDeleteError(null);
                                      setTaskToDelete(task);
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <WorkKanbanColumnAdd
                        columnId={col.id}
                        active={quickAddColumnId === col.id}
                        title={quickAddColumnId === col.id ? quickAddTitle : ''}
                        disabled={
                          createTask.isPending || !canWriteTask || projectQ.data?.isArchived
                        }
                        onActivate={() => {
                          setQuickAddColumnId(col.id);
                          setQuickAddTitle('');
                        }}
                        onTitleChange={setQuickAddTitle}
                        onCancel={cancelQuickAdd}
                        onSubmit={() => submitQuickAdd(col.id)}
                      />
                    </div>
                  );
                })}
                {orphanTasks.length > 0 && (
                  <div
                    className={cn(
                      resolvedActiveColId !== '__orphan__' && 'hidden md:flex',
                      'min-w-0 w-full rounded-xl border border-amber-500/50 bg-amber-500/10 flex flex-col max-h-[min(70vh,640px)]',
                    )}
                  >
                    <div className="px-3 py-2.5 border-b border-amber-500/30">
                      <p className="text-sm font-semibold text-amber-100">Khác / Hoàn thành</p>
                      <p className="text-[11px] text-amber-200/80">
                        {orphanTasks.length} việc — kéo về cột Xuân Lượng hoặc cột phù hợp
                      </p>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-2">
                      {orphanTasks.map((task) => (
                        <div
                          key={task.id}
                          className="rounded-lg border border-white/10 bg-card p-3 text-white shadow-sm cursor-pointer"
                          onClick={() => openTaskDetail(task)}
                        >
                          <WorkTaskBoardCard
                            task={task}
                            projectNameFallback={projectQ.data?.name}
                          />
                          <p className="mt-2 text-[10px] text-amber-200/90">
                            Cột hiện tại: {task.columnName || '—'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

      <Dialog
        open={!!taskToDelete}
        onOpenChange={(open) => {
          if (!open && !deleteTask.isPending) setTaskToDelete(null);
        }}
      >
        <DialogContent className="max-w-sm" closeOnlyWithButton>
          <DialogHeader>
            <DialogTitle>Xóa công việc?</DialogTitle>
          </DialogHeader>
          <p className="break-words text-sm text-muted-foreground">
            Bạn có chắc muốn xóa công việc{' '}
            <strong className="text-foreground">“{taskToDelete?.title}”</strong>?
          </p>
          {deleteError && (
            <p role="alert" className="text-sm text-destructive">
              {deleteError}
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={deleteTask.isPending}
              onClick={() => setTaskToDelete(null)}
            >
              Hủy
            </Button>
            <Button
              variant="destructive"
              disabled={!canWriteTask || !!projectQ.data?.isArchived || deleteTask.isPending}
              onClick={async () => {
                if (!taskToDelete) return;
                setDeleteError(null);
                try {
                  await deleteTask.mutateAsync(taskToDelete.id);
                  setTaskToDelete(null);
                } catch (error) {
                  setDeleteError(
                    error instanceof Error
                      ? error.message
                      : 'Không thể xóa công việc. Vui lòng thử lại.',
                  );
                }
              }}
            >
              {deleteTask.isPending ? 'Đang xóa…' : 'Xóa công việc'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename column dialog */}
      <Dialog open={!!renameColumnId} onOpenChange={(v) => !v && setRenameColumnId(null)}>
        <DialogContent className="max-w-sm" closeOnlyWithButton>
          <DialogHeader>
            <DialogTitle>Đổi tên cột Kanban</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Tên hiển thị cột</Label>
            <Input
              value={renameColumnName}
              onChange={(e) => setRenameColumnName(e.target.value)}
              placeholder="Nhập tên cột..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameColumnId(null)}>
              Hủy
            </Button>
            <Button
              disabled={!renameColumnName.trim() || updateColumn.isPending}
              onClick={() => {
                if (!renameColumnId || !renameColumnName.trim()) return;
                updateColumn.mutate(
                  { id: renameColumnId, name: renameColumnName.trim() },
                  { onSuccess: () => setRenameColumnId(null) },
                );
              }}
            >
              {updateColumn.isPending ? 'Đang lưu...' : 'Lưu tên cột'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create project */}
      <Dialog open={projectDialog} onOpenChange={setProjectDialog}>
        <DialogContent closeOnlyWithButton>
          <DialogHeader>
            <DialogTitle>{t('work.createProjectTitle')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {projectCreateError ? (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {projectCreateError}
              </p>
            ) : null}
            <div className="space-y-1">
              <Label>Tên dự án</Label>
              <Input value={projectName} onChange={(e) => setProjectName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Mô tả</Label>
              <Textarea
                rows={3}
                value={projectDesc}
                onChange={(e) => setProjectDesc(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProjectDialog(false)}>
              Huỷ
            </Button>
            <Button
              disabled={!projectName.trim() || createProject.isPending}
              onClick={() => {
                setProjectCreateError(null);
                createProject.mutate(
                  { name: projectName.trim(), description: projectDesc || undefined },
                  {
                    onSuccess: (p) => {
                      setProjectDialog(false);
                      setProjectCreateError(null);
                      setProjectId(p.id);
                    },
                    onError: (err) => {
                      setProjectCreateError(
                        err instanceof Error
                          ? err.message
                          : 'Không tạo được dự án. Vui lòng thử lại.',
                      );
                    },
                  },
                );
              }}
            >
              {createProject.isPending ? 'Đang tạo…' : 'Tạo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Task form */}
      <Dialog open={taskDialog} onOpenChange={setTaskDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" closeOnlyWithButton>
          <DialogHeader>
            <DialogTitle>{editTask ? 'Sửa công việc' : 'Tạo công việc'}</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Nhập tên việc, chọn người thực hiện và hạn hoàn thành. Bạn có thể bổ sung thông tin
              sau.
            </p>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="work-task-title">
                Tên công việc <span className="text-destructive">*</span>
              </Label>
              <Input
                id="work-task-title"
                autoFocus
                maxLength={300}
                placeholder="Ví dụ: Chuẩn bị nội dung cho chương trình tháng 12"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Mô tả</Label>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Ưu tiên</Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) => setForm({ ...form, priority: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Ngày bắt đầu</Label>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="work-task-deadline">Hạn hoàn thành</Label>
                <Input
                  id="work-task-deadline"
                  type="date"
                  min={form.startDate || undefined}
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                />
              </div>
            </div>

            {/* Employee assignments */}
            <div className="space-y-3 pt-2 border-t">
              <WorkEmployeePicker
                taskId={editTask?.id}
                disabled={!!editTask && !editTask.capabilities?.manageMembers}
                label="Người giao việc"
                value={form.assignerId}
                onChange={(id) => setForm({ ...form, assignerId: id })}
                multiple={false}
                placeholder="Gõ tên, mã hoặc email để tìm..."
                initialEmployees={
                  editTask?.assigner?.id
                    ? [{ id: editTask.assigner.id, name: editTask.assigner.name ?? '—' }]
                    : []
                }
              />
              <WorkEmployeePicker
                taskId={editTask?.id}
                disabled={!!editTask && !editTask.capabilities?.manageMembers}
                label="Người thực hiện"
                value={form.assigneeIds}
                onChange={(ids) => setForm({ ...form, assigneeIds: ids })}
                multiple={true}
                placeholder="Gõ tên, mã hoặc email..."
                initialEmployees={
                  editTask?.assignees
                    ?.filter((a) => a?.id)
                    .map((a) => ({ id: a.id, name: a.name ?? '—' })) ?? []
                }
              />
              <WorkEmployeePicker
                taskId={editTask?.id}
                disabled={!!editTask && !editTask.capabilities?.manageMembers}
                label="Người theo dõi"
                value={form.watcherIds}
                onChange={(ids) => setForm({ ...form, watcherIds: ids })}
                multiple={true}
                placeholder="Gõ tên, mã hoặc email..."
                initialEmployees={
                  editTask?.watchers
                    ?.filter((w) => w?.id)
                    .map((w) => ({ id: w.id, name: w.name ?? '—' })) ?? []
                }
              />
            </div>

            {/* Custom fields */}
            {projectQ.data?.customFieldDefs && projectQ.data.customFieldDefs.length > 0 && (
              <div className="space-y-3 pt-2 border-t">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Trường tùy chỉnh dự án
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {projectQ.data.customFieldDefs.map((def) => (
                    <div key={def.id} className="space-y-1">
                      <Label className="text-xs">
                        {def.name} {def.required && <span className="text-destructive">*</span>}
                      </Label>
                      {def.type === 'select' ? (
                        <Select
                          value={form.customFields[def.id] || '__none__'}
                          onValueChange={(v) =>
                            setForm({
                              ...form,
                              customFields: {
                                ...form.customFields,
                                [def.id]: v === '__none__' ? '' : v,
                              },
                            })
                          }
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Chọn..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">—</SelectItem>
                            {(def.options ?? []).map((opt) => (
                              <SelectItem key={opt} value={opt} className="text-xs">
                                {opt}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : def.type === 'number' ? (
                        <Input
                          type="number"
                          value={form.customFields[def.id] ?? ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              customFields: { ...form.customFields, [def.id]: e.target.value },
                            })
                          }
                          className="h-8 text-xs"
                        />
                      ) : def.type === 'date' ? (
                        <Input
                          type="date"
                          value={form.customFields[def.id] ?? ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              customFields: { ...form.customFields, [def.id]: e.target.value },
                            })
                          }
                          className="h-8 text-xs"
                        />
                      ) : (
                        <Input
                          value={form.customFields[def.id] ?? ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              customFields: { ...form.customFields, [def.id]: e.target.value },
                            })
                          }
                          className="h-8 text-xs"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <details className="rounded-xl border p-3">
              <summary className="min-h-[44px] cursor-pointer font-medium">
                Thông tin bổ sung: nhãn, tiến độ và việc cần làm
              </summary>
              <div className="space-y-1 mt-3">
                <Label>Nhãn (phân tách bằng dấu phẩy)</Label>
                <Input
                  value={form.labels}
                  onChange={(e) => setForm({ ...form, labels: e.target.value })}
                  placeholder="Marketing, Q3"
                />
              </div>
              <div className="space-y-1">
                <Label>Tiến độ ({form.progress}%)</Label>
                <Input
                  type="range"
                  min={0}
                  max={100}
                  value={form.progress}
                  onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label>Danh sách việc cần làm (mỗi dòng một việc)</Label>
                <Textarea
                  rows={4}
                  readOnly={!!editTask && !editTask.capabilities?.manageChecklist}
                  value={form.checklistText}
                  onChange={(e) => setForm({ ...form, checklistText: e.target.value })}
                  placeholder={'Chuẩn bị slide\n[x] Gửi draft'}
                />
                <p className="text-xs text-muted-foreground">
                  Sau khi tạo, bạn có thể đánh dấu từng việc đã hoàn thành trong chi tiết công việc.
                </p>
              </div>
            </details>
            {taskFormError && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                {taskFormError}
              </p>
            )}
            {editTask && (
              <p className="text-xs text-muted-foreground">
                Cập nhật lần cuối: {formatDateTime(editTask.updatedAt)}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTaskDialog(false)}>
              Huỷ
            </Button>
            <Button
              disabled={!form.title.trim() || createTask.isPending || updateTask.isPending}
              onClick={saveTask}
            >
              {createTask.isPending || updateTask.isPending
                ? 'Đang lưu…'
                : editTask
                  ? 'Lưu thay đổi'
                  : 'Tạo công việc'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <WorkTaskDetailDialog
        taskId={detailTaskId}
        initialTask={detailSnapshot}
        open={!!detailTaskId}
        onOpenChange={(v) => {
          if (!v) closeTaskDetail();
        }}
        employees={employees}
      />
    </div>
  );
}
