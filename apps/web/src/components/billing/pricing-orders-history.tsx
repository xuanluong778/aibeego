'use client';

import { Button } from '@/components/ui/button';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { useMyPaymentOrders, type PaymentOrder } from '@/hooks/use-billing';

const ORDER_STATUS_CLASS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-900',
  PAID: 'bg-emerald-100 text-emerald-900',
  EXPIRED: 'bg-slate-100 text-slate-700',
  CANCELLED: 'bg-slate-100 text-slate-600',
  REVIEW_REQUIRED: 'bg-orange-100 text-orange-900',
};

export function PricingOrdersHistory({ onOpenOrder }: { onOpenOrder: (orderId: string) => void }) {
  const { data: orders, isLoading, isError } = useMyPaymentOrders();

  if (isLoading || isError) return null;

  return (
    <section
      aria-labelledby="pricing-orders-history-title"
      data-pricing-orders-history="1"
      className="space-y-3 rounded-2xl border border-teal-400/35 bg-[#10483C] p-5 text-white sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="pricing-orders-history-title" className="text-lg font-semibold text-white">
            Lịch sử đơn hàng của tổ chức
          </h2>
          <p className="text-xs text-white/75">
            Tra cứu các đơn thanh toán gói dịch vụ và AI Credit đã khởi tạo (Điều 16 Luật TMĐT
            122/2025/QH15).
          </p>
        </div>
      </div>

      {!orders?.length ? (
        <p className="rounded-xl border border-white/10 bg-[#0A3D31] p-4 text-sm text-white/80">
          Chưa có đơn hàng thanh toán nào.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/15 bg-[#0A3D31]">
          <table className="w-full min-w-[640px] text-left text-xs sm:text-sm">
            <thead className="border-b border-white/10 bg-white/5 text-white/90">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Mã đơn</th>
                <th className="px-3 py-2.5 font-semibold">Gói / Dịch vụ</th>
                <th className="px-3 py-2.5 text-right font-semibold">Số tiền</th>
                <th className="px-3 py-2.5 font-semibold">Trạng thái</th>
                <th className="px-3 py-2.5 font-semibold">Thời gian</th>
                <th className="px-3 py-2.5 text-right font-semibold">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {orders.map((order: PaymentOrder) => (
                <tr key={order.id} data-order-code={order.code}>
                  <td className="px-3 py-2.5 font-mono font-semibold text-white">{order.code}</td>
                  <td className="px-3 py-2.5 text-white/90">
                    {order.plan?.name ?? order.creditPackage?.name ?? 'Gói dịch vụ / AI Credit'}
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium tabular-nums text-white">
                    {formatCurrency(order.amountVnd)}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${ORDER_STATUS_CLASS[order.status] ?? 'bg-white/10 text-white'}`}
                    >
                      {order.statusLabel || order.status}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-white/80">
                    {order.paidAt
                      ? `Thanh toán: ${formatDateTime(order.paidAt)}`
                      : `Tạo lúc: ${formatDateTime(order.createdAt)}`}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 border-white/25 bg-transparent px-2.5 text-xs text-white hover:bg-white/10"
                      onClick={() => onOpenOrder(order.id)}
                    >
                      {order.status === 'PENDING' ? 'Xem QR / Hủy' : 'Xem đơn'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
