import { API } from './config'
import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar'
import Overview from './pages/Overview'
import ParcelManagement from './pages/ParcelManagement'
import LocationManagement from './pages/LocationManagement'
import RoutePlanner from './pages/RoutePlanner'
import PerformancePage from './pages/PerformancePage'
import GraphVisualizer from './pages/GraphVisualizer'

function App() {
  const [activePage, setActivePage] = useState('overview')
  const [result, setResult] = useState(null)
  const [dataset, setDataset] = useState('small')
  const [capacity, setCapacity] = useState(10)

  useEffect(() => {
    fetch(`${API}/api/settings`)
      .then(response => response.json())
      .then(data => {
        if (data.capacity) setCapacity(data.capacity)
      })
      .catch(error => console.error(error))
  }, [])

  async function saveCapacity(value) {
    const response = await fetch(`${API}/api/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ capacity: Number(value) })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to save capacity')
    }

    setCapacity(data.capacity)
    return data
  }

  async function refreshPlan() {
    const response = await fetch(`${API}/api/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataset,
        capacity: Number(capacity)
      })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to generate plan')
    }

    setResult(data)
  }

  const pages = {
    overview: (
      <Overview
        result={result}
        setResult={setResult}
        dataset={dataset}
        setDataset={setDataset}
        capacity={capacity}
        setCapacity={setCapacity}
        saveCapacity={saveCapacity}
      />
    ),

    parcels: (
      <ParcelManagement
        result={result}
        dataset={dataset}
        onParcelAdded={refreshPlan}
      />
    ),

    locations: <LocationManagement />,
    graph: <GraphVisualizer result={result} />,
    routes: <RoutePlanner result={result} />,
    performance: <PerformancePage />
  }

  const pageTitles = {
    overview: 'Delivery Dashboard',
    parcels: 'Parcel Management',
    locations: 'Location Management',
    graph: 'Graph Visualizer',
    routes: 'Route Planner',
    performance: 'Performance Analytics'
  }

  return (
    <div className="flex min-h-screen bg-[#0d0d12] text-white">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="min-w-0 flex-1 p-5 md:p-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">
              WORKSPACE / {activePage.toUpperCase()}
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              {pageTitles[activePage]}
            </h1>
          </div>

          <div className="rounded-full border border-green-500/30 bg-green-500/10 px-4 py-2 text-sm text-green-400">
            ● System Online
          </div>
        </header>

        {pages[activePage]}
      </main>
    </div>
  )
}

export default App
