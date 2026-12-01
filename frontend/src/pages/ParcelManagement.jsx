
import { useEffect, useMemo, useState } from 'react'

const API = 'http://127.0.0.1:5000'

const fieldClass = 'w-full rounded-xl border border-white/10 bg-[#0d0d12] p-3 text-white outline-none focus:border-red-500'

const emptyForm = {
  parcel_id: '',
  name: '',
  destination: '',
  weight: '',
  priority: '1',
  deadline: '',
  value: ''
}

function ParcelManagement({ result, dataset, onParcelAdded }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [parcels, setParcels] = useState([])
  const [locations, setLocations] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function loadData() {
    try {
      const [parcelResponse, locationResponse] = await Promise.all([
        fetch(`${API}/api/parcels?dataset=${dataset}`),
        fetch(`${API}/api/locations`)
      ])

      const parcelData = await parcelResponse.json()
      const locationData = await locationResponse.json()

      if (!parcelResponse.ok) {
        throw new Error(parcelData.error || 'Unable to load parcels')
      }

      if (!locationResponse.ok) {
        throw new Error(locationData.error || 'Unable to load locations')
      }

      setParcels(parcelData.parcels || [])
      setLocations(locationData.locations || [])
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadData()
  }, [dataset])

  const selectedIds = new Set(
    (result?.selected_parcels || []).map(parcel => parcel.parcel_id)
  )

  const filteredParcels = useMemo(() => {
    return parcels.filter(parcel => {
      const matchesSearch = [
        parcel.parcel_id,
        parcel.name,
        parcel.destination
      ].some(value =>
        String(value).toLowerCase().includes(search.toLowerCase())
      )

      const selected = selectedIds.has(parcel.parcel_id)

      return matchesSearch && (
        filter === 'all' ||
        (filter === 'selected' && selected) ||
        (filter === 'unselected' && !selected)
      )
    })
  }, [parcels, search, filter, result])

  function updateForm(key, value) {
    setForm(current => ({
      ...current,
      [key]: value
    }))
  }

  async function submitParcel(event) {
    event.preventDefault()

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const payload = {
        ...form,
        weight: Number(form.weight),
        priority: Number(form.priority),
        deadline: Number(form.deadline),
        value: Number(form.value)
      }

      const response = await fetch(`${API}/api/parcels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to add parcel')
      }

      setMessage(data.message)
      setForm(emptyForm)
      setShowForm(false)

      await loadData()

      if (onParcelAdded) {
        try {
          await onParcelAdded()
        } catch (err) {
          setError(`Parcel saved, but plan refresh failed: ${err.message}`)
        }
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/10 bg-[#17171f] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Parcel Records</h2>

            <p className="mt-2 text-sm text-gray-400">
              {parcels.length} parcels · {dataset} dataset
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              {result?.selected_count ?? 0} selected
            </span>

            <button
              onClick={() => {
                setShowForm(value => !value)
                setError('')
              }}
              className="rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold hover:bg-red-500"
            >
              {showForm ? 'Close Form' : '+ Add Parcel'}
            </button>
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={submitParcel}
            className="mt-6 rounded-xl border border-white/10 bg-[#101017] p-5"
          >
            <h3 className="font-semibold">New Parcel</h3>

            <p className="mt-1 text-xs text-gray-500">
              New parcels are added to the Small Dataset.
            </p>

            {dataset !== 'small' && (
              <p className="mt-4 text-sm text-amber-300">
                Switch to the Small Dataset to add parcels. Medium and Large datasets are unchanged.
              </p>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[
                ['parcel_id', 'Parcel ID', 'e.g. P108', 'text'],
                ['name', 'Recipient Name', 'Full name', 'text'],
                ['weight', 'Weight (whole kg)', 'e.g. 3', 'number'],
                ['priority', 'Priority', 'e.g. 1', 'number'],
                ['deadline', 'Deadline (day)', 'e.g. 12', 'number'],
                ['value', 'Parcel Value', 'e.g. 150', 'number']
              ].map(([key, label, placeholder, type]) => (
                <label key={key} className="text-sm text-gray-300">
                  {label}

                  <input
                    className={`${fieldClass} mt-2`}
                    type={type}
                    min={type === 'number' ? (key === 'value' ? '0' : '1') : undefined}
                    step="1"
                    placeholder={placeholder}
                    value={form[key]}
                    onChange={e => updateForm(key, e.target.value)}
                    required
                  />
                </label>
              ))}

              <label className="text-sm text-gray-300">
                Destination

                <select
                  className={`${fieldClass} mt-2`}
                  value={form.destination}
                  onChange={e => updateForm('destination', e.target.value)}
                  required
                >
                  <option value="">Choose destination</option>

                  {locations
                    .filter(location => location.name !== 'W')
                    .map(location => (
                      <option key={location.name} value={location.name}>
                        {location.name}
                      </option>
                    ))}
                </select>
              </label>
            </div>

            {error && (
              <p className="mt-4 text-sm text-red-400">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || dataset !== 'small'}
              className="mt-5 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold hover:bg-red-500 disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Parcel'}
            </button>
          </form>
        )}

        {message && (
          <p className="mt-4 text-sm text-green-400">{message}</p>
        )}

        {!showForm && error && (
          <p className="mt-4 text-sm text-red-400">{error}</p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search ID, recipient or destination..."
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0d0d12] p-3 outline-none focus:border-red-500"
          />

          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0d0d12] p-3 outline-none focus:border-red-500"
          >
            <option value="all">All parcels</option>
            <option value="selected">Selected</option>
            <option value="unselected">Not selected</option>
          </select>

          <button
            onClick={loadData}
            className="rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/5"
          >
            Refresh
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-b border-white/10 text-gray-400">
              <tr>
                {[
                  'Parcel ID',
                  'Recipient',
                  'Destination',
                  'Weight',
                  'Priority',
                  'Deadline',
                  'Value',
                  'Status'
                ].map(heading => (
                  <th key={heading} className="p-3">{heading}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredParcels.map(parcel => {
                const selected = selectedIds.has(parcel.parcel_id)

                return (
                  <tr key={parcel.parcel_id} className="border-b border-white/5">
                    <td className="p-3 font-medium text-red-400">{parcel.parcel_id}</td>
                    <td className="p-3">{parcel.name}</td>
                    <td className="p-3">{parcel.destination}</td>
                    <td className="p-3">{parcel.weight} kg</td>
                    <td className="p-3">{parcel.priority}</td>
                    <td className="p-3">{parcel.deadline}</td>
                    <td className="p-3">{parcel.value}</td>

                    <td className="p-3">
                      <span className={`rounded-full px-3 py-1 text-xs ${
                        selected
                          ? 'bg-green-500/10 text-green-400'
                          : 'bg-gray-500/10 text-gray-400'
                      }`}>
                        {selected ? 'Selected' : 'Not selected'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {filteredParcels.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-500">
              No matching parcels found.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

export default ParcelManagement
