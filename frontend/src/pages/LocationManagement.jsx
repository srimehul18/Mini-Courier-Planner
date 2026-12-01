
import { useEffect, useState } from 'react'

const API = 'http://127.0.0.1:5000'

const fieldClass = 'w-full rounded-xl border border-white/10 bg-[#0d0d12] p-3 text-white outline-none focus:border-red-500'

function LocationManagement() {
  const [locations, setLocations] = useState([])
  const [name, setName] = useState('')
  const [connections, setConnections] = useState([
    { location: '', distance: '' }
  ])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function loadLocations() {
    setLoading(true)

    try {
      const response = await fetch(`${API}/api/locations`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load locations')
      }

      setLocations(data.locations || [])
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLocations()
  }, [])

  function updateConnection(index, key, value) {
    setConnections(current =>
      current.map((item, i) =>
        i === index ? { ...item, [key]: value } : item
      )
    )
  }

  function addConnectionRow() {
    setConnections(current => [
      ...current,
      { location: '', distance: '' }
    ])
  }

  function removeConnectionRow(index) {
    setConnections(current =>
      current.filter((_, i) => i !== index)
    )
  }

  async function submitLocation(event) {
    event.preventDefault()

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const payload = {
        name: name.trim(),
        connections: connections.map(item => ({
          location: item.location,
          distance: Number(item.distance)
        }))
      }

      const response = await fetch(`${API}/api/locations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to add location')
      }

      setMessage(data.message)
      setName('')
      setConnections([{ location: '', distance: '' }])

      await loadLocations()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Add Delivery Location</h2>

            <p className="mt-2 text-sm text-gray-400">
              Add a graph vertex and connect it to existing locations.
            </p>
          </div>

          <span className="rounded-full border border-green-500/20 bg-green-500/10 px-3 py-2 text-xs text-green-400">
            Undirected Weighted Graph
          </span>
        </div>

        <form onSubmit={submitLocation} className="mt-6 space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Location Name
            </label>

            <input
              className={fieldClass}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Bawana"
              required
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <label className="text-sm text-gray-300">
                Connections and Distances (km)
              </label>

              <button
                type="button"
                onClick={addConnectionRow}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:bg-white/5"
              >
                + Add Connection
              </button>
            </div>

            {connections.map((item, index) => (
              <div
                key={index}
                className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <select
                  className={fieldClass}
                  value={item.location}
                  onChange={e =>
                    updateConnection(index, 'location', e.target.value)
                  }
                  required
                >
                  <option value="">Select existing location</option>

                  {locations
                    .filter(location =>
                      location.name !== name.trim()
                    )
                    .map(location => (
                      <option key={location.name} value={location.name}>
                        {location.name}
                      </option>
                    ))}
                </select>

                <input
                  className={fieldClass}
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={item.distance}
                  onChange={e =>
                    updateConnection(index, 'distance', e.target.value)
                  }
                  placeholder="Distance in km"
                  required
                />

                <button
                  type="button"
                  onClick={() => removeConnectionRow(index)}
                  disabled={connections.length === 1}
                  className="rounded-xl border border-white/10 px-4 text-gray-400 hover:text-red-400 disabled:opacity-30"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          {message && (
            <p className="text-sm text-green-400">{message}</p>
          )}

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold hover:bg-red-500 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Location'}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Available Locations</h2>

            <p className="mt-2 text-sm text-gray-400">
              {locations.length} graph vertices · Warehouse is W
            </p>
          </div>

          <button
            onClick={loadLocations}
            className="rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/5"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-gray-500">
            Loading locations...
          </p>
        ) : (
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {locations.map(location => (
              <article
                key={location.name}
                className="rounded-xl border border-white/10 bg-[#0d0d12] p-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">
                    {location.name === 'W'
                      ? '🏭 Warehouse (W)'
                      : location.name}
                  </h3>

                  <span className="text-xs text-gray-500">
                    {location.connections.length} links
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {location.connections.map(connection => (
                    <div
                      key={connection.location}
                      className="flex justify-between gap-3 text-sm text-gray-400"
                    >
                      <span>↔ {connection.location}</span>

                      <span className="text-red-300">
                        {connection.distance} km
                      </span>
                    </div>
                  ))}

                  {location.connections.length === 0 && (
                    <p className="text-xs text-gray-600">
                      No connections
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default LocationManagement
