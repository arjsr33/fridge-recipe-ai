import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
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

const IMAGE_SIGNATURES = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  "image/webp": [
    0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42,
    0x50,
  ],
};

function createImageBlob(type, totalSize = 64) {
  const signature = IMAGE_SIGNATURES[type];
  const bytes = new Uint8Array(Math.max(totalSize, signature.length));
  bytes.set(signature);
  return new Blob([bytes], { type });
}

function startNextServer(port, environment = {}) {
  let output = "";
  const childProcess = spawn(
    globalThis.process.execPath,
    [
      nextCli,
      "start",
      "--hostname",
      HOST,
      "--port",
      String(port),
    ],
    {
      cwd: globalThis.process.cwd(),
      env: {
        ...globalThis.process.env,
        NEXT_TELEMETRY_DISABLED: "1",
        ...environment,
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  childProcess.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  childProcess.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });

  return {
    process: childProcess,
    getOutput: () => output,
  };
}

async function stopServer(process) {
  if (process && process.exitCode === null) {
    process.kill();
    await once(process, "exit");
  }
}

async function startFixtureProviderServer(port) {
  const requests = [];
  const server = createServer((request, response) => {
    requests.push({
      headers: request.headers,
      method: request.method,
      url: request.url,
    });
    response.setHeader("Content-Type", "application/json");

    if (request.url?.includes("generateContent")) {
      response.end(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      ingredients: [
                        { name: "eggs", confidence: 0.96 },
                        { name: "spinach", confidence: 0.89 },
                      ],
                    }),
                  },
                ],
                role: "model",
              },
              finishReason: "STOP",
            },
          ],
        }),
      );
      return;
    }

    if (request.url?.startsWith("/recipes/complexSearch")) {
      response.end(
        JSON.stringify({
          results: [
            {
              id: 42,
              title: "Fixture Italian Egg Bowl",
              summary: "<p>A fixture recipe with <b>eggs</b>.</p>",
              servings: 2,
              readyInMinutes: 30,
              preparationMinutes: 10,
              cookingMinutes: 20,
              usedIngredients: [{ name: "eggs" }, { name: "tomatoes" }],
              missedIngredients: [{ name: "rice" }],
              analyzedInstructions: [
                {
                  name: "",
                  steps: [
                    { number: 1, step: "Cook the eggs." },
                    { number: 2, step: "Add the tomatoes and rice." },
                  ],
                },
              ],
            },
            {
              id: 42,
              title: "Duplicate Fixture Recipe",
              summary: "<p>This duplicate should be removed.</p>",
              servings: 2,
              readyInMinutes: 30,
              usedIngredients: [{ name: "eggs" }],
              missedIngredients: [],
              analyzedInstructions: [
                {
                  name: "",
                  steps: [{ number: 1, step: "Cook the duplicate." }],
                },
              ],
            },
            {
              id: 99,
              title: "Unreliable Pantry Emptyer",
              summary: "<p>This should never be returned.</p>",
              servings: 4,
              readyInMinutes: 60,
              usedIngredients: [{ name: "eggs" }],
              missedIngredients: [
                { name: "corn" },
                { name: "black beans" },
                { name: "canned tomatoes" },
                { name: "enchilada sauce" },
                { name: "cream of mushroom soup" },
                { name: "tortilla chips" },
              ],
              analyzedInstructions: [
                {
                  name: "",
                  steps: [{ number: 1, step: "Buy almost everything." }],
                },
              ],
            },
          ],
        }),
      );
      return;
    }

    response.statusCode = 404;
    response.end(JSON.stringify({ error: "Unknown fixture endpoint" }));
  });

  server.listen(port, HOST);
  await once(server, "listening");

  return {
    requests,
    server,
  };
}

