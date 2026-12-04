import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { createServer, ViteDevServer } from "vite";

const fixtureContent = "ECS_2555_SYNTHETIC_FIXTURE";
const devServerHost = "127.0.0.1";
let fixtureDirectory: string;
let outsideFile: string;
let server: ViteDevServer;
let devServerURL: string;

test.beforeAll(async () => {
  fixtureDirectory = await realpath(await mkdtemp(join(tmpdir(), "ecs-2555-")));
  const projectDirectory = join(fixtureDirectory, "project");
  outsideFile = join(fixtureDirectory, "outside.txt");
  await mkdir(projectDirectory);
  await writeFile(join(projectDirectory, "allowed.txt"), fixtureContent);
  await writeFile(join(projectDirectory, ".env"), fixtureContent);
  await writeFile(outsideFile, fixtureContent);
  server = await createServer({
    configFile: join(process.cwd(), "vite.config.ts"),
    root: projectDirectory,
    server: { host: devServerHost, port: 0, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === "string") {
    throw new Error("O servidor de teste não abriu uma porta TCP.");
  }
  devServerURL = `http://${devServerHost}:${address.port}`;
});

test.afterAll(async () => {
  await server?.close();
  if (fixtureDirectory) {
    await rm(fixtureDirectory, { recursive: true, force: true });
  }
});

test("serve arquivos permitidos no servidor de desenvolvimento", async ({ request }) => {
  const response = await request.get(`${devServerURL}/allowed.txt`);
  expect(response.status()).toBe(200);
  expect(await response.text()).toBe(fixtureContent);
});

for (const query of ["", "?import&raw"]) {
  test(`bloqueia arquivos .env com query '${query}'`, async ({ request }) => {
    const response = await request.get(`${devServerURL}/.env${query}`);
    expect(response.status()).toBe(403);
    expect(await response.text()).not.toContain(fixtureContent);
  });

  test(`bloqueia arquivos fora da pasta permitida com query '${query}'`, async ({ request }) => {
    const response = await request.get(`${devServerURL}/@fs${outsideFile}${query}`);
    expect(response.status()).toBe(403);
    expect(await response.text()).not.toContain(fixtureContent);
  });
}
