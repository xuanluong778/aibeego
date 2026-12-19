import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { FinanceService } from './finance.service';
import { TransactionEventsService } from './transaction-events.service';
import { ReportingContractService } from './reporting-contract.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { RequirePermissions } from '../common/decorators/require-permissions.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import {
  FINANCE_PERMISSIONS,
  assertFinanceExpenseManage,
  assertFinanceOrderManage,
  assertFinancePaymentRecord,
  assertFinancePaymentRefund,
  assertFinanceRead,
} from './finance.rbac';
import {
  CreateOrderDto,
  CreatePaymentDto,
  CreateExpenseDto,
  UpdateExpenseDto,
  FinanceQueryDto,
  DashboardQueryDto,
  NormalizeTransactionEventsDto,
  TransactionEventsQueryDto,
  MetricsContractQueryDto,
} from './dto/finance.dto';

@Controller('finance')
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
export class FinanceController {
  constructor(
    private readonly service: FinanceService,
    private readonly transactionEvents: TransactionEventsService,
    private readonly reportingContract: ReportingContractService,
  ) {}

  @Get('dashboard')
  @RequirePermissions(FINANCE_PERMISSIONS.read)
  dashboard(@CurrentUser() user: AuthUser, @Query() query: DashboardQueryDto) {
    assertFinanceRead(user);
    return this.service.getDashboard(user.organizationId, query);
  }

  @Get('orders')
  @RequirePermissions(FINANCE_PERMISSIONS.read)
  listOrders(@CurrentUser() user: AuthUser, @Query() query: FinanceQueryDto) {
    assertFinanceRead(user);
    return this.service.listOrders(user.organizationId, query);
  }

  @Post('orders')
  @RequirePermissions(FINANCE_PERMISSIONS.orderManage)
  createOrder(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    assertFinanceOrderManage(user);
    return this.service.createOrder(user.organizationId, dto, user.id);
  }

  @Post('orders/:id/cancel')
  @RequirePermissions(FINANCE_PERMISSIONS.orderManage)
  cancelOrder(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    assertFinanceOrderManage(user);
    return this.service.cancelOrder(user.organizationId, id, user.id);
  }

  @Get('payments')
  @RequirePermissions(FINANCE_PERMISSIONS.read)
  listPayments(@CurrentUser() user: AuthUser, @Query() query: FinanceQueryDto) {
    assertFinanceRead(user);
    return this.service.listPayments(user.organizationId, query);
  }

  @Post('payments')
  @RequirePermissions(FINANCE_PERMISSIONS.paymentRecord)
  createPayment(@CurrentUser() user: AuthUser, @Body() dto: CreatePaymentDto) {
    assertFinancePaymentRecord(user);
    return this.service.createPayment(user.organizationId, dto, user.id);
  }

  @Post('payments/:id/refund')
  @RequirePermissions(FINANCE_PERMISSIONS.paymentRefund)
  refundPayment(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    assertFinancePaymentRefund(user);
    return this.service.refundPayment(user.organizationId, id, user.id);
  }

  @Get('expenses')
  @RequirePermissions(FINANCE_PERMISSIONS.read)
  listExpenses(@CurrentUser() user: AuthUser, @Query() query: FinanceQueryDto) {
    assertFinanceRead(user);
    return this.service.listExpenses(user.organizationId, query);
  }

  @Post('expenses')
  @RequirePermissions(FINANCE_PERMISSIONS.expenseManage)
  createExpense(@CurrentUser() user: AuthUser, @Body() dto: CreateExpenseDto) {
    assertFinanceExpenseManage(user);
    return this.service.createExpense(user.organizationId, dto);
  }

  @Patch('expenses/:id')
  @RequirePermissions(FINANCE_PERMISSIONS.expenseManage)
  updateExpense(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateExpenseDto,
  ) {
    assertFinanceExpenseManage(user);
    return this.service.updateExpense(user.organizationId, id, dto);
  }

  @Delete('expenses/:id')
  @RequirePermissions(FINANCE_PERMISSIONS.expenseManage)
  removeExpense(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    assertFinanceExpenseManage(user);
    return this.service.removeExpense(user.organizationId, id);
  }

  /** Prompt 10.1 — Contract chuẩn hóa sự kiện giao dịch & phân biệt khách hàng vs thanh toán Aibeego. */
  @Get('transaction-events/contract')
  @RequirePermissions(FINANCE_PERMISSIONS.read)
  transactionEventsContract(@CurrentUser() user: AuthUser) {
    assertFinanceRead(user);
    return this.transactionEvents.getContractSpec();
  }

  /** Prompt 10.1 — Danh sách sự kiện giao dịch đã chuẩn hóa (mặc định tách riêng thanh toán gói/credit Aibeego). */
  @Get('transaction-events')
  @RequirePermissions(FINANCE_PERMISSIONS.read)
  listTransactionEvents(
    @CurrentUser() user: AuthUser,
    @Query() query: TransactionEventsQueryDto,
  ) {
    assertFinanceRead(user);
    return this.transactionEvents.listOrganizationTransactionEvents(user.organizationId, query);
  }

  /** Prompt 10.1 — Chuẩn hóa sự kiện từ đơn hàng / bán hàng / billing theo đúng tổ chức, giữ nguyên sổ tiền. */
  @Post('transaction-events/normalize')
  @RequirePermissions(FINANCE_PERMISSIONS.read)
  normalizeTransactionEvents(
    @CurrentUser() user: AuthUser,
    @Body() dto: NormalizeTransactionEventsDto,
  ) {
    assertFinanceRead(user);
    return this.transactionEvents.normalizeEntityEvents(user.organizationId, dto);
  }

  /** Prompt 11.1 — Chốt định nghĩa (Contract) chỉ số báo cáo & quy ước Dòng tiền / Doanh thu / Giá trị đơn. */
  @Get('metrics-contract')
  @RequirePermissions(FINANCE_PERMISSIONS.read)
  metricsContract(@CurrentUser() user: AuthUser) {
    assertFinanceRead(user);
    return this.reportingContract.getContractSpec();
  }

  /** Prompt 11.1 — Đối chiếu chỉ số toàn bộ dữ liệu gốc theo Contract 11.1 (cấm phân trang). */
  @Get('metrics-contract/evaluate')
  @RequirePermissions(FINANCE_PERMISSIONS.read)
  evaluateMetricsContract(
    @CurrentUser() user: AuthUser,
    @Query() query: MetricsContractQueryDto,
  ) {
    assertFinanceRead(user);
    return this.reportingContract.evaluateCanonicalSnapshot(user.organizationId, query);
  }
}
