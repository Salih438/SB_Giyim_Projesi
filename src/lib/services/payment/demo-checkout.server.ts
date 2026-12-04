import { prismaAdmin } from '../../db';
import { PrismaTransactionManager } from '../../repositories/prisma/transaction.prisma.manager';
import { DemoCheckoutService } from './demo-checkout.service';
import { SimulatedPaymentProvider } from './SimulatedPaymentProvider';

/** Composes the demo checkout service with the app's runtime database identity. */
export function createDemoCheckoutService(): DemoCheckoutService {
  return new DemoCheckoutService(new PrismaTransactionManager(prismaAdmin), new SimulatedPaymentProvider());
}
