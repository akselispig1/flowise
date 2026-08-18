// =============================================================================
// LOCAL STORAGE PERSISTENCE  (replaces the server DB / chatflows table)
// -----------------------------------------------------------------------------
// Flows ("plans") are stored entirely in the browser's localStorage. Each flow
// keeps the raw React Flow serialisation (`flowData` = JSON string of
// { nodes, edges, viewport }) exactly like Flowise stored in its DB, so load is
// a straight JSON.parse.
// =============================================================================

import { v4 as uuidv4 } from 'uuid'

const FLOWS_KEY = 'agentcanvas.flows'
const SETTINGS_KEY = 'agentcanvas.settings'

const DEFAULT_SETTINGS = {
    openClawUrl: 'http://localhost:8000/run',
    // Runtime Anthropic key (per-browser). Kept here so it is NEVER baked into a public build.
    anthropicKey: ''
}

const readMap = () => {
    try {
        const raw = localStorage.getItem(FLOWS_KEY)
        return raw ? JSON.parse(raw) : {}
    } catch (e) {
        console.error('Failed to read flows from localStorage', e)
        return {}
    }
}

const writeMap = (map) => {
    localStorage.setItem(FLOWS_KEY, JSON.stringify(map))
}

/** @returns {Array<{id,name,flowData,createdDate,updatedDate}>} newest first */
export const listFlows = () => {
    const map = readMap()
    return Object.values(map).sort((a, b) => new Date(b.updatedDate) - new Date(a.updatedDate))
}

/** @returns {object|null} the stored flow record */
export const getFlow = (id) => {
    const map = readMap()
    return map[id] || null
}

/**
 * Create or update a flow.
 * @param {{id?:string,name:string,flowData:string}} flow
 * @returns the saved record (with id + timestamps)
 */
export const saveFlow = ({ id, name, flowData }) => {
    const map = readMap()
    const now = new Date().toISOString()
    if (id && map[id]) {
        map[id] = { ...map[id], name, flowData, updatedDate: now }
    } else {
        id = id || uuidv4()
        map[id] = { id, name: name || 'Untitled Plan', flowData, createdDate: now, updatedDate: now }
    }
    writeMap(map)
    return map[id]
}

export const deleteFlow = (id) => {
    const map = readMap()
    delete map[id]
    writeMap(map)
}

// ------------------------------------------------------------------- settings
export const getSettings = () => {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY)
        return { ...DEFAULT_SETTINGS, ...(raw ? JSON.parse(raw) : {}) }
    } catch (e) {
        return { ...DEFAULT_SETTINGS }
    }
}

export const saveSettings = (patch) => {
    const next = { ...getSettings(), ...patch }
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
    return next
}
