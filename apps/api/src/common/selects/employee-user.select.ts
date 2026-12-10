import type { Prisma } from '@marketingspa/database';

/** Employee directories must never serialize authentication credentials. */
export const EMPLOYEE_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  avatarUrl: true,
  organizationId: true,
  employeeId: true,
  isActive: true,
  role: { select: { id: true, code: true, name: true } },
} satisfies Prisma.UserSelect;
