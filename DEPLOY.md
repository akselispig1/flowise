# Deploying Agent Canvas to GitHub Pages

The app is a static single-page app, so GitHub Pages hosts it directly. A GitHub
Actions workflow (`.github/workflows/deploy.yml`) builds and publishes it on every
push to `main`.

## What's already set up
- **Static build** — `pnpm --filter flowise-ui build` → `packages/ui/build`.
- **Subpath-safe** — Vite `base` is set from `VITE_BASE` in CI to `/<repo-name>/`.
- **Pages-safe routing** — the app uses `HashRouter`, so deep links / refreshes never 404.
- **No secret in the build** — the Anthropic key is NOT baked in. Each visitor pastes
  their own key in **Settings** (stored only in their browser's localStorage).

## Publish it (the part only you can do — GitHub auth)

1. Create a **new empty public repo** on github.com named `agent-canvas`
   (no README/license). *Public is required for free Pages.*

2. From this folder, point it at your repo and push:
   ```bash
   git remote add origin https://github.com/<your-username>/agent-canvas.git
   git push -u origin main
   ```
   If prompted, sign in / paste a GitHub Personal Access Token — that authentication
   step is yours to do.

3. Open the repo's **Actions** tab and watch the "Deploy to GitHub Pages" run.
   The first run also enables Pages automatically.

Your site will be at: **https://<your-username>.github.io/agent-canvas/**

### `gh` CLI alternative (if you install it)
```bash
gh auth login
gh repo create agent-canvas --public --source . --push
```

## Notes
- **Anthropic key:** open Settings on the live site and paste your `sk-ant-...` key to
  enable "Build with Claude". It never leaves your browser except to call Anthropic.
- **Send to OpenClaw:** the default `http://localhost:8000/run` only works for a visitor
  who is running OpenClaw locally (browsers allow https→http\://localhost). Other plain-http
  targets are blocked as mixed content; use an https endpoint for remote wrappers.
- **Repo name:** the base path follows the repo name automatically. If you host at
  `https://<user>.github.io/` (a repo literally named `<user>.github.io`), set
  `VITE_BASE=/` in the workflow's Build step instead.
- **Build time:** ~7 min in CI (the node graph is large); each push redeploys.
