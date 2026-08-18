import { useEffect, useRef, useState, useCallback, useContext } from 'react'
import ReactFlow, { addEdge, Controls, Background, useNodesState, useEdgesState } from 'reactflow'
import 'reactflow/dist/style.css'
import '@/views/canvas/index.css'

import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import { cloneDeep } from 'lodash'

// material-ui
import { Toolbar, Box, AppBar } from '@mui/material'
import { useTheme } from '@mui/material/styles'

// reused Flowise canvas pieces
import CanvasNode from '@/views/canvas/CanvasNode'
import ButtonEdge from '@/views/canvas/ButtonEdge'
import StickyNote from '@/views/canvas/StickyNote'
import { flowContext } from '@/store/context/ReactFlowContext'

// new (visual-only) pieces
import PlanCanvasHeader from './PlanCanvasHeader'
import PlanAddNodes from './PlanAddNodes'
import { PLAN_CATALOG } from '@/plan/catalog'
import { getFlow, saveFlow } from '@/plan/storage'

// store + utils
import { SET_DIRTY, REMOVE_DIRTY, SET_COMPONENT_NODES } from '@/store/actions'
import { getUniqueNodeId, initNode, rearrangeToolsOrdering } from '@/utils/genericHelper'
import useNotifier from '@/utils/useNotifier'
import { enqueueSnackbar as enqueueSnackbarAction } from '@/store/actions'

const nodeTypes = { customNode: CanvasNode, stickyNote: StickyNote }
const edgeTypes = { buttonedge: ButtonEdge }

// ==============================|| PLAN CANVAS ||============================== //

