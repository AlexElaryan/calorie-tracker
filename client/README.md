# Frontend

The React/Vite client uses the API at `VITE_API_URL`. For complete local setup,
database initialization, API details, and the development-authentication
limitation, see the [project README](../README.md).

## Local development

Create `client/.env.local` with `VITE_API_URL`, `VITE_DEV_USER_TOKEN`, and
`VITE_DEV_ADMIN_TOKEN`. The two token values must match the corresponding
server-side development tokens. Vite development mode sends these Bearer
tokens to the API; they are deliberately unavailable in production builds.
They are not a production authentication mechanism.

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
