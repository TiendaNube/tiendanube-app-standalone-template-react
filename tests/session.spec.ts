import { createServer, IncomingHttpHeaders } from "node:http";
import { expect, Page, Route, test } from "@playwright/test";

const frontendURL = "http://localhost:4173";
const apiURL = "http://localhost:4174";
const csrfToken = "a".repeat(64);
const session = { authenticated: true, user_id: 123, csrf_token: csrfToken };
const config = { appName: "Session example", clientId: "42", apiURL };
let requests: { method?: string; url?: string; headers: IncomingHttpHeaders }[];
let sessionStatus: number;
let sessionBody: unknown;
let logoutStatus: number;
let productsStatus: number;
let active: boolean;

// A separate origin exercises real browser CORS and credential handling.
// OAuth itself is covered by the backend; this server models its session contract.
const server = createServer((request, response) => {
  requests.push({ method: request.method, url: request.url, headers: request.headers });
  response.setHeader("Access-Control-Allow-Origin", frontendURL);
  response.setHeader("Access-Control-Allow-Credentials", "true");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, X-CSRF-Token");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  response.setHeader("Content-Type", "application/json");
  response.setHeader("Cache-Control", "no-store");
  if (request.method === "OPTIONS") {
    response.writeHead(204).end();
    return;
  }
  if (request.url === "/auth/login") {
    active = true;
    response.setHeader("Set-Cookie", "session=test; HttpOnly; SameSite=Lax; Path=/");
    response.writeHead(303, { Location: frontendURL }).end();
    return;
  }
  if (!active || !request.headers.cookie?.includes("session=test")) {
    response.writeHead(401).end(JSON.stringify({ description: "Session expired" }));
    return;
  }
  if (request.url === "/auth/session") {
    response.writeHead(sessionStatus).end(JSON.stringify(sessionBody));
    return;
  }
  if (request.method !== "GET" && (request.headers.origin !== frontendURL ||
    request.headers["x-csrf-token"] !== csrfToken)) {
    response.writeHead(403).end(JSON.stringify({ description: "Invalid CSRF token" }));
    return;
  }
  if (request.url === "/auth/logout") {
    if (logoutStatus === 204 || logoutStatus === 401) {
      active = false;
      response.setHeader("Set-Cookie", "session=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/");
    }
    response.writeHead(logoutStatus).end();
    return;
  }
  if (productsStatus !== 200) {
    response.writeHead(productsStatus).end(JSON.stringify({ description: "Session expired" }));
    return;
  }
  if (request.url === "/123/products/total") {
    response.end(JSON.stringify({ total: 1 }));
    return;
  }
  if (request.url === "/123/products") {
    response.end(JSON.stringify([{ id: 7, name: { pt: "Produto de teste" }, images: [] }]));
    return;
  }
  if (request.url === "/123/products/7" && request.method === "DELETE") {
    response.writeHead(204).end();
    return;
  }
  response.writeHead(404).end();
});

test.beforeAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(4174, "localhost", resolve);
  });
});

test.afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test.beforeEach(() => {
  requests = [];
  sessionStatus = 200;
  sessionBody = session;
  logoutStatus = 204;
  productsStatus = 200;
  active = true;
});

async function openApp(page: Page, authenticated = false, path = "/") {
  if (authenticated) {
    await page.context().addCookies([{
      name: "session", value: "test", url: apiURL, httpOnly: true, sameSite: "Lax",
    }]);
  }
  await page.goto("/configuration");
  await page.evaluate((savedConfig) => {
    localStorage.setItem("config", JSON.stringify(savedConfig));
    // Forged legacy credentials must never unlock the private routes.
    localStorage.setItem("auth", JSON.stringify({ access_token: "legacy-secret", user_id: 999 }));
    sessionStorage.setItem("auth", "malformed legacy auth");
  }, config);
  await page.goto(path);
}

