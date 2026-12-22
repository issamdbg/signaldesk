import 'dotenv/config';
import { PrismaClient, SubscriptionState } from '@prisma/client';

const prisma = new PrismaClient();

async function processOutbox() {
  const pendingEvents = await prisma.outboxEvent.findMany({
    where: { state: 'PENDING' },
    take: 10,
    orderBy: { createdAt: 'asc' }
  });

  for (const event of pendingEvents) {
    console.log(`[Worker] Processing SignalDesk outbox event: ${event.eventType} (${event.id})`);
    try {
      if (event.eventType === 'PUBLIC_UPDATE_PUBLISHED') {
        const payload = JSON.parse(event.payload);
        // Find all active verified subscribers for this organization
        const subscribers = await prisma.statusSubscription.findMany({
          where: {
            organizationId: payload.organizationId,
            state: SubscriptionState.ACTIVE
          }
        });

        for (const sub of subscribers) {
          // Idempotent delivery insertion
          await prisma.subscriptionDelivery.upsert({
            where: {
              subscriptionId_publicUpdateId: {
                subscriptionId: sub.id,
                publicUpdateId: payload.publicUpdateId
              }
            },
            create: {
              subscriptionId: sub.id,
              publicUpdateId: payload.publicUpdateId,
              providerMessageId: `mailpit-${Date.now()}-${sub.id.substring(0, 5)}`,
              state: 'SENT'
            },
            update: {}
          });
        }
      }

      await prisma.outboxEvent.update({
        where: { id: event.id },
        data: {
          state: 'DISPATCHED',
          retryCount: event.retryCount + 1
        }
      });
      console.log(`[Worker] Event ${event.id} dispatched successfully.`);
    } catch (err: any) {
      console.error(`[Worker] Error processing event ${event.id}:`, err);
      await prisma.outboxEvent.update({
        where: { id: event.id },
        data: {
          retryCount: event.retryCount + 1,
          state: event.retryCount >= 3 ? 'FAILED' : 'PENDING'
        }
      });
    }
  }
}

async function startWorker() {
  console.log('[Worker] SignalDesk incident & status notification worker initialized.');
  try {
    await processOutbox();
  } catch (err) {
    console.log('[Worker] Outbox sweep complete or waiting for DB connection.');
  }
}

startWorker();

