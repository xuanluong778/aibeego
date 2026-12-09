/** Isolated HTTP + PostgreSQL integration. Never points at the user's application database. */
import '../apps/api/node_modules/reflect-metadata';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { BusinessGoalsController } from '../apps/api/src/business-goals/business-goals.controller';
import { BusinessGoalsService } from '../apps/api/src/business-goals/business-goals.service';
import {
  BusinessGoalInputDto,
  CreateBusinessGoalScenarioDto,
  BusinessGoalQueryDto,
} from '../apps/api/src/business-goals/dto/business-goal.dto';
import { TenantGuard } from '../apps/api/src/common/guards/tenant.guard';
import {
  sampleBusinessPlan,
  calculateBusinessPlan,
  type BusinessGoalPlan,
} from '../packages/shared/src/business-goal-planner';

const apiRequire = createRequire(resolve(__dirname, '../apps/api/package.json'));
const { PrismaClient } = apiRequire('@marketingspa/database');
const { NestFactory } = apiRequire('@nestjs/core');
const { Module, ValidationPipe, UnauthorizedException } = apiRequire('@nestjs/common');

function assertPlanRoundtrip(actual: BusinessGoalPlan, expected: BusinessGoalPlan) {
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort());
  for (const key of Object.keys(expected) as (keyof BusinessGoalPlan)[]) {
    const a = actual[key],
      b = expected[key];
    if (typeof a === 'number' && typeof b === 'number')
      assert.ok(
        Math.abs(a - b) <= Number.EPSILON * Math.max(1, Math.abs(b)) * 8,
        key + ' numeric roundtrip',
      );
    else assert.equal(a, b, key);
  }
  const before = calculateBusinessPlan(expected),
    after = calculateBusinessPlan(actual);
  assert.ok(before.ok && after.ok);
  if (before.ok && after.ok) {
    assert.equal(after.monthlyUnits, before.monthlyUnits);
    assert.ok(Math.abs(after.monthlyProfit - before.monthlyProfit) < 0.01);
  }
}

