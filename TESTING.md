# Testing

## Automated API Coverage

Run a production build before the integration suite:

```bash
npm run build
npm test
```

The suite starts the built application on `127.0.0.1:3210` and verifies:

- Missing image and text ingredient validation
- Unsupported image type validation
- Image signature validation
- The five-image upload limit
- The Vercel-safe per-image and combined size limits
- Same-origin and multipart request enforcement
- Private no-store responses and browser security headers
- Per-instance request throttling
- Successful multi-image analysis
- Text-only analysis without an image
- Merging and deduplicating image and text ingredients
- Selected-cuisine recipe ranking
- Reliable-match filtering and explicit empty results for weak matches
- Exact matched ingredient lists and match percentages
- One reliable recommendation for each qualifying cuisine in all-cuisine mode
- Complete cooking instructions in mock and live-provider responses
- Rejection of provider recipes with long missing-ingredient lists
- Spoonacular-to-Gemini fallback using the reported 16-item fridge list
- Grounded recipes with 100 percent matching and no invented main ingredients
- Safe live-mode configuration errors when provider keys are absent
- Fixture-backed request and response mapping through both live adapters

The test server explicitly sets both providers to `mock`, so `npm test` never
uses external API quota even when live credentials exist on the machine. Live
adapter contract tests use local fixture servers and dummy keys.

`npm run check` runs lint, a production build, and the complete integration
suite in deployment order.

## Browser Checks

The frontend was checked in the local browser at:

- Desktop: 1280 x 720
- Mobile: 390 x 844

The checks cover responsive layout, readable controls, text-only entry,
selected/all cuisine controls, disabled empty-submit state, grouped results, and
browser console errors.