async function startGroundedRecipeFixtureServer(
  port,
  { failGemini = false } = {},
) {
  const requests = [];
  const server = createServer((request, response) => {
    requests.push({
      headers: request.headers,
      method: request.method,
      url: request.url,
    });
    response.setHeader("Content-Type", "application/json");

    if (request.url?.startsWith("/recipes/complexSearch")) {
      response.end(JSON.stringify({ results: [] }));
      return;
    }

    if (request.url?.includes("generateContent")) {
      if (failGemini) {
        response.statusCode = 400;
        response.end(
          JSON.stringify({
            error: {
              code: 400,
              message: "Fixture Gemini request failed.",
              status: "INVALID_ARGUMENT",
            },
          }),
        );
        return;
      }

      response.end(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      recipes: [
                        {
                          title: "Sausage and Cabbage Skillet",
                          description:
                            "A quick skillet of browned sausage, tender cabbage, and fresh dill.",
                          cuisine: "American",
                          requiredIngredients: [
                            "Sausage",
                            "Cabbage",
                            "Dill",
                          ],
                          instructions: [
                            "Slice the sausage and shred the cabbage.",
                            "Brown the sausage in a skillet until fully heated and cooked as required.",
                            "Add the cabbage and cook until tender.",
                            "Stir in the dill and season before serving.",
                          ],
                          prepTimeMinutes: 10,
                          cookTimeMinutes: 20,
                          servings: 3,
                        },
                        {
                          title: "Quail Egg Garden Salad",
                          description:
                            "A crisp salad with quail eggs, fresh vegetables, microgreens, and dill.",
                          cuisine: "Mediterranean",
                          requiredIngredients: [
                            "Quail eggs",
                            "Lettuce",
                            "Cherry tomatoes",
                            "Cucumber",
                            "Microgreens",
                            "Dill",
                          ],
                          instructions: [
                            "Boil the quail eggs until set, then cool and peel them.",
                            "Chop the lettuce, tomatoes, and cucumber.",
                            "Arrange the vegetables with the microgreens and halved eggs.",
                            "Finish with dill, oil, salt, and pepper.",
                          ],
                          prepTimeMinutes: 15,
                          cookTimeMinutes: 5,
                          servings: 2,
                        },
                        {
                          title: "Italian-Style Cauliflower Cheese Bake",
                          description:
                            "Tender cauliflower baked in a simple milk and cheese sauce.",
                          cuisine: "Italian",
                          requiredIngredients: [
                            "Cauliflower",
                            "Cheese",
                            "Milk",
                          ],
                          instructions: [
                            "Heat the oven and cut the cauliflower into florets.",
                            "Steam the cauliflower until just tender.",
                            "Warm the milk, stir in most of the cheese, and season.",
                            "Place the cauliflower in a baking dish, cover with sauce, and top with the remaining cheese.",
                            "Bake until bubbling and browned.",
                          ],
                          prepTimeMinutes: 10,
                          cookTimeMinutes: 30,
                          servings: 4,
                        },
                      ],
                    }),
                  },
                ],
                role: "model",
              },
              finishReason: "STOP",
            },
          ],
        }),
      );
      return;
    }

    response.statusCode = 404;
    response.end(JSON.stringify({ error: "Unknown fixture endpoint" }));
  });

  server.listen(port, HOST);
  await once(server, "listening");

  return {
    requests,
    server,
  };
}

async function stopHttpServer(server) {
  server.close();
  await once(server, "close");
}

async function waitForServer(baseUrl, process, getOutput) {
  const deadline = Date.now() + 30_000;

  while (Date.now() < deadline) {
    if (process.exitCode !== null) {
      throw new Error(`Test server exited early.\n${getOutput()}`);
    }

    try {
      const response = await fetch(baseUrl, {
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

  throw new Error(`Timed out waiting for the test server.\n${getOutput()}`);
}

before(
  async () => {
    const startedServer = startNextServer(PORT, {
      SERVICE_MODE: "mock",
      INGREDIENT_DETECTION_PROVIDER: "mock",
      RECIPE_PROVIDER: "mock",
      GEMINI_API_KEY: "",
      SPOONACULAR_API_KEY: "",
      RATE_LIMIT_REQUESTS: "100",
    });
    server = startedServer.process;
    serverOutput = startedServer.getOutput;

    await waitForServer(BASE_URL, server, serverOutput);
  },
  { timeout: 35_000 },
);

after(async () => {
  await stopServer(server);
});

test("serves browser security headers without exposing the framework", async () => {
  const response = await fetch(BASE_URL);

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-security-policy") ?? "",
    /frame-ancestors 'none'/,
  );
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(
    response.headers.get("referrer-policy"),
    "strict-origin-when-cross-origin",
  );
  assert.equal(response.headers.get("x-powered-by"), null);
});

test("rejects non-multipart requests before parsing a body", async () => {
  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ingredients: ["eggs"] }),
  });
  const data = await response.json();

  assert.equal(response.status, 415);
  assert.equal(data.error, "Request must use multipart form data.");
});