async function main() {
  const dbUrl = process.env.BG_QA_DATABASE_URL || '';
  const url = new URL(dbUrl);
  assert.equal(url.hostname, 'codex-business-goals-db', 'Only the isolated QA database is allowed');
  assert.equal(url.pathname, '/business_goals_qa');
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });
  const organizations: string[] = [];
  let app: any;
  try {
    const users: any[] = [];
    for (const name of ['a', 'b']) {
      const org = await prisma.organization.create({
        data: { name: 'Goals QA ' + name, slug: 'goals-qa-' + randomUUID() },
      });
      organizations.push(org.id);
      const role = await prisma.role.create({
        data: { organizationId: org.id, code: 'OWNER', name: 'Owner' },
      });
      const user = await prisma.user.create({
        data: {
          organizationId: org.id,
          roleId: role.id,
          name: 'Goals QA',
          email: randomUUID() + '@example.invalid',
        },
      });
      users.push({ ...user, role: 'OWNER' });
    }
    const service = new BusinessGoalsService(prisma);
    class QaModule {}
    class QaAuthGuard {
      canActivate(context: any) {
        const request = context.switchToHttp().getRequest();
        const user = users[Number(request.headers['x-qa-user'])];
        if (!user) throw new UnauthorizedException();
        request.user = user;
        return true;
      }
    }
    // Replace JWT verification only inside this test app; exercise the real tenant guard.
    Reflect.defineMetadata(
      apiRequire('@nestjs/common/constants').GUARDS_METADATA,
      [QaAuthGuard, TenantGuard],
      BusinessGoalsController,
    );
    Reflect.defineMetadata('design:paramtypes', [BusinessGoalsService], BusinessGoalsController);
    Reflect.defineMetadata(
      'design:paramtypes',
      [BusinessGoalInputDto],
      BusinessGoalsController.prototype,
      'calculate',
    );
    Reflect.defineMetadata(
      'design:paramtypes',
      [Object, CreateBusinessGoalScenarioDto],
      BusinessGoalsController.prototype,
      'create',
    );
    Reflect.defineMetadata(
      'design:paramtypes',
      [Object, BusinessGoalQueryDto],
      BusinessGoalsController.prototype,
      'findAll',
    );
    Module({
      controllers: [BusinessGoalsController],
      providers: [{ provide: BusinessGoalsService, useValue: service }, QaAuthGuard, TenantGuard],
    })(QaModule);
    app = await NestFactory.create(QaModule, { logger: ['error'] });
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address();
    const base = `http://127.0.0.1:${address.port}/business-goals`;
    const request = async (
      path: string,
      method = 'GET',
      body?: unknown,
      user: number | null = 0,
    ) => {
      const response = await fetch(base + path, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(user === null ? {} : { 'x-qa-user': String(user) }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return { status: response.status, body: (await response.json()) as any };
    };
    const legacy = {
      averageRevenuePerTransaction: 1_500_000,
      currentTransactionCount: 200,
      variableCostRate: 33.33,
      fixedCost: 90_000_000,
      leadConversionRate: 20,
      targetProfit: 80_000_000,
    };
    assert.equal((await request('', 'GET', undefined, null)).status, 401);
    const old = await request('', 'POST', { ...legacy, name: 'Legacy QA' });
    assert.equal(old.status, 201);
    assert.equal(old.body.planner, null);
    assert.equal(Number(old.body.calculatedNetProfit), 110_010_000);
    for (const [model, industry] of [
      ['food', 'pho'],
      ['appointment', 'spa'],
      ['project', 'agency'],
    ] as const) {
      const planner = sampleBusinessPlan(model, industry);
      const body = { ...legacy, averageRevenuePerTransaction: 1, name: industry + ' QA', planner };
      const saved = await request('', 'POST', body);
      assert.equal(saved.status, 201, JSON.stringify(saved.body));
      assertPlanRoundtrip(saved.body.planner, planner);
      assert.equal(
        Number(saved.body.averageRevenuePerTransaction),
        planner.price,
        'Server must derive authoritative inputs',
      );
      const fetched = await request('/' + saved.body.id);
      assert.equal(fetched.status, 200);
      assertPlanRoundtrip(fetched.body.planner, planner);
      assert.equal((await request('/' + saved.body.id, 'GET', undefined, 1)).status, 404);
      assert.equal((await request('/' + saved.body.id, 'DELETE', undefined, 1)).status, 404);
      assert.equal((await request('/' + saved.body.id, 'DELETE')).status, 200);
    }
    const calculated = await request('/calculate', 'POST', {
      ...legacy,
      planner: sampleBusinessPlan('food', 'pho'),
    });
    assert.equal(calculated.status, 201);
    assert.equal(calculated.body.netProfit, 30_000_000);
    assert.equal(calculated.body.breakEvenRevenue, 100_000_000);
    const count = await prisma.businessGoalScenario.count({
      where: { organizationId: users[0].organizationId },
    });
    for (const planner of [
      { ...sampleBusinessPlan('food', 'pho'), price: 0 },
      { ...sampleBusinessPlan('food', 'pho'), industry: 'spa' },
      { ...sampleBusinessPlan('food', 'pho'), injectedOrganization: 'other' },
      { ...sampleBusinessPlan('appointment', 'spa'), completionPercent: 0 },
    ]) {
      assert.equal(
        (await request('', 'POST', { ...legacy, name: 'Invalid', planner })).status,
        400,
      );
    }
    assert.equal(
      await prisma.businessGoalScenario.count({
        where: { organizationId: users[0].organizationId },
      }),
      count,
    );
    const otherBranch = await prisma.branch.create({
      data: { organizationId: users[1].organizationId, name: 'Other tenant' },
    });
    assert.equal(
      (await request('', 'POST', { ...legacy, name: 'Invalid branch', branchId: otherBranch.id }))
        .status,
      404,
    );
    assert.equal((await request('?organizationId=' + users[1].organizationId)).status, 403);
    assert.equal(
      (await request('', 'POST', { ...legacy, name: 'Tamper', calculatedNetProfit: 999999 }))
        .status,
      400,
    );
    assert.equal((await request('', 'GET', undefined, 1)).body.items.length, 0);
    const list = await request('');
    assert.equal(list.status, 200);
    assert.equal(list.body.items.length, 1);
    const migration = readFileSync(
      resolve(
        __dirname,
        '../packages/database/prisma/migrations/20261208090000_business_goal_planner/migration.sql',
      ),
      'utf8',
    );
    await prisma.$transaction(async (tx: any) => {
      await tx.$executeRawUnsafe(
        'CREATE TEMP TABLE business_goal_scenarios (id TEXT PRIMARY KEY, name TEXT, calculated_net_profit NUMERIC(14,2)) ON COMMIT DROP',
      );
      await tx.$executeRawUnsafe(
        "INSERT INTO business_goal_scenarios VALUES ('legacy', 'Preserved', 110010000)",
      );
      await tx.$executeRawUnsafe(migration);
      await tx.$executeRawUnsafe(migration);
      const rows = await tx.$queryRawUnsafe('SELECT * FROM business_goal_scenarios');
      assert.equal(rows[0].name, 'Preserved');
      assert.equal(Number(rows[0].calculated_net_profit), 110010000);
      assert.equal(rows[0].planner, null);
    });
    console.log(
      'PASS HTTP validation, server calculations, PostgreSQL roundtrips, legacy scenarios, tenant isolation, branch ownership and additive migration',
    );
  } finally {
    if (app) await app.close();
    if (organizations.length) {
      const where = { organizationId: { in: organizations } };
      await prisma.businessGoalScenario.deleteMany({ where });
      await prisma.user.deleteMany({ where });
      await prisma.role.deleteMany({ where });
      await prisma.organization.deleteMany({ where: { id: { in: organizations } } });
    }
    await prisma.$disconnect();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
