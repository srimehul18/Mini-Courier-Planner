import { API } from '../config'
import { useState } from 'react'

function Overview({
  result,
  setResult,
  dataset,
  setDataset,
  capacity,
  setCapacity,
  saveCapacity
}) {
  const [loading, setLoading] = useState(false)
  const [savingCapacity, setSavingCapacity] = useState(false)
  const [error, setError] = useState('')
  const [capacityMessage, setCapacityMessage] = useState('')

  const validCapacity =
    capacity !== '' &&
    Number.isInteger(Number(capacity)) &&
    Number(capacity) > 0

  async function generatePlan() {
    setLoading(true)
    setError('')
    setCapacityMessage('')

    try {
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
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function updateCapacity() {
    setSavingCapacity(true)
    setError('')
    setCapacityMessage('')

    try {
      await saveCapacity(capacity)
      setCapacityMessage('Vehicle capacity saved successfully.')
      setResult(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingCapacity(false)
    }
  }

  const stats = [
    {
      label: 'Total Parcels',
      value: result?.total_parcels ?? '—',
      icon: '📦',
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20'
    },
    {
      label: 'Selected Parcels',
      value: result?.selected_count ?? '—',
      icon: '✓',
      color: 'text-green-400',
      bg: 'bg-green-500/10',
      border: 'border-green-500/20'
    },
    {
      label: 'Total Value',
      value: result ? `₹${result.total_value}` : '—',
      icon: '₹',
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20'
    },
    {
      label: 'Route Distance',
      value: result ? `${result.total_distance} km` : '—',
      icon: '↗',
      color: 'text-red-400',
      bg: 'bg-red-500/10',
      border: 'border-red-500/20'
    }
  ]

  const route = result?.delivery_order || []
  const completePath = result?.complete_path || []
  const selectedParcels = result?.selected_parcels || []

  const usedWeight = Number(result?.selected_weight || 0)
  const maxCapacity = Number(result?.capacity || capacity || 0)

  const capacityPercentage = maxCapacity > 0
    ? Math.min((usedWeight / maxCapacity) * 100, 100)
    : 0

  const destinationsCount = route.filter(stop => stop !== 'W').length

  return (
    <div className="space-y-8">

      {/* PAGE INTRO */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-gray-400">
            Plan, optimize and monitor your courier operations.
          </p>

          <p className="mt-2 text-xs text-gray-500">
            DAA-powered delivery optimization system
          </p>
        </div>

        {result && (
          <div className="flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-4 py-2 text-xs font-medium text-green-400">
            <span className="h-2 w-2 rounded-full bg-green-400" />
            Plan Generated Successfully
          </div>
        )}
      </div>

      {/* STATISTICS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(stat => (
          <div
            key={stat.label}
            className="group rounded-2xl border border-white/10 bg-[#17171f] p-5 transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-[#1c1c26]"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                {stat.label}
              </p>

              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${stat.bg} ${stat.border} ${stat.color}`}>
                <span className="text-lg font-bold">{stat.icon}</span>
              </div>
            </div>

            <p className="mt-5 text-3xl font-bold tracking-tight text-white">
              {stat.value}
            </p>

            <p className="mt-2 text-xs text-gray-500">
              {result ? 'Based on latest plan' : 'Generate a plan to view'}
            </p>
          </div>
        ))}
      </section>

      {/* PLANNER AND ROUTE */}
      <section className="grid items-start gap-6 xl:grid-cols-3">

        {/* PLANNING PANEL */}
        <div className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-xl text-red-400">
              ⚙
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Plan Configuration
              </h2>

              <p className="text-xs text-gray-500">
                Configure optimization parameters
              </p>
            </div>
          </div>

          {/* DATASET */}
          <label className="mt-7 block text-sm font-medium text-gray-300">
            Select Dataset
          </label>

          <select
            value={dataset}
            onChange={e => {
              setDataset(e.target.value)
              setResult(null)
            }}
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#0d0d12] p-3 text-sm text-white outline-none transition focus:border-red-500"
          >
            <option value="small">Small Dataset</option>
            <option value="medium">Medium Dataset</option>
            <option value="large">Large Dataset</option>
          </select>

          <p className="mt-2 text-xs text-gray-500">
            {dataset === 'small'
              ? 'Small parcel dataset with customizable delivery locations.'
              : dataset === 'medium'
                ? 'Medium dataset for testing algorithm performance.'
                : 'Large dataset for evaluating scalability.'}
          </p>

          {/* CAPACITY */}
          <label className="mt-6 block text-sm font-medium text-gray-300">
            Vehicle Capacity
          </label>

          <div className="relative mt-2">
            <input
              type="number"
              min="1"
              step="1"
              value={capacity}
              onChange={e => {
                setCapacity(e.target.value)
                setCapacityMessage('')
              }}
              className="w-full rounded-xl border border-white/10 bg-[#0d0d12] p-3 pr-16 text-sm text-white outline-none transition focus:border-red-500"
            />

            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-500">
              KG
            </span>
          </div>

          <button
            onClick={updateCapacity}
            disabled={savingCapacity || !validCapacity}
            className="mt-3 w-full rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-gray-300 transition hover:border-red-500/30 hover:bg-red-500/5 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {savingCapacity ? 'Saving...' : 'Save Vehicle Capacity'}
          </button>

          {capacityMessage && (
            <p className="mt-3 rounded-lg bg-green-500/10 p-3 text-xs text-green-400">
              ✓ {capacityMessage}
            </p>
          )}

          {/* GENERATE BUTTON */}
          <button
            onClick={generatePlan}
            disabled={loading || !validCapacity}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-red-900/20 transition hover:bg-red-500 hover:shadow-red-900/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Generating Plan...
              </>
            ) : (
              <>
                <span>⚡</span>
                Generate Optimized Plan
              </>
            )}
          </button>

          {error && (
            <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="text-xs font-semibold tracking-wider text-gray-500">
              ALGORITHMS USED
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {['Merge Sort', '0/1 Knapsack', 'Dijkstra', 'Nearest Neighbour'].map(item => (
                <span
                  key={item}
                  className="rounded-lg border border-white/10 bg-[#101017] px-3 py-2 text-xs text-gray-400"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* DELIVERY ROUTE */}
        <div className="rounded-2xl border border-white/10 bg-[#17171f] p-6 xl:col-span-2">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">
                Delivery Route
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                Optimized delivery sequence
              </p>
            </div>

            {result && (
              <span className="rounded-full border border-green-500/20 bg-green-500/10 px-3 py-2 text-xs font-medium text-green-400">
                ● Optimized
              </span>
            )}
          </div>

          {result ? (
            <>
              {/* ROUTE STOPS */}
              <div className="mt-7">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wider text-gray-500">
                    DELIVERY STOPS
                  </p>

                  <p className="text-xs text-gray-500">
                    {destinationsCount} destinations
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {route.map((stop, index) => {
                    const isWarehouse = stop === 'W'
                    const isLast = index === route.length - 1

                    return (
                      <div
                        key={`${stop}-${index}`}
                        className={`group relative flex min-h-28 flex-col justify-between overflow-hidden rounded-xl border p-4 transition duration-300 hover:-translate-y-1 ${
                          isWarehouse
                            ? 'border-red-500/30 bg-gradient-to-br from-red-500/15 to-[#17171f]'
                            : 'border-white/10 bg-[#101017] hover:border-red-500/30 hover:bg-[#1c1c26]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-semibold tracking-wider ${
                            isWarehouse ? 'text-red-400' : 'text-gray-500'
                          }`}>
                            {isLast
                              ? 'RETURN'
                              : index === 0
                                ? 'START'
                                : `STOP ${String(index).padStart(2, '0')}`}
                          </span>

                          <span className={`text-lg ${
                            isWarehouse ? 'text-red-400' : 'text-gray-500'
                          }`}>
                            {isWarehouse ? '⌂' : '●'}
                          </span>
                        </div>

                        <p className={`mt-4 break-words text-sm font-semibold ${
                          isWarehouse ? 'text-red-300' : 'text-gray-100'
                        }`}>
                          {isWarehouse ? 'Warehouse W' : stop}
                        </p>

                        <div className={`absolute bottom-0 left-0 h-0.5 w-full ${
                          isWarehouse ? 'bg-red-500/70' : 'bg-white/5'
                        }`} />
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* DISTANCE SUMMARY */}
              <div className="mt-6 overflow-hidden rounded-2xl border border-white/5 bg-[#101017]">
                <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-gray-500">
                      TOTAL ROUTE DISTANCE
                    </p>

                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-4xl font-bold tracking-tight text-red-400">
                        {result.total_distance}
                      </span>

                      <span className="text-sm text-gray-400">
                        kilometres
                      </span>
                    </div>
                  </div>

                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-2xl text-red-400">
                    ↗
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-white/10 px-5 py-4">
                  <div>
                    <p className="text-xs text-gray-500">Starting point</p>
                    <p className="mt-1 text-sm font-semibold text-gray-200">
                      Warehouse W
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Final destination</p>
                    <p className="mt-1 text-sm font-semibold text-gray-200">
                      Warehouse W
                    </p>
                  </div>
                </div>
              </div>

              {/* COMPLETE PATH */}
              <details className="group mt-4">
                <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl border border-white/10 p-4 text-sm text-gray-300 transition hover:border-white/20 hover:bg-white/5">
                  <span className="flex items-center gap-2">
                    <span className="text-red-400">↗</span>
                    View complete travel path
                  </span>

                  <span className="transition group-open:rotate-180">
                    ⌄
                  </span>
                </summary>

                <div className="mt-3 rounded-xl bg-[#101017] p-4">
                  <p className="break-words text-sm leading-7 text-gray-400">
                    {completePath.join(' → ')}
                  </p>
                </div>
              </details>
            </>
          ) : (
            <div className="mt-7 flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#101017]/50 px-5 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-3xl text-red-400">
                ⌖
              </div>

              <p className="mt-5 font-semibold text-gray-200">
                No route generated yet
              </p>

              <p className="mt-2 max-w-xs text-sm leading-6 text-gray-500">
                Configure your dataset and vehicle capacity, then generate an optimized delivery plan.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* VEHICLE CAPACITY */}
      {result && (
        <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                Vehicle Capacity Utilization
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                Weight of selected parcels against vehicle capacity
              </p>
            </div>

            <span className="rounded-lg bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-400">
              {capacityPercentage.toFixed(1)}% utilized
            </span>
          </div>

          <div className="mt-6 flex items-end justify-between gap-3">
            <div>
              <p className="text-3xl font-bold text-white">
                {usedWeight} <span className="text-base font-normal text-gray-400">kg</span>
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Selected parcel weight
              </p>
            </div>

            <div className="text-right">
              <p className="text-lg font-semibold text-gray-300">
                {maxCapacity} kg
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Maximum capacity
              </p>
            </div>
          </div>

          <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#0d0d12]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-700 to-red-400 transition-all duration-700"
              style={{ width: `${capacityPercentage}%` }}
            />
          </div>

          <div className="mt-3 flex justify-between text-xs text-gray-500">
            <span>0 kg used</span>
            <span>
              {Math.max(maxCapacity - usedWeight, 0)} kg remaining
            </span>
          </div>
        </section>
      )}

      {/* SELECTED PARCELS */}
      {result && (
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#17171f]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-6">
            <div>
              <h2 className="text-xl font-semibold">
                Selected Parcels
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                Parcels selected by the 0/1 Knapsack algorithm
              </p>
            </div>

            <span className="rounded-full border border-green-500/20 bg-green-500/10 px-3 py-2 text-xs text-green-400">
              {selectedParcels.length} Selected
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-[#101017] text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-4">Parcel ID</th>
                  <th className="px-6 py-4">Recipient</th>
                  <th className="px-6 py-4">Destination</th>
                  <th className="px-6 py-4">Weight</th>
                  <th className="px-6 py-4">Value</th>
                </tr>
              </thead>

              <tbody>
                {selectedParcels.map(parcel => (
                  <tr
                    key={parcel.parcel_id}
                    className="border-t border-white/5 transition hover:bg-white/[0.025]"
                  >
                    <td className="px-6 py-4 font-semibold text-red-400">
                      {parcel.parcel_id}
                    </td>

                    <td className="px-6 py-4 text-gray-200">
                      {parcel.name}
                    </td>

                    <td className="px-6 py-4 text-gray-400">
                      {parcel.destination}
                    </td>

                    <td className="px-6 py-4 text-gray-300">
                      {parcel.weight} kg
                    </td>

                    <td className="px-6 py-4 font-medium text-gray-200">
                      ₹{parcel.value}
                    </td>
                  </tr>
                ))}

                {selectedParcels.length === 0 && (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-6 py-10 text-center text-gray-500"
                    >
                      No parcels were selected within the current capacity.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* FOOTER */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-5 text-xs text-gray-600">
        <span>Mini Courier Planner · DAA Capstone Project</span>
        <span>Merge Sort · Knapsack · Dijkstra · Nearest Neighbour</span>
      </div>
    </div>
  )
}

export default Overview
