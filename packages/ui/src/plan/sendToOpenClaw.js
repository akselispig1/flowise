// =============================================================================
// SEND TO OPENCLAW
// -----------------------------------------------------------------------------
// POSTs the plan JSON (see exportPlan.js) to a configurable OpenClaw wrapper
// endpoint. The wrapper URL is stored in settings (default http://localhost:8000/run).
// This app makes NO assumptions about what the wrapper does with the plan.
// =============================================================================

/**
 * @param {object} plan   the plan contract object (from buildPlan)
 * @param {string} url    the OpenClaw wrapper endpoint
 * @returns {Promise<{ok:boolean,status:number,body:string,contentType:string}>}
 */
export const sendToOpenClaw = async (plan, url) => {
    if (!url) throw new Error('OpenClaw URL is not configured. Set it in Settings.')

    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(plan)
    })

    const contentType = res.headers.get('content-type') || ''
    let body
    try {
        body = contentType.includes('application/json') ? JSON.stringify(await res.json(), null, 2) : await res.text()
    } catch (e) {
        body = `(could not read response body: ${e.message})`
    }

    return { ok: res.ok, status: res.status, body, contentType }
}
