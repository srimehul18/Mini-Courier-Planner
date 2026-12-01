
import csv
import json
import sys
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from sorting import sort_parcels
from knapsack import knapsack
from graph import create_graph, dijkstra
from route_planner import nearest_neighbour

app = Flask(__name__)
CORS(app)

DATASET_DIR = PROJECT_ROOT / "datasets"

DATASETS = {
    "small": "small_dataset.json",
    "medium": "medium_dataset.json",
    "large": "large_dataset.json"
}

GRAPH_PATH = DATASET_DIR / "graph.json"
SETTINGS_PATH = DATASET_DIR / "settings.json"


def create_zone_graph():
    return {
        "W": {"A": 4, "B": 6, "C": 8, "D": 5, "E": 7},
        "A": {"W": 4, "B": 3, "C": 6, "D": 7, "E": 5},
        "B": {"W": 6, "A": 3, "C": 4, "D": 5, "E": 8},
        "C": {"W": 8, "A": 6, "B": 4, "D": 2, "E": 3},
        "D": {"W": 5, "A": 7, "B": 5, "C": 2, "E": 4},
        "E": {"W": 7, "A": 5, "B": 8, "C": 3, "D": 4}
    }


def read_json(path, default):
    if not path.exists():
        return default

    with open(path, "r", encoding="utf-8") as file:
        return json.load(file)


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)

    with open(path, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=4)


def get_graph():
    graph = read_json(GRAPH_PATH, None)

    if graph is None:
        graph = create_graph()
        write_json(GRAPH_PATH, graph)

    return graph


def get_settings():
    settings = read_json(SETTINGS_PATH, {"capacity": 10})
    capacity = settings.get("capacity", 10)

    if not isinstance(capacity, int) or isinstance(capacity, bool) or capacity < 1:
        settings = {"capacity": 10}
        write_json(SETTINGS_PATH, settings)

    return settings


def load_dataset(dataset):
    if dataset not in DATASETS:
        raise ValueError("Invalid dataset selected")

    return read_json(DATASET_DIR / DATASETS[dataset], [])


@app.route("/", methods=["GET"])
def home():
    return jsonify({"message": "Mini Courier Planner API is running!"})


@app.route("/api/datasets", methods=["GET"])
def get_datasets():
    return jsonify({"datasets": list(DATASETS.keys())})


@app.route("/api/parcels", methods=["GET"])
def get_parcels():
    dataset = request.args.get("dataset", "small")

    try:
        parcels = load_dataset(dataset)
        return jsonify({"dataset": dataset, "parcels": parcels})
    except (OSError, ValueError, json.JSONDecodeError) as error:
        return jsonify({"error": str(error)}), 400


@app.route("/api/parcels", methods=["POST"])
def add_parcel():
    data = request.get_json(silent=True) or {}

    try:
        graph = get_graph()
        parcels = load_dataset("small")

        existing_ids = {
            str(parcel.get("parcel_id", "")) for parcel in parcels
        }

        parcel_id = str(data.get("parcel_id", "")).strip()
        name = str(data.get("name", "")).strip()
        destination = str(data.get("destination", "")).strip()

        if not parcel_id or not name or not destination:
            raise ValueError("Parcel ID, recipient and destination are required.")

        if parcel_id in existing_ids:
            raise ValueError("This parcel ID already exists.")

        if destination not in graph:
            raise ValueError("Destination does not exist in the graph.")

        weight = int(data["weight"])
        priority = int(data["priority"])
        deadline = int(data["deadline"])
        value = int(data["value"])

        if weight < 1 or priority < 1 or deadline < 1 or value < 0:
            raise ValueError("Enter positive weight, priority and deadline. Value cannot be negative.")

        parcel = {
            "parcel_id": parcel_id,
            "name": name,
            "destination": destination,
            "weight": weight,
            "priority": priority,
            "deadline": deadline,
            "value": value
        }

        parcels.append(parcel)

        write_json(DATASET_DIR / DATASETS["small"], parcels)

        return jsonify({
            "message": "Parcel added successfully.",
            "parcel": parcel,
            "parcels": parcels
        }), 201

    except (OSError, ValueError, KeyError, TypeError) as error:
        return jsonify({"error": str(error)}), 400


@app.route("/api/locations", methods=["GET"])
def get_locations():
    graph = get_graph()

    locations = [
        {
            "name": name,
            "connections": [
                {"location": neighbour, "distance": distance}
                for neighbour, distance in edges.items()
            ]
        }
        for name, edges in graph.items()
    ]

    return jsonify({
        "warehouse": "W",
        "locations": locations,
        "graph": graph
    })


