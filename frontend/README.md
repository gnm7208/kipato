# Kipato website

React 19, TypeScript, Vite, Tailwind CSS 4 and TanStack Query. The [main README](../README.md) covers the whole project,
the server and the settings.

## Run it

```sh
npm install
cp .env.example .env.local
npm run dev
```

It starts on made-up data and needs no server. Set `VITE_DATA_MODE=api` and `VITE_API_BASE_URL` to use the real one.

## Checks

```sh
npm run lint
npm test
npm run build
```

## Layout

- `src/features/`: one folder for each part of the app, such as income, M-PESA, savings and statements
- `src/data/`: the only way screens get data. `repository.ts` chooses between `mock/` and `api/`
- `src/lib/`: reading M-PESA messages, saving offline and sending later, savings
- `src/components/`: shared parts, with the basic ones in `ui/`
- `src/app/`: pages and their addresses, and what wraps them

Everything named `VITE_` is readable in the published page, so secrets belong on the server.
