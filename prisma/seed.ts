import {
  PrismaClient,
  OrgRole,
  ServiceStatus,
  IncidentSeverity,
  IncidentState,
  TimelineEntryType,
  PublicUpdateState,
  MaintenanceState,
  SubscriptionState
} from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + '_signaldesk_salt').digest('hex');
}

async function main() {
  console.log('🌱 Starting SignalDesk database seed...');

  // Reverse cleanup
  await prisma.outboxEvent.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.actionItem.deleteMany();
  await prisma.postmortem.deleteMany();
  await prisma.subscriptionDelivery.deleteMany();
  await prisma.statusSubscription.deleteMany();
  await prisma.maintenanceService.deleteMany();
  await prisma.maintenanceWindow.deleteMany();
  await prisma.publicUpdate.deleteMany();
  await prisma.timelineEntry.deleteMany();
  await prisma.incidentResponder.deleteMany();
  await prisma.incidentService.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.serviceDependency.deleteMany();
  await prisma.service.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  const standardPassHash = hashPassword('SignaldeskPass123!');

  // 1. Create Organizations
  const acmeOrg = await prisma.organization.create({
    data: {
      slug: 'acme-cloud',
      name: 'Acme Cloud Infrastructure'
    }
  });

  const globexOrg = await prisma.organization.create({
    data: {
      slug: 'globex-logistics',
      name: 'Globex Logistics'
    }
  });

  // 2. Create Users in Acme Cloud
  const commander = await prisma.user.create({
    data: {
      email: 'sarah.connor@acmecloud.dev',
      passwordHash: standardPassHash,
      displayName: 'Sarah Connor',
      role: OrgRole.COMMANDER,
      organizationId: acmeOrg.id,
      isVerified: true
    }
  });

  const responder = await prisma.user.create({
    data: {
      email: 'dave.hansen@acmecloud.dev',
      passwordHash: standardPassHash,
      displayName: 'Dave Hansen',
      role: OrgRole.RESPONDER,
      organizationId: acmeOrg.id,
      isVerified: true
    }
  });

  const commsManager = await prisma.user.create({
    data: {
      email: 'maya.lin@acmecloud.dev',
      passwordHash: standardPassHash,
      displayName: 'Maya Lin',
      role: OrgRole.COMMUNICATIONS_MANAGER,
      organizationId: acmeOrg.id,
      isVerified: true
    }
  });

  const reader = await prisma.user.create({
    data: {
      email: 'alex.reed@acmecloud.dev',
      passwordHash: standardPassHash,
      displayName: 'Alex Reed',
      role: OrgRole.READER,
      organizationId: acmeOrg.id,
      isVerified: true
    }
  });

  // User for Globex
  await prisma.user.create({
    data: {
      email: 'hank.scorpio@globex.dev',
      passwordHash: standardPassHash,
      displayName: 'Hank Scorpio',
      role: OrgRole.ORG_OWNER,
      organizationId: globexOrg.id,
      isVerified: true
    }
  });

  console.log('Created organizations and users.');

  // 3. Create 8 Services for Acme Cloud
  const sGateway = await prisma.service.create({
    data: {
      organizationId: acmeOrg.id,
      name: 'API Gateway & Edge Proxy',
      description: 'Ingress reverse proxy, SSL termination, and rate limiting',
      ownerTeam: 'Traffic & Edge',
      publicVisible: true,
      manualStatus: ServiceStatus.DEGRADED_PERFORMANCE
    }
  });

  const sAuth = await prisma.service.create({
    data: {
      organizationId: acmeOrg.id,
      name: 'Authentication & Identity Provider',
      description: 'OAuth2, session tokens, and RBAC authorization',
      ownerTeam: 'Security & Auth',
      publicVisible: true,
      manualStatus: ServiceStatus.OPERATIONAL
    }
  });

  const sPostgres = await prisma.service.create({
    data: {
      organizationId: acmeOrg.id,
      name: 'Primary PostgreSQL Cluster',
      description: 'Primary-replica PostgreSQL transactional database',
      ownerTeam: 'Data Infrastructure',
      publicVisible: false, // Internal backend service
      manualStatus: ServiceStatus.OPERATIONAL
    }
  });

  const sRedis = await prisma.service.create({
    data: {
      organizationId: acmeOrg.id,
      name: 'Redis Session & Caching Tier',
      description: 'In-memory cache and session store',
      ownerTeam: 'Data Infrastructure',
      publicVisible: false, // Internal backend service
      manualStatus: ServiceStatus.OPERATIONAL
    }
  });

  const sBilling = await prisma.service.create({
    data: {
      organizationId: acmeOrg.id,
      name: 'Billing & Stripe Integration',
      description: 'Subscription management and invoice generation',
      ownerTeam: 'Finance Tech',
      publicVisible: true,
      manualStatus: ServiceStatus.OPERATIONAL
    }
  });

  const sWebhooks = await prisma.service.create({
    data: {
      organizationId: acmeOrg.id,
      name: 'Customer Webhook Dispatcher',
      description: 'Outbound HTTP webhook delivery with exponential backoff',
      ownerTeam: 'Developer Ecosystem',
      publicVisible: true,
      manualStatus: ServiceStatus.OPERATIONAL
    }
  });

  const sEmail = await prisma.service.create({
    data: {
      organizationId: acmeOrg.id,
      name: 'Notification & Email Delivery',
      description: 'Transactional email, alerts, and SMS delivery',
      ownerTeam: 'Platform Communications',
      publicVisible: true,
      manualStatus: ServiceStatus.OPERATIONAL
    }
  });

  const sMetrics = await prisma.service.create({
    data: {
      organizationId: acmeOrg.id,
      name: 'Internal Metrics & Observability',
      description: 'Prometheus, OpenTelemetry, and Grafana cluster',
      ownerTeam: 'SRE / Observability',
      publicVisible: false, // Internal backend
      manualStatus: ServiceStatus.OPERATIONAL
    }
  });

  // Dependencies
  await prisma.serviceDependency.create({
    data: { organizationId: acmeOrg.id, serviceId: sGateway.id, dependsOnId: sAuth.id }
  });
  await prisma.serviceDependency.create({
    data: { organizationId: acmeOrg.id, serviceId: sAuth.id, dependsOnId: sPostgres.id }
  });
  await prisma.serviceDependency.create({
    data: { organizationId: acmeOrg.id, serviceId: sBilling.id, dependsOnId: sPostgres.id }
  });
  await prisma.serviceDependency.create({
    data: { organizationId: acmeOrg.id, serviceId: sWebhooks.id, dependsOnId: sRedis.id }
  });

  // 4. Create 8 Services for Globex
  for (let i = 1; i <= 8; i++) {
    await prisma.service.create({
      data: {
        organizationId: globexOrg.id,
        name: `Globex Logistics Tier ${i}`,
        description: `Logistics service ${i}`,
        ownerTeam: 'Fleet Operations',
        publicVisible: i <= 5,
        manualStatus: ServiceStatus.OPERATIONAL
      }
    });
  }

  console.log('Created 16 services with dependencies.');

  // 5. Create 20 Historical Incidents for Acme Cloud
  for (let i = 1; i <= 20; i++) {
    const declaredAt = new Date(Date.now() - (25 - i) * 24 * 3600 * 1000);
    // Include 1 incident with missing acknowledgedAt (to test sample count accuracy in metrics)
    const acknowledgedAt = i === 5 ? null : new Date(declaredAt.getTime() + (4 + (i % 6)) * 60 * 1000);
    const resolvedAt = new Date(declaredAt.getTime() + (35 + (i % 25)) * 60 * 1000);

    const inc = await prisma.incident.create({
      data: {
        organizationId: acmeOrg.id,
        number: i,
        title: `Historical Incident #${i}: ${i % 2 === 0 ? 'Latency spike on edge routers' : 'Database connection pool saturation'}`,
        severity: (i % 4 === 0) ? IncidentSeverity.SEV1_CRITICAL : (i % 4 === 1) ? IncidentSeverity.SEV2_MAJOR : IncidentSeverity.SEV3_MODERATE,
        state: IncidentState.RESOLVED,
        declaredAt,
        acknowledgedAt,
        resolvedAt,
        commanderId: commander.id,
        version: 3
      }
    });

    await prisma.incidentService.create({
      data: {
        organizationId: acmeOrg.id,
        incidentId: inc.id,
        serviceId: (i % 2 === 0) ? sGateway.id : sPostgres.id,
        impactLevel: 'MAJOR'
      }
    });

    // Internal private timeline entry (MUST NEVER LEAK TO PUBLIC STATUS)
    await prisma.timelineEntry.create({
      data: {
        organizationId: acmeOrg.id,
        incidentId: inc.id,
        type: TimelineEntryType.INVESTIGATION_NOTE,
        body: `INTERNAL NOTE: Root cause identified as connection pool exhaustion on postgres-primary-01. Host IP: 10.0.4.15. Credentials rotated.`,
        authorId: responder.id,
        occurredAt: new Date(declaredAt.getTime() + 10 * 60 * 1000)
      }
    });

    // Public update
    await prisma.publicUpdate.create({
      data: {
        organizationId: acmeOrg.id,
        incidentId: inc.id,
        body: 'All systems operational. The upstream database connection issue has been resolved.',
        state: PublicUpdateState.PUBLISHED,
        publishedAt: resolvedAt,
        authorId: commsManager.id
      }
    });
  }

  // 6. Create Active Incident #21
  const activeDeclared = new Date(Date.now() - 45 * 60 * 1000); // 45 mins ago
  const activeAck = new Date(activeDeclared.getTime() + 6 * 60 * 1000); // 6 mins to acknowledge

  const activeIncident = await prisma.incident.create({
    data: {
      organizationId: acmeOrg.id,
      number: 21,
      title: 'Elevated 504 Gateway Timeouts on Edge Proxy',
      severity: IncidentSeverity.SEV2_MAJOR,
      state: IncidentState.INVESTIGATING,
      declaredAt: activeDeclared,
      acknowledgedAt: activeAck,
      resolvedAt: null,
      commanderId: commander.id,
      version: 1
    }
  });

  await prisma.incidentService.create({
    data: {
      organizationId: acmeOrg.id,
      incidentId: activeIncident.id,
      serviceId: sGateway.id,
      impactLevel: 'MAJOR'
    }
  });

  await prisma.incidentResponder.create({
    data: {
      organizationId: acmeOrg.id,
      incidentId: activeIncident.id,
      userId: responder.id,
      role: 'Lead Infrastructure Engineer'
    }
  });

  // Internal private timeline notes
  await prisma.timelineEntry.create({
    data: {
      organizationId: acmeOrg.id,
      incidentId: activeIncident.id,
      type: TimelineEntryType.STATUS_CHANGE,
      body: 'Incident declared by monitoring alert pager.',
      authorId: commander.id,
      occurredAt: activeDeclared
    }
  });

  await prisma.timelineEntry.create({
    data: {
      organizationId: acmeOrg.id,
      incidentId: activeIncident.id,
      type: TimelineEntryType.INVESTIGATION_NOTE,
      body: 'INTERNAL NOTE: Envoy proxy worker processes crashing under HTTP/2 stream multiplexing spike. Inspecting core dumps in /var/log/envoy.',
      authorId: responder.id,
      occurredAt: new Date(activeDeclared.getTime() + 15 * 60 * 1000)
    }
  });

  // Public customer-facing update
  const pubUpdate = await prisma.publicUpdate.create({
    data: {
      organizationId: acmeOrg.id,
      incidentId: activeIncident.id,
      body: 'We are investigating reports of elevated latency and intermittent HTTP 504 gateway timeouts affecting API ingress. Our engineering team is actively diagnosing the issue.',
      state: PublicUpdateState.PUBLISHED,
      publishedAt: new Date(activeDeclared.getTime() + 18 * 60 * 1000),
      authorId: commsManager.id
    }
  });

  // 7. Maintenance Window
  const maintWindow = await prisma.maintenanceWindow.create({
    data: {
      organizationId: acmeOrg.id,
      title: 'Scheduled Database Vacuum & Storage Compaction',
      publicDescription: 'Routine maintenance window to optimize database indexes and perform storage compaction. Minimal downtime expected.',
      state: MaintenanceState.SCHEDULED,
      startsAt: new Date(Date.now() + 24 * 3600 * 1000),
      endsAt: new Date(Date.now() + 26 * 3600 * 1000)
    }
  });

  await prisma.maintenanceService.create({
    data: {
      maintenanceWindowId: maintWindow.id,
      serviceId: sPostgres.id
    }
  });

  // 8. Subscriptions
  const sub1 = await prisma.statusSubscription.create({
    data: {
      organizationId: acmeOrg.id,
      emailNormalized: 'subscriber1@customer.com',
      tokenHash: 'hash-token-1',
      state: SubscriptionState.ACTIVE,
      verifiedAt: new Date('2025-01-01T00:00:00Z')
    }
  });

  await prisma.statusSubscription.create({
    data: {
      organizationId: acmeOrg.id,
      emailNormalized: 'pending.verify@customer.com',
      tokenHash: 'hash-token-2',
      state: SubscriptionState.PENDING_VERIFICATION
    }
  });

  await prisma.statusSubscription.create({
    data: {
      organizationId: acmeOrg.id,
      emailNormalized: 'unsubscribed.user@customer.com',
      tokenHash: 'hash-token-3',
      state: SubscriptionState.UNSUBSCRIBED,
      unsubscribedAt: new Date('2025-02-01T00:00:00Z')
    }
  });

  // Deduplicated delivery record
  await prisma.subscriptionDelivery.create({
    data: {
      subscriptionId: sub1.id,
      publicUpdateId: pubUpdate.id,
      providerMessageId: 'msg-mailpit-1001',
      state: 'SENT'
    }
  });

  console.log('✅ Seed completed successfully! Acme Cloud (21 incidents, 8 services), Globex (8 services), maintenance, and subscribers.');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

