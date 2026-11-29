/** User context sau JWT validate — dùng với @CurrentUser() */
export interface AuthUser {
  id: string;
  accountScope?: string;
  sessionId?: string;
  email: string;
  name: string;
  role: string;
  organizationId: string;
  employeeId?: string | null;
  /** RolePermission codes; thiếu thì PermissionsGuard coi như [] (OWNER vẫn bypass) */
  permissions?: string[];
  /** Work-only context; primary account organization is never changed by collaboration. */
  homeOrganizationId?: string;
  workspaceMembershipId?: string;
}
