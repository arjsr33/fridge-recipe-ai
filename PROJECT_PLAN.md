# AI Fridge Recipe Recommendation System

## Goal

Build a Next.js website where users upload fridge photos and receive ingredient detection and cuisine-based recipe recommendations.

The first version must work entirely using mock data.

Future integrations:
- Gemini Vision API
- Spoonacular Recipe API

---

## Branching Strategy

- main
- dev
- phase-1-scaffold
- phase-2-api
- phase-3-frontend
- phase-4-services
- phase-5-deployment
- phase-6-testing

---

## Automation Rules

Codex may continue automatically to the next phase only if:

- Current phase is complete
- Build passes
- Lint passes
- PROJECT_PLAN.md updated
- CHANGELOG.md updated
- Commit created
- Phase merged into dev

Stop if:

- Build cannot be fixed
- Lint cannot be fixed
- Merge conflict requires manual decision
- API key required
- Secret may be committed

---

## Phase 1: Scaffold

Status: Completed

Tasks:
- Create project structure
- Create homepage placeholder
- Create folders:
  - src/components
  - src/lib
- Create README
- Run build
- Commit

Commit:
chore: scaffold project

---

## Phase 2: Backend API

Status: Completed

Tasks:
- Create API route
- Accept uploads
- Validate uploads
- Return mock data

Commit:
feat: add mock API

---

## Phase 3: Frontend

Status: Completed

Tasks:
- Upload component
- Preview images
- Cuisine selector
- Analyze button
- Results UI
- Responsive layout

Commit:
feat: build frontend

---

## Phase 4: Services

Status: Completed

Tasks:
- ingredientDetection service
- recipeService
- mock implementations
- connect services to API

Commit:
feat: add service layer

---

## Phase 5: Deployment

Status: Completed

Tasks:
- README improvements
- Vercel instructions
- Production build
- Build fixes

Commit:
docs: deployment prep

---

## Phase 6: Testing

Status: Completed

Tasks:
- Upload testing
- Validation testing
- Mobile testing
- Bug fixes

Commit:
fix: final testing
