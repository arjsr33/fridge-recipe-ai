import type { Ingredient } from "@/lib/types";

const MOCK_INGREDIENTS: Ingredient[] = [
  { name: "Tomatoes", confidence: 0.98 },
  { name: "Spinach", confidence: 0.94 },
  { name: "Eggs", confidence: 0.92 },
  { name: "Cheddar cheese", confidence: 0.89 },
  { name: "Bell pepper", confidence: 0.86 },
];

export async function detectIngredients(images: File[]): Promise<Ingredient[]> {
  const confidenceBoost = Math.min(Math.max(images.length - 1, 0) * 0.005, 0.02);

  return MOCK_INGREDIENTS.map((ingredient) => ({
    ...ingredient,
    confidence: Math.min(ingredient.confidence + confidenceBoost, 0.99),
  }));
}
