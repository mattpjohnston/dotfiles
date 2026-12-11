# TanStack Start boundaries

Read the installed React or Solid adapter's documentation before changing APIs or build configuration. Use @tanstack/react-start with React and @tanstack/solid-start with Solid. Do not mix adapters or translate React hooks into Solid code mechanically.

## Routes and loading

- Use typed TanStack Router links and navigation. Parse search parameters at the route boundary with the project's validation approach.
- Declare the search values used by a loader in loaderDeps. A search-dependent result needs a distinct cache key.
- Keep loaders and preloads free of writes. A hover preload must not send an email, charge a card, or mark an item as read.
- Start independent data work together where useful. Preserve required dependencies rather than hiding a waterfall behind Promise.all.
- Pass supported cancellation signals to downstream work. Cancellation and timeouts are separate constraints.
- When TanStack Query owns data, preload or ensure that same query in the loader. Do not maintain a competing copy in loader state and component state.
- Scope SSR router and QueryClient instances to a request. Clear account-specific client state at logout or account switch.

## Server functions and routes

- Use createServerFn for app RPCs and server routes for external clients or webhooks. Follow the installed version's input validator and middleware APIs.
- Validate incoming values at runtime. Browser-side types, validation, and route guards do not protect the endpoint.
- Authenticate and authorize every private operation inside the server function or its server middleware. Never trust a user ID supplied by the caller as proof of identity.
- Use read-only GET operations and POST or another appropriate mutation method for writes.
- Verify the installed version's CSRF protections. When defining a custom Start configuration, confirm that required CSRF middleware remains installed. Do not disable origin checks merely to make tests pass.
- Keep credentials, bindings, and database access in supported server-only modules and handlers. Confirm the production client bundle does not include them.
- Use strict serialization checks and return only the fields the client needs. Type safety is not permission to send a complete database row.
- Use private or no-store caching as appropriate for authenticated responses. Never use public caching for responses that vary by identity.
- Reuse server-side domain functions directly when appropriate rather than making the server call its own public HTTP route.

## SSR and deployment

- Avoid window, document, localStorage, random output, and current-time-dependent markup during initial SSR unless their output is coordinated with hydration.
- Put browser-only integrations behind the framework's supported lifecycle or client-only boundary. Do not disable SSR for the entire app to hide one incompatible dependency.
- Test cold direct requests as well as in-app navigation. Confirm error, not-found, and pending boundaries behave in both cases.
- For Workers, use the current official Cloudflare integration for the selected adapter and installed Start version. Verify plugin order, entrypoint, generated binding types, and compatibility settings from docs, not memory.
- Use Vite and the supported Cloudflare plugin where documented. Do not add a Node deployment adapter or Next.js compatibility layer.
- A Node dev server is not proof that a Workers deployment works. Run a local Workers-targeted build or preview and test a binding-backed operation.
- Build and preview locally before deployment. Do not deploy or alter production without approval.

## Official sources

- [React Start server functions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions).
- [Solid Start server functions](https://tanstack.com/start/latest/docs/framework/solid/guide/server-functions).
- [React Start hosting](https://tanstack.com/start/latest/docs/framework/react/guide/hosting).
- [Solid Start hosting](https://tanstack.com/start/latest/docs/framework/solid/guide/hosting).
- [TanStack Router data loading](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading).

These are upstream documentation links, not pinned API contracts. Check installed versions before using an example.