test("rejects forged storage, removes legacy credentials and does not exchange callback codes", async ({ page }) => {
  await openApp(page, false, "/?code=untrusted-code");
  await expect(page.getByRole("button", { name: "Entrar com Nuvemshop" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar produto" })).toHaveCount(0);
  expect(await page.evaluate(() => [localStorage.getItem("auth"), sessionStorage.getItem("auth")])).toEqual([null, null]);
  expect(requests.some(({ url }) => url?.includes("products") || url?.startsWith("/auth/install") || url === "/auth/login")).toBe(false);
});

test("waits for the server before rendering private routes", async ({ page }) => {
  let release: () => void = () => {};
  const waiting = new Promise<void>((resolve) => { release = resolve; });
  await page.route(`${apiURL}/auth/session`, async (route) => {
    await waiting;
    await route.continue();
  });
  await openApp(page, true);
  await expect(page.getByRole("status")).toHaveText("Verificando sua sessão…");
  expect(requests.some(({ url }) => url?.includes("products"))).toBe(false);
  release();
  await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
});

test("does not send the frontend XSRF cookie to the API origin", async ({ page }) => {
  await page.context().addCookies([{ name: "XSRF-TOKEN", value: "frontend-xsrf-secret", url: frontendURL }]);
  await openApp(page, true);
  await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
  expect(requests.length).toBeGreaterThan(0);
  for (const { headers } of requests) {
    expect(headers["x-xsrf-token"]).toBeUndefined();
    expect(headers["access-control-request-headers"] ?? "").not.toContain("x-xsrf-token");
  }
});

test("restores the HttpOnly session on reload without persisting credentials or CSRF", async ({ page }) => {
  await openApp(page, true);
  await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
  const browserStorage = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  expect(browserStorage).not.toContain(csrfToken);
  expect(browserStorage).not.toContain("access_token");
  expect(browserStorage).not.toContain("user_id");
  expect(await page.evaluate(() => document.cookie)).not.toContain("session=");
  expect(requests.filter(({ url }) => url === "/auth/session")).toHaveLength(2);
  expect(requests.every(({ headers }) => !headers.authorization)).toBe(true);
});

test("starts login through a user-initiated navigation and restores the returned session", async ({ page }) => {
  await openApp(page);
  await page.getByRole("button", { name: "Entrar com Nuvemshop" }).click();
  await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
  expect(requests.filter(({ url }) => url === "/auth/login").map(({ method }) => method)).toEqual(["GET"]);
  expect(requests.some(({ url }) => url?.startsWith("/auth/install"))).toBe(false);
});

test("shows a recoverable error when the session endpoint is unavailable", async ({ page }) => {
  sessionStatus = 503;
  await openApp(page, true);
  await expect(page.getByRole("status")).toContainText("Não foi possível verificar sua sessão");
  expect(requests.some(({ url }) => url?.includes("products") || url === "/auth/login")).toBe(false);
  sessionStatus = 200;
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
});

test("fails closed on an invalid session response", async ({ page }) => {
  sessionBody = { access_token: "unexpected-bearer", user_id: 123 };
  await openApp(page, true);
  await expect(page.getByRole("status")).toContainText("Não foi possível verificar sua sessão");
  expect(requests.some(({ url }) => url?.includes("products"))).toBe(false);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("unexpected-bearer");
});

test("sends cookies and CSRF on product creation and deletion", async ({ page }) => {
  await openApp(page, true);
  await page.getByRole("button", { name: "Criar produto" }).click();
  await expect(page.getByText("Produto adicionado com sucesso!")).toBeVisible();
  await page.getByRole("link", { name: "Produtos da minha loja" }).click();
  await page.getByRole("row").filter({ hasText: "Produto de teste" }).getByRole("button").click();
  await expect(page.getByText("Produto deletado com sucesso")).toBeVisible();
  for (const method of ["POST", "DELETE"]) {
    const write = requests.find((request) => request.method === method);
    expect(write?.headers["x-csrf-token"]).toBe(csrfToken);
    expect(write?.headers.cookie).toContain("session=test");
    expect(write?.headers.origin).toBe(frontendURL);
  }
  expect(requests.filter(({ method }) => method === "GET").every(({ headers }) => !headers["x-csrf-token"])).toBe(true);
});

test("requires login again after a protected request returns 401", async ({ page }) => {
  await openApp(page, true);
  await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
  productsStatus = 401;
  await page.getByRole("button", { name: "Criar produto" }).click();
  await expect(page.getByRole("button", { name: "Entrar com Nuvemshop" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar produto" })).toHaveCount(0);
  expect(requests.some(({ url }) => url === "/auth/login")).toBe(false);
});

for (const nextApiURL of [apiURL, "http://localhost:4175"]) {
  test(`handles an old 401 while checking the session at ${nextApiURL}`, async ({ page }) => {
    let productReceived: (route: Route) => void = () => {};
    const productPending = new Promise<Route>((resolve) => { productReceived = resolve; });
    await page.route(`${apiURL}/123/products/total`, productReceived);
    await openApp(page, true);
    await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
    const productRoute = await productPending;
    await page.evaluate(() => {
      localStorage.removeItem("config");
      window.dispatchEvent(new Event("config-change"));
    });
    await expect(page.getByRole("link", { name: "Configurar", exact: true })).toBeVisible();

    let sessionReceived: (route: Route) => void = () => {};
    const sessionPending = new Promise<Route>((resolve) => { sessionReceived = resolve; });
    await page.route(`${nextApiURL}/auth/session`, sessionReceived);
    await page.evaluate((nextConfig) => {
      localStorage.setItem("config", JSON.stringify(nextConfig));
      window.dispatchEvent(new Event("config-change"));
    }, { ...config, apiURL: nextApiURL });
    const sessionRoute = await sessionPending;
    await expect(page.getByRole("status")).toHaveText("Verificando sua sessão…");
    const cancelledSession = nextApiURL === apiURL
      ? page.waitForEvent("requestfailed", (request) => request.url() === `${apiURL}/auth/session`)
      : undefined;
    const rejected = page.waitForResponse((response) => response.url() === `${apiURL}/123/products/total`);
    await productRoute.fulfill({ status: 401, json: { description: "Session expired" } });
    await rejected;
    if (nextApiURL === apiURL) {
      await expect(page.getByRole("button", { name: "Entrar com Nuvemshop" })).toBeVisible();
      await sessionRoute.fulfill({ status: 200, json: session });
      await cancelledSession;
      await expect(page.getByRole("button", { name: "Criar produto" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Entrar com Nuvemshop" })).toBeVisible();
    } else {
      await expect(page.getByText("Session expired")).toBeVisible();
      await expect(page.getByRole("status")).toHaveText("Verificando sua sessão…");
      await page.route(`${nextApiURL}/123/products/total`, (route) => route.fulfill({ json: { total: 1 } }));
      await sessionRoute.fulfill({ status: 200, json: session });
      await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
    }
  });
}

for (const status of [204, 401]) {
  test(`clears configuration only after logout succeeds or the session is already expired (${status})`, async ({ page }) => {
    logoutStatus = status;
    await openApp(page, true, "/products");
    await page.getByRole("button", { name: "Configuração", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Endereço da API" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("config"))).toBeNull();
    expect(requests.find(({ url, method }) => url === "/auth/logout" && method === "POST")?.headers["x-csrf-token"]).toBe(csrfToken);
    expect((await page.context().cookies(apiURL)).some(({ name }) => name === "session")).toBe(false);
  });
}

test("keeps the session and configuration when logout fails, allowing a retry", async ({ page }) => {
  logoutStatus = 500;
  await openApp(page, true);
  await page.getByRole("button", { name: "Configuração", exact: true }).click();
  await expect(page.getByText(/Não foi possível encerrar sua sessão/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("config") || "null"))).toEqual(config);
  logoutStatus = 204;
  await page.getByRole("button", { name: "Configuração", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Endereço da API" })).toBeVisible();
});

test("invalidates the old session when the API configuration changes in another tab", async ({ page, context }) => {
  await openApp(page, true);
  await expect(page.getByRole("button", { name: "Criar produto" })).toBeVisible();
  const otherTab = await context.newPage();
  await otherTab.goto("/configuration");
  await otherTab.evaluate(() => localStorage.removeItem("config"));
  await expect(page.getByRole("link", { name: "Configurar", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar produto" })).toHaveCount(0);
  await otherTab.close();
});

test("shows the backend callback URL and rejects insecure non-local API addresses", async ({ page }) => {
  await page.goto("/configuration");
  await page.getByRole("textbox", { name: "Client ID" }).fill("42");
  await page.getByRole("textbox", { name: "Endereço da API" }).fill("http://api.example.com");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(/Use uma URL HTTPS/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("config"))).toBeNull();
  await page.getByRole("textbox", { name: "Endereço da API" }).fill(`${apiURL}/`);
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByRole("button", { name: "2. Redirecionamento" }).click();
  await expect(page.getByText(`${apiURL}/auth/install`, { exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("config") || "null").apiURL)).toBe(apiURL);
});

test("redirects the installation tutorial to configuration when settings are missing", async ({ page }) => {
  await page.goto("/instalation");
  await expect(page).toHaveURL("/configuration");
  await expect(page.getByRole("textbox", { name: "Endereço da API" })).toBeVisible();
  await expect(page.getByText("undefined/auth/install", { exact: true })).toHaveCount(0);
});

for (const suffix of ["?", "#"]) {
  test(`rejects an API URL with an empty ${suffix} delimiter`, async ({ page }) => {
    await page.goto("/configuration");
    await page.getByRole("textbox", { name: "Client ID" }).fill("42");
    await page.getByRole("textbox", { name: "Endereço da API" }).fill(`${apiURL}/${suffix}`);
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText(/Use uma URL HTTPS/)).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("config"))).toBeNull();
    expect(requests).toHaveLength(0);
  });
}

test("limits the serialized URL and preserves a valid encoded URL across reloads", async ({ page }) => {
  await page.goto("/configuration");
  await page.getByRole("textbox", { name: "Client ID" }).fill("42");
  await page.getByRole("textbox", { name: "Endereço da API" }).fill(`${apiURL}/${"é".repeat(400)}`);
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(/Use uma URL HTTPS/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("config"))).toBeNull();
  const validURL = `${apiURL}/${"é".repeat(300)}`;
  const normalized = new URL(validURL).toString();
  await page.route(`${apiURL}/**`, (route) => route.fulfill({ status: 401, json: { description: "Session expired" } }));
  await page.getByRole("textbox", { name: "Endereço da API" }).fill(validURL);
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page).toHaveURL("/instalation");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("config") || "null").apiURL)).toBe(normalized);
  await page.goto("/configuration");
  await expect(page.getByRole("textbox", { name: "Endereço da API" })).toHaveValue(normalized);
});
