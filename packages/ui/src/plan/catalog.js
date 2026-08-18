// =============================================================================
// STATIC LOCAL NODE CATALOG  (visual-only agent authoring app)
// -----------------------------------------------------------------------------
// This replaces Flowise's server-provided node registry (GET /api/v1/nodes).
// Nodes here are pure VISUAL SHELLS: they carry a label, an icon, editable
// config fields, connectable input anchors and output anchors — but NO logic,
// NO LangChain, NO execution. They exist only so you can draw an agent as a
// graph and export it as a "plan".
//
// Each raw catalog entry is fed through `initNode()` (src/utils/genericHelper.js)
// which turns `inputs[]` into:
//   - inputParams  (whitelisted types  -> rendered as editable form fields)
//   - inputAnchors (non-whitelisted types -> rendered as connectable handles)
//   - inputs{}     (the editable VALUES, keyed by input name)
// and turns `baseClasses` into an output anchor.
//
// FIELD TYPES that render as editable config (safe, no network):
//   string | number | boolean | password | options | multiOptions | json | code
//   ('string' + `rows` => a multi-line text box)
// ANCHOR TYPES (anything NOT in the list above) render as a connectable handle,
//   e.g. 'Model' | 'Tool' | 'Memory' | 'Agent' | 'KnowledgeBase' | 'Flow' | 'Any'.
//   Add `list: true` to allow many connections into one anchor.
// =============================================================================

/** @typedef {{label:string,name:string}} Opt */

const v = 1

