# Stage 1 — Map of `packages/ui`

Pinned upstream commit `9291856d1ea4a4ceea9f8fef8ce14f4f6c81e8eb` (see `PINNED_COMMIT.md`).

This documents how the Flowise React-Flow canvas is wired, so Stage 2 can swap the
server for a static catalog + localStorage, and Stage 3 can export the flow as a "plan".

---

## 1. Tech stack (the part we keep)

- **Build tool:** Vite 5 (`packages/ui/vite.config.js`). Dev server on **port 8080**
  (`VITE_PORT`). In dev it **proxies `^/api(/|$)` → the server** (default `localhost:3000`).
- **Canvas lib:** `reactflow` **v11** (imported as `reactflow`; this is the pre-rename
  React Flow / @xyflow). Styles: `reactflow/dist/style.css`.
- **UI kit:** MUI 5 (Berry admin template), Redux Toolkit, Formik, notistack.
- **The UI package has NO workspace dependency on `components` or `server`.** It talks
  to the backend purely over HTTP (`src/api/*.js` → axios). This is why the UI can be
  built and run on its own.

## 2. Canvas setup — `src/views/canvas/index.jsx`

The `Canvas` component owns the React Flow instance.

```
nodeTypes = { customNode: CanvasNode, stickyNote: StickyNote }
edgeTypes = { buttonedge: ButtonEdge }
const [nodes, setNodes, onNodesChange] = useNodesState()
const [edges, setEdges, onEdgesChange] = useEdgesState()
<ReactFlow nodes edges onConnect onDrop onDragOver onInit={setReactFlowInstance}
           nodeTypes edgeTypes fitView ... >
  <Controls/> <Background/> <AddNodes nodesData={getNodesApi.data} .../>
</ReactFlow>
```

- **Node catalog** is fetched at mount: `getNodesApi = useApi(nodesApi.getAllNodes)` →
  `GET /api/v1/nodes?client=agentflowv2`. Result is passed to `<AddNodes nodesData>` and
  also pushed to Redux (`SET_COMPONENT_NODES` → `state.canvas.componentNodes`).
  **← Stage 2 replaces this single call with a static local catalog.**
- **Add node (drag/drop):** `AddNodes` sets `dataTransfer['application/reactflow'] =
  JSON.stringify(catalogNode)` on drag start; `onDrop` in the canvas parses it, computes a
  position, makes a unique id (`getUniqueNodeId`), and builds the node via
  `initNode(nodeData, id)`. New node `type` is `customNode` (or `stickyNote`).
- **Connect edges:** `onConnect` creates an edge `{ type:'buttonedge',
  id:'<source>-<sourceHandle>-<target>-<targetHandle>' }` and also writes a reference
  (`{{<sourceId>.data.instance}}`) into the target node's `inputs`.

## 3. Node model — `initNode` (`src/utils/genericHelper.js:118`)

A **raw catalog entry** looks like:

```jsonc
{
  "name": "chatOpenAI",         // unique key
  "label": "ChatOpenAI",        // display name
  "version": 1,
  "type": "ChatOpenAI",
  "category": "Chat Models",    // "Name;BADGE" is split on ';' for a chip
  "description": "…",
  "baseClasses": ["ChatOpenAI", "BaseChatModel", ...],  // used for output typing
  "credential": { ... },        // optional
  "inputs": [ { label, name, type, default?, optional?, additionalParams?, options?[] } ],
  "outputs": [ ... ],           // optional
  "tags": ["LlamaIndex"|"Utilities"], "badge": "NEW"|"DEPRECATING", "color", "icon", "author"
}
```

`initNode` splits `inputs[]` by `type`:
- **whitelisted types → `inputParams`** (rendered as form fields):
  `asyncOptions, asyncMultiOptions, options, multiOptions, array, datagrid, string,
  number, boolean, password, json, code, date, file, folder, tabs, conditionFunction,
  timePicker, weekDaysPicker, monthDaysPicker, datePicker`.
- **non-whitelisted types → `inputAnchors`** (connectable handles, e.g. `ChatModel`).
- builds `inputs` = `{ [name]: default||'' }` (the editable **values**),
- builds `outputAnchors` from `outputs`/`baseClasses`,
- credential (if any) becomes the first `inputParam`.

