# AI Fridge Recipe Recommendation System

## Goal

Build a Next.js website where users upload fridge photos or enter ingredients
as text and receive cuisine-based recipe recommendations.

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

---

## Enhancement: Flexible Input and Cuisine Comparison

Status: Completed

Tasks:
- Make fridge photos optional
- Accept ingredients as text
- Merge image and text ingredients
- Keep selected-cuisine recommendations
- Add an all-cuisines recommendation view
- Add cuisine-specific mock recipes
- Expand integration testing

---

## Enhancement: Live Provider Readiness

Status: Completed

Tasks:
- Add configurable mock and live provider selection
- Add Gemini image ingredient detection adapter
- Add Spoonacular cuisine recipe adapter
- Validate external responses before mapping them
- Add provider timeouts, caching, and normalized errors
- Add provider-safe image size limits
- Keep automated tests isolated from live API usage
- Document local and Vercel environment configuration

---

## Enhancement: Security and Vercel Hardening

Status: Completed

Tasks:
- Remove credentials from repository-facing environment templates
- Align upload limits with Vercel Functions request limits
- Validate multipart content type, request size, origin, and image signatures
- Cap and normalize text input
- Add bounded per-instance request throttling
- Bound warm-instance caches and live provider response shapes
- Return private no-store API responses
- Require secure provider base URL overrides
- Add CSP and standard browser security headers
- Pin the Vercel Node.js runtime and route duration
- Add security, throttling, and deployment integration tests
- Document Vercel Firewall and secret-management requirements

---

## Enhancement: Reliable Recipes and Full Instructions

Status: Completed

Tasks:
- Replace forced best-match results with a minimum reliability threshold
- Require at least 67 percent main-ingredient coverage
- Allow no more than one missing non-pantry ingredient
- Return an explicit no-reliable-recipe result when nothing qualifies
- Show the exact identified ingredients matched by each recipe
- Add match percentages to recipe cards
- Make recipe cards selectable
- Add full recipe details with ordered cooking instructions
- Request Spoonacular candidates by fewest missing ingredients
- Require and validate structured provider cooking instructions
- Test rejection of recipes that require a long shopping list

---

## Enhancement: Grounded Recipe Generation

Status: Completed

Tasks:
- Identify sparse database search as the cause of false empty results
- Add structured Gemini recipe generation from detected ingredient lists
- Keep Spoonacular as the primary source for reliable database recipes
- Fill missing cuisine slots with grounded generated recipes
- Allow Gemini to be selected directly as the recipe provider
- Derive matched and missing ingredients locally rather than trusting the model
- Assume only salt, pepper, water, and plain cooking oil
- Prevent broad detections such as raw meat from being narrowed without evidence
- Preserve the reliability threshold and complete instruction requirement
- Add a regression test using the reported 16-item fridge list
- Surface Gemini fallback failures instead of returning a false empty result
- Keep Gemini wire schemas within the provider-supported JSON Schema subset
- Use minimal Gemini thinking for low-latency structured recipe generation
