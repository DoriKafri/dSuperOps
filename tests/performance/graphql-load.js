import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "30s", target: 20 },
    { duration: "1m30s", target: 100 },
    { duration: "20s", target: 0 }
  ],
  thresholds: {
    http_req_duration: ["p(95)<500", "p(99)<1000"],
    http_req_failed: ["rate<0.1"]
  }
};

const BASE_URL = __ENV.BASE_URL || "http://localhost:4001";

export default function () {
  // Query: Get tickets
  const ticketsQuery = `
    query {
      tickets(skip: 0, take: 20) {
        data {
          id
          ticketNumber
          title
          status
          priority
          createdAt
          client {
            name
          }
          assignedTo {
            firstName
            lastName
          }
        }
        total
      }
    }
  `;

  let res = http.post(`${BASE_URL}/graphql`, JSON.stringify({ query: ticketsQuery }), {
    headers: { "Content-Type": "application/json" }
  });

  check(res, {
    "tickets query status is 200": (r) => r.status === 200,
    "tickets response time < 500ms": (r) => r.timings.duration < 500,
    "tickets has data": (r) => JSON.parse(r.body).data.tickets.data.length > 0
  });

  sleep(1);

  // Query: Get assets
  const assetsQuery = `
    query {
      assets(skip: 0, take: 20) {
        data {
          id
          name
          type
          status
          ipAddress
          lastSeen
          client {
            name
          }
          telemetry {
            cpuUsage
            memoryUsage
            diskUsage
          }
        }
        total
      }
    }
  `;

  res = http.post(`${BASE_URL}/graphql`, JSON.stringify({ query: assetsQuery }), {
    headers: { "Content-Type": "application/json" }
  });

  check(res, {
    "assets query status is 200": (r) => r.status === 200,
    "assets response time < 500ms": (r) => r.timings.duration < 500,
    "assets has data": (r) => JSON.parse(r.body).data.assets.data.length > 0
  });

  sleep(1);

  // Query: Get alerts
  const alertsQuery = `
    query {
      alerts(skip: 0, take: 20) {
        data {
          id
          title
          severity
          status
          createdAt
          asset {
            name
          }
          client {
            name
          }
        }
        total
      }
    }
  `;

  res = http.post(`${BASE_URL}/graphql`, JSON.stringify({ query: alertsQuery }), {
    headers: { "Content-Type": "application/json" }
  });

  check(res, {
    "alerts query status is 200": (r) => r.status === 200,
    "alerts response time < 500ms": (r) => r.timings.duration < 500,
    "alerts has data": (r) => JSON.parse(r.body).data.alerts.data.length > 0
  });

  sleep(1);

  // Mutation: Create ticket
  const createTicketMutation = `
    mutation {
      createTicket(
        clientId: "client-1"
        title: "Performance test ticket"
        description: "Test ticket for load testing"
        priority: HIGH
      ) {
        id
        ticketNumber
      }
    }
  `;

  res = http.post(`${BASE_URL}/graphql`, JSON.stringify({ query: createTicketMutation }), {
    headers: { "Content-Type": "application/json" }
  });

  check(res, {
    "create ticket status is 200": (r) => r.status === 200,
    "create ticket response time < 1000ms": (r) => r.timings.duration < 1000
  });

  sleep(1);
}
