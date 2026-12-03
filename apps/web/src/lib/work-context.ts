'use client';
import { authStorage } from './auth-storage';

function account() {
  try {
    const payload = authStorage.getAccessToken()?.split('.')[1];
    return payload
      ? (JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as {
          sub: string;
          organizationId: string;
        })
      : null;
  } catch {
    return null;
  }
}
export function workWorkspaceId() {
  if (typeof window === 'undefined') return '';
  return (
    new URLSearchParams(window.location.search).get('workspaceId') ||
    account()?.organizationId ||
    ''
  );
}
export function workKey(organizationId?: string) {
  return [
    'work-management',
    account()?.sub || 'anonymous',
    organizationId || workWorkspaceId(),
  ] as const;
}
export function workAccountKey() {
  return account()?.sub || 'anonymous';
}
export function workContextHeaders(path: string): Record<string, string> {
  if (
    !/^\/work-management(?:\/|$)|^\/work-workspaces\/(?:context|roster|invitations|capacity|members)(?:\/|$|\?)/.test(
      path,
    )
  )
    return {};
  const id = workWorkspaceId();
  return id ? { 'X-Work-Workspace': id } : {};
}
export function workTaskHref(task: {
  id: string;
  projectId?: string | null;
  organizationId?: string;
  project?: { id: string } | null;
}) {
  const params = new URLSearchParams({ taskId: task.id });
  const projectId = task.projectId || task.project?.id;
  if (projectId) params.set('projectId', projectId);
  if (task.organizationId) params.set('workspaceId', task.organizationId);
  return `/work-management?${params}`;
}
