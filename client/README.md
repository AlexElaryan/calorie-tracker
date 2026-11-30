# Frontend

The React/Vite client uses the API at `VITE_API_URL`. For complete local setup,
database initialization, API details, and the development-authentication
limitation, see the [project README](../README.md).

## Local development

Create `client/.env.local` with `VITE_API_URL` and `VITE_DEV_USER_TOKEN`.
Choose one server-side token: the regular-user token for the user dashboard or
the admin token for an administrator demo. The client sends only this selected
Bearer token to every API endpoint, and the server enforces its role. Vite
development mode exposes the selected token to the browser; it is deliberately
unavailable in production builds and is not production authentication.

Available commands:

```sh
npm run dev
npm run build
npm test
npm run lint
```

The Home page loads the authenticated user and that user's food entries.
Food-entry requests are scoped to the authenticated user by the API. USDA
search uses the server-side `FDC_API_KEY`; the key is never sent by the client.
Administrator views load user, entry, and report data from the protected API.
