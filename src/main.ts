import "./style.css";
import { fetchAvailability, fetchEventTypes, createBooking } from "./api";
import type { EventType, TimeSlot } from "./types";

const el = {
  eventTypes: document.getElementById("event-types") as HTMLDivElement,
  availabilitySection: document.getElementById(
    "availability-section",
  ) as HTMLElement,
  availabilityMeta: document.getElementById(
    "availability-meta",
  ) as HTMLParagraphElement,
  timeSlots: document.getElementById("time-slots") as HTMLDivElement,
  bookingSection: document.getElementById("booking-section") as HTMLElement,
  form: document.getElementById("booking-form") as HTMLFormElement,
  name: document.getElementById("name") as HTMLInputElement,
  email: document.getElementById("email") as HTMLInputElement,
  startAt: document.getElementById("startAt") as HTMLInputElement,
  timezone: document.getElementById("timezone") as HTMLInputElement,
  formError: document.getElementById("form-error") as HTMLParagraphElement,
  bookingResult: document.getElementById("booking-result") as HTMLDivElement,
  ownerCta: document.getElementById("owner-cta") as HTMLButtonElement | null,
  ctaBook: document.getElementById("cta-book") as HTMLAnchorElement | null,
  toast: document.getElementById("toast") as HTMLDivElement | null,
  eventTypesSection: document.getElementById(
    "event-types-section",
  ) as HTMLElement | null,
};

let selectedEventType: EventType | null = null;
let selectedSlot: TimeSlot | null = null;

function formatSlot(slot: TimeSlot): string {
  const start = new Date(slot.startAt);
  const end = new Date(slot.endAt);
  const date = start.toLocaleDateString("ru-RU", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
  const time = `${start.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })} — ${end.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
  return `${date}, ${time}`;
}

function renderEventTypes(types: EventType[]): void {
  el.eventTypes.innerHTML = "";
  for (const et of types) {
    const card = document.createElement("article");
    card.className = "card event-card";
    card.dataset.slug = et.slug;
    card.innerHTML = `
      <h3>${et.title}</h3>
      <p>${et.description ?? ""}</p>
      <div class="meta">
        <span class="tag">${et.durationMinutes} мин</span>
        <span class="tag ${et.status === "inactive" ? "inactive" : ""}">${et.status}</span>
        <span class="tag">${et.slug}</span>
      </div>
    `;
    card.addEventListener("click", () => selectEventType(et, card));
    el.eventTypes.appendChild(card);
  }
}

async function selectEventType(
  et: EventType,
  card: HTMLElement,
): Promise<void> {
  selectedEventType = et;
  selectedSlot = null;

  for (const c of el.eventTypes.querySelectorAll(".event-card")) {
    c.classList.remove("selected");
  }
  card.classList.add("selected");

  el.availabilitySection.classList.remove("hidden");
  el.bookingSection.classList.add("hidden");
  el.bookingResult.classList.add("hidden");
  el.bookingResult.innerHTML = "";
  el.timeSlots.innerHTML = "<p class='muted'>Загрузка слотов...</p>";
  el.availabilityMeta.textContent = `${et.title} · ${et.durationMinutes} мин · таймзона: ${el.timezone.value}`;

  try {
    const slots = await fetchAvailability(
      et.slug,
      new Date().toISOString(),
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      el.timezone.value,
    );
    renderSlots(slots);
  } catch (e) {
    el.timeSlots.innerHTML = `<p class="error">${(e as Error).message}</p>`;
  }
}

function renderSlots(slots: TimeSlot[]): void {
  el.timeSlots.innerHTML = "";
  if (slots.length === 0) {
    el.timeSlots.innerHTML =
      "<p class='muted'>Нет доступных слотов на ближайшую неделю</p>";
    return;
  }
  for (const slot of slots) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slot";
    btn.textContent = formatSlot(slot);
    btn.addEventListener("click", () => selectSlot(slot, btn));
    el.timeSlots.appendChild(btn);
  }
}

function selectSlot(slot: TimeSlot, btn: HTMLElement): void {
  selectedSlot = slot;
  for (const b of el.timeSlots.querySelectorAll(".slot")) {
    b.classList.remove("selected");
  }
  btn.classList.add("selected");
  el.startAt.value = new Date(slot.startAt).toLocaleString("ru-RU");
  el.startAt.dataset.iso = slot.startAt;
  el.bookingSection.classList.remove("hidden");
  el.bookingSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

el.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  el.formError.classList.add("hidden");
  el.formError.textContent = "";

  if (!selectedEventType || !selectedSlot) {
    el.formError.textContent = "Выберите тип встречи и слот";
    el.formError.classList.remove("hidden");
    return;
  }

  const name = el.name.value.trim();
  const email = el.email.value.trim();
  if (!name || !email) {
    el.formError.textContent = "Заполните имя и email";
    el.formError.classList.remove("hidden");
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    el.formError.textContent = "Некорректный email";
    el.formError.classList.remove("hidden");
    return;
  }

  const btn = el.form.querySelector<HTMLButtonElement>("button[type=submit]");
  if (btn) btn.disabled = true;

  try {
    const booking = await createBooking({
      eventTypeSlug: selectedEventType.slug,
      attendee: { name, email },
      startAt: selectedSlot.startAt,
      timezone: el.timezone.value,
    });

    el.bookingResult.classList.remove("hidden");
    el.bookingResult.innerHTML = `
      <h3 class="success">✓ Бронирование подтверждено</h3>
      <p><strong>ID:</strong> ${booking.id}</p>
      <p><strong>Встреча:</strong> ${selectedEventType.title}</p>
      <p><strong>Когда:</strong> ${formatSlot({ startAt: booking.startAt, endAt: booking.endAt })}</p>
      <p><strong>Таймзона:</strong> ${booking.timezone}</p>
      <p><strong>Участник:</strong> ${booking.attendee.name} (${booking.attendee.email})</p>
      <p class="muted">Статус: ${booking.status}</p>
      <pre style="background:#f3f4f6;padding:8px;border-radius:8px;overflow:auto;font-size:12px;">${JSON.stringify(booking, null, 2)}</pre>
    `;
    el.bookingResult.scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    el.formError.textContent = (err as Error).message;
    el.formError.classList.remove("hidden");
  } finally {
    if (btn) btn.disabled = false;
  }
});

function showToast(message?: string): void {
  if (!el.toast) return;
  if (message) el.toast.textContent = message;
  el.toast.classList.remove("hidden");
  window.setTimeout(() => el.toast?.classList.add("hidden"), 3000);
}

function initHeroActions(): void {
  el.ctaBook?.addEventListener("click", (e) => {
    e.preventDefault();
    el.eventTypesSection?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });

  el.ownerCta?.addEventListener("click", () => {
    showToast("Раздел владельца в разработке — пока выберите тип встречи ниже");
    el.eventTypesSection?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });
}

async function init(): Promise<void> {
  initHeroActions();
  el.timezone.value = Intl.DateTimeFormat().resolvedOptions().timeZone;

  try {
    const types = await fetchEventTypes();
    renderEventTypes(types);
  } catch (e) {
    el.eventTypes.innerHTML = `<p class="error">Ошибка загрузки: ${(e as Error).message}</p>`;
  }
}

init();
