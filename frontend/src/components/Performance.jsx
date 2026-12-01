import { API } from '../config'
import { useEffect, useState } from 'react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LogarithmicScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  LogarithmicScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
)

const algorithms = [
  { name: 'Merge Sort', color: '#ff4057' },
  { name: '0/1 Knapsack', color: '#ff8b9a' },
  { name: 'Dijkstra', color: '#f5f5f5' },
  { name: 'Nearest Neighbour TSP', color: '#a855f7' },
]

function Performance() {
  const [benchmark, setBenchmark] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API}/api/advanced-performance`)
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load benchmark data')
        return response.json()
      })
      .then(setBenchmark)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <p className="text-gray-400">Loading advanced analytics...</p>
  }

  if (error) {
    return <p className="text-red-400">{error}</p>
  }

  const results = benchmark?.results || []

  const createChartData = (metric) => ({
    labels: benchmark.dataset_sizes.map((size) => `${size}`),
    datasets: algorithms.map((algorithm) => ({
      label: algorithm.name,
      data: benchmark.dataset_sizes.map((size) => {
        const record = results.find(
          (item) =>
            item.algorithm === algorithm.name &&
            item.input_size === size
        )
        return record ? record[metric] : null
      }),
      borderColor: algorithm.color,
      backgroundColor: algorithm.color,
      pointRadius: 4,
      pointHoverRadius: 7,
      tension: 0.35,
      spanGaps: false,
    })),
  })

  const chartOptions = (axisLabel) => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#c5c5ce',
          usePointStyle: true,
          padding: 20,
        },
      },
      tooltip: {
        backgroundColor: '#181820',
        titleColor: '#ffffff',
        bodyColor: '#d1d1d8',
        borderColor: '#ffffff20',
        borderWidth: 1,
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: 'Input Size',
          color: '#aaaab5',
        },
        ticks: { color: '#aaaab5' },
        grid: { color: '#ffffff0c' },
      },
      y: {
  type: 'logarithmic',
  title: {
    display: true,
    text: axisLabel,
    color: '#aaaab5',
  },
  ticks: {
    color: '#aaaab5',
  },
  grid: {
    color: '#ffffff0c',
  },
},
    },
  })

  const metadata = [
    {
      label: 'MEASURED',
      value: benchmark.measured_at
        ? new Date(benchmark.measured_at).toLocaleString()
        : 'Not available',
    },
    {
      label: 'DATASET SIZES',
      value: benchmark.dataset_sizes.join(' · '),
    },
    {
      label: 'REPEATS · SEED',
      value: `${benchmark.repeats} runs · ${benchmark.seed}`,
    },
    {
      label: 'PYTHON VERSION',
      value: benchmark.python_version,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metadata.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-white/10 bg-[#17171f] p-5"
          >
            <p className="text-xs font-semibold tracking-wider text-gray-500">
              {item.label}
            </p>
            <p className="mt-3 break-words text-sm font-semibold text-white">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <div className="mb-6">
          <p className="text-xs font-semibold tracking-wider text-red-400">
            EXECUTION ANALYSIS
          </p>
          <h2 className="mt-2 text-xl font-bold">Runtime by Dataset Size</h2>
          <p className="mt-2 text-sm text-gray-400">
            Median execution time across repeated benchmark runs.
          </p>
        </div>

        <div className="h-[360px]">
          <Line
            data={createChartData('runtime_ms')}
            options={chartOptions('Runtime (milliseconds)')}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <div className="mb-6">
          <p className="text-xs font-semibold tracking-wider text-red-400">
            MEMORY ANALYSIS
          </p>
          <h2 className="mt-2 text-xl font-bold">Peak Memory by Dataset Size</h2>
          <p className="mt-2 text-sm text-gray-400">
            Median peak traced memory during algorithm execution.
          </p>
        </div>

        <div className="h-[360px]">
          <Line
            data={createChartData('peak_memory_kib')}
            options={chartOptions('Peak Memory (KiB)')}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <h2 className="text-xl font-bold">Benchmark Configuration</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm text-gray-500">Measurement method</p>
            <p className="mt-1 text-sm text-white">Median of repeated runs</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Memory measurement</p>
            <p className="mt-1 text-sm text-white">Python tracemalloc</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Random seed</p>
            <p className="mt-1 text-sm text-white">{benchmark.seed}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Knapsack capacity</p>
            <p className="mt-1 text-sm text-white">
              {benchmark.knapsack_capacity} kg
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Performance
