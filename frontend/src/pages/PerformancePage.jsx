
import Performance from '../components/Performance'

function PerformancePage() {
  return (
    <div>
      <div className="mb-7">
        <p className="text-sm text-red-400">ANALYTICS / BENCHMARKS</p>
        <h2 className="mt-2 text-2xl font-bold">
          Algorithm Performance
        </h2>
        <p className="mt-2 text-sm text-gray-400">
          Runtime analysis using the recorded benchmark results.
          All measurements are displayed in milliseconds.
        </p>
      </div>

      <Performance />

      <div className="mt-6 rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <h3 className="text-lg font-semibold">Performance Observations</h3>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-gray-400">
          <li>Merge Sort shows increasing runtime with larger input sizes.</li>
          <li>Knapsack runtime depends on both parcel count and capacity.</li>
          <li>Dijkstra runtime increases with graph size and edge count.</li>
          <li>Nearest Neighbour TSP performs repeated shortest-path calculations.</li>
        </ul>
      </div>
    </div>
  )
}

export default PerformancePage