test("rejects cross-origin browser requests", async () => {
  const formData = new FormData();
  formData.append("ingredients", "eggs");

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    headers: {
      Origin: "https://malicious.example",
    },
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 403);
  assert.equal(data.error, "Cross-origin analysis requests are not allowed.");
});

test("rejects a request without images or text ingredients", async () => {
  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: new FormData(),
  });
  const data = await response.json();

  assert.equal(response.status, 400);
  assert.equal(
    data.error,
    "Upload a fridge image or add ingredients as text.",
  );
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

test("rejects files whose content does not match the declared image type", async () => {
  const formData = new FormData();
  formData.append(
    "images",
    new Blob(["not really a png"], { type: "image/png" }),
    "forged.png",
  );

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 415);
  assert.match(data.error, /does not match its declared image format/);
});

test("rejects more than five images", async () => {
  const formData = new FormData();

  for (let index = 0; index < 6; index += 1) {
    formData.append(
      "images",
      createImageBlob("image/png"),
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

test("rejects an image larger than the provider-safe limit", async () => {
  const formData = new FormData();
  formData.append(
    "images",
    createImageBlob("image/jpeg", 4 * 1024 * 1024 + 1),
    "oversized-fridge.jpg",
  );

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 413);
  assert.equal(data.error, "Each image must be 4 MB or smaller.");
});

test("rejects images that exceed the Vercel-safe combined limit", async () => {
  const formData = new FormData();

  for (let index = 0; index < 2; index += 1) {
    formData.append(
      "images",
      createImageBlob("image/jpeg", 2_100_000),
      `large-fridge-${index}.jpg`,
    );
  }

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 413);
  assert.equal(data.error, "All images together must be 4 MB or smaller.");
});

test("returns only reliable recipes for valid images", async () => {
  const formData = new FormData();
  formData.append(
    "images",
    createImageBlob("image/jpeg"),
    "fridge-one.jpg",
  );
  formData.append(
    "images",
    createImageBlob("image/webp"),
    "fridge-two.webp",
  );
  formData.append("cuisine", "Italian");

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.cuisine, "Italian");
  assert.equal(data.cuisineMode, "selected");
  assert.equal(data.analyzedImages, 2);
  assert.equal(data.manualIngredients, 0);
  assert.equal(data.ingredients.length, 5);
  assert.equal(data.recipes.length, 1);
  assert.equal(data.recipes[0].id, "italian-frittata");
  assert.deepEqual(data.recipes[0].matchedIngredients, [
    "Eggs",
    "Tomatoes",
    "Spinach",
    "Cheddar cheese",
  ]);
  assert.deepEqual(data.recipes[0].missingIngredients, ["Onion"]);
  assert.equal(data.recipes[0].matchPercentage, 80);
  assert.ok(data.recipes[0].instructions.length >= 4);
  assert.match(data.recipeMessage, /Found 1 reliable recipe/);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  assert.equal(response.headers.get("x-ratelimit-limit"), "100");
});

test("supports text-only ingredients without an image", async () => {
  const formData = new FormData();
  formData.append(
    "ingredients",
    "rice, beans\nTomatoes, bell pepper, rice",
  );
  formData.append("cuisine", "Mexican");

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.analyzedImages, 0);
  assert.equal(data.manualIngredients, 4);
  assert.deepEqual(
    data.ingredients.map((ingredient) => ingredient.name),
    ["Rice", "Beans", "Tomatoes", "Bell pepper"],
  );
  assert.ok(
    data.ingredients.every((ingredient) => ingredient.source === "manual"),
  );
  assert.equal(data.recipes[0].id, "mexican-rice-bowl");
  assert.deepEqual(data.recipes[0].missingIngredients, ["Corn"]);
  assert.equal(data.recipes[0].matchPercentage, 80);
});

test("merges text ingredients with image detections", async () => {
  const formData = new FormData();
  formData.append(
    "images",
    createImageBlob("image/png"),
    "fridge.png",
  );
  formData.append("ingredients", "tomatoes, rice");

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();
  const tomatoes = data.ingredients.find(
    (ingredient) => ingredient.name === "Tomatoes",
  );

  assert.equal(response.status, 200);
  assert.equal(data.ingredients.length, 6);
  assert.equal(tomatoes.source, "both");
  assert.ok(
    data.ingredients.some(
      (ingredient) =>
        ingredient.name === "Rice" && ingredient.source === "manual",
    ),
  );
});