const PlanCanvas = () => {
    const theme = useTheme()
    const navigate = useNavigate()
    const { id: routeId } = useParams()

    const dispatch = useDispatch()
    const canvas = useSelector((state) => state.canvas)
    const customization = useSelector((state) => state.customization)
    const { reactFlowInstance, setReactFlowInstance } = useContext(flowContext)

    const reactFlowWrapper = useRef(null)

    const [nodes, setNodes, onNodesChange] = useNodesState()
    const [edges, setEdges, onEdgesChange] = useEdgesState()
    const [selectedNode, setSelectedNode] = useState(null)
    const [flowName, setFlowName] = useState('Untitled Plan')
    const [flowId, setFlowId] = useState(routeId || '')

    // snackbar
    useNotifier()
    const enqueueSnackbar = (...args) => dispatch(enqueueSnackbarAction(...args))

    const setDirty = () => dispatch({ type: SET_DIRTY })

    // ---- wiring (adapted from Flowise canvas) ----
    const onConnect = (params) => {
        const newEdge = {
            ...params,
            type: 'buttonedge',
            id: `${params.source}-${params.sourceHandle}-${params.target}-${params.targetHandle}`
        }
        const targetNodeId = params.targetHandle.split('-')[0]
        const sourceNodeId = params.sourceHandle.split('-')[0]
        const targetInput = params.targetHandle.split('-')[2]

        setNodes((nds) =>
            nds.map((node) => {
                if (node.id === targetNodeId) {
                    setTimeout(() => setDirty(), 0)
                    let value
                    const inputAnchor = node.data.inputAnchors.find((ancr) => ancr.name === targetInput)
                    const inputParam = node.data.inputParams.find((param) => param.name === targetInput)
                    if (inputAnchor && inputAnchor.list) {
                        const newValues = node.data.inputs[targetInput] || []
                        if (targetInput === 'tools') {
                            rearrangeToolsOrdering(newValues, sourceNodeId)
                        } else {
                            newValues.push(`{{${sourceNodeId}.data.instance}}`)
                        }
                        value = newValues
                    } else if (inputParam && inputParam.acceptVariable) {
                        value = node.data.inputs[targetInput] || ''
                    } else {
                        value = `{{${sourceNodeId}.data.instance}}`
                    }
                    node.data = { ...node.data, inputs: { ...node.data.inputs, [targetInput]: value } }
                }
                return node
            })
        )
        setEdges((eds) => addEdge(newEdge, eds))
    }

    const onNodeClick = useCallback((event, clickedNode) => {
        setSelectedNode(clickedNode)
        setNodes((nds) =>
            nds.map((node) => {
                node.data = { ...node.data, selected: node.id === clickedNode.id }
                return node
            })
        )
    }, [setNodes])

    const onDragOver = useCallback((event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
    }, [])

    const onDrop = useCallback(
        (event) => {
            event.preventDefault()
            const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect()
            let nodeData = event.dataTransfer.getData('application/reactflow')
            if (typeof nodeData === 'undefined' || !nodeData) return
            nodeData = JSON.parse(nodeData)

            const position = reactFlowInstance.project({
                x: event.clientX - reactFlowBounds.left - 100,
                y: event.clientY - reactFlowBounds.top - 50
            })
            const newNodeId = getUniqueNodeId(nodeData, reactFlowInstance.getNodes())
            const newNode = {
                id: newNodeId,
                position,
                type: nodeData.type !== 'StickyNote' ? 'customNode' : 'stickyNote',
                data: initNode(nodeData, newNodeId)
            }
            setSelectedNode(newNode)
            setNodes((nds) =>
                nds.concat(newNode).map((node) => {
                    node.data = { ...node.data, selected: node.id === newNode.id }
                    return node
                })
            )
            setTimeout(() => setDirty(), 0)
        },
        // eslint-disable-next-line
        [reactFlowInstance]
    )

    // ---- load / save (localStorage) ----
    useEffect(() => {
        dispatch({ type: SET_COMPONENT_NODES, componentNodes: PLAN_CATALOG })
        if (routeId) {
            const rec = getFlow(routeId)
            if (rec) {
                const fd = rec.flowData ? JSON.parse(rec.flowData) : {}
                setNodes(fd.nodes || [])
                setEdges(fd.edges || [])
                setFlowName(rec.name || 'Untitled Plan')
                setFlowId(rec.id)
            }
        } else {
            setNodes([])
            setEdges([])
            setFlowId('')
            setFlowName('Untitled Plan')
        }
        return () => {
            setTimeout(() => dispatch({ type: REMOVE_DIRTY }), 0)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [routeId])

    const handleSaveFlow = (name) => {
        if (!reactFlowInstance) return
        const rf = reactFlowInstance.toObject()
        const flowData = JSON.stringify(rf)
        const saved = saveFlow({ id: flowId || undefined, name: name || flowName, flowData })
        setFlowId(saved.id)
        setFlowName(saved.name)
        dispatch({ type: REMOVE_DIRTY })
        enqueueSnackbar({
            message: 'Plan saved',
            options: { key: new Date().getTime() + Math.random(), variant: 'success' }
        })
        // reflect the id in the URL (hash route), replace so the back button stays clean
        navigate(`/canvas/${saved.id}`, { replace: true })
    }

    const handleNewFlow = () => {
        navigate('/canvas')
        setNodes([])
        setEdges([])
        setFlowId('')
        setFlowName('Untitled Plan')
        dispatch({ type: REMOVE_DIRTY })
    }

    return (
        <Box>
            <AppBar
                enableColorOnDark
                position='fixed'
                color='inherit'
                elevation={1}
                sx={{ bgcolor: theme.palette.background.default }}
            >
                <Toolbar>
                    <PlanCanvasHeader
                        flowName={flowName}
                        onNameChange={setFlowName}
                        onSave={handleSaveFlow}
                        onNew={handleNewFlow}
                        onOpenList={() => navigate('/')}
                    />
                </Toolbar>
            </AppBar>
            <Box sx={{ pt: '70px', height: '100vh', width: '100%' }}>
                <div className='reactflow-parent-wrapper'>
                    <div className='reactflow-wrapper' ref={reactFlowWrapper}>
                        <ReactFlow
                            nodes={nodes}
                            edges={edges}
                            onNodesChange={onNodesChange}
                            onNodeClick={onNodeClick}
                            onEdgesChange={onEdgesChange}
                            onDrop={onDrop}
                            onDragOver={onDragOver}
                            onNodeDragStop={setDirty}
                            nodeTypes={nodeTypes}
                            edgeTypes={edgeTypes}
                            onConnect={onConnect}
                            onInit={setReactFlowInstance}
                            fitView
                            deleteKeyCode={canvas.canvasDialogShow ? null : ['Delete']}
                            minZoom={0.1}
                            className='chatflow-canvas'
                        >
                            <Controls className={customization.isDarkMode ? 'dark-mode-controls' : ''} />
                            <Background color='#aaa' gap={16} />
                            <PlanAddNodes nodesData={PLAN_CATALOG} node={selectedNode} />
                        </ReactFlow>
                    </div>
                </div>
            </Box>
        </Box>
    )
}

export default PlanCanvas
