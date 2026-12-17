// @vitest-environment node
import type { Server } from "node:http";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "./app.js";
import { bookings } from "./store.js";

let server: Server;
let base: string;

beforeAll(async () => {
  server = createApp().listen(0);
  await new Promise<void>((r) => server.once("listening", r));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("no port");
  base = `http://127.0.0.1:${addr.port}/api`;
});

afterAll(async () => {
  await new Promise<void>((r) => server.close(() => r()));
});

beforeEach(() => {
  bookings.splice(0, bookings.length);
});

async function req(
  method: string,
  path: string,
  body?: unknown,
  owner = false,
) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(owner ? { Authorization: "Bearer mock-owner" } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

function payload(
  slug: string,
  startAt: string,
  name: string,
  email: string,
  timezone = "Europe/Moscow",
) {
  return { eventTypeSlug: slug, attendee: { name, email }, startAt, timezone };
}

describe("п.1.4 конфликт: защита на стороне сервера", () => {
  it("каталог через API, гость 1 → 201, гость 2 пересечение → 409, второй записи нет, владелец видит 1", async () => {
    const catalog = await req("GET", "/public/event-types");
    expect(catalog.status).toBe(200);
    expect(
      catalog.body.some((e: { slug: string }) => e.slug === "30min-call"),
    ).toBe(true);

    const now = new Date().toISOString();
    const to = new Date(Date.now() + 15 * 864e5).toISOString();
    const av = await req(
      "GET",
      `/public/event-types/30min-call/availability?from=${now}&to=${to}&timezone=Europe/Moscow`,
    );
    expect(av.status).toBe(200);
    const slot = av.body[0];
    expect(slot).toBeTruthy();

    const first = await req(
      "POST",
      "/public/bookings",
      payload("30min-call", slot.startAt, "Ivan", "ivan@example.com"),
    );
    expect(first.status).toBe(201);
    expect(first.body.status).toBe("confirmed");

    // тот же старт
    const secondSame = await req(
      "POST",
      "/public/bookings",
      payload("30min-call", slot.startAt, "Petr", "petr@example.com"),
    );
    expect(secondSame.status).toBe(409);
    expect(secondSame.body.code).toBe("Conflict");

    // частичное пересечение: +15 мин внутри 30-мин брони
    const overlapStart = new Date(
      new Date(slot.startAt).getTime() + 15 * 60_000,
    ).toISOString();
    const secondOverlap = await req(
      "POST",
      "/public/bookings",
      payload("30min-call", overlapStart, "Petr", "petr@example.com"),
    );
    expect(secondOverlap.status).toBe(409);

    // пересечение по ownerId через другой тип встречи
    const other = await req(
      "POST",
      "/public/bookings",
      payload("60min-consult", slot.startAt, "Petr", "petr@example.com"),
    );
    expect(other.status).toBe(409);

    const owned = await req("GET", "/owner/bookings", undefined, true);
    expect(owned.status).toBe(200);
    expect(owned.body.total).toBe(1);
    expect(owned.body.items[0].id).toBe(first.body.id);
    expect(owned.body.items[0].attendee.email).toBe("ivan@example.com");
  });

  it("два параллельных запроса на один слот: один 201, один 409, одна запись", async () => {
    const now = new Date().toISOString();
    const to = new Date(Date.now() + 15 * 864e5).toISOString();
    const av = await req(
      "GET",
      `/public/event-types/30min-call/availability?from=${now}&to=${to}&timezone=UTC`,
    );
    const slot = av.body[0];
    const [a, b] = await Promise.all([
      req(
        "POST",
        "/public/bookings",
        payload("30min-call", slot.startAt, "A", "a@example.com"),
      ),
      req(
        "POST",
        "/public/bookings",
        payload("30min-call", slot.startAt, "B", "b@example.com"),
      ),
    ]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
    const owned = await req("GET", "/owner/bookings", undefined, true);
    expect(owned.body.total).toBe(1);
  });

  it("невалидная таймзона / слот вне сетки → 400, запись не создаётся", async () => {
    const badTz = await req(
      "POST",
      "/public/bookings",
      payload(
        "30min-call",
        "2026-12-21T09:00:00.000Z",
        "A",
        "a@example.com",
        "Invalid/Zone",
      ),
    );
    expect(badTz.status).toBe(400);
    const offGrid = await req(
      "POST",
      "/public/bookings",
      payload("30min-call", "2026-12-21T09:07:00.000Z", "A", "a@example.com"),
    );
    expect(offGrid.status).toBe(400);
    const owned = await req("GET", "/owner/bookings", undefined, true);
    expect(owned.body.total).toBe(0);
  });
});
