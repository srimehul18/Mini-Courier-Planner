
import { useEffect, useState } from 'react'
import { API } from '../config'

// Dijkstra: calculate shortest distance between two locations
function shortestDistance(graph, start, end) {
  const distances = {}
  const visited = new Set()

  Object.keys(graph).forEach(node => {
    distances[node] = Infinity
  })

  distances[start] = 0

  while (true) {
    let current = null
    let minDistance = Infinity

    for (const node of Object.keys(distances)) {
      if (!visited.has(node) && distances[node] < minDistance) {
        current = node
        minDistance = distances[node]
      }
    }

    if (current === null || current === end) break

    visited.add(current)

    for (const [neighbour, weight] of Object.entries(graph[current] || {})) {
      const distance = distances[current] + Number(weight)

      if (distance < distances[neighbour]) {
        distances[neighbour] = distance
      }
    }
  }

  return distances[end]
}

// Calculate complete tour distance
function calculateTour(graph, stops) {
  let total = 0

  for (let i = 0; i < stops.length - 1; i++) {
    const distance = shortestDistance(graph, stops[i], stops[i + 1])

    if (!Number.isFinite(distance)) return null

    total += distance
  }

  return total
}

function RoutePlanner({ result }) {
  const [graph, setGraph] = useState({})
  const [graphLoading, setGraphLoading] = useState(true)

  useEffect(() => {
    fetch(`${API}/api/locations`)
      .then(response => {
        if (!response.ok) throw new Error('Unable to load graph')
        return response.json()
      })
      .then(data => setGraph(data.graph || data))
      .catch(error => console.error(error))
      .finally(() => setGraphLoading(false))
  }, [])

  if (!result) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
        <h2 className="text-xl font-semibold">No route generated</h2>
        <p className="mt-2 text-sm text-gray-400">
          Generate a delivery plan from Overview to see route details.
        </p>
      </div>
    )
  }

  // Remove warehouse from delivery stops if already included
  const deliveryStops = (result.delivery_order || [])
    .map(String)
    .filter(stop => stop !== 'W')

  const warehouse = 'W'

  // Route A: actual Nearest Neighbour order
  const selectedTour = [warehouse, ...deliveryStops, warehouse]

  // Route B: reverse visiting order as a simple alternative
 const alternativeTour = [
  warehouse,
  ...[...deliveryStops].sort((a, b) => a.localeCompare(b)),
  warehouse
]

  const selectedDistance = calculateTour(graph, selectedTour)
  const alternativeDistance = calculateTour(graph, alternativeTour)

  const comparisonReady =
    !graphLoading &&
    selectedDistance !== null &&
    alternativeDistance !== null &&
    deliveryStops.length > 0

  const distanceSaved = comparisonReady
    ? alternativeDistance - selectedDistance
    : null

  const percentageSaved = comparisonReady && alternativeDistance > 0
    ? (distanceSaved / alternativeDistance) * 100
    : 0

  return (
    <div className="space-y-6">

      {/* Existing route statistics */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#17171f] p-5">
          <p className="text-sm text-gray-400">Delivery Stops</p>
          <p className="mt-3 text-3xl font-bold">
            {result.selected_count}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#17171f] p-5">
          <p className="text-sm text-gray-400">Total Distance</p>
          <p className="mt-3 text-3xl font-bold text-red-400">
            {result.total_distance} km
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#17171f] p-5">
          <p className="text-sm text-gray-400">Dataset</p>
          <p className="mt-3 text-3xl font-bold capitalize">
            {result.dataset}
          </p>
        </div>
      </section>

      {/* NEW: Smart Route Comparison */}
      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">

        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Route Optimization
          </p>

          <h2 className="mt-2 text-xl font-bold">
            Smart Route Comparison
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Compare the algorithm-selected delivery order against a
            reverse-order alternative.
          </p>
        </div>

        {graphLoading ? (
          <p className="mt-5 text-sm text-gray-400">
            Calculating route comparison...
          </p>
        ) : comparisonReady ? (
          <div className="mt-6 space-y-4">

            {/* Selected route */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-white">
                  Route A · Nearest Neighbour
                </p>

                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs text-emerald-400">
                  Algorithm Selected
                </span>
              </div>

              <p className="mt-3 text-3xl font-bold text-emerald-400">
                {selectedDistance.toFixed(2)} km
              </p>

              <p className="mt-2 break-words text-sm leading-6 text-gray-400">
                {selectedTour.join(' → ')}
              </p>
            </div>

            {/* Alternative route */}
            <div className="rounded-xl border border-white/10 bg-[#111820] p-5">
              <p className="font-semibold text-white">
                Route B · Reverse Order
              </p>

              <p className="mt-3 text-3xl font-bold text-blue-400">
                {alternativeDistance.toFixed(2)} km
              </p>

              <p className="mt-2 break-words text-sm leading-6 text-gray-400">
                {alternativeTour.join(' → ')}
              </p>
            </div>

            {/* Comparison result */}
            <div className="rounded-xl border border-white/10 bg-[#111820] p-5">
              <p className="text-sm text-gray-400">
                Comparison Result
              </p>

              {distanceSaved > 0.001 ? (
                <>
                  <p className="mt-2 text-2xl font-bold text-emerald-400">
                    {distanceSaved.toFixed(2)} km saved
                  </p>

                  <p className="mt-2 text-sm text-gray-400">
                    The algorithm-selected route is approximately{' '}
                    {percentageSaved.toFixed(1)}% shorter than the
                    reverse-order alternative.
                  </p>
                </>
              ) : distanceSaved < -0.001 ? (
                <>
                  <p className="mt-2 text-2xl font-bold text-amber-400">
                    {Math.abs(distanceSaved).toFixed(2)} km longer
                  </p>

                  <p className="mt-2 text-sm text-gray-400">
                    The reverse-order alternative is shorter for this dataset.
                    Nearest Neighbour is a heuristic and does not guarantee
                    the globally shortest tour.
                  </p>
                </>
              ) : (
                <p className="mt-2 text-lg font-semibold text-gray-300">
                  Both routes have approximately equal distance.
                </p>
              )}
            </div>

          </div>
        ) : (
          <p className="mt-5 text-sm text-amber-400">
            Route comparison is unavailable. Check that the graph contains
            all delivery locations and their road connections.
          </p>
        )}
      </section>

      {/* Optimized delivery sequence */}
      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <h2 className="text-xl font-semibold">
          Optimized Delivery Sequence
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          Generated using the Nearest Neighbour TSP approximation.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {result.delivery_order.map((stop, index) => (
            <div key={`${stop}-${index}`} className="flex items-center gap-3">
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm font-semibold text-red-300">
                {stop === 'W' ? '🏭 Warehouse' : stop}
              </div>

              {index !== result.delivery_order.length - 1 && (
                <span className="text-xl text-red-500">→</span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Complete travel path */}
      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <h2 className="text-xl font-semibold">
          Complete Travel Path
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          Includes intermediate graph nodes along the route.
        </p>

        <p className="mt-5 break-words rounded-xl bg-[#0d0d12] p-5 text-sm leading-8 text-red-300">
          {result.complete_path.join(' → ')}
        </p>
      </section>

      {/* Dijkstra shortest paths */}
      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <h2 className="text-xl font-semibold">
          Dijkstra Shortest Paths
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          Shortest distance from the warehouse to each selected destination.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-gray-400">
              <tr>
                <th className="p-3">Destination</th>
                <th className="p-3">Distance from Warehouse</th>
              </tr>
            </thead>

            <tbody>
              {result.shortest_paths.map((item, index) => (
                <tr
                  key={`${item.destination}-${index}`}
                  className="border-b border-white/5"
                >
                  <td className="p-3">{item.destination}</td>
                  <td className="p-3 text-red-400">
                    {item.distance} km
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  )
}

export default RoutePlanner
