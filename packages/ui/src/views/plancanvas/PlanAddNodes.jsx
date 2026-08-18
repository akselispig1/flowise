import { useState, useRef, useEffect, memo } from 'react'
import { useDispatch } from 'react-redux'
import PropTypes from 'prop-types'

import { useTheme } from '@mui/material/styles'
import {
    Box,
    Typography,
    List,
    ListItemButton,
    ListItem,
    ListItemText,
    OutlinedInput,
    InputAdornment,
    Divider,
    Popper,
    Paper,
    ClickAwayListener
} from '@mui/material'
import PerfectScrollbar from 'react-perfect-scrollbar'

import MainCard from '@/ui-component/cards/MainCard'
import Transitions from '@/ui-component/extended/Transitions'
import { StyledFab } from '@/ui-component/button/StyledFab'
import { IconPlus, IconMinus, IconSearch } from '@tabler/icons-react'

import { SET_COMPONENT_NODES } from '@/store/actions'
import { CATEGORY_ORDER, DEFAULT_NODE_ICON } from '@/plan/catalog'

// ==============================|| PLAN ADD NODES ||============================== //

const PlanAddNodes = ({ nodesData, node }) => {
    const theme = useTheme()
    const dispatch = useDispatch()

    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState('')
    const anchorRef = useRef(null)
    const ps = useRef()

    useEffect(() => {
        if (nodesData) dispatch({ type: SET_COMPONENT_NODES, componentNodes: nodesData })
    }, [nodesData, dispatch])

    // close the palette after a node is dropped / selected
    useEffect(() => {
        if (node) setOpen(false)
    }, [node])

    const onDragStart = (event, n) => {
        event.dataTransfer.setData('application/reactflow', JSON.stringify(n))
        event.dataTransfer.effectAllowed = 'move'
    }

    const q = search.trim().toLowerCase()
    const filtered = (nodesData || []).filter(
        (n) =>
            !q ||
            n.label.toLowerCase().includes(q) ||
            n.name.toLowerCase().includes(q) ||
            (n.description || '').toLowerCase().includes(q) ||
            n.category.toLowerCase().includes(q)
    )
    const byCat = {}
    for (const n of filtered) {
        byCat[n.category] = byCat[n.category] || []
        byCat[n.category].push(n)
    }
    const cats = Object.keys(byCat).sort((a, b) => CATEGORY_ORDER.indexOf(a) - CATEGORY_ORDER.indexOf(b))

    return (
        <>
            <StyledFab
                sx={{ left: 20, top: 20 }}
                ref={anchorRef}
                size='small'
                color='primary'
                aria-label='add'
                title='Add Node'
                onClick={() => setOpen((o) => !o)}
            >
                {open ? <IconMinus /> : <IconPlus />}
            </StyledFab>
            <Popper
                placement='bottom-start'
                open={open}
                anchorEl={anchorRef.current}
                transition
                disablePortal
                sx={{ zIndex: 1000 }}
                popperOptions={{ modifiers: [{ name: 'offset', options: { offset: [0, 14] } }] }}
            >
                {({ TransitionProps }) => (
                    <Transitions in={open} {...TransitionProps}>
                        <Paper>
                            <ClickAwayListener onClickAway={() => setOpen(false)}>
                                <MainCard border={false} elevation={16} content={false} boxShadow shadow={theme.shadows[16]}>
                                    <Box sx={{ p: 2 }}>
                                        <Typography variant='h4'>Add Node</Typography>
                                        <OutlinedInput
                                            // eslint-disable-next-line jsx-a11y/no-autofocus
                                            autoFocus
                                            sx={{ width: 320, mt: 2 }}
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            placeholder='Search nodes'
                                            startAdornment={
                                                <InputAdornment position='start'>
                                                    <IconSearch stroke={1.5} size='1rem' color={theme.palette.grey[500]} />
                                                </InputAdornment>
                                            }
                                        />
                                    </Box>
                                    <Divider />
                                    <PerfectScrollbar
                                        containerRef={(el) => {
                                            ps.current = el
                                        }}
                                        style={{ maxHeight: 'calc(100vh - 320px)', overflowX: 'hidden' }}
                                    >
                                        <Box sx={{ p: 2, pt: 1, width: 380 }}>
                                            {cats.map((cat) => (
                                                <Box key={cat} sx={{ mb: 1 }}>
                                                    <Typography variant='h5' sx={{ mt: 1, mb: 0.5 }}>
                                                        {cat}
                                                    </Typography>
                                                    <List sx={{ py: 0 }}>
                                                        {byCat[cat].map((n) => (
                                                            <div key={n.name} draggable onDragStart={(e) => onDragStart(e, n)}>
                                                                <ListItemButton sx={{ p: 0, borderRadius: '8px', cursor: 'move' }}>
                                                                    <ListItem alignItems='center'>
                                                                        <Box
                                                                            sx={{
                                                                                width: 40,
                                                                                height: 40,
                                                                                mr: 1.5,
                                                                                borderRadius: '50%',
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                justifyContent: 'center',
                                                                                fontSize: 22,
                                                                                flexShrink: 0,
                                                                                background: n.color ? `${n.color}22` : '#eeeeee'
                                                                            }}
                                                                        >
                                                                            <span>{n.icon || DEFAULT_NODE_ICON}</span>
                                                                        </Box>
                                                                        <ListItemText primary={n.label} secondary={n.description} />
                                                                    </ListItem>
                                                                </ListItemButton>
                                                                <Divider />
                                                            </div>
                                                        ))}
                                                    </List>
                                                </Box>
                                            ))}
                                        </Box>
                                    </PerfectScrollbar>
                                </MainCard>
                            </ClickAwayListener>
                        </Paper>
                    </Transitions>
                )}
            </Popper>
        </>
    )
}

PlanAddNodes.propTypes = {
    nodesData: PropTypes.array,
    node: PropTypes.object
}

export default memo(PlanAddNodes)
