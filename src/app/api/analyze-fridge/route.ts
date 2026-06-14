import { NextResponse } from "next/server";
import { CUISINES, isCuisine } from "@/lib/cuisines";
import {
  detectIngredients,
  MAX_MANUAL_INGREDIENTS,
  MAX_MANUAL_INGREDIENT_TEXT_LENGTH,
  mergeIngredients,
  parseManualIngredients,
} from "@/lib/ingredientDetection";
import { getRecipeRecommendations } from "@/lib/recipeService";
import { ProviderError } from "@/lib/providers/providerErrors";
import { checkRateLimit, type RateLimitResult } from "@/lib/security/rateLimit";
import type { CuisineMode } from "@/lib/types";
import {
  ALLOWED_IMAGE_TYPES,
  formatMegabytes,
  hasValidImageSignature,
  MAX_IMAGE_SIZE_BYTES,
  MAX_REQUEST_BODY_SIZE_BYTES,
  MAX_TOTAL_IMAGE_SIZE_BYTES,
  MAX_UPLOAD_COUNT,
} from "@/lib/uploadLimits";

export const runtime = "nodejs";
export const maxDuration = 60;

function jsonResponse(
  body: unknown,
  status = 200,
  rateLimit?: RateLimitResult,
) {
  const headers = new Headers({
    "Cache-Control": "private, no-store, max-age=0",
  });

  if (rateLimit) {
    headers.set("X-RateLimit-Limit", String(rateLimit.limit));
    headers.set("X-RateLimit-Remaining", String(rateLimit.remaining));
    headers.set(
      "X-RateLimit-Reset",
      String(Math.ceil(rateLimit.resetAt / 1000)),
    );

    if (!rateLimit.allowed) {
      headers.set(
        "Retry-After",
        String(Math.max(Math.ceil((rateLimit.resetAt - Date.now()) / 1000), 1)),
      );
    }
  }

  return NextResponse.json(body, { status, headers });
}