Result node `data` = `{ id, name, label, version, category, inputAnchors[],
inputParams[], inputs{}, outputAnchors[], outputs{}, selected }`.

## 4. Node rendering + config fields

- **`CanvasNode.jsx`** (`nodeTypes.customNode`): draws the node card — icon
  (`${baseURL}/api/v1/node-icon/<name>` ← server-served, Stage 2 must replace), label,
  an **Inputs** section, then a field per `inputParam`, an **Additional Parameters**
  button (opens `AdditionalParamsDialog` for params flagged `additionalParams`), and an
  **Output** section per `outputAnchor`.
- **Config fields are rendered INLINE in the node** (there is no separate right-hand
  side-panel; "config panel" = the fields inside the node body + the additional-params
  dialog). Each field is `NodeInputHandler.jsx`, which switches on `inputParam.type`:
  `string`(+textarea/code), `number`, `password`, `boolean`, `options`, `multiOptions`,
  `json`, `code`, `file`, `datagrid`, `array`, `tabs`, date/time pickers, `credential`,
  and `asyncOptions/asyncMultiOptions` (**these call the server** via
  `nodesApi.executeNodeLoadMethod` — avoid in the static catalog).
- Editing a field writes back into `node.data.inputs[name]`.

## 5. Save / load a flow — THIS IS THE "PLAN"  (`handleSaveFlow`)

```js
const rf = reactFlowInstance.toObject()   // => { nodes, edges, viewport }
rf.nodes = rf.nodes.map(stripCredentialIntoField)
const flowData = JSON.stringify(rf)        // <-- the serialized flow
```

- Persisted today via `chatflowsApi.createNewChatflow` / `updateChatflow` as the
  chatflow's **`flowData`** string (server DB). **← Stage 2 moves this to localStorage.**
- Loaded via `JSON.parse(chatflow.flowData)` → `setNodes(nodes)` / `setEdges(edges)`.
- Import/paste: pasting text containing `{"nodes":[ … ],"edges":[` calls `handleLoadFlow`.

So the **export contract for Stage 3 already exists**: `reactFlowInstance.toObject()`
→ `{ nodes, edges, viewport }`. Each node carries `data.name`, `data.label`,
`data.inputs` (the user-entered config), and its anchors. That is the plan JSON.

## 6. What blocks rendering without a backend (relevant to Stage 2)

The canvas routes (`src/routes/CanvasRoutes.jsx`) are wrapped in
`<RequireAuth permission=…>` (`src/routes/RequireAuth.jsx`):
1. It waits on **`ConfigContext`** (`useConfig()`), which fetches deployment config from
   the server. While `loading` it renders `null`.
2. If there is no `state.auth.user`, it **redirects to `/login`**.

Plus `src/api/client.js` points axios at `${baseURL}/api/v1` with cookie auth and a
401→refresh interceptor.

**Consequence:** with no backend, the app boots to the **/login** screen. Making the
canvas render standalone (mock config as open-source, seed a fake user / bypass
`RequireAuth`, static catalog, kill the axios calls) is **Stage 2** work.

## 7. Files that matter for later stages

| Concern | File |
|---|---|
| Canvas + save/load | `src/views/canvas/index.jsx` |
| Node card render | `src/views/canvas/CanvasNode.jsx` |
| Config field widgets | `src/views/canvas/NodeInputHandler.jsx` |
| Output handles | `src/views/canvas/NodeOutputHandler.jsx` |
| Catalog picker | `src/views/canvas/AddNodes.jsx` |
| Sticky note node | `src/views/canvas/StickyNote.jsx` |
| Node/plan helpers | `src/utils/genericHelper.js` (`initNode`, `getUniqueNodeId`) |
| Catalog API (to replace) | `src/api/nodes.js` |
| Flow persistence API (to replace) | `src/api/chatflows.js` |
| Execution API (to remove) | `src/api/prediction.js` |
| Axios client | `src/api/client.js` |
| Auth gate | `src/routes/RequireAuth.jsx`, `src/store/context/ConfigContext` |
| Header (save/export buttons) | `src/views/canvas/CanvasHeader.jsx` |
