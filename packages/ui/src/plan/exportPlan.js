// =============================================================================
// THE PLAN CONTRACT
// -----------------------------------------------------------------------------
// This is the single source of truth exchanged between THIS app, Claude, and
// OpenClaw. "Export Plan" shows exactly this JSON; "Build with Claude" and
// "Send to OpenClaw" POST exactly this JSON. Keep it stable and documented.
//
// Shape (version 1):
// {
//   "contract": "agent-canvas.plan",   // magic string identifying the format
//   "version": "1.0",
//   "name": "My Agent",                 // human name of the plan
//   "exportedAt": "2026-08-18T…Z",
//   "viewport": { "x":0, "y":0, "zoom":1 },   // canvas camera (for round-trip)
//   "nodes": [
//     {
//       "id": "agent_0",                // unique node id on the canvas
//       "type": "agent",               // catalog node name (start|agent|llm|tool|…|customNode)
//       "label": "Agent",              // display label
//       "category": "Agents",
//       "description": "…",            // static catalog description of the node type
//       "position": { "x":0, "y":0 },
//       "config": {                      // <-- the user-entered field VALUES
//         "name": "Researcher",
//         "instructions": "You are…",
//         "temperature": 0.7
//       },
//       "inputs":  [ { "name":"tools", "type":"Tool", "list":true } ],   // connectable inlets
//       "outputs": [ { "name":"agent", "type":"Agent" } ]               // connectable outlets
//     }
//   ],
//   "edges": [
//     { "id":"…", "source":"llm_0", "target":"agent_0",
//       "sourceHandle":"…", "targetHandle":"…" }   // wire: source.output -> target.input
//   ]
// }
//
// NOTE: there is deliberately NO runtime/execution info here. The plan describes
// WHAT the agent is, not HOW to run it — Claude/OpenClaw decide the "how".
// =============================================================================

export const PLAN_CONTRACT = 'agent-canvas.plan'
export const PLAN_VERSION = '1.0'

/**
 * Normalise a React Flow instance into the plan contract above.
 * @param {import('reactflow').ReactFlowInstance} reactFlowInstance
 * @param {{ name?: string }} meta
 */
export const buildPlan = (reactFlowInstance, meta = {}) => {
    const rf = reactFlowInstance.toObject() // { nodes, edges, viewport }

    const nodes = (rf.nodes || []).map((n) => {
        const d = n.data || {}
        return {
            id: n.id,
            type: d.name,
            label: d.label,
            category: d.category,
            description: d.description,
            position: n.position,
            config: d.inputs || {},
            inputs: (d.inputAnchors || []).map((a) => ({ name: a.name, type: a.type, list: !!a.list })),
            outputs: (d.outputAnchors || []).map((o) => ({ name: o.name, type: o.type }))
        }
    })

    const edges = (rf.edges || []).map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle
    }))

    return {
        contract: PLAN_CONTRACT,
        version: PLAN_VERSION,
        name: meta.name || 'Untitled Plan',
        exportedAt: new Date().toISOString(),
        viewport: rf.viewport,
        nodes,
        edges
    }
}

/** Pretty-printed JSON string of the plan (what the Export modal displays). */
export const planToJSON = (reactFlowInstance, meta = {}) => JSON.stringify(buildPlan(reactFlowInstance, meta), null, 2)
