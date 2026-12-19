import type { Prisma } from '@marketingspa/database';
import type { PrismaService } from '../prisma/prisma.service';

/** Existing email helpers use batch $transaction([...]). Inside a webhook's
 * interactive transaction these batches must share the same connection/rollback. */
export function webhookTransactionClient(tx: Prisma.TransactionClient): PrismaService {
  return new Proxy(tx, {
    get(target, key, receiver) {
      if (key === '$transaction')
        return (operations: Promise<unknown>[]) => {
          if (!Array.isArray(operations))
            throw new Error('Nested interactive transaction is unsupported');
          return Promise.all(operations);
        };
      return Reflect.get(target, key, receiver);
    },
  }) as unknown as PrismaService;
}
