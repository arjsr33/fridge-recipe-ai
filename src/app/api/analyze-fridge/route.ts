import { NextResponse } from "next/server";

const MAX_UPLOAD_COUNT = 5;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const mockIngredients = [
  { name: "Tomatoes", confidence: 0.98 },
  { name: "Spinach", confidence: 0.94 },
  { name: "Eggs", confidence: 0.92 },
  { name: "Cheddar cheese", confidence: 0.89 },
  { name: "Bell pepper", confidence: 0.86 },
];

function createMockRecipes(cuisine: string) {
  return [
    {
      id: "garden-skillet",
      title: `${cuisine} Garden Skillet`,
      description:
        "A quick one-pan meal with eggs, vegetables, and melted cheddar.",
      cuisine,
      matchedIngredients: ["Eggs", "Tomatoes", "Spinach", "Cheddar cheese"],
      missingIngredients: ["Olive oil"],
      prepTimeMinutes: 10,
      cookTimeMinutes: 15,
      servings: 2,
    },
    {
      id: "stuffed-peppers",
      title: `${cuisine} Stuffed Peppers`,
      description:
        "Roasted bell peppers filled with seasoned vegetables and cheese.",
      cuisine,
      matchedIngredients: ["Bell pepper", "Tomatoes", "Spinach", "Cheddar cheese"],
      missingIngredients: ["Rice"],
      prepTimeMinutes: 15,
      cookTimeMinutes: 30,
      servings: 4,
    },
  ];
}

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

  return NextResponse.json({
    cuisine,
    analyzedImages: images.length,
    ingredients: mockIngredients,
    recipes: createMockRecipes(cuisine),
  });
}
