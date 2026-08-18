# Stages 2 & 3 — Visual-only agent authoring app

The Flowise UI has been reduced to a **visual-only** agent-authoring app: draw an
agent as a node graph, then export it as a plan or hand it to Claude / OpenClaw.
There is **no execution engine, no LangChain, no server** — the app runs entirely
in the browser (Vite dev server or a static build).

Pinned upstream commit: `9291856d1ea4a4ceea9f8fef8ce14f4f6c81e8eb` (see `PINNED_COMMIT.md`).

## How to run

```bash
cd packages/ui
pnpm dev      # http://localhost:8080
```

(Requires pnpm 10.x — this repo's `engines.pnpm` is `^10.26.0`; pnpm 11 is rejected.)

For "Build with Claude", copy `packages/ui/.env.example` to `packages/ui/.env` and set:

```
VITE_ANTHROPIC_API_KEY=sk-ant-...
```

then restart the dev server. The key is read via `import.meta.env` and is never hardcoded.

## What changed

### Stage 2 — backend stripped to nothing
- **Router replaced** (`src/routes/index.jsx`): the whole auth-gated app shell
  (`MainRoutes`, `DefaultRedirect`, `RequireAuth`, ~25 server-coupled views) is gone.
  Routes are now just: `/` (plan list), `/canvas`, `/canvas/:id`. No `<RequireAuth>`.
- **Static local catalog** (`src/plan/catalog.js`): replaces the server node registry
  (`GET /api/v1/nodes`). 12 visual-shell node types across Triggers / Agents / Models /
  Tools / Knowledge / Memory / Logic / Output / Custom. Each is a label + emoji + editable
  config fields + connectable anchors — no logic.
- **localStorage persistence** (`src/plan/storage.js`): flows ("plans") and the OpenClaw
  URL live in `localStorage` (keys `agentcanvas.flows`, `agentcanvas.settings`) instead of
  the server DB. Load is a straight `JSON.parse` of the stored React Flow object.
- **Config fetch stubbed** (`src/api/platformsettings.js`): resolves a static
  "open-source" config so nothing hits the network at boot.
- **Local node icons**: `CanvasNode` no longer loads `/api/v1/node-icon/...`; it renders
  the catalog node's emoji.
- **Custom description-box node**: catalog entry `customNode` — a free-form node with a
  large multi-line `description` field that becomes the build instructions for Claude/OpenClaw.
- **Reused as-is** (the React Flow layer we kept): `CanvasNode`, `NodeInputHandler`,
  `NodeOutputHandler`, `ButtonEdge`, `StickyNote`, `initNode`/`getUniqueNodeId`,
  `ReactFlowContext`.

New standalone canvas: `src/views/plancanvas/` (`index.jsx`, `PlanCanvasHeader.jsx`,
`PlanAddNodes.jsx`, `PlanDialogs.jsx`) and the plan list `src/views/flows/index.jsx`.

### Stage 3 — export + handoff
- **Export Plan** (`src/plan/exportPlan.js` + `ExportPlanDialog`): shows the plan JSON in a
  copyable / downloadable modal. This JSON is the contract between this app, Claude, and
  OpenClaw — its shape is documented at the top of `exportPlan.js`.
- **Build with Claude** (`src/plan/buildWithClaude.js` + `BuildClaudeDialog`): POSTs the plan
  to the Anthropic Messages API (`model claude-sonnet-5`, key from `VITE_ANTHROPIC_API_KEY`,
  browser-direct via the `anthropic-dangerous-direct-browser-access` header) with a system
  prompt telling Claude to generate an OpenClaw agent definition, and shows the result.
- **Send to OpenClaw** (`src/plan/sendToOpenClaw.js` + `SendOpenClawDialog`): POSTs the plan
  JSON to a configurable wrapper URL (default `http://localhost:8000/run`, editable in the
  Settings dialog), and shows the response.

## The plan contract (Stage 3 output)

```jsonc
{
  "contract": "agent-canvas.plan",
  "version": "1.0",
  "name": "My Agent",
  "exportedAt": "…Z",
  "viewport": { "x":0, "y":0, "zoom":1 },
  "nodes": [
    { "id":"agent_0", "type":"agent", "label":"Agent", "category":"Agents",
      "description":"…", "position":{...},
      "config": { /* the user-entered field values */ },
      "inputs":  [ { "name":"tools", "type":"Tool", "list":true } ],
      "outputs": [ { "name":"agent", "type":"Agent" } ] }
  ],
  "edges": [ { "id":"…", "source":"llm_0", "target":"agent_0",
              "sourceHandle":"…", "targetHandle":"…" } ]
}
```

There is deliberately no runtime/execution info — the plan says WHAT the agent is,
not HOW to run it. Claude/OpenClaw decide the "how".
