# AI Fridge Recipe Recommendation System

Read PROJECT_PLAN.md first.

## Project

Build a Next.js website.

Users can:

1. Upload fridge photos.
2. Select cuisine.
3. Analyze fridge.
4. View ingredients.
5. View recipe recommendations.

Use mock services only.

Do NOT:

- Ask for API keys
- Integrate Gemini
- Integrate Spoonacular
- Commit secrets

Future integrations will replace:

- src/lib/ingredientDetection.ts
- src/lib/recipeService.ts

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Vercel
- src directory structure

## Folder Rules

All application code must live inside:

- src/app
- src/components
- src/lib

Do not create:

- app/
- components/
- lib/

at the project root.

## Upload Rules

Maximum upload count:

5 images

Allowed types:

- jpg
- jpeg
- png
- webp

## Workflow

Work automatically through all pending phases.

For each phase:

1. Read PROJECT_PLAN.md.
2. Find first Pending phase.
3. Create or switch to corresponding branch.
4. Complete phase.
5. Run lint.
6. Run build.
7. Fix errors.
8. Update PROJECT_PLAN.md.
9. Update CHANGELOG.md.
10. Commit.
11. Merge into dev.
12. Continue to next phase.

## Stop Conditions

Stop if:

- Build cannot be fixed.
- Lint cannot be fixed.
- Merge conflict requires manual action.
- Real API integration is required.
- Secret may be committed.

## Expected Structure

src/
├── app/
│   ├── page.tsx
│   ├── layout.tsx
│   └── api/
│       └── analyze-fridge/
│           └── route.ts
│
├── components/
│   ├── ImageUploader.tsx
│   ├── CuisineSelector.tsx
│   ├── IngredientChips.tsx
│   ├── RecipeCard.tsx
│   ├── LoadingState.tsx
│   └── ErrorMessage.tsx
│
└── lib/
    ├── ingredientDetection.ts
    ├── recipeService.ts
    └── types.ts