@app.route("/api/locations", methods=["POST"])
def add_location():
    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    connections = data.get("connections", [])

    graph = get_graph()

    if not name:
        return jsonify({"error": "Location name is required."}), 400

    if name in graph:
        return jsonify({"error": "This location already exists."}), 400

    if not isinstance(connections, list) or not connections:
        return jsonify({"error": "Add at least one connection."}), 400

    new_edges = {}

    try:
        for item in connections:
            neighbour = str(item.get("location", "")).strip()
            distance = float(item.get("distance"))

            if neighbour not in graph:
                raise ValueError(f"{neighbour} is not an existing location.")

            if neighbour == name or distance <= 0:
                raise ValueError("Connections must have a positive distance.")

            if neighbour in new_edges:
                raise ValueError(f"Duplicate connection to {neighbour}.")

            new_edges[neighbour] = distance

    except (TypeError, ValueError) as error:
        return jsonify({"error": str(error)}), 400

    graph[name] = new_edges

    for neighbour, distance in new_edges.items():
        graph[neighbour][name] = distance

    write_json(GRAPH_PATH, graph)

    return jsonify({
        "message": f"{name} added successfully.",
        "graph": graph
    }), 201


@app.route("/api/settings", methods=["GET"])
def get_capacity():
    return jsonify(get_settings())


@app.route("/api/settings", methods=["PUT"])
def update_capacity():
    data = request.get_json(silent=True) or {}
    capacity = data.get("capacity")

    if not isinstance(capacity, int) or isinstance(capacity, bool) or capacity < 1:
        return jsonify({"error": "Capacity must be a positive whole number."}), 400

    settings = {"capacity": capacity}
    write_json(SETTINGS_PATH, settings)

    return jsonify({
        "message": "Vehicle capacity updated.",
        **settings
    })


@app.route("/api/performance", methods=["GET"])
def get_performance():
    csv_path = PROJECT_ROOT / "results" / "runtime_results.csv"

    try:
        with open(csv_path, "r", newline="", encoding="utf-8") as file:
            reader = csv.DictReader(file)

            results = [
                {
                    "algorithm": row["Algorithm"],
                    "input_size": int(row["Input Size"]),
                    "runtime": float(row["Runtime (seconds)"])
                }
                for row in reader
            ]

        return jsonify({"results": results})

    except (OSError, KeyError, ValueError) as error:
        return jsonify({"error": str(error)}), 500


@app.route("/api/advanced-performance", methods=["GET"])
def get_advanced_performance():
    json_path = PROJECT_ROOT / "results" / "advanced_benchmark_results.json"

    try:
        with open(json_path, "r", encoding="utf-8") as file:
            return jsonify(json.load(file))

    except (OSError, json.JSONDecodeError) as error:
        return jsonify({"error": str(error)}), 500


@app.route("/api/plan", methods=["POST"])
def generate_plan():
    data = request.get_json(silent=True) or {}

    dataset_name = data.get("dataset", "small")
    capacity = data.get("capacity", get_settings()["capacity"])

    if dataset_name not in DATASETS:
        return jsonify({"error": "Invalid dataset selected"}), 400

    if not isinstance(capacity, int) or isinstance(capacity, bool) or capacity <= 0:
        return jsonify({"error": "Capacity must be a positive integer"}), 400

    try:
        parcels = load_dataset(dataset_name)

        # 1. Merge Sort
        sorted_parcels = sort_parcels(parcels.copy())

        # 2. 0/1 Knapsack
        selected, selected_weight, total_value = knapsack(
            sorted_parcels, capacity
        )

        # 3. Dijkstra
        if dataset_name == "small":
            graph = get_graph()
        else:
            graph = create_zone_graph()

        distances, _ = dijkstra(graph, "W")

        shortest_paths = []

        for parcel in selected:
            destination = parcel["destination"]

            if destination not in distances:
                raise ValueError(f"No graph location found for {destination}.")

            shortest_paths.append({
                "destination": destination,
                "distance": distances[destination]
            })

        # 4. Nearest Neighbour TSP
        destinations = list(dict.fromkeys(
            parcel["destination"] for parcel in selected
        ))

        if destinations:
            route, route_distance, complete_path = nearest_neighbour(
                graph, "W", destinations
            )
        else:
            route = ["W"]
            route_distance = 0
            complete_path = ["W"]

        return jsonify({
            "dataset": dataset_name,
            "capacity": capacity,
            "total_parcels": len(parcels),
            "sorted_parcels": sorted_parcels,
            "selected_parcels": selected,
            "selected_count": len(selected),
            "selected_weight": selected_weight,
            "total_value": total_value,
            "shortest_paths": shortest_paths,
            "delivery_order": route,
            "complete_path": complete_path,
            "total_distance": route_distance
        })

    except (OSError, ValueError, KeyError, TypeError, json.JSONDecodeError) as error:
        return jsonify({"error": str(error)}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)