test("returns no recipes instead of weak recommendations", async () => {
  const formData = new FormData();
  formData.append("ingredients", "corn");
  formData.append("cuisine", "Italian");
  formData.append("cuisineMode", "all");

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.cuisineMode, "all");
  assert.deepEqual(data.recipes, []);
  assert.match(data.recipeMessage, /No reliable recipes/);
});

test("returns reliable options across cuisines when coverage is sufficient", async () => {
  const formData = new FormData();
  formData.append(
    "ingredients",
    [
      "eggs",
      "tomatoes",
      "spinach",
      "cheddar cheese",
      "bell pepper",
      "rice",
      "beans",
      "corn",
      "onion",
      "garlic",
      "feta",
      "carrot",
      "soy sauce",
      "coconut milk",
      "curry paste",
      "potato",
      "yogurt",
      "cucumber",
      "chickpeas",
      "mushrooms",
      "tortillas",
    ].join(", "),
  );
  formData.append("cuisineMode", "all");

  const response = await fetch(`${BASE_URL}/api/analyze-fridge`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.recipes.length, 7);
  assert.deepEqual(
    data.recipes.map((recipe) => recipe.cuisine),
    [
      "Italian",
      "Mexican",
      "Indian",
      "Mediterranean",
      "Japanese",
      "Thai",
      "American",
    ],
  );
  assert.ok(data.recipes.every((recipe) => recipe.matchPercentage >= 67));
  assert.ok(
    data.recipes.every((recipe) => recipe.missingIngredients.length <= 1),
  );
  assert.ok(data.recipes.every((recipe) => recipe.instructions.length > 0));
});

test(
  "returns safe configuration errors when live provider keys are missing",
  async () => {
    const livePort = 3211;
    const liveBaseUrl = `http://${HOST}:${livePort}`;
    const liveServer = startNextServer(livePort, {
      SERVICE_MODE: "live",
      INGREDIENT_DETECTION_PROVIDER: "gemini",
      RECIPE_PROVIDER: "spoonacular",
      GEMINI_API_KEY: "",
      SPOONACULAR_API_KEY: "",
    });

    try {
      await waitForServer(
        liveBaseUrl,
        liveServer.process,
        liveServer.getOutput,
      );

      const imageFormData = new FormData();
      imageFormData.append(
        "images",
        createImageBlob("image/png"),
        "fridge.png",
      );
      const geminiResponse = await fetch(
        `${liveBaseUrl}/api/analyze-fridge`,
        {
          method: "POST",
          body: imageFormData,
        },
      );
      const geminiData = await geminiResponse.json();

      assert.equal(geminiResponse.status, 503);
      assert.equal(geminiData.provider, "Gemini");
      assert.equal(geminiData.retryable, false);
      assert.doesNotMatch(geminiData.error, /GEMINI_API_KEY/);

      const textFormData = new FormData();
      textFormData.append("ingredients", "eggs, tomatoes");
      const spoonacularResponse = await fetch(
        `${liveBaseUrl}/api/analyze-fridge`,
        {
          method: "POST",
          body: textFormData,
        },
      );
      const spoonacularData = await spoonacularResponse.json();

      assert.equal(spoonacularResponse.status, 503);
      assert.equal(spoonacularData.provider, "Spoonacular");
      assert.equal(spoonacularData.retryable, false);
      assert.doesNotMatch(spoonacularData.error, /SPOONACULAR_API_KEY/);
    } finally {
      await stopServer(liveServer.process);
    }
  },
  { timeout: 35_000 },
);

