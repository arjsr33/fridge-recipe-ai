# Changelog

## Unreleased

### Added

- Added grounded Gemini recipe generation for ingredient combinations that
  reliable database search does not cover.
- Added Spoonacular gap-filling by cuisine while preserving strong database
  recipes as the first choice.
- Added a regression test for the reported cheese, pickles, sauerkraut, quail
  eggs, vegetables, meat, sausage, ribs, cauliflower, cabbage, and beetroot
  fridge result.
- Added selectable recipe cards with full step-by-step cooking instructions.
- Added exact matched-ingredient labels and ingredient coverage percentages.
- Added explicit no-reliable-recipe results when identified ingredients cannot
  form a sufficiently complete meal.
- Added configurable Gemini and Spoonacular provider adapters.
- Added structured validation for live provider responses.
- Added normalized provider configuration, timeout, rate-limit, and
  authentication errors.
- Added provider-safe image size limits and Spoonacular result caching.
- Added tests proving automated runs stay in mock mode and live mode fails
  safely when credentials are absent.
- Added optional text ingredient entry so photos are no longer required.
- Added merging and source labels for image-detected and manually entered
  ingredients.
- Added an all-cuisines view with one ranked recommendation per cuisine.
- Added cuisine-specific mock recipes ranked by available ingredient matches.
- Added production API integration tests and browser testing documentation.
- Added production, API, upload, and Vercel deployment documentation.
- Clarified that the mock release requires no environment variables.
- Added mock ingredient detection and recipe recommendation service modules.
- Connected the analyze API route to the replaceable service layer.
- Added the responsive upload and recipe recommendation experience.
- Added image previews, removal controls, cuisine selection, loading, and error states.
- Added ingredient chips and recipe cards backed by the mock API.
- Added shared frontend response types under `src/lib`.
- Added the mock `/api/analyze-fridge` multipart upload endpoint.
- Added server-side image count and file type validation.
- Added mock ingredient and cuisine-based recipe responses.
- Added the project-specific homepage scaffold and metadata.
- Added the required `src/components` and `src/lib` structure.
- Replaced the starter README with project setup and mock-service guidance.

### Fixed

- Removed unsupported string-length keywords from the Gemini recipe response
  schema while retaining strict post-response validation.
- Reduced Gemini recipe fallback latency by using the model's minimal thinking
  level for structured recipe generation.
- Stopped masking a failed Gemini fallback as a successful empty recipe result.
- Added redacted provider diagnostics to server logs for live integration
  failures.
- Prevented a rich detected ingredient list from producing an empty result
  solely because Spoonacular lacked a close indexed recipe.
- Corrected the all-cuisines empty-state message so it no longer asks users who
  already selected all cuisines to select all cuisines again.
- Stopped returning the highest-scoring recipe when it still required a long
  list of missing main ingredients.
- Limited recommendations to recipes with at least 67 percent coverage, no
  more than one missing non-pantry ingredient, and complete instructions.
- Changed Spoonacular ranking to minimize missing ingredients and added a local
  reliability gate for live results.
- Removed a real credential value from the repository-facing environment
  template before it entered committed history.
- Prevented duplicate Spoonacular recipe IDs from producing duplicate React
  keys or repeated cards within one cuisine.
- Replaced the hardcoded mock-mode badge with the active server provider mode.
- Prevented duplicate files in a single selection or drop from using multiple
  upload slots.

### Security

- Added same-origin and multipart enforcement to the analysis endpoint.
- Added Vercel-safe request and upload limits, image signature checks, bounded
  text input, and control-character normalization.
- Added private no-store API responses and bounded per-instance rate limiting.
- Bounded the warm-instance recipe cache and external recipe response sizes.
- Added HTTPS validation for provider base URL overrides.
- Added Content Security Policy, HSTS, clickjacking, MIME-sniffing, referrer,
  permissions, and cross-origin browser headers.
- Added server-only live-upload privacy guidance and production firewall
  recommendations.
