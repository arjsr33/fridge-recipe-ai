# Fridge Recipe AI

A mock-first Next.js application that turns fridge photos into detected
ingredients and cuisine-based recipe recommendations.

## Features

- Upload one to five fridge photos.
- Preview and remove selected images before analysis.
- Choose from seven cuisine preferences.
- Validate image count and file type in the browser and API route.
- Display mock ingredient confidence data and recipe recommendations.
- Use replaceable mock service modules with no external network calls.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Mock ingredient detection and recipe services

## Local Development

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No environment variables or API keys are required.

## Commands

```bash
npm run dev
npm run lint
npm run build
npm start
```

Run `npm run build` before deployment to verify the production bundle.

## Upload Rules

- Maximum images: 5
- Accepted formats: JPG, JPEG, PNG, and WebP
- Form field name: `images`
- Optional cuisine field: `cuisine`

## Project Structure

Application code lives under `src`:

```text
src/
  app/
    api/analyze-fridge/route.ts
  components/
  lib/
    ingredientDetection.ts
    recipeService.ts
    types.ts
```

Do not create root-level `app`, `components`, or `lib` directories.

## API

Send a `multipart/form-data` POST request to `/api/analyze-fridge`. A successful
response contains:

```json
{
  "cuisine": "Italian",
  "analyzedImages": 1,
  "ingredients": [
    {
      "name": "Tomatoes",
      "confidence": 0.98
    }
  ],
  "recipes": [
    {
      "id": "garden-skillet",
      "title": "Italian Garden Skillet"
    }
  ]
}
```

Validation errors return a JSON `error` message with an appropriate HTTP status.

## Mock Service Policy

The current application uses mock services only. Future real integrations will
replace:

- `src/lib/ingredientDetection.ts`
- `src/lib/recipeService.ts`

The API route and frontend contract can remain unchanged when those
implementations are replaced.

## Deploy to Vercel

1. Push the repository to a Git provider supported by Vercel.
2. Import the repository in Vercel.
3. Keep the detected framework preset as **Next.js**.
4. Keep the build command as `npm run build`.
5. Do not add environment variables for the mock release.
6. Deploy and verify the homepage and `/api/analyze-fridge` endpoint.

Vercel will install dependencies from `package-lock.json` and run the Next.js
production build automatically.
