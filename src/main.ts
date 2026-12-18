import "./style.css";
import {
  ApiError,
  fetchAvailability,
  fetchEventTypes,
  fetchHealth,
  createBooking,
  isOwner,
  setOwner,
  fetchOwnerEventTypes,
  createOwnerEventType,
  updateOwnerEventType,
  deleteOwnerEventType,
  fetchOwnerBookings,
  cancelOwnerBooking,
} from "./api";
import { slugify } from "./mockData";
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
  slotsMore: document.getElementById("slots-more") as HTMLButtonElement | null,
  bookingSection: document.getElementById("booking-section") as HTMLElement,
  form: document.getElementById("booking-form") as HTMLFormElement,
  name: document.getElementById("name") as HTMLInputElement,
  email: document.getElementById("email") as HTMLInputElement,
  startAt: document.getElementById("startAt") as HTMLInputElement,
  timezone: document.getElementById("timezone") as HTMLSelectElement,
  formError: document.getElementById("form-error") as HTMLParagraphElement,
  bookingResult: document.getElementById("booking-result") as HTMLDivElement,
  ownerCta: document.getElementById("owner-cta") as HTMLButtonElement | null,
  ctaBook: document.getElementById("cta-book") as HTMLAnchorElement | null,
  toast: document.getElementById("toast") as HTMLDivElement | null,
  conflictBanner: document.getElementById(
    "conflict-banner",
  ) as HTMLDivElement | null,
  conflictClose: document.getElementById(
    "conflict-close",
  ) as HTMLButtonElement | null,
  eventTypesSection: document.getElementById(
    "event-types-section",
  ) as HTMLElement | null,
  ownerSection: document.getElementById("owner-section") as HTMLElement | null,
  ownerForm: document.getElementById("owner-form") as HTMLFormElement | null,
  ownerEditId: document.getElementById(
    "owner-edit-id",
  ) as HTMLInputElement | null,
  ownerTitle: document.getElementById("owner-title") as HTMLInputElement | null,
  ownerSlug: document.getElementById("owner-slug") as HTMLInputElement | null,
  ownerDescription: document.getElementById(
    "owner-description",
  ) as HTMLTextAreaElement | null,
  ownerDuration: document.getElementById(
    "owner-duration",
  ) as HTMLInputElement | null,
  ownerSubmit: document.getElementById(
    "owner-submit",
  ) as HTMLButtonElement | null,
  ownerCancel: document.getElementById(
    "owner-cancel",
  ) as HTMLButtonElement | null,
  ownerFormError: document.getElementById(
    "owner-form-error",
  ) as HTMLParagraphElement | null,
  ownerFormSuccess: document.getElementById(
    "owner-form-success",
  ) as HTMLParagraphElement | null,
  ownerList: document.getElementById("owner-list") as HTMLDivElement | null,
  ownerBookingsList: document.getElementById(
    "owner-bookings-list",
  ) as HTMLDivElement | null,
  healthStatus: document.getElementById("health-status") as HTMLElement | null,
};

let selectedEventType: EventType | null = null;
let selectedSlot: TimeSlot | null = null;
let slugManuallyEdited = false;
let allSlots: TimeSlot[] = [];
let shownCount = 24;

function formatSlot(slot: TimeSlot, timeZone?: string): string {
  const tz =
    timeZone ??
    el.timezone.value ??
    Intl.DateTimeFormat().resolvedOptions().timeZone;
  const start = new Date(slot.startAt);
  const end = new Date(slot.endAt);
  const date = start.toLocaleDateString("ru-RU", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone: tz,
  });
  const time = `${start.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: tz })} — ${end.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: tz })}`;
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
    const now = new Date();
    const from = now.toISOString();
    const to = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString();
    const slots = await fetchAvailability(et.slug, from, to, el.timezone.value);
    allSlots = slots;
    shownCount = 24;
    renderSlots();
  } catch (e) {
    el.timeSlots.innerHTML = `<p class="error">${(e as Error).message}</p>`;
  }
}

