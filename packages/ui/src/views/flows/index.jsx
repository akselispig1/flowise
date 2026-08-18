import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Box, Container, Typography, Button, Card, CardContent, CardActions, Grid, Stack, IconButton, Tooltip } from '@mui/material'
import { IconPlus, IconTrash, IconArrowRight, IconSparkles } from '@tabler/icons-react'

import { listFlows, deleteFlow } from '@/plan/storage'

// ==============================|| FLOW LIST ||============================== //

const FlowList = () => {
    const navigate = useNavigate()
    const [flows, setFlows] = useState([])

    const refresh = () => setFlows(listFlows())
    useEffect(() => {
        refresh()
    }, [])

    const onDelete = (id) => {
        deleteFlow(id)
        refresh()
    }

    const fmt = (d) => {
        try {
            return new Date(d).toLocaleString()
        } catch (e) {
            return ''
        }
    }

    return (
        <Container maxWidth='lg' sx={{ py: 5 }}>
            <Stack direction='row' alignItems='center' sx={{ mb: 1 }}>
                <IconSparkles size={30} />
                <Typography variant='h2' sx={{ ml: 1, flexGrow: 1 }}>
                    Agent Canvas
                </Typography>
                <Button variant='contained' startIcon={<IconPlus />} onClick={() => navigate('/canvas')}>
                    New Plan
                </Button>
            </Stack>
            <Typography variant='body1' color='text.secondary' sx={{ mb: 4 }}>
                Draw an agent as a node graph, then export it as a plan or hand it to Claude / OpenClaw to build.
            </Typography>

            {flows.length === 0 ? (
                <Box
                    sx={{
                        border: '1px dashed',
                        borderColor: 'divider',
                        borderRadius: 2,
                        p: 6,
                        textAlign: 'center',
                        color: 'text.secondary'
                    }}
                >
                    <Typography variant='h4' sx={{ mb: 1 }}>
                        No plans yet
                    </Typography>
                    <Typography variant='body2' sx={{ mb: 3 }}>
                        Plans are stored locally in your browser.
                    </Typography>
                    <Button variant='contained' startIcon={<IconPlus />} onClick={() => navigate('/canvas')}>
                        Create your first plan
                    </Button>
                </Box>
            ) : (
                <Grid container spacing={2}>
                    {flows.map((f) => (
                        <Grid item xs={12} sm={6} md={4} key={f.id}>
                            <Card variant='outlined' sx={{ height: '100%' }}>
                                <CardContent sx={{ cursor: 'pointer' }} onClick={() => navigate(`/canvas/${f.id}`)}>
                                    <Typography variant='h4' sx={{ mb: 0.5 }}>
                                        {f.name}
                                    </Typography>
                                    <Typography variant='caption' color='text.secondary'>
                                        Updated {fmt(f.updatedDate)}
                                    </Typography>
                                </CardContent>
                                <CardActions>
                                    <Button size='small' endIcon={<IconArrowRight size={16} />} onClick={() => navigate(`/canvas/${f.id}`)}>
                                        Open
                                    </Button>
                                    <Box sx={{ flexGrow: 1 }} />
                                    <Tooltip title='Delete'>
                                        <IconButton size='small' color='error' onClick={() => onDelete(f.id)}>
                                            <IconTrash size={18} />
                                        </IconButton>
                                    </Tooltip>
                                </CardActions>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}
        </Container>
    )
}

export default FlowList
