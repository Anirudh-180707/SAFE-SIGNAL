def calculate_risk(row):
    score = 0

    speed_limit = float(row["speed_limit"])
    avg_speed = float(row["avg_speed"])

    if avg_speed > speed_limit:
        excess = avg_speed - speed_limit
        score += min(40, excess * 1.5)

    traffic = row["traffic_density"].lower()
    visibility = row["visibility"].lower()
    condition = row["road_condition"].lower()
    accidents = row["accident_history"].lower()

    score += {"high": 20, "medium": 10, "low": 0}[traffic]
    score += {"low": 20, "medium": 10, "high": 0}[visibility]
    score += {"poor": 15, "fair": 8, "good": 0}[condition]
    score += {"high": 15, "medium": 8, "low": 0}[accidents]

    score = min(100, round(score, 2))

    if score >= 70:
        level = "CRITICAL"
    elif score >= 45:
        level = "HIGH"
    elif score >= 25:
        level = "MODERATE"
    else:
        level = "LOW"

    return score, level


def analyse_roads(roads):
    results = []

    for road in roads:
        score, level = calculate_risk(road)

        results.append({
            "road_id": road["road_id"],
            "location": road["location"],
            "risk_score": score,
            "risk_level": level
        })

    return sorted(
        results,
        key=lambda x: x["risk_score"],
        reverse=True
    )
