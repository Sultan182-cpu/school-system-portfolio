import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page) {
  const email = process.env.E2E_ADMIN_EMAIL;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("بيانات مستخدم E2E المحلي غير مجهزة.");
  }

  await page.goto("/login");
  await page.getByLabel("البريد الإلكتروني").fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test("تحمي المسارات الخاصة وتطبق ترويسات الأمان", async ({ request }) => {
  const protectedResponse = await request.get("/dashboard", {
    maxRedirects: 0,
  });
  expect(protectedResponse.status()).toBe(307);
  expect(protectedResponse.headers().location).toContain("/login");

  const loginResponse = await request.get("/login");
  const headers = loginResponse.headers();
  expect(loginResponse.status()).toBe(200);
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["cache-control"]).toContain("no-store");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["strict-transport-security"]).toContain("max-age=63072000");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("يسجل الدخول ويعرض الوحدات التشغيلية الحرجة", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("heading", { name: /مرحبًا/ })).toBeVisible();

  const routes = [
    ["/students", "إدارة الطلاب"],
    ["/staff", "المعلمون والموظفون"],
    ["/attendance/students", "حضور الطلاب"],
    ["/follow-ups", "لوحة المتابعات"],
    ["/safety", "لوحة السلامة المدرسية"],
    ["/assets", "لوحة الأصول والصيانة"],
    ["/reports", "التقارير التشغيلية ولوحة المؤشرات"],
    ["/users", "المستخدمون والعضويات"],
  ] as const;

  for (const [route, heading] of routes) {
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp(`${route}$`));
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.locator("nextjs-portal")).toHaveCount(0);
  }
});

test("يرفض بيانات الدخول غير الصحيحة برسالة عامة", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("البريد الإلكتروني").fill("unknown@example.invalid");
  await page.locator('input[name="password"]').fill("Invalid-Local!2026");
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page.locator('form [role="alert"]')).toContainText(
    "تعذر تسجيل الدخول. تحقق من بياناتك أو تواصل مع مسؤول النظام.",
  );
  await expect(page).toHaveURL(/\/login$/);
});