function hasAllowedOrigin(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin) {
    return true;
  }

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const rateLimit = checkRateLimit(request);

  if (!rateLimit.allowed) {
    return jsonResponse(
      { error: "Too many analysis requests. Please wait and try again." },
      429,
      rateLimit,
    );
  }

  if (!hasAllowedOrigin(request)) {
    return jsonResponse(
      { error: "Cross-origin analysis requests are not allowed." },
      403,
      rateLimit,
    );
  }

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";

  if (!contentType.startsWith("multipart/form-data;")) {
    return jsonResponse(
      { error: "Request must use multipart form data." },
      415,
      rateLimit,
    );
  }

  const contentLength = Number.parseInt(
    request.headers.get("content-length") ?? "",
    10,
  );

  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_REQUEST_BODY_SIZE_BYTES
  ) {
    return jsonResponse(
      {
        error: `The complete request must be smaller than ${formatMegabytes(
          MAX_REQUEST_BODY_SIZE_BYTES,
        )}.`,
      },
      413,
      rateLimit,
    );
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return jsonResponse(
      { error: "Request must contain valid multipart form data." },
      400,
      rateLimit,
    );
  }

  const imageEntries = formData.getAll("images");

  if (imageEntries.some((entry) => !(entry instanceof File))) {
    return jsonResponse(
      { error: "The images field must contain files only." },
      400,
      rateLimit,
    );
  }

  const images = imageEntries as File[];
  const manualIngredientEntries = formData
    .getAll("ingredients")
    .filter((entry): entry is string => typeof entry === "string");
  const manualIngredientTextLength = manualIngredientEntries.reduce(
    (total, entry) => total + entry.length,
    0,
  );

  if (
    manualIngredientTextLength > MAX_MANUAL_INGREDIENT_TEXT_LENGTH
  ) {
    return jsonResponse(
      {
        error: `Text ingredients must be ${MAX_MANUAL_INGREDIENT_TEXT_LENGTH} characters or fewer.`,
      },
      400,
      rateLimit,
    );
  }

  const manualIngredientNames = parseManualIngredients(
    manualIngredientEntries,
  );

  if (images.length > MAX_UPLOAD_COUNT) {
    return jsonResponse(
      { error: `Upload no more than ${MAX_UPLOAD_COUNT} images.` },
      400,
      rateLimit,
    );
  }

  const invalidImage = images.find(
    (image) => !ALLOWED_IMAGE_TYPES.has(image.type),
  );

  if (invalidImage) {
    return jsonResponse(
      {
        error:
          "Unsupported image type. Use JPG, JPEG, PNG, or WebP images only.",
      },
      415,
      rateLimit,
    );
  }

  const oversizedImage = images.find(
    (image) => image.size > MAX_IMAGE_SIZE_BYTES,
  );

  if (oversizedImage) {
    return jsonResponse(
      {
        error: `Each image must be ${formatMegabytes(
          MAX_IMAGE_SIZE_BYTES,
        )} or smaller.`,
      },
      413,
      rateLimit,
    );
  }

  const totalImageSize = images.reduce((sum, image) => sum + image.size, 0);

  if (totalImageSize > MAX_TOTAL_IMAGE_SIZE_BYTES) {
    return jsonResponse(
      {
        error: `All images together must be ${formatMegabytes(
          MAX_TOTAL_IMAGE_SIZE_BYTES,
        )} or smaller.`,
      },
      413,
      rateLimit,
    );
  }

  const imageSignatures = await Promise.all(
    images.map((image) => hasValidImageSignature(image)),
  );

  if (imageSignatures.some((isValid) => !isValid)) {
    return jsonResponse(
      {
        error:
          "An uploaded file does not match its declared image format.",
      },
      415,
      rateLimit,
    );
  }

  if (manualIngredientNames.length > MAX_MANUAL_INGREDIENTS) {
    return jsonResponse(
      {
        error: `Add no more than ${MAX_MANUAL_INGREDIENTS} text ingredients.`,
      },
      400,
      rateLimit,
    );
  }

  if (manualIngredientNames.some((ingredient) => ingredient.length > 60)) {
    return jsonResponse(
      { error: "Each text ingredient must be 60 characters or fewer." },
      400,
      rateLimit,
    );
  }

  if (images.length === 0 && manualIngredientNames.length === 0) {
    return jsonResponse(
      { error: "Upload a fridge image or add ingredients as text." },
      400,
      rateLimit,
    );
  }

  const cuisineValue = formData.get("cuisine");

  if (
    cuisineValue !== null &&
    (typeof cuisineValue !== "string" || !isCuisine(cuisineValue))
  ) {
    return jsonResponse(
      { error: "Choose a supported cuisine." },
      400,
      rateLimit,
    );
  }

  const cuisine =
    typeof cuisineValue === "string" && isCuisine(cuisineValue)
      ? cuisineValue
      : "Italian";
  const cuisineModeValue = formData.get("cuisineMode");

  if (
    cuisineModeValue !== null &&
    cuisineModeValue !== "selected" &&
    cuisineModeValue !== "all"
  ) {
    return jsonResponse(
      { error: "Cuisine mode must be selected or all." },
      400,
      rateLimit,
    );
  }

  const cuisineMode: CuisineMode =
    cuisineModeValue === "all" ? "all" : "selected";
  const requestedCuisines =
    cuisineMode === "all" ? [...CUISINES] : [cuisine];

  try {
    const detectedIngredients =
      images.length > 0 ? await detectIngredients(images) : [];
    const ingredients = mergeIngredients(
      detectedIngredients,
      manualIngredientNames,
    );
    const recipes = await getRecipeRecommendations(
      ingredients,
      requestedCuisines,
      cuisineMode === "all" ? 1 : 2,
    );
    const recipeMessage =
      recipes.length > 0
        ? `Found ${recipes.length} reliable ${
            recipes.length === 1 ? "recipe" : "recipes"
          } based on the identified ingredients.`
        : cuisineMode === "all"
          ? "No reliable recipes can be made closely enough from the identified ingredients yet."
          : `No reliable ${cuisine} recipes can be made closely enough from the identified ingredients yet.`;

    return jsonResponse(
      {
        cuisine,
        cuisineMode,
        analyzedImages: images.length,
        manualIngredients: manualIngredientNames.length,
        ingredients,
        recipes,
        recipeMessage,
      },
      200,
      rateLimit,
    );
  } catch (error) {
    if (error instanceof ProviderError) {
      console.error(`${error.provider} provider error: ${error.message}`);

      return jsonResponse(
        {
          error: error.publicMessage,
          provider: error.provider,
          retryable: error.retryable,
        },
        error.statusCode,
        rateLimit,
      );
    }

    const errorName = error instanceof Error ? error.name : typeof error;
    console.error(`Unexpected analyze-fridge error (${errorName}).`);

    return jsonResponse(
      { error: "The fridge analysis could not be completed." },
      500,
      rateLimit,
    );
  }
}
