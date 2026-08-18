// Visual-only app: there is no server. Resolve a static "open-source" config so
// ConfigProvider finishes loading immediately and never hits the network.
const getSettings = () => Promise.resolve({ data: { PLATFORM_TYPE: 'opensource' } })

export default {
    getSettings
}
