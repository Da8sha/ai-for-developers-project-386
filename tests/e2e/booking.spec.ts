import { test, expect } from "@playwright/test";

test.describe("полный сценарий бронирования без подмены API", () => {
  test("гость выбирает тип, слот и подтверждает бронирование", async ({
    page,
  }) => {
    await page.goto("/");

    // hero + типы загрузились
    await expect(page.locator("#cta-book")).toBeVisible();
    await expect(page.locator("#event-types .event-card").first()).toBeVisible({
      timeout: 10_000,
    });

    // выбор типа встречи
    await page.locator("#event-types .event-card").first().click();
    await expect(page.locator("#availability-section")).not.toHaveClass(
      /hidden/,
    );
    await expect(page.locator("#time-slots .slot").first()).toBeVisible({
      timeout: 10_000,
    });

    // выбор слота
    await page.locator("#time-slots .slot").first().click();
    await expect(page.locator("#booking-section")).not.toHaveClass(/hidden/);

    // заполнение формы — без подмены API, реальный fetch /api -> fallback к mockData
    await page.locator("#name").fill("Playwright Guest");
    await page.locator("#email").fill("guest@example.com");
    await page.locator("#booking-form button[type=submit]").click();

    // подтверждение
    await expect(page.locator("#booking-result")).not.toHaveClass(/hidden/, {
      timeout: 10_000,
    });
    await expect(page.locator("#booking-result")).toContainText(
      "Бронирование подтверждено",
    );
    await expect(page.locator("#booking-result")).toContainText(
      "guest@example.com",
    );
  });

  test("невалидный email показывает ошибку валидации без запроса", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator("#event-types .event-card").first().click();
    await expect(page.locator("#time-slots .slot").first()).toBeVisible({
      timeout: 10_000,
    });
    await page.locator("#time-slots .slot").first().click();
    await expect(page.locator("#booking-section")).not.toHaveClass(/hidden/);
    await page.locator("#name").fill("A");
    await page.locator("#email").fill("not-an-email");
    await page.locator("#booking-form button[type=submit]").click();
    await expect(page.locator("#form-error")).not.toHaveClass(/hidden/);
    await expect(page.locator("#form-error")).toContainText(/email/i);
  });
});
