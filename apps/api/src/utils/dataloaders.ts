import DataLoader from 'dataloader';
import { PrismaClient } from '@prisma/client';

export function createDataLoaders(
  prisma: PrismaClient,
  tenantId: string | null
) {
  // User batch loader
  const userLoader = new DataLoader(async (userIds: readonly string[]) => {
    const users = await prisma.user.findMany({
      where: {
        id: { in: userIds as string[] },
        ...(tenantId && { tenantId }),
      },
    });

    const userMap = new Map(users.map((user) => [user.id, user]));
    return userIds.map((id) => userMap.get(id as string) || null);
  });

  // Client batch loader
  const clientLoader = new DataLoader(async (clientIds: readonly string[]) => {
    const clients = await prisma.client.findMany({
      where: {
        id: { in: clientIds as string[] },
        ...(tenantId && { tenantId }),
      },
    });

    const clientMap = new Map(clients.map((client) => [client.id, client]));
    return clientIds.map((id) => clientMap.get(id as string) || null);
  });

  // Asset batch loader
  const assetLoader = new DataLoader(async (assetIds: readonly string[]) => {
    const assets = await prisma.asset.findMany({
      where: {
        id: { in: assetIds as string[] },
        ...(tenantId && { tenantId }),
      },
    });

    const assetMap = new Map(assets.map((asset) => [asset.id, asset]));
    return assetIds.map((id) => assetMap.get(id as string) || null);
  });

  // Ticket batch loader
  const ticketLoader = new DataLoader(async (ticketIds: readonly string[]) => {
    const tickets = await prisma.ticket.findMany({
      where: {
        id: { in: ticketIds as string[] },
        ...(tenantId && { tenantId }),
      },
    });

    const ticketMap = new Map(tickets.map((ticket) => [ticket.id, ticket]));
    return ticketIds.map((id) => ticketMap.get(id as string) || null);
  });

  // Contact batch loader
  const contactLoader = new DataLoader(
    async (contactIds: readonly string[]) => {
      const contacts = await prisma.contact.findMany({
        where: {
          id: { in: contactIds as string[] },
        },
      });

      const contactMap = new Map(
        contacts.map((contact) => [contact.id, contact])
      );
      return contactIds.map((id) => contactMap.get(id as string) || null);
    }
  );

  // Attachment batch loader
  const attachmentLoader = new DataLoader(
    async (attachmentIds: readonly string[]) => {
      const attachments = await prisma.attachment.findMany({
        where: {
          id: { in: attachmentIds as string[] },
        },
      });

      const attachmentMap = new Map(
        attachments.map((attachment) => [attachment.id, attachment])
      );
      return attachmentIds.map((id) => attachmentMap.get(id as string) || null);
    }
  );

  // Alert batch loader
  const alertLoader = new DataLoader(async (alertIds: readonly string[]) => {
    const alerts = await prisma.alert.findMany({
      where: {
        id: { in: alertIds as string[] },
        ...(tenantId && { tenantId }),
      },
    });

    const alertMap = new Map(alerts.map((alert) => [alert.id, alert]));
    return alertIds.map((id) => alertMap.get(id as string) || null);
  });

  // Counts by parent ID batch loaders
  const ticketNotesByTicketIdLoader = new DataLoader(
    async (ticketIds: readonly string[]) => {
      const notes = await prisma.ticketNote.findMany({
        where: {
          ticketId: { in: ticketIds as string[] },
        },
      });

      const notesMap = new Map<string, typeof notes>();
      ticketIds.forEach((id) => notesMap.set(id as string, []));
      notes.forEach((note) => {
        const existing = notesMap.get(note.ticketId) || [];
        notesMap.set(note.ticketId, [...existing, note]);
      });

      return ticketIds.map((id) => notesMap.get(id as string) || []);
    }
  );

  const timeEntriesByTicketIdLoader = new DataLoader(
    async (ticketIds: readonly string[]) => {
      const entries = await prisma.timeEntry.findMany({
        where: {
          ticketId: { in: ticketIds as string[] },
        },
      });

      const entriesMap = new Map<string, typeof entries>();
      ticketIds.forEach((id) => entriesMap.set(id as string, []));
      entries.forEach((entry) => {
        const existing = entriesMap.get(entry.ticketId) || [];
        entriesMap.set(entry.ticketId, [...existing, entry]);
      });

      return ticketIds.map((id) => entriesMap.get(id as string) || []);
    }
  );

  const assetsByClientIdLoader = new DataLoader(
    async (clientIds: readonly string[]) => {
      const assets = await prisma.asset.findMany({
        where: {
          clientId: { in: clientIds as string[] },
          ...(tenantId && { tenantId }),
        },
      });

      const assetsMap = new Map<string, typeof assets>();
      clientIds.forEach((id) => assetsMap.set(id as string, []));
      assets.forEach((asset) => {
        const existing = assetsMap.get(asset.clientId) || [];
        assetsMap.set(asset.clientId, [...existing, asset]);
      });

      return clientIds.map((id) => assetsMap.get(id as string) || []);
    }
  );

  const contactsByClientIdLoader = new DataLoader(
    async (clientIds: readonly string[]) => {
      const contacts = await prisma.contact.findMany({
        where: {
          clientId: { in: clientIds as string[] },
        },
      });

      const contactsMap = new Map<string, typeof contacts>();
      clientIds.forEach((id) => contactsMap.set(id as string, []));
      contacts.forEach((contact) => {
        const existing = contactsMap.get(contact.clientId) || [];
        contactsMap.set(contact.clientId, [...existing, contact]);
      });

      return clientIds.map((id) => contactsMap.get(id as string) || []);
    }
  );

  return {
    userLoader,
    clientLoader,
    assetLoader,
    ticketLoader,
    contactLoader,
    attachmentLoader,
    alertLoader,
    ticketNotesByTicketIdLoader,
    timeEntriesByTicketIdLoader,
    assetsByClientIdLoader,
    contactsByClientIdLoader,
  };
}