function renderSlots(): void {
  el.timeSlots.innerHTML = "";
  if (allSlots.length === 0) {
    el.timeSlots.innerHTML =
      "<p class='muted'>Нет доступных слотов на ближайшую неделю</p>";
    el.slotsMore?.classList.add("hidden");
    return;
  }
  const toShow = allSlots.slice(0, shownCount);
  for (const slot of toShow) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slot";
    btn.textContent = formatSlot(slot);
    btn.addEventListener("click", () => selectSlot(slot, btn));
    el.timeSlots.appendChild(btn);
  }
  if (el.slotsMore) {
    if (allSlots.length > shownCount) el.slotsMore.classList.remove("hidden");
    else el.slotsMore.classList.add("hidden");
  }
}

function selectSlot(slot: TimeSlot, btn: HTMLElement): void {
  el.conflictBanner?.classList.add("hidden");
  selectedSlot = slot;
  for (const b of el.timeSlots.querySelectorAll(".slot")) {
    b.classList.remove("selected");
  }
  btn.classList.add("selected");
  el.startAt.value = new Date(slot.startAt).toLocaleString("ru-RU", {
    timeZone: el.timezone.value,
  });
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
      <p><strong>Когда:</strong> ${formatSlot({ startAt: booking.startAt, endAt: booking.endAt }, booking.timezone)}</p>
      <p><strong>Таймзона:</strong> ${booking.timezone}</p>
      <p><strong>Участник:</strong> ${booking.attendee.name} (${booking.attendee.email})</p>
      <p class="muted">Статус: ${booking.status}</p>
      <pre style="background:#f3f4f6;padding:8px;border-radius:8px;overflow:auto;font-size:12px;">${JSON.stringify(booking, null, 2)}</pre>
    `;
    el.bookingResult.scrollIntoView({ behavior: "smooth" });
    // refresh availability to hide booked slot
    if (selectedEventType) {
      const now = new Date();
      const slots = await fetchAvailability(
        selectedEventType.slug,
        now.toISOString(),
        new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        el.timezone.value,
      );
      allSlots = slots;
      shownCount = 24;
      renderSlots();
    }
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 0;
    if (status === 409) {
      el.conflictBanner?.classList.remove("hidden");
      selectedSlot = null;
      el.startAt.value = "";
      delete el.startAt.dataset.iso;
      for (const b of el.timeSlots.querySelectorAll(".slot")) {
        b.classList.remove("selected");
      }
      el.bookingSection.classList.add("hidden");
      el.availabilitySection.scrollIntoView({ behavior: "smooth" });
      if (selectedEventType) {
        try {
          const now = new Date();
          allSlots = await fetchAvailability(
            selectedEventType.slug,
            now.toISOString(),
            new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString(),
            el.timezone.value,
          );
          shownCount = 24;
          renderSlots();
        } catch {
          el.timeSlots.innerHTML =
            '<p class="error">API недоступно. Попробуйте позже.</p>';
        }
      }
    } else if (status === 400) {
      el.formError.textContent = `Некорректные данные: ${(err as Error).message}`;
      el.formError.classList.remove("hidden");
    } else {
      el.formError.textContent =
        status === 0
          ? "API недоступно. Попробуйте позже."
          : (err as Error).message;
      el.formError.classList.remove("hidden");
    }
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

// --- Owner CRUD ---

function updateOwnerCta(): void {
  if (!el.ownerCta) return;
  el.ownerCta.textContent = isOwner() ? "Выйти из владельца" : "Я — владелец";
}

function setOwnerSectionVisible(visible: boolean): void {
  if (!el.ownerSection) return;
  if (visible) el.ownerSection.classList.remove("hidden");
  else el.ownerSection.classList.add("hidden");
}

async function refreshPublicTypes(): Promise<void> {
  try {
    const types = await fetchEventTypes();
    renderEventTypes(types);
  } catch (e) {
    el.eventTypes.innerHTML = `<p class="error">Ошибка загрузки: ${(e as Error).message}</p>`;
  }
}

async function refreshOwnerList(): Promise<void> {
  if (!el.ownerList) return;
  if (!isOwner()) {
    el.ownerList.innerHTML = "";
    return;
  }
  try {
    const types = await fetchOwnerEventTypes();
    el.ownerList.innerHTML = "";
    if (types.length === 0) {
      el.ownerList.innerHTML = "<p class='muted'>Типов пока нет</p>";
      return;
    }
    for (const et of types) {
      const card = document.createElement("article");
      card.className = "card owner-card";
      card.innerHTML = `
        <h3>${et.title}</h3>
        <p class="muted">${et.description ?? ""}</p>
        <div class="meta">
          <span class="tag">${et.durationMinutes} мин</span>
          <span class="tag">${et.slug}</span>
          <span class="tag">${et.id}</span>
          <span class="tag ${et.status === "inactive" ? "inactive" : ""}">${et.status}</span>
        </div>
        <div class="owner-actions">
          <button type="button" class="btn" data-edit="${et.id}">Редактировать</button>
          <button type="button" class="btn btn-secondary" data-delete="${et.id}">Удалить</button>
        </div>
      `;
      card
        .querySelector<HTMLButtonElement>("[data-edit]")
        ?.addEventListener("click", () => startEdit(et));
      card
        .querySelector<HTMLButtonElement>("[data-delete]")
        ?.addEventListener("click", () => handleDelete(et.id));
      el.ownerList.appendChild(card);
    }
  } catch (e) {
    el.ownerList.innerHTML = `<p class="error">${(e as Error).message}</p>`;
  }
}

async function refreshOwnerBookings(): Promise<void> {
  if (!el.ownerBookingsList) return;
  if (!isOwner()) {
    el.ownerBookingsList.innerHTML = "";
    return;
  }
  try {
    const bookings = await fetchOwnerBookings();
    el.ownerBookingsList.innerHTML = "";
    if (bookings.length === 0) {
      el.ownerBookingsList.innerHTML =
        "<p class='muted'>Бронирований пока нет</p>";
      return;
    }
    for (const b of bookings) {
      const card = document.createElement("article");
      card.className = "card owner-card";
      const when = formatSlot(
        { startAt: b.startAt, endAt: b.endAt },
        "Europe/Moscow",
      );
      card.innerHTML = `
        <h3>${b.attendee.name} (${b.attendee.email})</h3>
        <p class="muted">${when} · ${b.timezone} · ${b.status}</p>
        <div class="meta"><span class="tag">${b.eventTypeId}</span><span class="tag">${b.id}</span></div>
        ${b.status === "confirmed" ? `<button type="button" class="btn btn-secondary" data-cancel="${b.id}">Отменить</button>` : `<span class="tag inactive">отменено</span>`}
      `;
      card
        .querySelector<HTMLButtonElement>("[data-cancel]")
        ?.addEventListener("click", async () => {
          if (!confirm("Отменить бронирование?")) return;
          try {
            await cancelOwnerBooking(b.id);
            await refreshOwnerBookings();
            showToast("Бронирование отменено");
          } catch (err) {
            alert((err as Error).message);
          }
        });
      el.ownerBookingsList.appendChild(card);
    }
  } catch (e) {
    el.ownerBookingsList!.innerHTML = `<p class="error">${(e as Error).message}</p>`;
  }
}

function startEdit(et: EventType): void {
  if (
    !el.ownerEditId ||
    !el.ownerTitle ||
    !el.ownerSlug ||
    !el.ownerDescription ||
    !el.ownerDuration ||
    !el.ownerSubmit ||
    !el.ownerCancel
  )
    return;
  el.ownerEditId.value = et.id;
  el.ownerTitle.value = et.title;
  el.ownerSlug.value = et.slug;
  el.ownerDescription.value = et.description ?? "";
  el.ownerDuration.value = String(et.durationMinutes);
  el.ownerSubmit.textContent = "Сохранить";
  el.ownerCancel.classList.remove("hidden");
  slugManuallyEdited = true;
  el.ownerSection?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetOwnerForm(): void {
  if (!el.ownerForm || !el.ownerEditId || !el.ownerSubmit || !el.ownerCancel)
    return;
  el.ownerForm.reset();
  el.ownerEditId.value = "";
  el.ownerSubmit.textContent = "Создать";
  el.ownerCancel.classList.add("hidden");
  slugManuallyEdited = false;
  if (el.ownerFormError) {
    el.ownerFormError.classList.add("hidden");
    el.ownerFormError.textContent = "";
  }
  if (el.ownerFormSuccess) {
    el.ownerFormSuccess.classList.add("hidden");
    el.ownerFormSuccess.textContent = "";
  }
}

async function handleDelete(id: string): Promise<void> {
  if (!confirm("Удалить тип события?")) return;
  try {
    await deleteOwnerEventType(id);
    await Promise.all([refreshOwnerList(), refreshPublicTypes()]);
    showToast("Тип удалён");
  } catch (e) {
    alert((e as Error).message);
  }
}

function initOwnerForm(): void {
  if (!el.ownerForm || !el.ownerTitle || !el.ownerSlug) return;

  el.ownerTitle.addEventListener("input", () => {
    if (!el.ownerTitle || !el.ownerSlug) return;
    if (!slugManuallyEdited) {
      el.ownerSlug.value = slugify(el.ownerTitle.value);
    }
  });

  el.ownerSlug.addEventListener("input", () => {
    slugManuallyEdited = true;
  });

  el.ownerCancel?.addEventListener("click", () => resetOwnerForm());

  el.ownerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (
      !el.ownerTitle ||
      !el.ownerSlug ||
      !el.ownerDuration ||
      !el.ownerFormError ||
      !el.ownerFormSuccess ||
      !el.ownerEditId
    )
      return;
    el.ownerFormError.classList.add("hidden");
    el.ownerFormSuccess.classList.add("hidden");

    const title = el.ownerTitle.value.trim();
    const slug = el.ownerSlug.value.trim().toLowerCase();
    const description = el.ownerDescription?.value.trim() || undefined;
    const durationMinutes = Number(el.ownerDuration.value);

    try {
      let successText = "";
      if (el.ownerEditId.value) {
        await updateOwnerEventType(el.ownerEditId.value, {
          title,
          slug,
          description,
          durationMinutes,
        });
        successText = "Сохранено";
      } else {
        await createOwnerEventType({
          title,
          slug,
          description,
          durationMinutes,
        });
        successText = "Создано";
      }
      resetOwnerForm();
      el.ownerFormSuccess.textContent = successText;
      el.ownerFormSuccess.classList.remove("hidden");
      await Promise.all([refreshOwnerList(), refreshPublicTypes()]);
    } catch (err) {
      el.ownerFormError.textContent = (err as Error).message;
      el.ownerFormError.classList.remove("hidden");
    }
  });
}

el.conflictClose?.addEventListener("click", () => {
  el.conflictBanner?.classList.add("hidden");
});

function initHeroActions(): void {
  el.ctaBook?.addEventListener("click", (e) => {
    e.preventDefault();
    el.eventTypesSection?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });

  el.ownerCta?.addEventListener("click", async () => {
    const nowOwner = isOwner();
    if (nowOwner) {
      setOwner(false);
      setOwnerSectionVisible(false);
      updateOwnerCta();
      showToast("Выход из режима владельца");
      return;
    }
    setOwner(true);
    updateOwnerCta();
    setOwnerSectionVisible(true);
    await Promise.all([refreshOwnerList(), refreshOwnerBookings()]);
    el.ownerSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  el.slotsMore?.addEventListener("click", () => {
    shownCount += 24;
    renderSlots();
  });

  el.timezone.addEventListener("change", async () => {
    if (selectedEventType) {
      const card = document.querySelector<HTMLElement>(
        `.event-card[data-slug="${selectedEventType.slug}"]`,
      );
      if (card) await selectEventType(selectedEventType, card);
    }
  });
}

async function initHealth(): Promise<void> {
  const box = el.healthStatus;
  if (!box) return;
  const text = box.querySelector(".health-text");
  try {
    const health = await fetchHealth();
    box.classList.remove("health-unknown", "health-down");
    box.classList.add("health-ok");
    if (text) text.textContent = `API: ${health.status}`;
  } catch {
    box.classList.remove("health-unknown", "health-ok");
    box.classList.add("health-down");
    if (text) text.textContent = "API недоступно";
  }
}

async function init(): Promise<void> {
  void initHealth();
  initHeroActions();
  initOwnerForm();
  updateOwnerCta();
  if (isOwner()) {
    setOwnerSectionVisible(true);
    await Promise.all([refreshOwnerList(), refreshOwnerBookings()]);
  }
  const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const optionExists = Array.from(el.timezone.options).some(
    (o) => o.value === detected,
  );
  el.timezone.value = optionExists ? detected : "Europe/Moscow";

  await refreshPublicTypes();
}

init();