test(
  "maps fixture responses through both live provider adapters",
  async () => {
    const appPort = 3212;
    const providerPort = 3213;
    const liveBaseUrl = `http://${HOST}:${appPort}`;
    const providerBaseUrl = `http://${HOST}:${providerPort}`;
    const fixtureProvider = await startFixtureProviderServer(providerPort);
    const liveServer = startNextServer(appPort, {
      SERVICE_MODE: "live",
      INGREDIENT_DETECTION_PROVIDER: "gemini",
      RECIPE_PROVIDER: "spoonacular",
      GEMINI_API_KEY: "fixture-gemini-key",
      GEMINI_MODEL: "fixture-model",
      GEMINI_BASE_URL: providerBaseUrl,
      SPOONACULAR_API_KEY: "fixture-spoonacular-key",
      SPOONACULAR_BASE_URL: providerBaseUrl,
      PROVIDER_ALLOW_INSECURE_BASE_URLS: "true",
      PROVIDER_TIMEOUT_MS: "5000",
      RATE_LIMIT_REQUESTS: "100",
    });

    try {
      await waitForServer(
        liveBaseUrl,
        liveServer.process,
        liveServer.getOutput,
      );

      const formData = new FormData();
      formData.append(
        "images",
        createImageBlob("image/png"),
        "fridge.png",
      );
      formData.append("ingredients", "tomatoes");
      formData.append("cuisine", "Italian");

      const response = await fetch(`${liveBaseUrl}/api/analyze-fridge`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      assert.equal(response.status, 200);
      assert.deepEqual(
        data.ingredients.map((ingredient) => ingredient.name),
        ["Eggs", "Spinach", "Tomatoes"],
      );
      assert.equal(data.recipes.length, 1);
      assert.deepEqual(data.recipes[0], {
        id: "42",
        title: "Fixture Italian Egg Bowl",
        description: "A fixture recipe with eggs.",
        cuisine: "Italian",
        matchedIngredients: ["Eggs", "Tomatoes"],
        missingIngredients: ["rice"],
        matchPercentage: 67,
        instructions: [
          "Cook the eggs.",
          "Add the tomatoes and rice.",
        ],
        prepTimeMinutes: 10,
        cookTimeMinutes: 20,
        servings: 2,
      });
      assert.ok(
        fixtureProvider.requests.some((request) =>
          request.url?.includes("generateContent"),
        ),
      );

      const spoonacularRequest = fixtureProvider.requests.find((request) =>
        request.url?.startsWith("/recipes/complexSearch"),
      );
      assert.ok(spoonacularRequest);
      assert.equal(
        spoonacularRequest.headers["x-api-key"],
        "fixture-spoonacular-key",
      );
      assert.match(spoonacularRequest.url, /cuisine=Italian/);
      assert.match(spoonacularRequest.url, /fillIngredients=true/);
      assert.match(spoonacularRequest.url, /sort=min-missing-ingredients/);
      assert.match(spoonacularRequest.url, /ignorePantry=true/);
      assert.match(spoonacularRequest.url, /addRecipeInstructions=true/);
    } finally {
      await stopServer(liveServer.process);
      await stopHttpServer(fixtureProvider.server);
    }
  },
  { timeout: 35_000 },
);

test(
  "rate limits repeated analysis requests from one client",
  async () => {
    const rateLimitPort = 3214;
    const rateLimitBaseUrl = `http://${HOST}:${rateLimitPort}`;
    const rateLimitServer = startNextServer(rateLimitPort, {
      SERVICE_MODE: "mock",
      INGREDIENT_DETECTION_PROVIDER: "mock",
      RECIPE_PROVIDER: "mock",
      RATE_LIMIT_REQUESTS: "2",
      RATE_LIMIT_WINDOW_MS: "60000",
    });

    try {
      await waitForServer(
        rateLimitBaseUrl,
        rateLimitServer.process,
        rateLimitServer.getOutput,
      );

      const sendRequest = () => {
        const formData = new FormData();
        formData.append("ingredients", "eggs");

        return fetch(`${rateLimitBaseUrl}/api/analyze-fridge`, {
          method: "POST",
          headers: {
            "x-forwarded-for": "203.0.113.20",
          },
          body: formData,
        });
      };

      assert.equal((await sendRequest()).status, 200);
      assert.equal((await sendRequest()).status, 200);

      const limitedResponse = await sendRequest();
      const data = await limitedResponse.json();

      assert.equal(limitedResponse.status, 429);
      assert.equal(limitedResponse.headers.get("x-ratelimit-remaining"), "0");
      assert.ok(Number(limitedResponse.headers.get("retry-after")) >= 1);
      assert.match(data.error, /Too many analysis requests/);
    } finally {
      await stopServer(rateLimitServer.process);
    }
  },
  { timeout: 35_000 },
);

test(
  "falls back to grounded recipe generation for the supplied fridge ingredients",
  async () => {
    const appPort = 3215;
    const providerPort = 3216;
    const liveBaseUrl = `http://${HOST}:${appPort}`;
    const providerBaseUrl = `http://${HOST}:${providerPort}`;
    const fixtureProvider =
      await startGroundedRecipeFixtureServer(providerPort);
    const liveServer = startNextServer(appPort, {
      SERVICE_MODE: "live",
      INGREDIENT_DETECTION_PROVIDER: "mock",
      RECIPE_PROVIDER: "spoonacular",
      GEMINI_API_KEY: "fixture-gemini-key",
      GEMINI_MODEL: "fixture-model",
      GEMINI_BASE_URL: providerBaseUrl,
      SPOONACULAR_API_KEY: "fixture-spoonacular-key",
      SPOONACULAR_BASE_URL: providerBaseUrl,
      PROVIDER_ALLOW_INSECURE_BASE_URLS: "true",
      PROVIDER_TIMEOUT_MS: "5000",
      RATE_LIMIT_REQUESTS: "100",
    });

    try {
      await waitForServer(
        liveBaseUrl,
        liveServer.process,
        liveServer.getOutput,
      );

      const formData = new FormData();
      formData.append(
        "ingredients",
        [
          "Cheese",
          "Pickles",
          "Sauerkraut",
          "Quail eggs",
          "Milk",
          "Microgreens",
          "Lettuce",
          "Dill",
          "Cherry tomatoes",
          "Cucumber",
          "Raw meat",
          "Sausage",
          "Smoked ribs",
          "Cauliflower",
          "Cabbage",
          "Beetroot",
        ].join(", "),
      );
      formData.append("cuisineMode", "all");

      const response = await fetch(`${liveBaseUrl}/api/analyze-fridge`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      assert.equal(response.status, 200);
      assert.equal(data.recipes.length, 3);
      assert.deepEqual(
        data.recipes.map((recipe) => recipe.title),
        [
          "Quail Egg Garden Salad",
          "Sausage and Cabbage Skillet",
          "Italian-Style Cauliflower Cheese Bake",
        ],
      );
      assert.ok(
        data.recipes.every(
          (recipe) =>
            recipe.matchPercentage === 100 &&
            recipe.missingIngredients.length === 0 &&
            recipe.instructions.length >= 4,
        ),
      );
      assert.deepEqual(
        data.recipes.find(
          (recipe) => recipe.title === "Sausage and Cabbage Skillet",
        ).matchedIngredients,
        ["Sausage", "Cabbage", "Dill"],
      );
      assert.ok(
        fixtureProvider.requests.filter((request) =>
          request.url?.startsWith("/recipes/complexSearch"),
        ).length >= 1,
      );
      assert.ok(
        fixtureProvider.requests.some((request) =>
          request.url?.includes("generateContent"),
        ),
      );
    } finally {
      await stopServer(liveServer.process);
      await stopHttpServer(fixtureProvider.server);
    }
  },
  { timeout: 35_000 },
);

test(
  "surfaces a failed Gemini fallback when Spoonacular has no recipes",
  async () => {
    const appPort = 3217;
    const providerPort = 3218;
    const liveBaseUrl = `http://${HOST}:${appPort}`;
    const providerBaseUrl = `http://${HOST}:${providerPort}`;
    const fixtureProvider = await startGroundedRecipeFixtureServer(
      providerPort,
      { failGemini: true },
    );
    const liveServer = startNextServer(appPort, {
      SERVICE_MODE: "live",
      INGREDIENT_DETECTION_PROVIDER: "mock",
      RECIPE_PROVIDER: "spoonacular",
      GEMINI_API_KEY: "fixture-gemini-key",
      GEMINI_MODEL: "fixture-model",
      GEMINI_BASE_URL: providerBaseUrl,
      SPOONACULAR_API_KEY: "fixture-spoonacular-key",
      SPOONACULAR_BASE_URL: providerBaseUrl,
      PROVIDER_ALLOW_INSECURE_BASE_URLS: "true",
      PROVIDER_TIMEOUT_MS: "5000",
      RATE_LIMIT_REQUESTS: "100",
    });

    try {
      await waitForServer(
        liveBaseUrl,
        liveServer.process,
        liveServer.getOutput,
      );

      const formData = new FormData();
      formData.append("ingredients", "eggs, tomatoes, spinach");
      formData.append("cuisineMode", "all");

      const response = await fetch(`${liveBaseUrl}/api/analyze-fridge`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      assert.equal(response.status, 502);
      assert.equal(data.provider, "Gemini");
      assert.equal(data.retryable, true);
      assert.match(data.error, /Gemini could not complete/);
    } finally {
      await stopServer(liveServer.process);
      await stopHttpServer(fixtureProvider.server);
    }
  },
  { timeout: 35_000 },
);
