/** Read-only pre-deployment audit. Never creates memberships or changes primary accounts. */
const { createRequire } = require('node:module');
const path = require('node:path');
const fs = require('node:fs');
const databaseRequire = createRequire(path.resolve(__dirname, '../apps/api/package.json'));
const { PrismaClient } = databaseRequire('@marketingspa/database');
const option = (name) => {
  const at = process.argv.indexOf(name);
  return at < 0 ? undefined : process.argv[at + 1];
};
const organizationId = option('--organization');
if (organizationId && !/^[a-f\d-]{36}$/i.test(organizationId))
  throw new Error('Invalid organization ID');
const output = path.resolve(option('--output') || 'work-collaboration-dry-run.json');
const db = new PrismaClient({ log: [] });
(async () => {
  const result = await db.$transaction(
    async (tx) => {
      await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
      const columns = await tx.$queryRawUnsafe(
        "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'work_tasks' AND column_name = 'owner_user_id'",
      );
      const owner = columns.length ? 'COALESCE(t.owner_user_id, creator.id)' : 'creator.id';
      const rows = await tx.$queryRawUnsafe(
        `
      SELECT t.id AS task_id, t.organization_id, ${owner} AS owner_user_id,
        e.id AS employee_id, e.email, recipient.id AS recipient_user_id,
        recipient.organization_id AS recipient_home_organization_id,
        (SELECT COUNT(*)::int FROM employees e2 WHERE e2.organization_id=e.organization_id
          AND e2.is_active AND lower(trim(e2.email))=lower(trim(e.email))) AS matching_employee_count,
        (SELECT COUNT(*)::int FROM users u2 WHERE u2.is_active AND u2.deleted_at IS NULL
          AND lower(trim(u2.email))=lower(trim(e.email))) AS matching_account_count
      FROM work_tasks t
      JOIN (SELECT task_id, employee_id FROM work_task_assignees UNION
            SELECT task_id, assignee_id FROM work_checklist_items WHERE assignee_id IS NOT NULL) a ON a.task_id=t.id
      JOIN employees e ON e.id=a.employee_id AND e.organization_id=t.organization_id AND e.is_active
      LEFT JOIN users creator ON creator.employee_id=t.created_by_id AND creator.organization_id=t.organization_id
        AND creator.is_active AND creator.deleted_at IS NULL
      LEFT JOIN users recipient ON lower(trim(recipient.email))=lower(trim(e.email))
        AND recipient.is_active AND recipient.deleted_at IS NULL
      WHERE t.deleted_at IS NULL AND NOT t.is_archived AND ($1::text IS NULL OR t.organization_id=$1)
      ORDER BY t.organization_id, t.id, e.id LIMIT 5000`,
        organizationId || null,
      );
      return {
        generatedAt: new Date().toISOString(),
        transaction: 'READ ONLY',
        mutations: 0,
        ownershipSource:
          'Immutable owner if present, otherwise explicit same-workspace User.employeeId link',
        rowLimit: 5000,
        rows: rows.map((row) => ({
          ...row,
          disposition: !row.owner_user_id
            ? 'REVIEW_OWNER_REQUIRED'
            : row.matching_employee_count !== 1 || row.matching_account_count > 1
              ? 'REVIEW_AMBIGUOUS_EMAIL'
              : !row.recipient_user_id
                ? 'INVITE_UNREGISTERED_EMAIL_ON_NEXT_ASSIGNMENT'
                : row.recipient_home_organization_id !== row.organization_id
                  ? 'REVIEW_OR_CREATE_PENDING_INVITATION'
                  : 'SAME_WORKSPACE',
        })),
      };
    },
    { timeout: 30000 },
  );
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(
    output,
    JSON.stringify(result, (_, value) => (typeof value === 'bigint' ? value.toString() : value), 2),
  );
  console.log(`Read-only work audit: ${result.rows.length} rows; report ${output}`);
})()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
