import {
  missingProviderKey,
  ProviderError,
  type ProviderName,
} from "@/lib/providers/providerErrors";

export type IngredientDetectionProvider = "mock" | "gemini";
export type RecipeProvider = "mock" | "spoonacular" | "gemini";
export type PublicProviderStatus = {
  mode: "mock" | "mixed" | "live";
  label: string;
  description: string;
};

const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_CACHE_TTL_MS = 5 * 60_000;

function isLiveMode() {
  return process.env.SERVICE_MODE?.trim().toLowerCase() === "live";
}

function parseProvider<T extends string>(
  value: string | undefined,
  allowedValues: readonly T[],
  fallback: T,
  variableName: string,
  provider: ProviderName,
) {
  const normalizedValue = value?.trim().toLowerCase();

  if (!normalizedValue) {
    return fallback;
  }

  if (allowedValues.includes(normalizedValue as T)) {
    return normalizedValue as T;
  }

  throw new ProviderError({
    provider,
    message: `${variableName} must be one of: ${allowedValues.join(", ")}.`,
    publicMessage: `${provider} has an invalid server configuration.`,
    statusCode: 503,
  });
}

function parsePositiveInteger(
  value: string | undefined,
  fallback: number,
  maximum: number,
) {
  const parsedValue = Number.parseInt(value ?? "", 10);

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return fallback;
  }

  return Math.min(parsedValue, maximum);
}

function getTrustedBaseUrl(
  value: string | undefined,
  fallback: string | undefined,
  provider: ProviderName,
) {
  const configuredValue = value?.trim() || fallback;

  if (!configuredValue) {
    return undefined;
  }

  let url: URL;

  try {
    url = new URL(configuredValue);
  } catch {
    throw new ProviderError({
      provider,
      message: `${provider} base URL is invalid.`,
      publicMessage: `${provider} has an invalid server configuration.`,
      statusCode: 503,
    });
  }

  const allowInsecureUrl =
    process.env.PROVIDER_ALLOW_INSECURE_BASE_URLS === "true";

  if (
    url.protocol !== "https:" &&
    !(allowInsecureUrl && url.protocol === "http:")
  ) {
    throw new ProviderError({
      provider,
      message: `${provider} base URL must use HTTPS.`,
      publicMessage: `${provider} has an invalid server configuration.`,
      statusCode: 503,
    });
  }

  if (url.username || url.password) {
    throw new ProviderError({
      provider,
      message: `${provider} base URL must not contain credentials.`,
      publicMessage: `${provider} has an invalid server configuration.`,
      statusCode: 503,
    });
  }

  return url.toString().replace(/\/$/, "");
}

export function getIngredientDetectionProvider(): IngredientDetectionProvider {
  return parseProvider(
    process.env.INGREDIENT_DETECTION_PROVIDER,
    ["mock", "gemini"] as const,
    isLiveMode() ? "gemini" : "mock",
    "INGREDIENT_DETECTION_PROVIDER",
    "Gemini",
  );
}

export function getRecipeProvider(): RecipeProvider {
  return parseProvider(
    process.env.RECIPE_PROVIDER,
    ["mock", "spoonacular", "gemini"] as const,
    isLiveMode() ? "spoonacular" : "mock",
    "RECIPE_PROVIDER",
    "Spoonacular",
  );
}

export function getPublicProviderStatus(): PublicProviderStatus {
  const ingredientProvider = getIngredientDetectionProvider();
  const recipeProvider = getRecipeProvider();

  if (
    ingredientProvider === "gemini" &&
    (recipeProvider === "spoonacular" || recipeProvider === "gemini")
  ) {
    return {
      mode: "live",
      label: "Live APIs",
      description:
        recipeProvider === "gemini"
          ? "Gemini ingredient detection and grounded recipe generation are enabled."
          : "Gemini ingredient detection, Spoonacular search, and Gemini recipe fallback are enabled.",
    };
  }

  if (ingredientProvider === "mock" && recipeProvider === "mock") {
    return {
      mode: "mock",
      label: "Mock powered",
      description: "Mock ingredient detection and recipe services are enabled.",
    };
  }

  return {
    mode: "mixed",
    label: "Mixed providers",
    description:
      ingredientProvider === "gemini"
        ? "Gemini ingredient detection is live; recipes are mocked."
        : recipeProvider === "gemini"
          ? "Ingredient detection is mocked; Gemini recipes are live."
          : "Ingredient detection is mocked; Spoonacular recipes are live.",
  };
}

export function getProviderTimeoutMs() {
  return parsePositiveInteger(
    process.env.PROVIDER_TIMEOUT_MS,
    DEFAULT_TIMEOUT_MS,
    60_000,
  );
}

export function getRecipeCacheTtlMs() {
  return parsePositiveInteger(
    process.env.RECIPE_CACHE_TTL_MS,
    DEFAULT_CACHE_TTL_MS,
    60 * 60_000,
  );
}

export function getGeminiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw missingProviderKey("Gemini", "GEMINI_API_KEY");
  }

  return {
    apiKey,
    model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash",
    recipeModel:
      process.env.GEMINI_RECIPE_MODEL?.trim() ||
      process.env.GEMINI_MODEL?.trim() ||
      "gemini-3.5-flash",
    baseUrl: getTrustedBaseUrl(
      process.env.GEMINI_BASE_URL,
      undefined,
      "Gemini",
    ),
  };
}

export function getSpoonacularConfig() {
  const apiKey = process.env.SPOONACULAR_API_KEY?.trim();

  if (!apiKey) {
    throw missingProviderKey("Spoonacular", "SPOONACULAR_API_KEY");
  }

  return {
    apiKey,
    baseUrl: getTrustedBaseUrl(
      process.env.SPOONACULAR_BASE_URL,
      "https://api.spoonacular.com",
      "Spoonacular",
    ) as string,
  };
}
