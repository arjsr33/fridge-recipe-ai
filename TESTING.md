# Testing

## Automated API Coverage

Run a production build before the integration suite:

```bash
npm run build
npm test
```

The suite starts the built application on `127.0.0.1:3210` and verifies:

- Missing image validation
- Unsupported image type validation
- The five-image upload limit
- Successful multi-image analysis
- Cuisine propagation into mock recipes
- Mock ingredient and recipe response counts

## Browser Checks

The frontend was checked in the local browser at:

- Desktop: 1280 x 720
- Mobile: 390 x 844

The checks cover responsive layout, readable controls, cuisine selection, the
disabled analyze state before upload, and browser console errors.
