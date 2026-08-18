import { useContext, useState } from 'react'
import PropTypes from 'prop-types'

import { Box, Stack, TextField, Button, Tooltip } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
    IconList,
    IconFilePlus,
    IconDeviceFloppy,
    IconFileExport,
    IconSparkles,
    IconSend,
    IconSettings
} from '@tabler/icons-react'

import { flowContext } from '@/store/context/ReactFlowContext'
import { ExportPlanDialog, BuildClaudeDialog, SendOpenClawDialog, SettingsDialog } from './PlanDialogs'

// ==============================|| PLAN CANVAS HEADER ||============================== //

const PlanCanvasHeader = ({ flowName, onNameChange, onSave, onNew, onOpenList }) => {
    const theme = useTheme()
    const { reactFlowInstance } = useContext(flowContext)

    const [exportOpen, setExportOpen] = useState(false)
    const [buildOpen, setBuildOpen] = useState(false)
    const [sendOpen, setSendOpen] = useState(false)
    const [settingsOpen, setSettingsOpen] = useState(false)

    const iconBtn = (title, icon, onClick, color = 'inherit') => (
        <Tooltip title={title}>
            <span>
                <Button variant='outlined' color={color} size='small' onClick={onClick} sx={{ minWidth: 40, px: 1 }}>
                    {icon}
                </Button>
            </span>
        </Tooltip>
    )

    return (
        <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', gap: 1 }}>
            {iconBtn('All plans', <IconList size={18} />, onOpenList)}

            <TextField
                size='small'
                value={flowName}
                onChange={(e) => onNameChange(e.target.value)}
                sx={{ width: 240, ml: 1 }}
                variant='outlined'
                placeholder='Plan name'
            />

            <Box sx={{ flexGrow: 1 }} />

            <Stack direction='row' spacing={1} alignItems='center'>
                {iconBtn('New plan', <IconFilePlus size={18} />, onNew)}
                {iconBtn('Save (localStorage)', <IconDeviceFloppy size={18} />, () => onSave(flowName), 'primary')}

                <Button
                    variant='outlined'
                    size='small'
                    startIcon={<IconFileExport size={18} />}
                    onClick={() => setExportOpen(true)}
                >
                    Export Plan
                </Button>
                <Button
                    variant='contained'
                    size='small'
                    startIcon={<IconSparkles size={18} />}
                    onClick={() => setBuildOpen(true)}
                    sx={{ background: 'linear-gradient(45deg, #7C4DFF 30%, #64B5F6 90%)' }}
                >
                    Build with Claude
                </Button>
                <Button variant='outlined' size='small' startIcon={<IconSend size={18} />} onClick={() => setSendOpen(true)}>
                    Send to OpenClaw
                </Button>
                {iconBtn('Settings', <IconSettings size={18} />, () => setSettingsOpen(true))}
            </Stack>

            {/* Dialogs */}
            <ExportPlanDialog open={exportOpen} onClose={() => setExportOpen(false)} reactFlowInstance={reactFlowInstance} flowName={flowName} />
            <BuildClaudeDialog open={buildOpen} onClose={() => setBuildOpen(false)} reactFlowInstance={reactFlowInstance} flowName={flowName} />
            <SendOpenClawDialog open={sendOpen} onClose={() => setSendOpen(false)} reactFlowInstance={reactFlowInstance} flowName={flowName} />
            <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        </Box>
    )
}

PlanCanvasHeader.propTypes = {
    flowName: PropTypes.string,
    onNameChange: PropTypes.func,
    onSave: PropTypes.func,
    onNew: PropTypes.func,
    onOpenList: PropTypes.func
}

export default PlanCanvasHeader
