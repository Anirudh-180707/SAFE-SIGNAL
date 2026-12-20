import csv
import json
import os
import sqlite3
import mimetypes

from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

from app.risk_engine import analyse_roads
from app.database import initialize_database, save_results, get_history, get_sessions, create_intervention, get_interventions, update_intervention

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_PATH = os.path.join(BASE_DIR, "data", "roads.csv")
DB_PATH = os.path.join(BASE_DIR, "data", "saferoad.db")


def load_roads():
    with open(CSV_PATH, "r", newline="", encoding="utf-8-sig") as file:
        return list(csv.DictReader(file))


def recommendations_for(road):
    suggestions = []

    if float(road["avg_speed"]) > float(road["speed_limit"]):
        suggestions.append({
            "factor": "SPEED MANAGEMENT",
            "action": "Review speed-limit compliance and consider targeted speed enforcement and warning signage."
        })

    if road["traffic_density"].lower() == "high":
        suggestions.append({
            "factor": "TRAFFIC DENSITY",
            "action": "Assess traffic conflict points and consider safer road markings and speed-calming measures."
        })

    if road["visibility"].lower() == "low":
        suggestions.append({
            "factor": "LOW VISIBILITY",
            "action": "Inspect night visibility and consider reflective signs, road markings and suitable lighting."
        })

    if road["road_condition"].lower() == "poor":
        suggestions.append({
            "factor": "ROAD CONDITION",
            "action": "Prioritise inspection and repair of damaged road surfaces."
        })

    if road["accident_history"].lower() == "high":
        suggestions.append({
            "factor": "ACCIDENT HISTORY",
            "action": "Conduct a road-safety audit and investigate recurring crash locations."
        })

    if not suggestions:
        suggestions.append({
            "factor": "GENERAL PREVENTION",
            "action": "Continue monitoring speed, visibility and road conditions."
        })

    return suggestions


