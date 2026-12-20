import csv

from app.risk_engine import analyse_roads
from app.database import initialize_database, save_results, get_history


def analyse():
    with open("data/roads.csv", "r") as file:
        roads = list(csv.DictReader(file))

    results = analyse_roads(roads)
    save_results(results)

    print("\n========== SAFEROAD AI ==========")
    print("       ROAD RISK ANALYSIS")
    print("=================================")

    for road in results:
        print(f"\nRoad ID    : {road['road_id']}")
        print(f"Location   : {road['location']}")
        print(f"Risk Score : {road['risk_score']}/100")
        print(f"Risk Level : {road['risk_level']}")
        print("---------------------------------")


def history():
    records = get_history()

    print("\n========== ANALYSIS HISTORY ==========")

    if not records:
        print("No analysis records found.")
        return

    for record in records:
        print(f"\nRoad: {record[0]}")
        print(f"Location: {record[1]}")
        print(f"Score: {record[2]}")
        print(f"Risk: {record[3]}")
        print(f"Date: {record[4]}")


def add_road():
    print("\n========== REGISTER NEW ROAD ==========")

    road_id = input("Enter Road ID: ").strip()
    location = input("Enter Location: ").strip()

    try:
        speed_limit = float(input("Speed Limit (km/h): "))
        avg_speed = float(input("Average Vehicle Speed (km/h): "))
    except ValueError:
        print("Invalid speed.")
        return

    traffic = input("Traffic Density (Low/Medium/High): ").strip().lower()
    visibility = input("Visibility (Low/Medium/High): ").strip().lower()
    condition = input("Road Condition (Good/Fair/Poor): ").strip().lower()
    accidents = input("Accident History (Low/Medium/High): ").strip().lower()

    if not road_id or not location or speed_limit <= 0 or avg_speed < 0:
        print("Invalid road details.")
        return

    if traffic not in ["low", "medium", "high"]:
        print("Invalid traffic density.")
        return

    if visibility not in ["low", "medium", "high"]:
        print("Invalid visibility.")
        return

    if condition not in ["good", "fair", "poor"]:
        print("Invalid road condition.")
        return

    if accidents not in ["low", "medium", "high"]:
        print("Invalid accident history.")
        return

    with open("data/roads.csv", "a", newline="") as file:
        writer = csv.writer(file)
        writer.writerow([
            road_id, location, speed_limit, avg_speed,
            traffic.title(), visibility.title(),
            condition.title(), accidents.title()
        ])

    print("\nRoad registered successfully!")


def main():
    initialize_database()

    while True:
        print("\n================================")
        print("          SAFEROAD AI")
        print("================================")
        print("1. Analyse Road Safety")
        print("2. View Analysis History")
        print("3. Register New Road")
        print("4. Exit")
        print("================================")

        choice = input("Enter your choice: ").strip()

        if choice == "1":
            analyse()
        elif choice == "2":
            history()
        elif choice == "3":
            add_road()
        elif choice == "4":
            print("Exiting SafeRoad AI...")
            break
        else:
            print("Invalid choice. Try again.")


if __name__ == "__main__":
    main()
