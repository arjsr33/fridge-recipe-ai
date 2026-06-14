import { detectIngredientsWithGemini } from "@/lib/providers/geminiIngredientDetection";
import { getIngredientDetectionProvider } from "@/lib/providers/providerConfig";
import type { Ingredient } from "@/lib/types";

export const MAX_MANUAL_INGREDIENTS = 30;
export const MAX_MANUAL_INGREDIENT_TEXT_LENGTH = 1000;

const MOCK_INGREDIENTS: Ingredient[] = [
  { name: "Tomatoes", confidence: 0.98, source: "image" },
  { name: "Spinach", confidence: 0.94, source: "image" },
  { name: "Eggs", confidence: 0.92, source: "image" },
  { name: "Cheddar cheese", confidence: 0.89, source: "image" },
  { name: "Bell pepper", confidence: 0.86, source: "image" },
];

async function detectIngredientsWithMock(
  images: File[],
): Promise<Ingredient[]> {
  const confidenceBoost = Math.min(Math.max(images.length - 1, 0) * 0.005, 0.02);

  return MOCK_INGREDIENTS.map((ingredient) => ({
    ...ingredient,
    confidence: Math.min(ingredient.confidence + confidenceBoost, 0.99),
  }));
}

export async function detectIngredients(images: File[]): Promise<Ingredient[]> {
  if (getIngredientDetectionProvider() === "gemini") {
    return detectIngredientsWithGemini(images);
  }

  return detectIngredientsWithMock(images);
}

export function parseManualIngredients(entries: string[]): string[] {
  const ingredients = entries
    .flatMap((entry) => entry.split(/[,;\n]/))
    .map((ingredient) =>
      ingredient
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
        .trim()
        .replace(/\s+/g, " "),
    )
    .filter(Boolean);
  const uniqueIngredients = new Map<string, string>();

  ingredients.forEach((ingredient) => {
    const key = ingredient.toLocaleLowerCase();

    if (!uniqueIngredients.has(key)) {
      uniqueIngredients.set(
        key,
        ingredient.charAt(0).toLocaleUpperCase() + ingredient.slice(1),
      );
    }
  });

  return Array.from(uniqueIngredients.values());
}

export function mergeIngredients(
  detectedIngredients: Ingredient[],
  manualIngredientNames: string[],
): Ingredient[] {
  const mergedIngredients = new Map<string, Ingredient>();

  detectedIngredients.forEach((ingredient) => {
    mergedIngredients.set(ingredient.name.toLocaleLowerCase(), ingredient);
  });

  manualIngredientNames.forEach((name) => {
    const key = name.toLocaleLowerCase();
    const detectedIngredient = mergedIngredients.get(key);

    mergedIngredients.set(key, {
      name: detectedIngredient?.name ?? name,
      confidence: 1,
      source: detectedIngredient ? "both" : "manual",
    });
  });

  return Array.from(mergedIngredients.values());
}
