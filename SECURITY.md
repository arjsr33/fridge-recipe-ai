# Security

## Reporting

Report suspected vulnerabilities to the repository maintainer privately. Do not
include API keys, uploaded images, personal data, or exploit details in a public
issue.

## Secrets

- Keep real credentials in `.env.local` for local development and in Vercel
  Project Settings for deployments.
- Never place secrets in `.env.example`, source files, client components, logs,
  screenshots, or variables prefixed with `NEXT_PUBLIC_`.
- Rotate a key immediately if it is committed, pasted into a public channel, or
  exposed in a deployment log.
- Scope provider keys by environment and apply provider-side quota limits where
  available.

## Production Controls

- Configure a Vercel Firewall rate-limit rule for
  `POST /api/analyze-fridge`. The application limiter is per warm instance and
  is not a distributed enforcement system.
- Keep `PROVIDER_ALLOW_INSECURE_BASE_URLS` unset in deployed environments.
- Review provider data-processing and retention terms before accepting public
  photo uploads.
- Monitor provider usage, 401/403 responses, 429 responses, and unexpected cost
  changes.
- Keep provider response validation and warm-instance cache bounds enabled.
- Run `npm run check` and `npm audit` before deployment.

## Dependency Advisories

The current audit reports no high or critical advisories. A moderate advisory
may remain in Next.js's bundled PostCSS version without an upstream fix. This
application does not generate CSS from user-controlled input; continue updating
Next.js when a patched release becomes available.
