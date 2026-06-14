import type { Cuisine } from "@/lib/cuisines";
import { getRecipeProvider } from "@/lib/providers/providerConfig";
import { getRecipesFromGemini } from "@/lib/providers/geminiRecipeService";
import { ProviderError } from "@/lib/providers/providerErrors";
import { getRecipesFromSpoonacular } from "@/lib/providers/spoonacularRecipeService";
import { makeRecipeReliable } from "@/lib/recipeReliability";
import type { Ingredient, Recipe } from "@/lib/types";

type RecipeTemplate = Omit<
  Recipe,
  "matchedIngredients" | "missingIngredients" | "matchPercentage"
> & {
  candidateIngredients: string[];
  pantryIngredients: string[];
};

const MOCK_RECIPE_TEMPLATES: RecipeTemplate[] = [
  {
    id: "italian-frittata",
    title: "Italian Tomato Spinach Frittata",
    description:
      "A stovetop egg dish with tender greens, tomatoes, and melted cheese.",
    cuisine: "Italian",
    candidateIngredients: [
      "Eggs",
      "Tomatoes",
      "Spinach",
      "Cheddar cheese",
      "Onion",
    ],
    pantryIngredients: ["Olive oil"],
    instructions: [
      "Whisk the eggs with a pinch of salt and pepper.",
      "Cook the spinach, tomatoes, and onion in olive oil until softened.",
      "Pour in the eggs, scatter over the cheese, and cook on low until nearly set.",
      "Cover the pan for the final few minutes, then slice and serve.",
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 18,
    servings: 3,
  },
  {
    id: "italian-pepper-pasta",
    title: "Italian Cheesy Pepper Pasta",
    description:
      "A simple tomato pasta with sweet peppers and a creamy cheese finish.",
    cuisine: "Italian",
    candidateIngredients: [
      "Pasta",
      "Bell pepper",
      "Tomatoes",
      "Cheddar cheese",
      "Garlic",
    ],
    pantryIngredients: ["Italian herbs"],
    instructions: [
      "Cook the pasta until tender, reserving a little cooking water.",
      "Saute the bell pepper and garlic until soft, then add the tomatoes and herbs.",
      "Toss in the pasta with a splash of cooking water.",
      "Stir through the cheese until melted and serve hot.",
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 20,
    servings: 4,
  },
  {
    id: "mexican-breakfast-tacos",
    title: "Mexican Breakfast Tacos",
    description:
      "Soft tortillas filled with eggs, vegetables, cheese, and warm spices.",
    cuisine: "Mexican",
    candidateIngredients: [
      "Eggs",
      "Tomatoes",
      "Bell pepper",
      "Cheddar cheese",
      "Tortillas",
    ],
    pantryIngredients: ["Cumin"],
    instructions: [
      "Cook the bell pepper and tomatoes in a lightly oiled skillet.",
      "Add the eggs and cumin, then scramble until just set.",
      "Warm the tortillas in a dry pan.",
      "Fill each tortilla with the egg mixture and cheddar cheese.",
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 15,
    servings: 3,
  },
  {
    id: "mexican-rice-bowl",
    title: "Mexican Vegetable Rice Bowl",
    description:
      "A colorful rice bowl layered with beans, vegetables, and fresh tomato.",
    cuisine: "Mexican",
    candidateIngredients: ["Rice", "Beans", "Tomatoes", "Bell pepper", "Corn"],
    pantryIngredients: ["Lime"],
    instructions: [
      "Cook the rice according to its package directions.",
      "Warm the beans and corn with the bell pepper and tomatoes.",
      "Divide the rice between bowls and spoon over the vegetable mixture.",
      "Finish with lime juice and serve.",
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 22,
    servings: 4,
  },
  {
    id: "indian-palak-eggs",
    title: "Indian Palak Egg Curry",
    description:
      "Eggs simmered in a gently spiced spinach and tomato sauce.",
    cuisine: "Indian",
    candidateIngredients: ["Eggs", "Spinach", "Tomatoes", "Onion", "Garlic"],
    pantryIngredients: ["Garam masala"],
    instructions: [
      "Boil the eggs, cool them, peel them, and cut them in half.",
      "Cook the onion and garlic until soft, then add tomatoes and garam masala.",
      "Stir in the spinach and cook until it forms a thick sauce.",
      "Add the eggs, simmer for five minutes, and serve.",
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 25,
    servings: 4,
  },
  {
    id: "indian-aloo-pepper",
    title: "Indian Aloo Pepper Masala",
    description:
      "Potatoes and peppers cooked in a quick tomato-based masala.",
    cuisine: "Indian",
    candidateIngredients: [
      "Potato",
      "Bell pepper",
      "Tomatoes",
      "Onion",
      "Yogurt",
    ],
    pantryIngredients: ["Curry powder"],
    instructions: [
      "Cut the potatoes and bell pepper into bite-sized pieces.",
      "Cook the onion with curry powder until fragrant, then add the tomatoes.",
      "Add the potatoes with a splash of water and simmer until nearly tender.",
      "Add the pepper and yogurt, then cook until the sauce is thick.",
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 30,
    servings: 4,
  },
  {
    id: "mediterranean-omelette",
    title: "Mediterranean Garden Omelette",
    description:
      "A vegetable-packed omelette with tomatoes, greens, peppers, and cheese.",
    cuisine: "Mediterranean",
    candidateIngredients: ["Eggs", "Spinach", "Tomatoes", "Bell pepper", "Feta"],
    pantryIngredients: ["Olive oil"],
    instructions: [
      "Whisk the eggs with salt and pepper.",
      "Cook the spinach, tomatoes, and bell pepper in olive oil until tender.",
      "Pour over the eggs and cook gently, lifting the edges as they set.",
      "Add the feta, fold the omelette, and serve.",
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 12,
    servings: 2,
  },
  {
    id: "mediterranean-rice-bowl",
    title: "Mediterranean Chickpea Rice Bowl",
    description:
      "A fresh rice bowl with chickpeas, crisp vegetables, and leafy greens.",
    cuisine: "Mediterranean",
    candidateIngredients: [
      "Rice",
      "Tomatoes",
      "Cucumber",
      "Chickpeas",
      "Spinach",
    ],
    pantryIngredients: ["Lemon"],
    instructions: [
      "Cook the rice and allow it to cool slightly.",
      "Warm the chickpeas, then combine them with tomatoes, cucumber, and spinach.",
      "Divide the rice between bowls and add the chickpea mixture.",
      "Squeeze over lemon juice and season before serving.",
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 20,
    servings: 4,
  },
  {
    id: "japanese-egg-rice",
    title: "Japanese Egg and Vegetable Rice",
    description:
      "A fast rice bowl topped with soft egg and lightly seasoned vegetables.",
    cuisine: "Japanese",
    candidateIngredients: ["Eggs", "Rice", "Spinach", "Carrot", "Soy sauce"],
    pantryIngredients: ["Sesame oil"],
    instructions: [
      "Cook the rice and keep it warm.",
      "Cook the carrot and spinach in sesame oil until just tender.",
      "Fry or softly scramble the eggs.",
      "Serve the vegetables and eggs over rice with soy sauce.",
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 18,
    servings: 2,
  },
  {
    id: "japanese-donburi",
    title: "Japanese Vegetable Donburi",
    description:
      "A comforting rice bowl with mushrooms, peppers, onion, and egg.",
    cuisine: "Japanese",
    candidateIngredients: ["Rice", "Bell pepper", "Mushrooms", "Onion", "Eggs"],
    pantryIngredients: ["Soy sauce"],
    instructions: [
      "Cook the rice and divide it between serving bowls.",
      "Cook the mushrooms, bell pepper, and onion until browned and tender.",
      "Add the eggs and cook until just set.",
      "Season with soy sauce and spoon the mixture over the rice.",
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 20,
    servings: 3,
  },
  {
    id: "thai-basil-stir-fry",
    title: "Thai-Style Egg and Pepper Stir-Fry",
    description:
      "A quick savory stir-fry served over rice with peppers and aromatic onion.",
    cuisine: "Thai",
    candidateIngredients: ["Eggs", "Bell pepper", "Onion", "Garlic", "Rice"],
    pantryIngredients: ["Soy sauce"],
    instructions: [
      "Cook the rice and keep it warm.",
      "Stir-fry the onion, garlic, and bell pepper until crisp-tender.",
      "Add the eggs and stir until cooked through.",
      "Season with soy sauce and serve over the rice.",
    ],
    prepTimeMinutes: 12,
    cookTimeMinutes: 15,
    servings: 3,
  },
  {
    id: "thai-coconut-curry",
    title: "Thai Vegetable Coconut Curry",
    description:
      "A creamy vegetable curry with peppers, tomatoes, and spinach.",
    cuisine: "Thai",
    candidateIngredients: [
      "Coconut milk",
      "Bell pepper",
      "Tomatoes",
      "Spinach",
      "Rice",
    ],
    pantryIngredients: ["Curry paste"],
    instructions: [
      "Cook the rice according to its package directions.",
      "Fry the curry paste briefly, then stir in the coconut milk.",
      "Add the bell pepper and tomatoes and simmer until tender.",
      "Stir in the spinach, then serve the curry over rice.",
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 25,
    servings: 4,
  },
  {
    id: "american-garden-skillet",
    title: "American Garden Breakfast Skillet",
    description:
      "A quick one-pan meal with eggs, vegetables, and melted cheddar.",
    cuisine: "American",
    candidateIngredients: [
      "Eggs",
      "Tomatoes",
      "Spinach",
      "Cheddar cheese",
      "Bell pepper",
    ],
    pantryIngredients: ["Olive oil"],
    instructions: [
      "Chop the tomatoes, spinach, and bell pepper.",
      "Cook the vegetables in olive oil until the pepper is tender.",
      "Add the eggs and stir gently until almost set.",
      "Top with cheddar, cover until melted, and serve.",
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    servings: 2,
  },
  {
    id: "american-stuffed-peppers",
    title: "American Cheesy Stuffed Peppers",
    description:
      "Roasted bell peppers filled with rice, tomato, onion, and cheese.",
    cuisine: "American",
    candidateIngredients: [
      "Bell pepper",
      "Rice",
      "Tomatoes",
      "Cheddar cheese",
      "Onion",
    ],
    pantryIngredients: ["Dried herbs"],
    instructions: [
      "Heat the oven to 190 C and halve the bell peppers.",
      "Mix cooked rice with tomatoes, onion, cheddar, and dried herbs.",
      "Fill the pepper halves and arrange them in a baking dish.",
      "Bake until the peppers are tender and the cheese is browned.",
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 30,
    servings: 4,
  },
];

function normalizeIngredient(name: string) {
  return name.toLocaleLowerCase();
}

async function getMockRecipeRecommendations(
  ingredients: Ingredient[],
  cuisines: Cuisine[],
  recipesPerCuisine: number,
): Promise<Recipe[]> {
  const detectedIngredients = new Map(
    ingredients.map((ingredient) => [
      normalizeIngredient(ingredient.name),
      ingredient.name,
    ]),
  );

  return cuisines.flatMap((cuisine) =>
    MOCK_RECIPE_TEMPLATES.filter(
      (template) => template.cuisine === cuisine,
    )
      .map((template) => ({
        template,
        score: template.candidateIngredients.filter((ingredient) =>
          detectedIngredients.has(normalizeIngredient(ingredient)),
        ).length,
      }))
      .filter(({ score }) => score > 0)
      .sort(
        (left, right) =>
          right.score - left.score ||
          left.template.cookTimeMinutes - right.template.cookTimeMinutes,
      )
      .map(({ template }) => {
        const { candidateIngredients, pantryIngredients, ...recipe } = template;
        const matchedIngredients = candidateIngredients
          .filter((ingredient) =>
            detectedIngredients.has(normalizeIngredient(ingredient)),
          )
          .map(
            (ingredient) =>
              detectedIngredients.get(normalizeIngredient(ingredient)) ??
              ingredient,
          );
        const missingIngredients = [
          ...candidateIngredients.filter(
            (ingredient) =>
              !detectedIngredients.has(normalizeIngredient(ingredient)),
          ),
          ...pantryIngredients,
        ];

        return makeRecipeReliable({
          ...recipe,
          matchedIngredients,
          missingIngredients,
          matchPercentage: 0,
        }, ingredients);
      })
      .filter((recipe): recipe is Recipe => recipe !== null)
      .sort(
        (left, right) =>
          right.matchPercentage - left.matchPercentage ||
          left.missingIngredients.length - right.missingIngredients.length ||
          left.cookTimeMinutes - right.cookTimeMinutes,
      )
      .slice(0, recipesPerCuisine),
  );
}

function mergeRecipeResults(
  primaryRecipes: Recipe[],
  generatedRecipes: Recipe[],
  cuisines: Cuisine[],
  recipesPerCuisine: number,
) {
  const allowedCuisines = new Set(cuisines);
  const cuisineCounts = new Map<Cuisine, number>();
  const seenTitles = new Set<string>();

  return [...primaryRecipes, ...generatedRecipes].filter((recipe) => {
    const titleKey = recipe.title.toLocaleLowerCase();
    const cuisineCount = cuisineCounts.get(recipe.cuisine) ?? 0;

    if (
      !allowedCuisines.has(recipe.cuisine) ||
      seenTitles.has(titleKey) ||
      cuisineCount >= recipesPerCuisine
    ) {
      return false;
    }

    seenTitles.add(titleKey);
    cuisineCounts.set(recipe.cuisine, cuisineCount + 1);
    return true;
  });
}

export async function getRecipeRecommendations(
  ingredients: Ingredient[],
  cuisines: Cuisine[],
  recipesPerCuisine: number,
): Promise<Recipe[]> {
  const provider = getRecipeProvider();

  if (provider === "gemini") {
    return getRecipesFromGemini(
      ingredients,
      cuisines,
      recipesPerCuisine,
    );
  }

  if (provider === "spoonacular") {
    let spoonacularRecipes: Recipe[];

    try {
      spoonacularRecipes = await getRecipesFromSpoonacular(
        ingredients,
        cuisines,
        recipesPerCuisine,
      );
    } catch (error) {
      if (
        process.env.GEMINI_API_KEY?.trim() &&
        error instanceof ProviderError &&
        error.retryable
      ) {
        return getRecipesFromGemini(
          ingredients,
          cuisines,
          recipesPerCuisine,
        );
      }

      throw error;
    }

    if (!process.env.GEMINI_API_KEY?.trim()) {
      return spoonacularRecipes;
    }

    const cuisineCounts = new Map<Cuisine, number>();

    spoonacularRecipes.forEach((recipe) => {
      cuisineCounts.set(
        recipe.cuisine,
        (cuisineCounts.get(recipe.cuisine) ?? 0) + 1,
      );
    });
    const cuisinesNeedingRecipes = cuisines.filter(
      (cuisine) =>
        (cuisineCounts.get(cuisine) ?? 0) < recipesPerCuisine,
    );

    if (cuisinesNeedingRecipes.length === 0) {
      return spoonacularRecipes;
    }

    try {
      const generatedRecipes = await getRecipesFromGemini(
        ingredients,
        cuisinesNeedingRecipes,
        recipesPerCuisine,
      );

      return mergeRecipeResults(
        spoonacularRecipes,
        generatedRecipes,
        cuisines,
        recipesPerCuisine,
      );
    } catch (error) {
      if (spoonacularRecipes.length === 0) {
        throw error;
      }

      return spoonacularRecipes;
    }
  }

  return getMockRecipeRecommendations(
    ingredients,
    cuisines,
    recipesPerCuisine,
  );
}
