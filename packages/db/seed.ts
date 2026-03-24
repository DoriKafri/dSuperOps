import { PrismaClient } from "@prisma/client";
import { hash } from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting database seed...");

  // Create demo tenant
  const tenant = await prisma.tenant.create({
    data: {
      name: "Demo Tenant",
      subdomain: "demo",
      slug: "demo",
    },
  });

  console.log("✓ Created demo tenant");

  // Create admin user
  const adminPasswordHash = await hash("Admin123!", 10);
  const adminUser = await prisma.user.create({
    data: {
      email: "admin@demo.dsuperops.local",
      name: "Admin User",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      tenantId: tenant.id,
      emailVerified: true,
    },
  });

  console.log("✓ Created admin user");

  // Create technician user
  const techPasswordHash = await hash("Tech123!", 10);
  const techUser = await prisma.user.create({
    data: {
      email: "tech@demo.dsuperops.local",
      name: "Technician User",
      passwordHash: techPasswordHash,
      role: "TECHNICIAN",
      tenantId: tenant.id,
      emailVerified: true,
    },
  });

  console.log("✓ Created technician user");

  // Create sample clients
  const clients = [];
  for (let i = 1; i <= 5; i++) {
    const client = await prisma.client.create({
      data: {
        name: `Client ${i}`,
        email: `contact@client${i}.com`,
        phone: `555-000${i}`,
        tenantId: tenant.id,
      },
    });

    // Create contact for client
    await prisma.contact.create({
      data: {
        name: `Contact ${i}`,
        email: `primary@client${i}.com`,
        phone: `555-100${i}`,
        title: "Manager",
        clientId: client.id,
      },
    });

    // Create site for client
    await prisma.site.create({
      data: {
        name: `${client.name} - Main Office`,
        address: `${100 + i} Business Street`,
        city: "New York",
        state: "NY",
        zipCode: `1000${i}`,
        country: "USA",
        clientId: client.id,
      },
    });

    clients.push(client);
  }

  console.log("✓ Created 5 sample clients with contacts and sites");

  // Create contracts
  const contracts = [];

  // Flat-rate contract
  const flatRate = await prisma.contract.create({
    data: {
      name: "Flat Rate Support",
      type: "FLAT_RATE",
      value: 5000,
      currency: "USD",
      startDate: new Date("2024-01-01"),
      endDate: new Date("2025-01-01"),
      clientId: clients[0].id,
      tenantId: tenant.id,
    },
  });
  contracts.push(flatRate);

  // Per-device contract
  const perDevice = await prisma.contract.create({
    data: {
      name: "Per Device Support",
      type: "PER_DEVICE",
      value: 50,
      currency: "USD",
      startDate: new Date("2024-01-01"),
      endDate: new Date("2025-01-01"),
      clientId: clients[1].id,
      tenantId: tenant.id,
    },
  });
  contracts.push(perDevice);

  // Time & Materials contract
  const timeAndMaterials = await prisma.contract.create({
    data: {
      name: "Time & Materials",
      type: "TIME_AND_MATERIALS",
      value: 150,
      currency: "USD",
      startDate: new Date("2024-01-01"),
      endDate: new Date("2025-01-01"),
      clientId: clients[2].id,
      tenantId: tenant.id,
    },
  });
  contracts.push(timeAndMaterials);

  console.log("✓ Created 3 sample contracts");

  // Create SLA policies
  const slas = [];

  const goldSLA = await prisma.slaPolicy.create({
    data: {
      name: "Gold SLA",
      description: "Premium support with fastest response times",
      responseTime: 1, // 1 hour
      resolutionTime: 4, // 4 hours
      availability: 99.9,
      tenantId: tenant.id,
    },
  });
  slas.push(goldSLA);

  const silverSLA = await prisma.slaPolicy.create({
    data: {
      name: "Silver SLA",
      description: "Standard support with normal response times",
      responseTime: 4, // 4 hours
      resolutionTime: 24, // 24 hours
      availability: 99.0,
      tenantId: tenant.id,
    },
  });
  slas.push(silverSLA);

  console.log("✓ Created 2 SLA policies");

  // Create categories
  const categoryNames = [
    "Hardware",
    "Software",
    "Network",
    "Security",
    "Infrastructure",
  ];
  const categories = [];

  for (const name of categoryNames) {
    const category = await prisma.category.create({
      data: {
        name,
        description: `${name} support and issues`,
        tenantId: tenant.id,
      },
    });
    categories.push(category);
  }

  console.log("✓ Created 5 categories");

  // Create sample tickets
  const statuses = ["OPEN", "IN_PROGRESS", "ON_HOLD", "RESOLVED", "CLOSED"];
  const priorities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

  for (let i = 1; i <= 50; i++) {
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const priority = priorities[Math.floor(Math.random() * priorities.length)];
    const clientIndex = Math.floor(Math.random() * clients.length);
    const categoryIndex = Math.floor(Math.random() * categories.length);

    await prisma.ticket.create({
      data: {
        title: `Ticket #${String(i).padStart(4, "0")}: Sample Issue`,
        description: `This is a sample ticket for testing purposes. Ticket number ${i}.`,
        status,
        priority,
        clientId: clients[clientIndex].id,
        assignedToId: i % 2 === 0 ? adminUser.id : techUser.id,
        categoryId: categories[categoryIndex].id,
        createdById: adminUser.id,
        tenantId: tenant.id,
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  console.log("✓ Created 50 sample tickets");

  // Create sample assets
  for (let i = 1; i <= 10; i++) {
    const clientIndex = Math.floor(Math.random() * clients.length);

    await prisma.asset.create({
      data: {
        name: `Asset ${i}`,
        type: ["Server", "Workstation", "Network", "Printer"][
          Math.floor(Math.random() * 4)
        ],
        serialNumber: `SN-${String(i).padStart(6, "0")}`,
        location: `Building A, Room ${Math.floor(Math.random() * 10)}`,
        clientId: clients[clientIndex].id,
        tenantId: tenant.id,
      },
    });
  }

  console.log("✓ Created 10 sample assets");

  // Create sample alerts
  const alertTypes = ["ERROR", "WARNING", "INFO"];

  for (let i = 1; i <= 5; i++) {
    const clientIndex = Math.floor(Math.random() * clients.length);
    const type = alertTypes[Math.floor(Math.random() * alertTypes.length)];

    await prisma.alert.create({
      data: {
        title: `Alert ${i}`,
        message: `Sample alert message for testing`,
        type,
        severity: ["LOW", "MEDIUM", "HIGH"][Math.floor(Math.random() * 3)],
        clientId: clients[clientIndex].id,
        tenantId: tenant.id,
        resolved: Math.random() > 0.5,
      },
    });
  }

  console.log("✓ Created 5 sample alerts");

  // Create script library items
  const scripts = [];

  const powerShellScript = await prisma.script.create({
    data: {
      name: "System Health Check",
      description: "PowerShell script to check system health",
      language: "powershell",
      content: `
$systemInfo = Get-ComputerInfo
$diskSpace = Get-Volume
$processes = Get-Process | Sort-Object CPU -Descending | Select-Object -First 10

Write-Host "System Health Report"
Write-Host "====================="
Write-Host "Computer: $($systemInfo.CsComputerName)"
Write-Host "OS: $($systemInfo.WindowsProductName)"
Write-Host "CPU Usage: $(Get-Counter '\\Processor(_Total)\\% Processor Time' | Select -ExpandProperty CounterSamples | Select -ExpandProperty CookedValue)%"
      `.trim(),
      tenantId: tenant.id,
      createdById: adminUser.id,
    },
  });
  scripts.push(powerShellScript);

  const pythonScript = await prisma.script.create({
    data: {
      name: "Backup Manager",
      description: "Python script to manage automated backups",
      language: "python",
      content: `
import os
import shutil
import datetime

def backup_directory(source, destination):
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_name = f"backup_{timestamp}"
    backup_path = os.path.join(destination, backup_name)

    try:
        shutil.copytree(source, backup_path)
        print(f"Backup created: {backup_path}")
        return True
    except Exception as e:
        print(f"Backup failed: {str(e)}")
        return False

# Usage
backup_directory("/data", "/backups")
      `.trim(),
      tenantId: tenant.id,
      createdById: adminUser.id,
    },
  });
  scripts.push(pythonScript);

  const bashScript = await prisma.script.create({
    data: {
      name: "Log Rotation",
      description: "Bash script for log rotation and cleanup",
      language: "bash",
      content: `
#!/bin/bash

LOG_DIR="/var/log"
DAYS_TO_KEEP=30

echo "Starting log rotation..."

# Find and compress logs older than 7 days
find $LOG_DIR -name "*.log" -mtime +7 -exec gzip {} \\;

# Delete logs older than DAYS_TO_KEEP
find $LOG_DIR -name "*.log.gz" -mtime +$DAYS_TO_KEEP -delete

echo "Log rotation completed"
      `.trim(),
      tenantId: tenant.id,
      createdById: adminUser.id,
    },
  });
  scripts.push(bashScript);

  console.log("✓ Created 3 sample scripts");

  // Create runbook
  const runbook = await prisma.runbook.create({
    data: {
      name: "Emergency Response Procedure",
      description:
        "Step-by-step procedure for handling emergency situations",
      content: `
# Emergency Response Procedure

## Initial Assessment (5 minutes)
1. Verify the incident type
2. Identify affected systems
3. Notify all relevant teams
4. Begin incident logging

## Containment (15 minutes)
1. Isolate affected systems
2. Enable backup systems
3. Preserve evidence
4. Communicate status to stakeholders

## Resolution (30-60 minutes)
1. Begin remediation work
2. Test recovery procedures
3. Validate system functionality
4. Document changes

## Post-Incident (Next business day)
1. Conduct incident review
2. Update procedures
3. Implement improvements
4. Archive documentation
      `.trim(),
      tenantId: tenant.id,
      createdById: adminUser.id,
    },
  });

  console.log("✓ Created 1 sample runbook");

  // Create default dashboard with widgets
  const dashboard = await prisma.dashboard.create({
    data: {
      name: "Default Dashboard",
      description: "Default dashboard for all users",
      isDefault: true,
      tenantId: tenant.id,
      createdById: adminUser.id,
    },
  });

  // Add widgets to dashboard
  const widgetTypes = [
    "TICKET_SUMMARY",
    "CLIENT_OVERVIEW",
    "ACTIVE_ALERTS",
    "SLA_STATUS",
    "REVENUE",
  ];

  for (let i = 0; i < widgetTypes.length; i++) {
    await prisma.dashboardWidget.create({
      data: {
        type: widgetTypes[i],
        position: i,
        dashboardId: dashboard.id,
        config: {
          refreshInterval: 60,
          limit: 10,
        },
      },
    });
  }

  console.log("✓ Created 1 default dashboard with 5 widgets");

  console.log("\n✓ Database seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