class SafeRoadHandler(SimpleHTTPRequestHandler):

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def send_json(self, data, status=200):
        payload = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    def read_json(self):
        length = int(self.headers.get("Content-Length", 0))
        if length > 10000:
            raise ValueError("Request is too large.")
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def do_GET(self):
        path = urlparse(self.path).path

        if path == "/":
            self.path = "/static/index.html"
            return super().do_GET()

        if path == "/api/roads":
            roads = load_roads()
            results = analyse_roads(roads)
            original = {r["road_id"]: r for r in roads}

            for result in results:
                source = original[result["road_id"]]
                result["recommendations"] = recommendations_for(source)

                for field in [
                    "speed_limit", "avg_speed", "traffic_density",
                    "visibility", "road_condition", "accident_history"
                ]:
                    result[field] = source[field]

            self.send_json(results)
            return

        if path == "/api/history":
            session_id = parse_qs(urlparse(self.path).query).get("session", [None])[0]
            records = get_history(session_id)

            self.send_json([
                {
                    "road_id": r[0],
                    "location": r[1],
                    "risk_score": r[2],
                    "risk_level": r[3],
                    "analysed_at": r[4],
                    "session_id": r[5]
                }
                for r in records
            ])
            return

        if path == "/api/sessions":
            sessions = get_sessions()

            self.send_json([
                {
                    "session_id": s[0],
                    "analysed_at": s[1],
                    "road_count": s[2]
                }
                for s in sessions
            ])
            return

        if path == "/api/interventions":
            self.send_json(get_interventions())
            return
        if path == "/api/intelligence":
            connection = sqlite3.connect(DB_PATH)
            connection.row_factory = sqlite3.Row

            try:
                totals = connection.execute("""
                    SELECT
                        COUNT(*) AS total_assessments,
                        COUNT(DISTINCT session_id) AS total_sessions,
                        ROUND(AVG(risk_score), 2) AS average_risk
                    FROM road_analysis
                """).fetchone()

                highest = connection.execute("""
                    SELECT road_id, location, risk_score, risk_level
                    FROM road_analysis
                    ORDER BY risk_score DESC, id DESC
                    LIMIT 1
                """).fetchone()

                trend = connection.execute("""
                    SELECT
                        session_id,
                        MIN(analysed_at) AS analysed_at,
                        ROUND(AVG(risk_score), 2) AS average_risk,
                        COUNT(*) AS road_count
                    FROM road_analysis
                    GROUP BY session_id
                    ORDER BY MIN(id) ASC
                """).fetchall()

                self.send_json({
                    "total_sessions": totals["total_sessions"] or 0,
                    "total_assessments": totals["total_assessments"] or 0,
                    "average_risk": totals["average_risk"] or 0,
                    "highest_risk": dict(highest) if highest else None,
                    "trend": [dict(row) for row in trend]
                })
            finally:
                connection.close()

            return

        return super().do_GET()
    def do_POST(self):
        path = urlparse(self.path).path

        try:
            data = self.read_json()

            if path == "/api/analyse":
                roads = load_roads()
                results = analyse_roads(roads)
                session_id = save_results(results)
                self.send_json({
                    "message": "Analysis completed.",
                    "session_id": session_id,
                    "results": results
                })
                return

            if path == "/api/interventions":
                road_id = str(data.get("road_id", "")).strip()
                intervention = str(data.get("intervention", "")).strip()
                priority = str(data.get("priority", "")).strip().upper()
                notes = str(data.get("notes", "")).strip()

                if not road_id or not intervention or not priority:
                    self.send_json({
                        "error": "Road ID, intervention and priority are required."
                    }, 400)
                    return

                allowed_priorities = ["CRITICAL", "HIGH", "MODERATE", "LOW"]

                if priority not in allowed_priorities:
                    self.send_json({"error": "Invalid priority."}, 400)
                    return

                roads = load_roads()
                road = next(
                    (r for r in roads if r["road_id"].lower() == road_id.lower()),
                    None
                )

                if road is None:
                    self.send_json({"error": "Road not found."}, 404)
                    return

                intervention_id = create_intervention(
                    road["road_id"],
                    road["location"],
                    intervention,
                    priority,
                    notes
                )

                self.send_json({
                    "message": "Intervention created successfully.",
                    "intervention_id": intervention_id
                }, 201)
                return
            if path == "/api/roads":
                required = [
                    "road_id", "location", "speed_limit", "avg_speed",
                    "traffic_density", "visibility",
                    "road_condition", "accident_history"
                ]

                if any(not str(data.get(key, "")).strip() for key in required):
                    self.send_json({"error": "All fields are required."}, 400)
                    return

                road_id = str(data["road_id"]).strip()
                location = str(data["location"]).strip()

                roads = load_roads()

                if any(r["road_id"].lower() == road_id.lower() for r in roads):
                    self.send_json({"error": "Road ID already exists."}, 409)
                    return

                speed_limit = float(data["speed_limit"])
                avg_speed = float(data["avg_speed"])

                if speed_limit <= 0 or avg_speed < 0:
                    self.send_json({"error": "Invalid speed values."}, 400)
                    return

                traffic = str(data["traffic_density"]).lower()
                visibility = str(data["visibility"]).lower()
                condition = str(data["road_condition"]).lower()
                accidents = str(data["accident_history"]).lower()

                if traffic not in ["low", "medium", "high"]:
                    raise ValueError("Invalid traffic density.")
                if visibility not in ["low", "medium", "high"]:
                    raise ValueError("Invalid visibility.")
                if condition not in ["good", "fair", "poor"]:
                    raise ValueError("Invalid road condition.")
                if accidents not in ["low", "medium", "high"]:
                    raise ValueError("Invalid accident history.")

                with open(CSV_PATH, "a", newline="", encoding="utf-8") as file:
                    writer = csv.writer(file)
                    writer.writerow([
                        road_id, location, speed_limit, avg_speed,
                        traffic.title(), visibility.title(),
                        condition.title(), accidents.title()
                    ])

                self.send_json({"message": "Road registered successfully."}, 201)
                return

            self.send_json({"error": "Endpoint not found."}, 404)

        except (ValueError, TypeError, KeyError, json.JSONDecodeError) as error:
            self.send_json({"error": str(error)}, 400)

        except Exception as error:
            self.send_json({"error": str(error)}, 500)


    def do_PUT(self):
        path = urlparse(self.path).path
        parts = path.strip("/").split("/")

        if len(parts) != 3 or parts[:2] != ["api", "interventions"]:
            self.send_json({"error": "Endpoint not found."}, 404)
            return

        try:
            intervention_id = int(parts[2])
            data = self.read_json()

            status = str(data.get("status", "")).strip().upper()
            notes = data.get("notes")

            allowed_statuses = ["PENDING", "IN_PROGRESS", "COMPLETED"]

            if status not in allowed_statuses:
                self.send_json({"error": "Invalid intervention status."}, 400)
                return

            if notes is not None:
                notes = str(notes).strip()

            updated = update_intervention(intervention_id, status, notes)

            if not updated:
                self.send_json({"error": "Intervention not found."}, 404)
                return

            self.send_json({
                "message": "Intervention updated successfully.",
                "intervention_id": intervention_id,
                "status": status
            })

        except (ValueError, TypeError, json.JSONDecodeError) as error:
            self.send_json({"error": str(error)}, 400)

        except Exception as error:
            self.send_json({"error": str(error)}, 500)

if __name__ == "__main__":
    os.chdir(BASE_DIR)
    initialize_database()

    server = ThreadingHTTPServer(("127.0.0.1", 8000), SafeRoadHandler)

    print("\n======================================")
    print("       SAFE//SIGNAL INTELLIGENCE")
    print("======================================")
    print("Server running at: http://127.0.0.1:8000")
    print("Press CTRL+C to stop the server.")
    print("======================================\n")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down SafeRoad AI...")
    finally:
        server.server_close()











