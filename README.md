# Fridge Recipe AI

A provider-ready Next.js application that turns fridge photos or typed
ingredients into cuisine-based recipe recommendations.

## Features

- Upload one to five fridge photos, enter ingredients as text, or use both.
- Preview and remove selected images before analysis.
- Choose one of seven cuisines or compare all cuisines on one screen.
- Validate image count and file type in the browser and API route.
- Verify uploaded image signatures instead of trusting browser MIME labels.
- Merge image detections with deduplicated text ingredients.
- Return only cuisine-specific recipes with reliable ingredient coverage.
- Show exactly which identified ingredients matched each recipe.
- Open recipe cards into complete step-by-step cooking instructions.
- Run with deterministic mock providers or opt into Gemini and Spoonacular,
  including grounded Gemini recipe generation when database search is sparse.
- Apply same-origin checks, private responses, security headers, and
  best-effort request throttling.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Google Gen AI SDK with structured response validation
- Spoonacular REST adapter
- Zod runtime validation

## Local Development

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No environment variables or API keys are required in the default mock mode.

## Commands

```bash
npm run dev
npm run lint
npm run build
npm test
npm run check
npm start
```

Run `npm run build` before deployment to verify the production bundle.

## Input Rules

- Images are optional when text ingredients are provided.
- Maximum images: 5
- Accepted formats: JPG, JPEG, PNG, and WebP
- Maximum image size: 4 MB each
- Maximum combined image size: 4 MB
- Maximum text ingredients: 30
- Maximum text input: 1,000 characters
- Image field name: `images`
- Text ingredient field name: `ingredients`
- Optional cuisine field: `cuisine`
- Optional cuisine view field: `cuisineMode` (`selected` or `all`)

## Project Structure

Application code lives under `src`:

```text
src/
  app/
    api/analyze-fridge/route.ts
  components/
  lib/
    cuisines.ts
    ingredientDetection.ts
    providers/
    recipeService.ts
    types.ts
    uploadLimits.ts
```

Do not create root-level `app`, `components`, or `lib` directories.

## API

Send a `multipart/form-data` POST request to `/api/analyze-fridge`. A successful
response contains:

```json
{
  "cuisine": "Italian",
  "cuisineMode": "selected",
  "analyzedImages": 1,
  "manualIngredients": 2,
  "ingredients": [
    {
      "name": "Tomatoes",
      "confidence": 1,
      "source": "both"
    }
  ],
  "recipes": [
    {
      "id": "italian-frittata",
      "title": "Italian Tomato Spinach Frittata",
      "cuisine": "Italian",
      "matchedIngredients": ["Eggs", "Tomatoes", "Spinach"],
      "missingIngredients": ["Onion"],
      "matchPercentage": 75,
      "instructions": [
        "Whisk the eggs with a pinch of salt and pepper.",
        "Cook the vegetables until softened.",
        "Pour in the eggs and cook until set."
      ]
    }
  ],
  "recipeMessage": "Found 1 reliable recipe based on the identified ingredients."
}
```

Set `cuisineMode` to `all` to receive one ranked recommendation for every
supported cuisine that has a reliable match. Cuisines without a reliable
recipe are omitted rather than filled with weak recommendations.

### Reliable Recipe Rules

A recipe is returned only when:

- At least 67% of its non-pantry ingredients are available.
- It needs no more than one additional non-pantry ingredient.
- It matches at least two identified ingredients, or one ingredient when
  nothing else is required.
- Complete structured cooking instructions are available.

Cards show the exact ingredients matched from the image or text input. When no
recipe qualifies, the API returns an empty `recipes` array and the interface
states that no reliable recipe was found. It does not return a recipe with a
shopping list of missing main ingredients.

Validation errors return a JSON `error` message with an appropriate HTTP status.

## Provider Modes

The public service boundaries remain:

- `src/lib/ingredientDetection.ts`
- `src/lib/recipeService.ts`

Each boundary selects a provider at runtime. Mock mode is the default and is
always used by automated tests.

| Capability | Mock provider | Live provider |
| --- | --- | --- |
| Image ingredient detection | Built-in deterministic ingredients | Gemini |
| Recipe recommendations | Built-in cuisine templates | Spoonacular search with grounded Gemini gap-filling, or Gemini directly |

## Enable Live Providers

Create `.env.local` from `.env.example` and add your own credentials:

```env
SERVICE_MODE=live

GEMINI_API_KEY=your-gemini-key
GEMINI_MODEL=gemini-3.5-flash

SPOONACULAR_API_KEY=your-spoonacular-key
```

