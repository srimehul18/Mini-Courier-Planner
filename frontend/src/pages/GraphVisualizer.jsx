
import { useEffect, useMemo, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { API } from '../config'

function LocationNode({ data }) {
  return (
    <div className={`min-w-[135px] rounded-xl border px-5 py-3 text-center transition-all duration-300 ${
      data.highlighted
        ? 'border-cyan-300 bg-gradient-to-br from-emerald-400 to-cyan-600 shadow-[0_0_25px_rgba(34,211,238,0.7)]'
        : 'border-emerald-400/30 bg-gradient-to-br from-emerald-700 to-emerald-900'
    }`}>
      <Handle type="target" position={Position.Top} />
      <div className="text-[10px] font-semibold uppercase tracking-widest text-emerald-100">
        {data.highlighted ? 'Selected Route' : 'Location'}
      </div>
      <div className="mt-1 text-sm font-bold text-white">
        {data.label}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  )
}

const nodeTypes = { location: LocationNode }

export default function GraphVisualizer({ result }) {
  const [baseNodes, setBaseNodes] = useState([])
  const [baseEdges, setBaseEdges] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API}/api/locations`)
      .then(res => {
        if (!res.ok) throw new Error('Unable to load graph')
        return res.json()
      })
      .then(data => {
        const graph = data.graph || data
        const names = Object.keys(graph)

        const newNodes = names.map((name, i) => ({
          id: name,
          type: 'location',
          position: {
            x: 120 + (i % 3) * 270,
            y: 90 + Math.floor(i / 3) * 190
          },
          data: { label: name }
        }))

        const seen = new Set()

        const newEdges = Object.entries(graph).flatMap(([from, neighbours]) =>
          Object.entries(neighbours).map(([to, weight]) => {
            const key = [from, to].sort().join('|')

            if (seen.has(key)) return null
            seen.add(key)

            return {
              id: key,
              source: from,
              target: to,
              label: String(weight),
              type: 'smoothstep',
              style: {
                stroke: '#64748b',
                strokeWidth: 2
              },
              labelStyle: {
                fill: '#e2e8f0',
                fontWeight: 700,
                fontSize: 12
              },
              labelBgStyle: {
                fill: '#1e293b',
                fillOpacity: 1
              },
              labelBgPadding: [7, 4],
              labelBgBorderRadius: 5
            }
          }).filter(Boolean)
        )

        setBaseNodes(newNodes)
        setBaseEdges(newEdges)
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  // Actual Dijkstra path returned by backend
  const selectedPath = Array.isArray(result?.complete_path)
    ? result.complete_path.map(String)
    : []

  const routeEdges = useMemo(() => {
    const selected = new Set()

    for (let i = 0; i < selectedPath.length - 1; i++) {
      selected.add(
        [selectedPath[i], selectedPath[i + 1]].sort().join('|')
      )
    }

    return selected
  }, [selectedPath])

  const nodes = useMemo(() => baseNodes.map(node => {
    const highlighted = selectedPath.includes(node.id)

    return {
      ...node,
      data: {
        ...node.data,
        highlighted
      },
      style: {
        opacity: selectedPath.length === 0 || highlighted ? 1 : 0.3
      }
    }
  }), [baseNodes, selectedPath])

  const edges = useMemo(() => baseEdges.map(edge => {
    const highlighted = routeEdges.has(edge.id)

    return {
      ...edge,
      animated: highlighted,
      style: {
        stroke: highlighted ? '#00ffad' : '#475569',
        strokeWidth: highlighted ? 5 : 1.5,
        opacity: selectedPath.length === 0 || highlighted ? 1 : 0.15,
        filter: highlighted
          ? 'drop-shadow(0 0 7px #00ffad)'
          : 'none'
      },
      labelStyle: {
        fill: highlighted ? '#00ffad' : '#94a3b8',
        fontWeight: 800,
        fontSize: 12
      },
      labelBgStyle: {
        fill: highlighted ? '#064e3b' : '#1e293b',
        fillOpacity: 1
      }
    }
  }), [baseEdges, routeEdges, selectedPath])

  const stats = {
    locations: baseNodes.length,
    connections: baseEdges.length
  }

  if (loading) return <p className="text-gray-400">Loading graph...</p>
  if (error) return <p className="text-red-400">{error}</p>

  return (
    <div className="space-y-5">

      <div>
        <p className="text-sm text-gray-400">
          NETWORK ANALYSIS / ROAD CONNECTIVITY
        </p>
        <h2 className="mt-1 text-2xl font-bold">
          Delivery Network
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Dijkstra shortest-path visualization
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#17171f] p-4">
          <p className="text-xs uppercase tracking-wider text-gray-500">
            Total Locations
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-400">
            {stats.locations}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#17171f] p-4">
          <p className="text-xs uppercase tracking-wider text-gray-500">
            Road Connections
          </p>
          <p className="mt-2 text-3xl font-bold text-blue-400">
            {stats.connections}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#17171f] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">Algorithm Selected Route</h3>
            <p className="mt-1 text-xs text-gray-400">
              Automatically highlighted using the backend's Dijkstra path
            </p>
          </div>

          {selectedPath.length > 0 ? (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
              ● Route Active
            </span>
          ) : (
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-gray-400">
              No route generated
            </span>
          )}
        </div>

        {selectedPath.length > 0 && (
          <>
            <p className="mt-4 break-words text-sm leading-7 text-emerald-300">
              {selectedPath.join(' → ')}
            </p>
            <p className="mt-2 text-xs text-gray-400">
              {selectedPath.length - 1} road segments in the selected path
            </p>
          </>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111820] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h3 className="font-semibold text-white">Network Map</h3>
            <p className="text-xs text-gray-500">
              Drag nodes to rearrange · Zoom to explore
            </p>
          </div>

          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
            ● Live Graph
          </span>
        </div>

        <div style={{ height: 570 }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            nodesDraggable
            nodesConnectable={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#334155" gap={24} size={1} />
            <Controls />
            <MiniMap
              nodeColor={node =>
                selectedPath.includes(node.id) ? '#00ffad' : '#10b981'
              }
              maskColor="rgba(0,0,0,0.65)"
              style={{ background: '#1e293b' }}
            />
          </ReactFlow>
        </div>

        <div className="flex flex-wrap gap-6 border-t border-white/10 px-5 py-4 text-xs text-gray-400">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-emerald-500" />
            Location
          </span>
          <span className="flex items-center gap-2">
            <span className="h-[2px] w-5 bg-slate-400" />
            Other Roads
          </span>
          <span className="flex items-center gap-2">
            <span className="h-[3px] w-5 bg-emerald-400 shadow-[0_0_6px_#00ffad]" />
            Dijkstra Route
          </span>
        </div>
      </div>
    </div>
  )
}
