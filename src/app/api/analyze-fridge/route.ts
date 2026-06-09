import { NextResponse } from "next/server";
import { detectIngredients } from "@/lib/ingredientDetection";
import { getRecipeRecommendations } from "@/lib/recipeService";

const MAX_UPLOAD_COUNT = 5;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function POST(request: Request) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Request must use multipart form data." },
      { status: 400 },
    );
  }

  const images = formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File);

  if (images.length === 0) {
    return NextResponse.json(
      { error: "Upload at least one fridge image." },
      { status: 400 },
    );
  }

  if (images.length > MAX_UPLOAD_COUNT) {
    return NextResponse.json(
      { error: `Upload no more than ${MAX_UPLOAD_COUNT} images.` },
      { status: 400 },
    );
  }

  const invalidImage = images.find(
    (image) => !ALLOWED_IMAGE_TYPES.has(image.type),
  );

  if (invalidImage) {
    return NextResponse.json(
      {
        error:
          "Unsupported image type. Use JPG, JPEG, PNG, or WebP images only.",
      },
      { status: 415 },
    );
  }

  const cuisineValue = formData.get("cuisine");
  const cuisine =
    typeof cuisineValue === "string" && cuisineValue.trim()
      ? cuisineValue.trim()
      : "Flexible";
  const ingredients = await detectIngredients(images);
  const recipes = await getRecipeRecommendations(ingredients, cuisine);

  return NextResponse.json({
    cuisine,
    analyzedImages: images.length,
    ingredients,
    recipes,
  });
}
