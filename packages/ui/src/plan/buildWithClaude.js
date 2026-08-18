// =============================================================================
// BUILD WITH CLAUDE
// -----------------------------------------------------------------------------
// Sends the plan JSON (see exportPlan.js) straight to the Anthropic Messages API
// from the browser and asks Claude to turn it into an OpenClaw agent definition.
//
// - Model: claude-sonnet-5 (per project spec).
// - Key: read from import.meta.env.VITE_ANTHROPIC_API_KEY at runtime. NEVER hardcode.
//   Put it in packages/ui/.env as VITE_ANTHROPIC_API_KEY=sk-ant-... and restart Vite.
// - Direct browser calls require the `anthropic-dangerous-direct-browser-access`
//   header (Anthropic's opt-in for CORS from the browser).
// =============================================================================

import { getSettings } from './storage'

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'
const MODEL = 'claude-sonnet-5'

const SYSTEM_PROMPT = `You are an expert at authoring OpenClaw agents.

You will be given a "plan": a JSON graph describing an agent as nodes + edges,
produced by a visual agent-authoring canvas. Node types include: start, agent,
supervisor, llm (language model), tool, mcpTool, knowledgeBase, memory, condition,
humanInput, output, and customNode (free-form; its config.description holds the
author's own build instructions for that node). Edges express how a source node's
output feeds a target node's input (source.output -> target.input).

Your job: translate that plan into a single, runnable OpenClaw agent definition.
- Wire the graph faithfully: each node becomes the corresponding OpenClaw concept,
  edges become the connections between them.
- For customNode entries, follow the free-text in config.description as the spec
  for what that node should do.
- Fill in sensible defaults where the plan is under-specified, and add brief
  comments noting any assumptions.
- Output ONLY the agent definition (code/config). No preamble, no explanation
  before or after — just the definition, in a single fenced code block.`

/**
 * @param {object} plan  the plan contract object (from buildPlan)
 * @returns {Promise<{text:string, model?:string, usage?:object, raw:object}>}
 */
export const buildWithClaude = async (plan) => {
    // Prefer the runtime key from Settings (per-browser; never baked into a public build);
    // fall back to the build-time env var for local dev.
    const apiKey = getSettings().anthropicKey || import.meta.env.VITE_ANTHROPIC_API_KEY
    if (!apiKey) {
        throw new Error(
            'No Anthropic API key. Paste one in Settings, or set VITE_ANTHROPIC_API_KEY in packages/ui/.env for local dev.'
        )
    }

    const res = await fetch(ANTHROPIC_URL, {
        method: 'POST',
        headers: {
            'content-type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
            model: MODEL,
            max_tokens: 8192,
            // Disable thinking for a fast, direct code-generation response.
            thinking: { type: 'disabled' },
            system: SYSTEM_PROMPT,
            messages: [
                {
                    role: 'user',
                    content:
                        'Here is the agent plan JSON. Generate the OpenClaw agent definition that implements it.\n\n```json\n' +
                        JSON.stringify(plan, null, 2) +
                        '\n```'
                }
            ]
        })
    })

    if (!res.ok) {
        let detail
        try {
            detail = JSON.stringify(await res.json())
        } catch (e) {
            detail = await res.text()
        }
        throw new Error(`Anthropic API error ${res.status}: ${detail}`)
    }

    const data = await res.json()
    if (data.stop_reason === 'refusal') {
        return { text: '// The model declined to generate this (stop_reason: refusal).', raw: data }
    }
    const text = (data.content || [])
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('\n')
    return { text, model: data.model, usage: data.usage, raw: data }
}
