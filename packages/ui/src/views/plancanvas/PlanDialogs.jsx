import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'

import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Box,
    Typography,
    TextField,
    CircularProgress,
    Alert,
    Chip
} from '@mui/material'

import { buildPlan, planToJSON } from '@/plan/exportPlan'
import { buildWithClaude } from '@/plan/buildWithClaude'
import { sendToOpenClaw } from '@/plan/sendToOpenClaw'
import { getSettings, saveSettings } from '@/plan/storage'

// Shared monospace block for showing code / JSON
const CodeBlock = ({ text }) => (
    <Box
        component='pre'
        sx={{
            m: 0,
            p: 2,
            borderRadius: 1,
            bgcolor: 'rgba(0,0,0,0.06)',
            fontFamily: 'monospace',
            fontSize: '0.8rem',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            maxHeight: '55vh',
            overflow: 'auto'
        }}
    >
        {text}
    </Box>
)
CodeBlock.propTypes = { text: PropTypes.string }

const copyToClipboard = (text) => {
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text)
    } else {
        const ta = document.createElement('textarea')
        ta.value = text
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
    }
}

// ============================|| EXPORT PLAN ||============================ //

export const ExportPlanDialog = ({ open, onClose, reactFlowInstance, flowName }) => {
    const [json, setJson] = useState('')

    useEffect(() => {
        if (open && reactFlowInstance) {
            setJson(planToJSON(reactFlowInstance, { name: flowName }))
        }
    }, [open, reactFlowInstance, flowName])

    const download = () => {
        const blob = new Blob([json], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${(flowName || 'plan').replace(/\s+/g, '-').toLowerCase()}.plan.json`
        a.click()
        URL.revokeObjectURL(url)
    }

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth='md'>
            <DialogTitle>Export Plan</DialogTitle>
            <DialogContent>
                <Typography variant='body2' sx={{ mb: 2 }} color='text.secondary'>
                    This JSON is the contract between this app, Claude, and OpenClaw. It captures every node (with its
                    editable config), the connections between them, and nothing about execution.
                </Typography>
                <CodeBlock text={json} />
            </DialogContent>
            <DialogActions>
                <Button onClick={download}>Download .json</Button>
                <Button variant='contained' onClick={() => copyToClipboard(json)}>
                    Copy
                </Button>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    )
}
ExportPlanDialog.propTypes = {
    open: PropTypes.bool,
    onClose: PropTypes.func,
    reactFlowInstance: PropTypes.object,
    flowName: PropTypes.string
}

// ============================|| BUILD WITH CLAUDE ||============================ //

export const BuildClaudeDialog = ({ open, onClose, reactFlowInstance, flowName }) => {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [result, setResult] = useState('')

    useEffect(() => {
        if (open) {
            setError('')
            setResult('')
        }
    }, [open])

    const run = async () => {
        setLoading(true)
        setError('')
        setResult('')
        try {
            const plan = buildPlan(reactFlowInstance, { name: flowName })
            const { text } = await buildWithClaude(plan)
            setResult(text)
        } catch (e) {
            setError(e.message || String(e))
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth='md'>
            <DialogTitle>Build with Claude</DialogTitle>
            <DialogContent>
                <Typography variant='body2' sx={{ mb: 2 }} color='text.secondary'>
                    Sends the plan to the Anthropic API (model <code>claude-sonnet-5</code>) and asks it to generate an
                    OpenClaw agent definition. Requires <code>VITE_ANTHROPIC_API_KEY</code> in your <code>.env</code>.
                </Typography>
                {error && (
                    <Alert severity='error' sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}
                {loading && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 3 }}>
                        <CircularProgress size={22} />
                        <Typography variant='body2'>Generating…</Typography>
                    </Box>
                )}
                {result && <CodeBlock text={result} />}
            </DialogContent>
            <DialogActions>
                {result && (
                    <Button onClick={() => copyToClipboard(result)}>Copy</Button>
                )}
                <Button variant='contained' onClick={run} disabled={loading || !reactFlowInstance}>
                    {result ? 'Regenerate' : 'Generate'}
                </Button>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    )
}
BuildClaudeDialog.propTypes = {
    open: PropTypes.bool,
    onClose: PropTypes.func,
    reactFlowInstance: PropTypes.object,
    flowName: PropTypes.string
}

// ============================|| SEND TO OPENCLAW ||============================ //

export const SendOpenClawDialog = ({ open, onClose, reactFlowInstance, flowName }) => {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [response, setResponse] = useState('')
    const [url, setUrl] = useState('')

    useEffect(() => {
        if (open) {
            setError('')
            setResponse('')
            setUrl(getSettings().openClawUrl)
        }
    }, [open])

    const send = async () => {
        setLoading(true)
        setError('')
        setResponse('')
        try {
            const plan = buildPlan(reactFlowInstance, { name: flowName })
            const res = await sendToOpenClaw(plan, url)
            setResponse(`HTTP ${res.status} ${res.ok ? 'OK' : 'ERROR'}\n\n${res.body}`)
        } catch (e) {
            setError(e.message || String(e))
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth='md'>
            <DialogTitle>Send to OpenClaw</DialogTitle>
            <DialogContent>
                <Typography variant='body2' sx={{ mb: 2 }} color='text.secondary'>
                    POSTs the plan JSON to your OpenClaw wrapper endpoint.
                </Typography>
                <TextField
                    label='Wrapper URL'
                    fullWidth
                    size='small'
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    sx={{ mb: 2 }}
                />
                {error && (
                    <Alert severity='error' sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}
                {loading && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 3 }}>
                        <CircularProgress size={22} />
                        <Typography variant='body2'>Sending…</Typography>
                    </Box>
                )}
                {response && <CodeBlock text={response} />}
            </DialogContent>
            <DialogActions>
                <Button variant='contained' onClick={send} disabled={loading || !reactFlowInstance}>
                    Send
                </Button>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    )
}
SendOpenClawDialog.propTypes = {
    open: PropTypes.bool,
    onClose: PropTypes.func,
    reactFlowInstance: PropTypes.object,
    flowName: PropTypes.string
}

// ============================|| SETTINGS ||============================ //

export const SettingsDialog = ({ open, onClose }) => {
    const [url, setUrl] = useState('')
    const [key, setKey] = useState('')

    useEffect(() => {
        if (open) {
            const s = getSettings()
            setUrl(s.openClawUrl)
            setKey(s.anthropicKey || '')
        }
    }, [open])

    const envKey = Boolean(import.meta.env.VITE_ANTHROPIC_API_KEY)

    const save = () => {
        saveSettings({ openClawUrl: url, anthropicKey: key.trim() })
        onClose()
    }

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth='sm'>
            <DialogTitle>Settings</DialogTitle>
            <DialogContent>
                <TextField
                    label='OpenClaw wrapper URL'
                    fullWidth
                    size='small'
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    sx={{ mt: 1, mb: 3 }}
                    helperText='Default: http://localhost:8000/run'
                />
                <TextField
                    label='Anthropic API key'
                    type='password'
                    fullWidth
                    size='small'
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    placeholder='sk-ant-...'
                    autoComplete='off'
                    helperText={
                        envKey
                            ? 'A build-time key is set; a value here overrides it. Stored only in this browser.'
                            : 'Used by “Build with Claude”. Stored only in this browser (localStorage) and sent only to Anthropic.'
                    }
                />
            </DialogContent>
            <DialogActions>
                <Button variant='contained' onClick={save}>
                    Save
                </Button>
                <Button onClick={onClose}>Cancel</Button>
            </DialogActions>
        </Dialog>
    )
}
SettingsDialog.propTypes = {
    open: PropTypes.bool,
    onClose: PropTypes.func
}