export const PLAN_CATALOG = [
    // ------------------------------------------------------------------ Triggers
    {
        name: 'start',
        label: 'Start',
        version: v,
        type: 'Start',
        category: 'Triggers',
        description: 'Entry point of the agent. Defines how a run is kicked off.',
        icon: '▶️',
        color: '#7EE787',
        baseClasses: ['Flow'],
        inputs: [
            {
                label: 'Trigger',
                name: 'trigger',
                type: 'options',
                default: 'manual',
                options: [
                    { label: 'Manual', name: 'manual' },
                    { label: 'Schedule (cron)', name: 'schedule' },
                    { label: 'Webhook', name: 'webhook' },
                    { label: 'Event', name: 'event' }
                ]
            },
            { label: 'Schedule / cron', name: 'schedule', type: 'string', placeholder: '0 9 * * *', optional: true },
            { label: 'Initial input', name: 'input', type: 'string', rows: 2, optional: true }
        ]
    },

    // -------------------------------------------------------------------- Agents
    {
        name: 'agent',
        label: 'Agent',
        version: v,
        type: 'Agent',
        category: 'Agents',
        description: 'An LLM-powered agent with instructions, tools, memory and knowledge.',
        icon: '🤖',
        color: '#64B5F6',
        baseClasses: ['Agent'],
        inputs: [
            { label: 'Name', name: 'name', type: 'string', default: 'Agent' },
            {
                label: 'Instructions',
                name: 'instructions',
                type: 'string',
                rows: 4,
                placeholder: 'You are a helpful assistant that…'
            },
            { label: 'Model', name: 'model', type: 'Model', optional: true },
            { label: 'Tools', name: 'tools', type: 'Tool', list: true, optional: true },
            { label: 'Memory', name: 'memory', type: 'Memory', optional: true },
            { label: 'Knowledge', name: 'knowledge', type: 'KnowledgeBase', list: true, optional: true }
        ]
    },
    {
        name: 'supervisor',
        label: 'Supervisor',
        version: v,
        type: 'Agent',
        category: 'Agents',
        description: 'Coordinates a team of agents and routes work between them.',
        icon: '🧭',
        color: '#4DD0E1',
        baseClasses: ['Agent'],
        inputs: [
            { label: 'Name', name: 'name', type: 'string', default: 'Supervisor' },
            { label: 'Routing instructions', name: 'instructions', type: 'string', rows: 3 },
            { label: 'Agents', name: 'agents', type: 'Agent', list: true }
        ]
    },

    // -------------------------------------------------------------------- Models
    {
        name: 'llm',
        label: 'Language Model',
        version: v,
        type: 'Model',
        category: 'Models',
        description: 'A chat/LLM configuration an agent can use to think and respond.',
        icon: '✨',
        color: '#B39DDB',
        baseClasses: ['Model'],
        inputs: [
            {
                label: 'Provider',
                name: 'provider',
                type: 'options',
                default: 'anthropic',
                options: [
                    { label: 'Anthropic', name: 'anthropic' },
                    { label: 'OpenAI', name: 'openai' },
                    { label: 'Google', name: 'google' },
                    { label: 'Local / Ollama', name: 'local' }
                ]
            },
            { label: 'Model', name: 'model', type: 'string', default: 'claude-sonnet-5' },
            { label: 'Temperature', name: 'temperature', type: 'number', default: 0.7 },
            { label: 'Max tokens', name: 'maxTokens', type: 'number', default: 2048 },
            { label: 'System prompt', name: 'systemPrompt', type: 'string', rows: 3, optional: true }
        ]
    },

    // --------------------------------------------------------------------- Tools
    {
        name: 'tool',
        label: 'Tool',
        version: v,
        type: 'Tool',
        category: 'Tools',
        description: 'A capability the agent can call (HTTP, search, code, file, custom).',
        icon: '🛠️',
        color: '#d4a373',
        baseClasses: ['Tool'],
        inputs: [
            { label: 'Name', name: 'name', type: 'string', default: 'my_tool' },
            {
                label: 'Type',
                name: 'toolType',
                type: 'options',
                default: 'http_request',
                options: [
                    { label: 'HTTP request', name: 'http_request' },
                    { label: 'Web search', name: 'web_search' },
                    { label: 'Code interpreter', name: 'code_interpreter' },
                    { label: 'File read/write', name: 'file' },
                    { label: 'Custom', name: 'custom' }
                ]
            },
            { label: 'Description', name: 'description', type: 'string', rows: 2, placeholder: 'What the tool does and when to use it' },
            { label: 'Endpoint / target', name: 'endpoint', type: 'string', optional: true }
        ]
    },
    {
        name: 'mcpTool',
        label: 'MCP Server',
        version: v,
        type: 'Tool',
        category: 'Tools',
        description: 'A Model Context Protocol server exposing a set of tools.',
        icon: '🔌',
        color: '#d4a373',
        baseClasses: ['Tool'],
        inputs: [
            { label: 'Server name', name: 'serverName', type: 'string', default: 'my-mcp' },
            { label: 'Command', name: 'command', type: 'string', placeholder: 'npx' },
            { label: 'Arguments', name: 'args', type: 'string', placeholder: '-y @modelcontextprotocol/server-filesystem', optional: true }
        ]
    },

    // ----------------------------------------------------------------- Knowledge
    {
        name: 'knowledgeBase',
        label: 'Knowledge Base',
        version: v,
        type: 'KnowledgeBase',
        category: 'Knowledge',
        description: 'A source of documents the agent can retrieve from (RAG).',
        icon: '📚',
        color: '#4DB6AC',
        baseClasses: ['KnowledgeBase'],
        inputs: [
            { label: 'Name', name: 'name', type: 'string', default: 'docs' },
            {
                label: 'Source',
                name: 'source',
                type: 'options',
                default: 'files',
                options: [
                    { label: 'Files', name: 'files' },
                    { label: 'URL', name: 'url' },
                    { label: 'Database', name: 'database' }
                ]
            },
            { label: 'Location / path / URL', name: 'location', type: 'string', optional: true },
            { label: 'Top K', name: 'topK', type: 'number', default: 4 }
        ]
    },

    // -------------------------------------------------------------------- Memory
    {
        name: 'memory',
        label: 'Memory',
        version: v,
        type: 'Memory',
        category: 'Memory',
        description: 'How the agent remembers prior turns of a conversation.',
        icon: '🧠',
        color: '#FFA07A',
        baseClasses: ['Memory'],
        inputs: [
            {
                label: 'Type',
                name: 'memoryType',
                type: 'options',
                default: 'window',
                options: [
                    { label: 'Buffer (all)', name: 'buffer' },
                    { label: 'Window (last N)', name: 'window' },
                    { label: 'Summary', name: 'summary' }
                ]
            },
            { label: 'Window size', name: 'windowSize', type: 'number', default: 10 }
        ]
    },

    // --------------------------------------------------------------------- Logic
    {
        name: 'condition',
        label: 'Condition',
        version: v,
        type: 'Condition',
        category: 'Logic',
        description: 'Branch the flow based on a condition.',
        icon: '🔀',
        color: '#FFB938',
        baseClasses: ['Flow'],
        inputs: [
            { label: 'In', name: 'in', type: 'Flow', optional: true },
            { label: 'Condition', name: 'condition', type: 'string', rows: 2, placeholder: 'e.g. output contains "yes"' }
        ]
    },
    {
        name: 'humanInput',
        label: 'Human Input',
        version: v,
        type: 'HumanInput',
        category: 'Logic',
        description: 'Pause and ask a human for input / approval.',
        icon: '🙋',
        color: '#6E6EFD',
        baseClasses: ['Flow'],
        inputs: [
            { label: 'In', name: 'in', type: 'Flow', optional: true },
            { label: 'Prompt', name: 'prompt', type: 'string', rows: 2, placeholder: 'Question to ask the human' }
        ]
    },

    // -------------------------------------------------------------------- Output
    {
        name: 'output',
        label: 'Output',
        version: v,
        type: 'Output',
        category: 'Output',
        description: 'Terminal node — the final response returned to the caller.',
        icon: '📤',
        color: '#9E9E9E',
        hideOutput: true,
        baseClasses: [],
        inputs: [
            { label: 'In', name: 'in', type: 'Any', optional: true },
            {
                label: 'Format',
                name: 'format',
                type: 'options',
                default: 'text',
                options: [
                    { label: 'Text', name: 'text' },
                    { label: 'Markdown', name: 'markdown' },
                    { label: 'JSON', name: 'json' }
                ]
            },
            { label: 'Template', name: 'template', type: 'string', rows: 3, optional: true }
        ]
    },

    // -------------------------------------------------------------------- Custom
    {
        name: 'customNode',
        label: 'Custom Node',
        version: v,
        type: 'Custom',
        category: 'Custom',
        description: 'A free-form node. Describe in plain English what it should do — the description is handed to Claude / OpenClaw as build instructions.',
        icon: '🧩',
        color: '#E4B7FF',
        baseClasses: ['Any'],
        inputs: [
            { label: 'In', name: 'in', type: 'Any', optional: true },
            { label: 'Title', name: 'title', type: 'string', default: 'Custom' },
            {
                label: 'Description',
                name: 'description',
                type: 'string',
                rows: 6,
                placeholder:
                    'Describe what this node should do. This free-text is passed to Claude / OpenClaw as the build instructions for this node.'
            }
        ]
    }
]

/** Ordered list of categories for the node palette. */
export const CATEGORY_ORDER = ['Triggers', 'Agents', 'Models', 'Tools', 'Knowledge', 'Memory', 'Logic', 'Output', 'Custom']

/** Look up a raw catalog entry by its `name`. */
export const getCatalogNode = (name) => PLAN_CATALOG.find((n) => n.name === name)

/** Emoji fallback used when a node has no icon (e.g. older saved flows). */
export const DEFAULT_NODE_ICON = '🧩'
