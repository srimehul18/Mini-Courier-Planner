
import csv
import json
import random
import statistics
import time
import tracemalloc
import platform
from datetime import datetime
from pathlib import Path

from sorting import sort_parcels
from knapsack import knapsack
from graph import dijkstra
from route_planner import nearest_neighbour


BASE_DIR = Path(__file__).resolve().parent
RESULTS_DIR = BASE_DIR / "results"
RESULTS_DIR.mkdir(exist_ok=True)

SIZES = [10, 50, 100, 500, 1000]
REPEATS = 5
SEED = 42
KNAPSACK_CAPACITY = 100


def generate_parcels(n, rng):
    parcels = []

    for i in range(n):
        parcels.append({
            "parcel_id": f"P{i + 1}",
            "destination": f"N{rng.randint(1, n)}",
            "weight": rng.randint(1, 10),
            "priority": rng.randint(1, 3),
            "deadline": rng.randint(1, 100),
            "value": rng.randint(10, 100)
        })

    return parcels


def generate_graph(n, rng):
    """
    Generate a connected, undirected sparse graph.
    W is the warehouse; N1...Nn are delivery nodes.
    Edge weights are illustrative.
    """
    nodes = ["W"] + [f"N{i}" for i in range(1, n + 1)]
    graph = {node: {} for node in nodes}

    # Ensure the graph is connected
    for i in range(len(nodes) - 1):
        weight = rng.randint(1, 20)
        graph[nodes[i]][nodes[i + 1]] = weight
        graph[nodes[i + 1]][nodes[i]] = weight

    # Add reproducible shortcuts
    for i in range(len(nodes)):
        for j in range(i + 2, len(nodes)):
            if rng.random() < 0.003:
                weight = rng.randint(1, 20)
                graph[nodes[i]][nodes[j]] = weight
                graph[nodes[j]][nodes[i]] = weight

    return graph


def measure_runtime(function):
    timings = []

    for _ in range(REPEATS):
        start = time.perf_counter()
        function()
        timings.append(time.perf_counter() - start)

    return statistics.median(timings) * 1000


def measure_peak_memory(function):
    peaks = []

    for _ in range(REPEATS):
        tracemalloc.start()

        try:
            function()
            _, peak = tracemalloc.get_traced_memory()
            peaks.append(peak / 1024)
        finally:
            tracemalloc.stop()

    return statistics.median(peaks)


def benchmark_algorithm(name, size, function, results):
    print(f"  {name}: input size {size}")

    runtime_ms = measure_runtime(function)
    memory_kib = measure_peak_memory(function)

    results.append({
        "algorithm": name,
        "input_size": size,
        "runtime_ms": round(runtime_ms, 6),
        "peak_memory_kib": round(memory_kib, 3)
    })


def run_benchmarks():
    results = []

    print("\nStarting advanced performance benchmarks")
    print(f"Input sizes: {SIZES}")
    print(f"Repeats: {REPEATS}")
    print(f"Random seed: {SEED}\n")

    for size in SIZES:
        rng = random.Random(SEED + size)
        parcels = generate_parcels(size, rng)

        benchmark_algorithm(
            "Merge Sort",
            size,
            lambda p=parcels: sort_parcels(p.copy()),
            results
        )

        benchmark_algorithm(
            "0/1 Knapsack",
            size,
            lambda p=parcels: knapsack(p, KNAPSACK_CAPACITY),
            results
        )

        graph = generate_graph(size, rng)

        benchmark_algorithm(
            "Dijkstra",
            size,
            lambda g=graph: dijkstra(g, "W"),
            results
        )

        destinations = [f"N{i}" for i in range(1, size + 1)]

        benchmark_algorithm(
            "Nearest Neighbour TSP",
            size,
            lambda g=graph, d=destinations: nearest_neighbour(
                g, "W", d
            ),
            results
        )

    return results


def save_results(results):
    csv_path = RESULTS_DIR / "advanced_benchmark_results.csv"
    json_path = RESULTS_DIR / "advanced_benchmark_results.json"

    with open(csv_path, "w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(
            file,
            fieldnames=[
                "algorithm",
                "input_size",
                "runtime_ms",
                "peak_memory_kib"
            ]
        )
        writer.writeheader()
        writer.writerows(results)

    metadata = {
        "measured_at": datetime.now().astimezone().isoformat(
            timespec="seconds"
        ),
        "dataset_sizes": SIZES,
        "repeats": REPEATS,
        "seed": SEED,
        "python_version": platform.python_version(),
        "knapsack_capacity": KNAPSACK_CAPACITY,
        "results": results
    }

    with open(json_path, "w", encoding="utf-8") as file:
        json.dump(metadata, file, indent=4)

    print("\nResults saved:")
    print(csv_path)
    print(json_path)


def main():
    results = run_benchmarks()
    save_results(results)

    print("\nAdvanced benchmarking completed!")


if __name__ == "__main__":
    main()
