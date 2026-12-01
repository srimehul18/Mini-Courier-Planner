
function RoutePlanner({ result }) {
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

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#17171f] p-5">
          <p className="text-sm text-gray-400">Delivery Stops</p>
          <p className="mt-3 text-3xl font-bold">{result.selected_count}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#17171f] p-5">
          <p className="text-sm text-gray-400">Total Distance</p>
          <p className="mt-3 text-3xl font-bold text-red-400">
            {result.total_distance} km
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#17171f] p-5">
          <p className="text-sm text-gray-400">Dataset</p>
          <p className="mt-3 text-3xl font-bold capitalize">{result.dataset}</p>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <h2 className="text-xl font-semibold">Optimized Delivery Sequence</h2>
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

      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <h2 className="text-xl font-semibold">Complete Travel Path</h2>
        <p className="mt-2 text-sm text-gray-400">
          Includes intermediate graph nodes along the route.
        </p>

        <p className="mt-5 break-words rounded-xl bg-[#0d0d12] p-5 text-sm leading-8 text-red-300">
          {result.complete_path.join(' → ')}
        </p>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <h2 className="text-xl font-semibold">Dijkstra Shortest Paths</h2>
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
                <tr key={`${item.destination}-${index}`} className="border-b border-white/5">
                  <td className="p-3">{item.destination}</td>
                  <td className="p-3 text-red-400">{item.distance} km</td>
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