`SERVICE_MODE=live` enables both live adapters. For a staged rollout, configure
them independently:

```env
SERVICE_MODE=mock
INGREDIENT_DETECTION_PROVIDER=gemini
RECIPE_PROVIDER=mock
```

Supported values:

- `INGREDIENT_DETECTION_PROVIDER`: `mock` or `gemini`
- `RECIPE_PROVIDER`: `mock`, `spoonacular`, or `gemini`

With `RECIPE_PROVIDER=spoonacular`, strong Spoonacular matches are kept first.
When a cuisine has no reliable database result and `GEMINI_API_KEY` is
configured, Gemini generates grounded recipes from the identified ingredient
list to fill the gap. Set `RECIPE_PROVIDER=gemini` to use grounded generation
without searching Spoonacular.

Provider keys are read only in server code. Never use `NEXT_PUBLIC_` for these
variables and never commit `.env.local`.

### Gemini Adapter

The Gemini adapters:

- Sends validated images as inline Base64 parts.
- Requests structured JSON output.
- Validates the response before returning ingredients.
- Deduplicates ingredient names across all images.
- Generates recipes directly from the complete available ingredient list when
  Spoonacular cannot provide enough reliable matches.
- Requires every food item used in generated instructions to be declared as a
  required ingredient.
- Assumes only salt, black pepper, water, and plain cooking oil.
- Does not reinterpret a generic detection such as `Raw meat` as a specific
  animal or cut.
- Passes generated recipes through the same local reliability filter as
  database recipes.
- Uses a configurable timeout and model name.

The 4 MB combined upload limit leaves room for multipart metadata below
Vercel Functions' 4.5 MB request-body limit. Larger uploads require a direct
object-storage upload flow rather than proxying the file through this route.

### Spoonacular Adapter

The Spoonacular adapter:

- Calls `/recipes/complexSearch`.
- Sends the API key through the `x-api-key` header.
- Filters each request by cuisine and available ingredients.
- Sorts candidates by the fewest missing ingredients and ignores basic pantry
  items during provider ranking.
- Maps used and missing ingredients into the existing `Recipe` contract.
- Requires analyzed cooking instructions.
- Applies the same local reliability gate as the mock provider before returning
  cards.
- Caches results in memory while a server instance remains warm.
- Returns successful cuisine results when only some all-cuisine calls fail.
- Uses grounded Gemini generation for missing cuisine slots when a Gemini key
  is configured.

All-cuisine mode can make one Spoonacular request per supported cuisine. Review
your Spoonacular quota before enabling it for public traffic.

### Provider Errors

Missing credentials, authentication failures, rate limits, timeouts, and invalid
provider responses return normalized JSON errors from the existing API route.
Secret names and values are not returned to the browser.

## Deploy to Vercel

1. Push the repository to a Git provider supported by Vercel.
2. Import the repository in Vercel.
3. Keep the detected framework preset as **Next.js**.
4. Keep the build command as `npm run build`.
5. Use the Node.js 22 runtime selected by `package.json`.
6. For mock mode, do not add provider credentials.
7. For live mode, add the variables from `.env.example` under Vercel Project
   Settings > Environment Variables.
8. Add a Vercel Firewall rate-limit rule for `POST /api/analyze-fridge`.
9. Restrict production and preview environment variables to the environments
   that actually need them.
10. Deploy and verify the homepage and `/api/analyze-fridge` endpoint.

Start with one live provider and keep the other provider on `mock` until its
responses, quotas, and error handling are verified in production.

Vercel will install dependencies from `package-lock.json` and run the Next.js
production build automatically.

The route declares the Node.js runtime and a 60-second maximum duration. Its
in-memory rate limiter is intentionally bounded and provides useful local or
single-instance protection, but serverless instances do not share memory.
Use the Vercel Firewall rule as the authoritative public quota control.

## Security Notes

- Provider credentials remain server-only and must never use a `NEXT_PUBLIC_`
  prefix.
- Provider base URL overrides require HTTPS. Plain HTTP overrides are accepted
  only when `PROVIDER_ALLOW_INSECURE_BASE_URLS=true`, which is reserved for
  local fixture testing and must not be set on Vercel.
- API responses use `Cache-Control: private, no-store`.
- Browser requests must come from the same origin.
- Uploaded files are checked for count, size, MIME type, and image signature.
- CSP, clickjacking, MIME-sniffing, referrer, permissions, and HSTS headers are
  configured in `next.config.ts`.
- This app does not persist uploads. Live providers still process submitted
  data under their own terms and retention policies.

See [SECURITY.md](./SECURITY.md) for reporting and operational guidance.
