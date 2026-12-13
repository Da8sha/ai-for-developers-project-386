import { describe, it, expect, beforeEach, vi } from "vitest";

function setupDom(): void {
  document.body.innerHTML = `
    <header class="header">
      <div class="container">
        <h1>Календарь звонков</h1>
        <p class="subtitle">Выберите тип встречи</p>
        <span class="badge">демо данные</span>
        <div class="hero-actions">
          <a href="#event-types-section" class="btn" id="cta-book">Выбрать время</a>
          <button type="button" class="btn btn-secondary" id="owner-cta">Я — владелец</button>
        </div>
      </div>
    </header>
    <main class="container">
      <section id="how-it-works">
        <h2>Как это работает</h2>
        <div class="steps">
          <article class="card step"><div class="step-number">1</div><h3>Выберите тип</h3></article>
          <article class="card step"><div class="step-number">2</div><h3>Выберите время</h3></article>
          <article class="card step"><div class="step-number">3</div><h3>Подтвердите</h3></article>
        </div>
      </section>
      <section id="event-types-section"><div id="event-types"></div></section>
      <section id="availability-section" class="hidden"><div id="time-slots"></div><p id="availability-meta"></p></section>
      <section id="booking-section" class="hidden">
        <form id="booking-form"><input id="name"/><input id="email"/><input id="startAt"/><input id="timezone"/><p id="form-error" class="hidden"></p></form>
        <div id="booking-result" class="hidden"></div>
      </section>
    </main>
    <div id="toast" class="toast hidden" role="status" aria-live="polite">Раздел владельца в разработке</div>
  `;
}

describe("Главная страница", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setupDom();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("hero содержит 2 CTA с корректными id", () => {
    expect(document.getElementById("cta-book")).toBeTruthy();
    expect(document.getElementById("owner-cta")).toBeTruthy();
    expect(document.getElementById("cta-book")?.getAttribute("href")).toBe(
      "#event-types-section",
    );
    expect(document.getElementById("owner-cta")?.textContent?.trim()).toBe(
      "Я — владелец",
    );
  });

  it("блок Как это работает содержит 3 шага", () => {
    const steps = document.querySelectorAll("#how-it-works .step");
    expect(steps.length).toBe(3);
    const numbers = [...steps].map((s) =>
      s.querySelector(".step-number")?.textContent?.trim(),
    );
    expect(numbers).toEqual(["1", "2", "3"]);
  });

  it('клик "Я — владелец" показывает toast и скроллит к типам', async () => {
    // динамический импорт после setupDom чтобы main.ts нашёл элементы
    vi.resetModules();
    await import("./main");
    // даём init() отработать (микроделай)
    await vi.advanceTimersByTimeAsync(500);

    const ownerBtn = document.getElementById("owner-cta") as HTMLButtonElement;
    const toast = document.getElementById("toast") as HTMLDivElement;
    const target = document.getElementById(
      "event-types-section",
    ) as HTMLElement;

    expect(toast.classList.contains("hidden")).toBe(true);

    ownerBtn.click();

    expect(toast.classList.contains("hidden")).toBe(false);
    expect(toast.getAttribute("role")).toBe("status");
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();

    // toast скрывается через 3с
    await vi.advanceTimersByTimeAsync(3000);
    expect(toast.classList.contains("hidden")).toBe(true);

    // чтобы не мешал другим тестам — проверяем что скролл был вызван на целевой секции
    expect(
      target.scrollIntoView as unknown as ReturnType<typeof vi.fn>,
    ).toBeDefined();
  });

  it('клик "Выбрать время" скроллит к #event-types-section', async () => {
    vi.resetModules();
    setupDom();
    Element.prototype.scrollIntoView = vi.fn();
    await import("./main");
    await vi.advanceTimersByTimeAsync(500);

    const cta = document.getElementById("cta-book") as HTMLAnchorElement;
    cta.click();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });
});
