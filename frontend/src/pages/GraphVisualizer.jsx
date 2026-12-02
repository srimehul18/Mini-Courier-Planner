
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
    <div className="min-w-[135px] rounded-xl border border-emerald-400/40 bg-gradient-to-br from-emerald-600 to-emerald-800 px-5 py-3 text-center shadow-lg shadow-emerald-950/40">
      <Handle type="target" position={Position.Top} />
      <div className="text-[10px] font-semibold uppercase tracking-widest text-emerald-200">
        Location
      </div>
      <div className="mt-1 text-sm font-bold text-white">
        {data.label}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  )
}

const nodeTypes = { location: LocationNode }

export default function GraphVisualizer() {
  const [nodes, setNodes] = useState([])
  const [edges, setEdges] = useState([])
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
              label: `${weight} km`,
              type: 'smoothstep',
              animated: false,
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

        setNodes(newNodes)
        setEdges(newEdges)
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const stats = useMemo(() => ({
    locations: nodes.length,
    connections: edges.length
  }), [nodes, edges])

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
          Visual representation of locations and weighted road connections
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

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111820] shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <h3 className="font-semibold text-white">
              Network Map
            </h3>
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
              nodeColor="#10b981"
              maskColor="rgba(0,0,0,0.65)"
              style={{ background: '#1e293b' }}
            />
          </ReactFlow>
        </div>

        <div className="flex flex-wrap gap-6 border-t border-white/10 px-5 py-4 text-xs text-gray-400">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-emerald-500" />
            Location Node
          </span>
          <span className="flex items-center gap-2">
            <span className="h-[2px] w-5 bg-slate-400" />
            Road / Edge
          </span>
          <span>Labels represent edge weights</span>
        </div>
      </div>
    </div>
  )
}
