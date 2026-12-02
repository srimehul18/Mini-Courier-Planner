
const navigation = [
  { id: 'overview', label: 'Overview', icon: '◈' },
  { id: 'parcels', label: 'Parcel Management', icon: '▤' },
  { id: 'locations', label: 'Location Management', icon: '⌖' },
  { id: 'routes', label: 'Route Planner', icon: '↗' },
  { id: 'performance', label: 'Performance', icon: '▥' },
  { id: 'graph', label: 'Graph Visualizer', icon: '◎' }
]

function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-[#121218] p-6 md:flex">
      <div>
        <h1 className="text-2xl font-black tracking-tight">
          COURIER<span className="text-red-500">FLOW</span>
        </h1>

        <p className="mt-2 text-xs text-gray-500">
          INTELLIGENT DELIVERY SYSTEM
        </p>
      </div>

      <nav className="mt-12 space-y-3">
        {navigation.map(item => (
          <button
            key={item.id}
            onClick={() => setActivePage(item.id)}
            className={`w-full rounded-xl border px-4 py-3 text-left transition ${
              activePage === item.id
                ? 'border-red-500/40 bg-red-500/15 text-red-400'
                : 'border-transparent text-gray-500 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="mr-3">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mt-auto rounded-xl border border-white/10 p-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          Backend Connected
        </div>

        <p className="mt-2 text-xs text-gray-500">
          Flask API · Port 5000
        </p>
      </div>
    </aside>
  )
}

export default Sidebar
