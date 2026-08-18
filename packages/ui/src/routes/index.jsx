import { lazy } from 'react'
import { useRoutes, Navigate } from 'react-router-dom'

import Loadable from '@/ui-component/loading/Loadable'

// Visual-only agent authoring app: canvas + localStorage plan list. No auth, no server.
const FlowList = Loadable(lazy(() => import('@/views/flows')))
const PlanCanvas = Loadable(lazy(() => import('@/views/plancanvas')))

// ==============================|| ROUTING RENDER ||============================== //

export default function ThemeRoutes() {
    return useRoutes([
        { path: '/', element: <FlowList /> },
        { path: '/canvas', element: <PlanCanvas /> },
        { path: '/canvas/:id', element: <PlanCanvas /> },
        { path: '*', element: <Navigate to='/' replace /> }
    ])
}
