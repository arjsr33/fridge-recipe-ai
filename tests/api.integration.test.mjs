import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import path from "node:path";
import { after, before, test } from "node:test";

const HOST = "127.0.0.1";
const PORT = 3210;
const BASE_URL = `http://${HOST}:${PORT}`;
const nextCli = path.join(
  process.cwd(),
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);

let server;
let serverOutput = "";

async function waitForServer() {
  const deadline = Date.now() + 30_000;

  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Test server exited early.\n${serverOutput}`);
    }

    try {
      const response = await fetch(BASE_URL, {
        signal: AbortSignal.timeout(1_000),
      });

      if (response.ok) {
        return;
      }
    } catch {
      // The server is still starting.
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`Timed out waiting for the test server.\n${serverOutput}`);
}

before(
  async () => {
    server = spawn(
      process.execPath,
      [nextCli, "start", "--hostname", HOST, "--port", String(PORT)],
      {
        cwd: process.cwd(),
        env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );

    server.stdout.on("data", (chunk) => {
      serverOutput += chunk.toString();
    });
    server.stderr.on("data", (chunk) => {
      serverOutput += chunk.toString();
    });

    await waitForServer();
  },
  { timeout: 35_000 },
);

after(async () => {
  if (server && server.exitCode === null) {
    server.kill();
    await once(server, "exit");
  }
});

test("rejects a request without images", async () => {
  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: new FormData(),
  });
  const data = await response.json();

  assert.equal(response.status, 400);
  assert.equal(data.error, "Upload at least one fridge image.");
});

test("rejects unsupported file types", async () => {
  const formData = new FormData();
  formData.append(
    "images",
    new Blob(["not an image"], { type: "text/plain" }),
    "fridge.txt",
  );

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 415);
  assert.match(data.error, /Unsupported image type/);
});

test("rejects more than five images", async () => {
  const formData = new FormData();

  for (let index = 0; index < 6; index += 1) {
    formData.append(
      "images",
      new Blob([`mock image ${index}`], { type: "image/png" }),
      `fridge-${index}.png`,
    );
  }

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 400);
  assert.equal(data.error, "Upload no more than 5 images.");
});

test("returns mock ingredients and cuisine recipes for valid images", async () => {
  const formData = new FormData();
  formData.append(
    "images",
    new Blob(["mock fridge one"], { type: "image/jpeg" }),
    "fridge-one.jpg",
  );
  formData.append(
    "images",
    new Blob(["mock fridge two"], { type: "image/webp" }),
    "fridge-two.webp",
  );
  formData.append("cuisine", "Thai");

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.cuisine, "Thai");
  assert.equal(data.analyzedImages, 2);
  assert.equal(data.ingredients.length, 5);
  assert.equal(data.recipes.length, 2);
  assert.ok(data.recipes.every((recipe) => recipe.cuisine === "Thai"));
  assert.ok(data.recipes.every((recipe) => recipe.title.startsWith("Thai ")));
});
