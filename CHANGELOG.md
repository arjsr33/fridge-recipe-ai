# Changelog

## Unreleased

### Added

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

- Prevented duplicate files in a single selection or drop from using multiple
  upload slots.
