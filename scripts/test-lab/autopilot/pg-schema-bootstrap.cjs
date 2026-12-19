const assert = require('node:assert/strict');

const CORE_MODELS = [
  'Organization',
  'Branch',
  'Role',
  'User',
  'Employee',
  'LeadSource',
  'Customer',
  'CustomerIdentity',
  'CustomerOutboxEvent',
  'CustomerMergeLog',
  'Lead',
  'Appointment',
  'Order',
  'SalesOrder',
  'CrmTask',
  'AutomationLog',
  'EmailContact',
  'EmailSuppression',
  'EmailOutboundMessage',
  'EmailEvent',
  'EmailCampaign',
  'EmailCampaignRecipient',
  'EmailWebhookEvent',
  'MessagingChannelConnection',
  'MessagingContactIdentity',
  'MessagingCampaign',
  'MessagingCampaignRecipient',
  'MessagingSuppression',
  'MessagingOrgPolicy',
  'MessagingWebhookEvent',
  'ChatbotBot',
  'ChatbotConversation',
  'ChatbotMessage',
  'Campaign',
  'CampaignCustomer',
  'MarketingFunnelEvent',
  'AuditLog',
];

async function bootstrapSchema({ db, generated }, extraModels = []) {
  const names = Array.from(new Set([...CORE_MODELS, ...extraModels]));
  const models = names.map((name) => {
    const m = generated.Prisma.dmmf.datamodel.models.find((item) => item.name === name);
    assert.ok(m, `Missing model in Prisma DMMF: ${name}`);
    return m;
  });

  const enums = new Set(
    models.flatMap((m) => m.fields.filter((f) => f.kind === 'enum').map((f) => f.type)),
  );
  for (const name of enums) {
    const e = generated.Prisma.dmmf.datamodel.enums.find((item) => item.name === name);
    assert.ok(e, `Missing enum in Prisma DMMF: ${name}`);
    await db.$executeRawUnsafe(
      `CREATE TYPE "${name}" AS ENUM (${e.values.map((v) => `'${typeof v === 'string' ? v : v.name}'`).join(',')})`,
    );
  }

  for (const m of models) {
    const columns = m.fields
      .filter((f) => f.kind !== 'object')
      .map((f) => {
        const sqlType = f.isList
          ? 'TEXT[]'
          : f.kind === 'enum'
            ? `"${f.type}"`
            : {
                Int: 'INTEGER',
                BigInt: 'BIGINT',
                Float: 'DOUBLE PRECISION',
                Decimal: 'DECIMAL(18,2)',
                Boolean: 'BOOLEAN',
                DateTime: 'TIMESTAMP(3)',
                Json: 'JSONB',
                Bytes: 'BYTEA',
              }[f.type] || 'TEXT';

        let def = f.isList
          ? "'{}'"
          : f.type === 'Json'
            ? "'{}'"
            : f.type === 'DateTime'
              ? 'CURRENT_TIMESTAMP'
              : f.type === 'Boolean'
                ? 'false'
                : ['Int', 'BigInt', 'Float', 'Decimal'].includes(f.type)
                  ? '0'
                  : "''";

        if (f.kind === 'enum') {
          const v = generated.Prisma.dmmf.datamodel.enums.find((e) => e.name === f.type).values[0];
          def = `'${typeof v === 'string' ? v : v.name}'`;
        }
        if (!f.isRequired && !f.hasDefaultValue) def = 'NULL';

        const colName = f.dbName || f.name;
        return `"${colName}" ${sqlType}${f.isId ? ' PRIMARY KEY' : ''}${f.isRequired ? ' NOT NULL' : ''} DEFAULT ${def}`;
      });

    const tableName = m.dbName || m.name;
    const pkClause =
      m.primaryKey && Array.isArray(m.primaryKey.fields) && m.primaryKey.fields.length > 0
        ? `, PRIMARY KEY (${m.primaryKey.fields.map((n) => `"${m.fields.find((f) => f.name === n).dbName || n}"`).join(',')})`
        : '';
    await db.$executeRawUnsafe(`CREATE TABLE "${tableName}" (${columns.join(',')}${pkClause})`);

    for (const f of m.fields) {
      if (f.isUnique && !f.isId) {
        const colName = f.dbName || f.name;
        await db.$executeRawUnsafe(
          `CREATE UNIQUE INDEX "uq_${m.name}_${colName}" ON "${tableName}" ("${colName}")`,
        );
      }
    }

    for (const [i, fields] of (m.uniqueFields || []).entries()) {
      const cols = fields.map((n) => `"${m.fields.find((f) => f.name === n).dbName || n}"`).join(',');
      await db.$executeRawUnsafe(`CREATE UNIQUE INDEX "uq_${m.name}_${i}" ON "${tableName}" (${cols})`);
    }
  }
}

module.exports = { bootstrapSchema };
