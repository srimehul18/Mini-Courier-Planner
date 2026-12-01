
import csv
import random
import time
import statistics
import tracemalloc
from pathlib import Path

import matplotlib.pyplot as plt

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
CAPACITY = 100

COLORS = {
    "Merge Sort": "#3b82f6",
    "0/1 Knapsack": "#ff7043",
    "Dijkstra": "#10b981",
    "Nearest Neighbour TSP": "#f59e0b"
}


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
    Generate a connected sparse graph.
    W is the warehouse and N1...Nn are delivery nodes.
    """

    nodes = ["W"] + [f"N{i}" for i in range(1, n + 1)]
    graph = {node: {} for node in nodes}

    # Ensure connectivity using a chain
    for i in range(len(nodes) - 1):
        weight = rng.randint(1, 20)

        graph[nodes[i]][nodes[i + 1]] = weight
        graph[nodes[i + 1]][nodes[i]] = weight

    # Add sparse additional connections
    for i in range(len(nodes)):
        for j in range(i + 2, len(nodes)):
            if rng.random() < 0.003:
                weight = rng.randint(1, 20)

                graph[nodes[i]][nodes[j]] = weight
                graph[nodes[j]][nodes[i]] = weight

    return graph


def measure_runtime(function):
    times = []

    for _ in range(REPEATS):
        start = time.perf_counter()
        function()
        end = time.perf_counter()

        times.append((end - start) * 1000)

    return statistics.median(times)


def measure_memory(function):
    memory_values = []

    for _ in range(REPEATS):
        tracemalloc.start()

        try:
            function()
            _, peak = tracemalloc.get_traced_memory()
            memory_values.append(peak / 1024)
        finally:
            tracemalloc.stop()

    return statistics.median(memory_values)


def benchmark(name, size, function, results):
    runtime = measure_runtime(function)
    memory = measure_memory(function)

    results.append({
        "Algorithm": name,
        "Input Size": size,
        "Runtime (ms)": runtime,
        "Peak Memory (KiB)": memory
    })

    print(
        f"{name:24} | "
        f"Size: {size:4} | "
        f"Runtime: {runtime:.6f} ms | "
        f"Memory: {memory:.3f} KiB"
    )


def run_benchmarks():
    results = []

    print("\n========== ADVANCED PERFORMANCE TESTING ==========")
    print("Dataset sizes:", SIZES)
    print("Repetitions:", REPEATS)
    print("Random seed:", SEED)

    for size in SIZES:
        print(f"\nTesting input size: {size}")

        rng = random.Random(SEED + size)
        parcels = generate_parcels(size, rng)

        graph = generate_graph(size, rng)

        destinations = [
            f"N{i}" for i in range(1, size + 1)
        ]

        # Merge Sort
        benchmark(
            "Merge Sort",
            size,
            lambda p=parcels: sort_parcels(p.copy()),
            results
        )

        # 0/1 Knapsack
        benchmark(
            "0/1 Knapsack",
            size,
            lambda p=parcels: knapsack(p, CAPACITY),
            results
        )

        # Dijkstra
        benchmark(
            "Dijkstra",
            size,
            lambda g=graph: dijkstra(g, "W"),
            results
        )

        # Nearest Neighbour TSP
        benchmark(
            "Nearest Neighbour TSP",
            size,
            lambda g=graph, d=destinations: nearest_neighbour(
                g, "W", d
            ),
            results
        )

    return results


def save_results(results):
    filepath = RESULTS_DIR / "advanced_benchmark_results.csv"

    with open(filepath, "w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(
            file,
            fieldnames=[
                "Algorithm",
                "Input Size",
                "Runtime (ms)",
                "Peak Memory (KiB)"
            ]
        )

        writer.writeheader()
        writer.writerows(results)

    print("\nBenchmark results saved:", filepath)


def generate_charts(results):

    algorithms = list(COLORS.keys())

    # Runtime chart
    plt.figure(figsize=(12, 7))

    for algorithm in algorithms:
        data = [
            item for item in results
            if item["Algorithm"] == algorithm
        ]

        sizes = [item["Input Size"] for item in data]
        runtimes = [item["Runtime (ms)"] for item in data]

        plt.loglog(
            sizes,
            runtimes,
            marker="o",
            linewidth=2,
            markersize=6,
            color=COLORS[algorithm],
            label=algorithm
        )

    plt.xlabel("Input Size (parcels or vertices)")
    plt.ylabel("Execution Time (milliseconds)")
    plt.title("Algorithm Runtime Comparison")
    plt.grid(True, which="both", linestyle="--", alpha=0.3)
    plt.legend()
    plt.tight_layout()

    runtime_path = RESULTS_DIR / "advanced_runtime_chart.png"
    plt.savefig(runtime_path, dpi=300)
    plt.close()

    # Peak memory chart
    plt.figure(figsize=(12, 7))

    for algorithm in algorithms:
        data = [
            item for item in results
            if item["Algorithm"] == algorithm
        ]

        sizes = [item["Input Size"] for item in data]
        memory = [item["Peak Memory (KiB)"] for item in data]

        plt.loglog(
            sizes,
            memory,
            marker="o",
            linewidth=2,
            markersize=6,
            color=COLORS[algorithm],
            label=algorithm
        )

    plt.xlabel("Input Size (parcels or vertices)")
    plt.ylabel("Peak Memory (KiB)")
    plt.title("Algorithm Peak Memory Comparison")
    plt.grid(True, which="both", linestyle="--", alpha=0.3)
    plt.legend()
    plt.tight_layout()

    memory_path = RESULTS_DIR / "memory_chart.png"
    plt.savefig(memory_path, dpi=300)
    plt.close()

    print("\nCharts generated:")
    print(runtime_path)
    print(memory_path)


def main():
    results = run_benchmarks()

    save_results(results)
    generate_charts(results)

    print("\n========== TESTING COMPLETED ==========")


if __name__ == "__main__":
    main()
