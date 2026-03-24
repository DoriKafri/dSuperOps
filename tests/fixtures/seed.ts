import { PrismaClient } from "@prisma/client";
import { UserRole, ClientStatus, TicketStatus, TicketPriority, AssetStatus, AlertSeverity } from "@dsuperops/shared";
import { v4 as uuidv4 } from "uuid";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clear existing data (optional)
  // await prisma.ticket.deleteMany({});
  // await prisma.asset.deleteMany({});
  // await prisma.client.deleteMany({});
  // await prisma.user.deleteMany({});

  // Create users
  console.log("👥 Creating users...");
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@dsuperops.com" },
    update: {},
    create: {
      id: uuidv4(),
      email: "admin@dsuperops.com",
      firstName: "Admin",
      lastName: "User",
      role: UserRole.ADMIN,
      department: "Administration",
      phone: "+1-555-0100",
      isActive: true
    }
  });

  const managerUser = await prisma.user.upsert({
    where: { email: "manager@dsuperops.com" },
    update: {},
    create: {
      id: uuidv4(),
      email: "manager@dsuperops.com",
      firstName: "Jane",
      lastName: "Manager",
      role: UserRole.MANAGER,
      department: "Operations",
      phone: "+1-555-0101",
      isActive: true
    }
  });

  const technicianUser = await prisma.user.upsert({
    where: { email: "technician@dsuperops.com" },
    update: {},
    create: {
      id: uuidv4(),
      email: "technician@dsuperops.com",
      firstName: "John",
      lastName: "Technician",
      role: UserRole.TECHNICIAN,
      department: "IT Services",
      phone: "+1-555-0102",
      isActive: true
    }
  });

  // Create clients
  console.log("🏢 Creating clients...");
  const client1 = await prisma.client.upsert({
    where: { email: "contact@acmecorp.com" },
    update: {},
    create: {
      id: uuidv4(),
      name: "ACME Corporation",
      industry: "Technology",
      phone: "+1-555-1000",
      email: "contact@acmecorp.com",
      billingEmail: "billing@acmecorp.com",
      timezone: "America/New_York",
      status: ClientStatus.ACTIVE
    }
  });

  const client2 = await prisma.client.upsert({
    where: { email: "info@globaltech.com" },
    update: {},
    create: {
      id: uuidv4(),
      name: "Global Tech Inc",
      industry: "Finance",
      phone: "+1-555-2000",
      email: "info@globaltech.com",
      billingEmail: "billing@globaltech.com",
      timezone: "America/Chicago",
      status: ClientStatus.ACTIVE
    }
  });

  // Create client contacts
  console.log("📞 Creating client contacts...");
  await prisma.clientContact.createMany({
    data: [
      {
        id: uuidv4(),
        clientId: client1.id,
        name: "Robert Smith",
        title: "IT Director",
        email: "robert@acmecorp.com",
        phone: "+1-555-1001",
        isPrimary: true
      },
      {
        id: uuidv4(),
        clientId: client2.id,
        name: "Sarah Johnson",
        title: "Operations Manager",
        email: "sarah@globaltech.com",
        phone: "+1-555-2001",
        isPrimary: true
      }
    ]
  });

  // Create contracts
  console.log("📋 Creating contracts...");
  const contract1 = await prisma.contract.create({
    data: {
      id: uuidv4(),
      clientId: client1.id,
      name: "Managed Services Agreement",
      description: "Full IT infrastructure management",
      type: "MANAGED_SERVICES",
      status: "ACTIVE",
      startDate: new Date("2024-01-01"),
      endDate: new Date("2025-01-01"),
      value: 50000,
      billingCycle: "MONTHLY",
      supportLevel: "PREMIUM"
    }
  });

  // Create SLA
  console.log("⏱️ Creating SLAs...");
  await prisma.sla.create({
    data: {
      id: uuidv4(),
      contractId: contract1.id,
      responseTimeMinutes: 240,
      resolutionTimeMinutes: 1440,
      businessHoursOnly: true,
      escalationPolicy: {
        level1: {
          afterMinutes: 120,
          notifyUsers: [managerUser.id]
        }
      }
    }
  });

  // Create assets
  console.log("💾 Creating assets...");
  const asset1 = await prisma.asset.create({
    data: {
      id: uuidv4(),
      clientId: client1.id,
      name: "PROD-SERVER-01",
      type: "SERVER",
      serial: "SN123456",
      model: "Dell PowerEdge R750",
      macAddress: "00:11:22:33:44:55",
      ipAddress: "192.168.1.100",
      status: AssetStatus.ONLINE,
      lastSeen: new Date(),
      os: "Windows",
      osVersion: "Server 2022",
      cpu: "Intel Xeon",
      memory: 128,
      disk: 1000
    }
  });

  const asset2 = await prisma.asset.create({
    data: {
      id: uuidv4(),
      clientId: client2.id,
      name: "WORKSTATION-01",
      type: "WORKSTATION",
      serial: "SN789012",
      model: "HP EliteDesk 800",
      macAddress: "AA:BB:CC:DD:EE:FF",
      ipAddress: "192.168.1.200",
      status: AssetStatus.ONLINE,
      lastSeen: new Date(),
      os: "Windows",
      osVersion: "Windows 11",
      cpu: "Intel i7",
      memory: 32,
      disk: 512
    }
  });

  // Create telemetry
  console.log("📊 Creating telemetry data...");
  await prisma.telemetry.createMany({
    data: [
      {
        id: uuidv4(),
        assetId: asset1.id,
        cpuUsage: 45.2,
        memoryUsage: 62.1,
        diskUsage: 78.5,
        temperature: 65,
        diskReadMBps: 250,
        diskWriteMBps: 150,
        networkInMbps: 120,
        networkOutMbps: 80,
        processCount: 150,
        timestamp: new Date()
      },
      {
        id: uuidv4(),
        assetId: asset2.id,
        cpuUsage: 25.3,
        memoryUsage: 45.2,
        diskUsage: 55.1,
        temperature: 55,
        timestamp: new Date()
      }
    ]
  });

  // Create tickets
  console.log("🎫 Creating tickets...");
  const ticket1 = await prisma.ticket.create({
    data: {
      id: uuidv4(),
      ticketNumber: `TKT-${Date.now()}-001`,
      clientId: client1.id,
      title: "VPN Connection Issues",
      description: "Users unable to connect to corporate VPN",
      status: TicketStatus.OPEN,
      priority: TicketPriority.HIGH,
      assignedToId: technicianUser.id,
      createdById: managerUser.id,
      slaDueDate: new Date(Date.now() + 8 * 60 * 60 * 1000),
      slaBreached: false,
      tags: ["vpn", "network", "urgent"]
    }
  });

  const ticket2 = await prisma.ticket.create({
    data: {
      id: uuidv4(),
      ticketNumber: `TKT-${Date.now()}-002`,
      clientId: client2.id,
      title: "Printer Not Responding",
      description: "Network printer is offline",
      status: TicketStatus.NEW,
      priority: TicketPriority.MEDIUM,
      createdById: managerUser.id,
      slaDueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
      slaBreached: false,
      tags: ["hardware", "printer"]
    }
  });

  // Create activities
  console.log("📝 Creating activities...");
  await prisma.activity.createMany({
    data: [
      {
        id: uuidv4(),
        ticketId: ticket1.id,
        userId: managerUser.id,
        type: "CREATED",
        title: "Ticket created",
        description: "VPN issue ticket created by manager"
      },
      {
        id: uuidv4(),
        ticketId: ticket1.id,
        userId: managerUser.id,
        type: "ASSIGNED",
        title: "Assigned to technician",
        description: `Assigned to ${technicianUser.firstName} ${technicianUser.lastName}`
      }
    ]
  });

  // Create alerts
  console.log("⚠️ Creating alerts...");
  await prisma.alert.createMany({
    data: [
      {
        id: uuidv4(),
        assetId: asset1.id,
        clientId: client1.id,
        title: "High CPU Usage",
        description: "CPU usage exceeded 80%",
        severity: AlertSeverity.WARNING,
        status: "ACTIVE",
        threshold: 80,
        currentValue: 85.2,
        autoCreatedTicket: false
      },
      {
        id: uuidv4(),
        assetId: asset2.id,
        clientId: client2.id,
        title: "Low Disk Space",
        description: "Disk usage is at 92%",
        severity: AlertSeverity.CRITICAL,
        status: "ACTIVE",
        threshold: 85,
        currentValue: 92.5,
        autoCreatedTicket: false
      }
    ]
  });

  // Create agents
  console.log("🤖 Creating agents...");
  await prisma.agent.createMany({
    data: [
      {
        id: uuidv4(),
        assetId: asset1.id,
        clientId: client1.id,
        version: "1.0.0",
        status: "ONLINE",
        lastHeartbeat: new Date(),
        registeredAt: new Date()
      },
      {
        id: uuidv4(),
        assetId: asset2.id,
        clientId: client2.id,
        version: "1.0.0",
        status: "ONLINE",
        lastHeartbeat: new Date(),
        registeredAt: new Date()
      }
    ]
  });

  // Create runbooks
  console.log("📚 Creating runbooks...");
  await prisma.runbook.create({
    data: {
      id: uuidv4(),
      name: "Restart Service",
      description: "Automated runbook to restart a service",
      status: "PUBLISHED",
      tags: ["restart", "service"],
      createdBy: adminUser.id,
      steps: {
        createMany: {
          data: [
            {
              id: uuidv4(),
              order: 1,
              type: "ACTION",
              title: "Stop Service",
              action: "systemctl stop service"
            },
            {
              id: uuidv4(),
              order: 2,
              type: "ACTION",
              title: "Start Service",
              action: "systemctl start service"
            }
          ]
        }
      }
    }
  });

  console.log("✅ Seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
