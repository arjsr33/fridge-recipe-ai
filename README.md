# Fridge Recipe AI

A mock-first Next.js application that turns fridge photos into detected
ingredients and cuisine-based recipe recommendations.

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

## Commands

```bash
npm run dev
npm run lint
npm run build
npm start
```

## Project Structure

Application code lives under `src`:

```text
src/
  app/
  components/
  lib/
```

## Service Policy

The current application uses mock services only. Future real integrations will
replace:

- `src/lib/ingredientDetection.ts`
- `src/lib/recipeService.ts`

No API keys are required.
