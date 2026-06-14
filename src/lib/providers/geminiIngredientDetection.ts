import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getGeminiConfig, getProviderTimeoutMs } from "@/lib/providers/providerConfig";
import {
  normalizeProviderError,
  ProviderError,
} from "@/lib/providers/providerErrors";
import type { Ingredient } from "@/lib/types";

const geminiIngredientResponseSchema = z.object({
  ingredients: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        confidence: z.number().min(0).max(1),
      }),
    )
    .max(50),
});

const responseJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["ingredients"],
  properties: {
    ingredients: {
      type: "array",
      maxItems: 50,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "confidence"],
        properties: {
          name: {
            type: "string",
            description:
              "A concise, common ingredient name without quantities.",
          },
          confidence: {
            type: "number",
            minimum: 0,
            maximum: 1,
            description:
              "Confidence that the ingredient is visibly present in an image.",
          },
        },
      },
    },
  },
};

const DETECTION_PROMPT = [
  "Inspect all fridge images together.",
  "Return only edible ingredients or beverages that are visibly present.",
  "Use concise common names, merge duplicates across images, and do not infer",
  "hidden ingredients, brands, recipes, quantities, or pantry items that are",
  "not visible. Exclude containers and non-food objects.",
].join(" ");

function normalizeName(name: string) {
  const normalizedName = name.trim().replace(/\s+/g, " ");
  return normalizedName.charAt(0).toLocaleUpperCase() + normalizedName.slice(1);
}

export async function detectIngredientsWithGemini(
  images: File[],
): Promise<Ingredient[]> {
  const { apiKey, model, baseUrl } = getGeminiConfig();
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: baseUrl ? { baseUrl } : undefined,
  });

  try {
    const imageParts = await Promise.all(
      images.map(async (image) => ({
        inlineData: {
          mimeType: image.type,
          data: Buffer.from(await image.arrayBuffer()).toString("base64"),
        },
      })),
    );
    const response = await ai.models.generateContent({
      model,
      contents: [...imageParts, { text: DETECTION_PROMPT }],
      config: {
        abortSignal: AbortSignal.timeout(getProviderTimeoutMs()),
        temperature: 0.1,
        responseMimeType: "application/json",
        responseJsonSchema,
      },
    });

    if (!response.text) {
      throw new ProviderError({
        provider: "Gemini",
        message: "Gemini returned an empty ingredient response.",
        publicMessage: "Gemini did not return any ingredient data.",
        statusCode: 502,
        retryable: true,
      });
    }

    const parsedResponse = geminiIngredientResponseSchema.parse(
      JSON.parse(response.text),
    );
    const uniqueIngredients = new Map<string, Ingredient>();

    parsedResponse.ingredients.forEach((ingredient) => {
      const name = normalizeName(ingredient.name);
      const key = name.toLocaleLowerCase();
      const existingIngredient = uniqueIngredients.get(key);

      if (
        !existingIngredient ||
        ingredient.confidence > existingIngredient.confidence
      ) {
        uniqueIngredients.set(key, {
          name,
          confidence: ingredient.confidence,
          source: "image",
        });
      }
    });

    return Array.from(uniqueIngredients.values());
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError) {
      throw new ProviderError({
        provider: "Gemini",
        message: "Gemini returned an invalid ingredient response.",
        publicMessage: "Gemini returned ingredient data in an unexpected format.",
        statusCode: 502,
        retryable: true,
        cause: error,
      });
    }

    throw normalizeProviderError("Gemini", error);
  }
}
