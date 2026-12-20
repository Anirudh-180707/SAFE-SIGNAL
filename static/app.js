const $ = (id) => document.getElementById(id);

let roads = [];
let selectedRoad = null;

function updateClock() {
    $("clock").textContent = new Date().toLocaleTimeString("en-IN", {
        hour12: false
    });
}

setInterval(updateClock, 1000);
updateClock();

async function api(url, options = {}) {
    const response = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
    }

    return data;
}

function riskClass(level) {
    return String(level).toLowerCase();
}

function renderStatistics() {
    const total = roads.length;

    const critical = roads.filter(r => r.risk_level === "CRITICAL").length;

    const average = total
        ? roads.reduce((sum, r) => sum + r.risk_score, 0) / total
        : 0;

    $("road-count").textContent = String(total).padStart(2, "0");
    $("critical-count").textContent = String(critical).padStart(2, "0");
    $("average-risk").textContent = average.toFixed(1);
    $("last-analysis").textContent = new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });

    $("queue-count").textContent = String(total).padStart(2, "0");
}

function renderRoads() {
    const container = $("road-list");

    if (!roads.length) {
        container.innerHTML = '<p class="empty-state">No road records available.</p>';
        return;
    }

    container.innerHTML = roads.map((road, index) => `
        <div class="road-item ${selectedRoad === road.road_id ? "selected" : ""}"
             data-road="${encodeURIComponent(road.road_id)}">

            <span class="road-number">${String(index + 1).padStart(2, "0")}</span>

            <div>
                <div class="road-name">${escapeHTML(road.location)}</div>
                <div class="road-id">${escapeHTML(road.road_id)} / RISK PROFILE</div>
            </div>

            <div>
                <div class="road-score">${Number(road.risk_score).toFixed(1)}</div>
                <span class="road-level">${escapeHTML(road.risk_level)}</span>
            </div>
        </div>
    `).join("");

    container.querySelectorAll(".road-item").forEach(item => {
        item.addEventListener("click", () => {
            selectRoad(decodeURIComponent(item.dataset.road));
        });
    });

    renderRiskMap();
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function selectRoad(id) {
    const road = roads.find(r => r.road_id === id);

    if (!road) return;

    selectedRoad = id;
    renderRoads();
    renderRiskMap();
    renderRoadDetails(road);

    const recommendations = $("recommendations");

    recommendations.innerHTML = `
        <div class="recommendation-item">
            <span>SELECTED ROAD / ${escapeHTML(road.road_id)}</span>
            ${escapeHTML(road.location)}
        </div>
        <div class="recommendation-item">
            <span>RISK CLASSIFICATION</span>
            ${escapeHTML(road.risk_level)} &#8212; ${Number(road.risk_score).toFixed(1)}/100
        </div>
        ${road.recommendations.map(item => `
            <div class="recommendation-item">
                <span>${escapeHTML(item.factor)}</span>
                ${escapeHTML(item.action)}
            </div>
        `).join("")}
    `;
}

async function loadRoads() {
    try {
        roads = await api("/api/roads");

        populateInterventionRoads();
        renderStatistics();
        renderRoads();
        renderSpeedCompliance();
        renderPriorityAlerts();

        if (selectedRoad && roads.some(r => r.road_id === selectedRoad)) {
            selectRoad(selectedRoad);
        } else if (roads.length) {
            selectRoad(roads[0].road_id);
        } else {
            $("recommendations").innerHTML =
                "<p>No roads available for analysis.</p>";
        }

    } catch (error) {
        $("road-list").innerHTML =
            `<p class="empty-state">${escapeHTML(error.message)}</p>`;
    }
}

$("analyse-button").addEventListener("click", async () => {
    const button = $("analyse-button");

    button.disabled = true;
    button.textContent = "ANALYSING NETWORK...";

    try {
        await api("/api/analyse", { method: "POST", body: "{}" });
        await loadRoads();
        await loadHistory();
        await loadIntelligence();
        button.textContent = "ANALYSIS COMPLETE âœ“";
    } catch (error) {
        button.textContent = "ANALYSIS FAILED";
        alert(error.message);
    } finally {
        button.disabled = false;

        setTimeout(() => {
            button.innerHTML = 'RUN NEW ANALYSIS <span>&#8599;</span>';
        }, 2000);
    }
});

$("road-form").addEventListener("submit", async event => {
    event.preventDefault();

    const form = event.target;
    const button = form.querySelector("button");
    const payload = Object.fromEntries(new FormData(form).entries());

    button.disabled = true;
    button.textContent = "REGISTERING...";

    try {
        await api("/api/roads", {
            method: "POST",
            body: JSON.stringify(payload)
        });

        form.reset();
        await api("/api/analyse", { method: "POST", body: "{}" });
        await loadRoads();
        await loadHistory();
        await loadIntelligence();

        alert("Road registered and analysed successfully.");

    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
        button.innerHTML = 'ADD TO INTELLIGENCE NETWORK <span>&#8599;</span>';
    }
});

loadRoads();

async function loadSessions() {
    const selector = $("session-filter");
    const previousValue = selector.value;

    try {
        const sessions = await api("/api/sessions");

        selector.innerHTML = `
            <option value="">ALL SESSIONS</option>
        `;

        sessions.forEach(session => {
            const option = document.createElement("option");
            option.value = session.session_id;

            const date = new Date(
                session.analysed_at.replace(" ", "T") + "Z"
            ).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short"
            });

            option.textContent =
                `${date} | ${session.road_count} roads | ${session.session_id}`;

            selector.appendChild(option);
        });

        if ([...selector.options].some(option => option.value === previousValue)) {
            selector.value = previousValue;
        }

    } catch (error) {
        console.error("Unable to load sessions:", error);
    }
}


async function loadHistory() {
    const container = $("history-list");
    const selector = $("session-filter");

    try {
        await loadSessions();

        const sessionId = selector.value;
        const endpoint = sessionId
            ? `/api/history?session=${encodeURIComponent(sessionId)}`
            : "/api/history";

        const records = await api(endpoint);

        if (!records.length) {
            container.innerHTML = `
                <tr>
                    <td colspan="5" class="history-empty">
                        No analysis records available.
                    </td>
                </tr>
            `;
            return;
        }

        container.innerHTML = records.map(record => {
            const level = String(record.risk_level).toLowerCase();

            const timestamp = new Date(
                record.analysed_at.replace(" ", "T") + "Z"
            ).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short"
            });

            return `
                <tr>
                    <td>${escapeHTML(record.road_id)}</td>
                    <td>${escapeHTML(record.location)}</td>
                    <td class="history-risk ${level}">
                        ${Number(record.risk_score).toFixed(1)}
                    </td>
                    <td class="history-risk ${level}">
                        ${escapeHTML(record.risk_level)}
                    </td>
                    <td>${escapeHTML(timestamp)}</td>
                </tr>
            `;
        }).join("");

    } catch (error) {
        console.error("History loading error:", error);

        container.innerHTML = `
            <tr>
                <td colspan="5" class="history-empty">
                    Unable to load analysis history.
                </td>
            </tr>
        `;
    }
}


async function loadIntelligence() {
    try {
        const data = await api("/api/intelligence");

        $("metric-runs").textContent = data.total_sessions;
        $("metric-assessments").textContent = data.total_assessments;
        $("metric-average").textContent =
            Number(data.average_risk).toFixed(1);

        if (data.highest_risk) {
            $("metric-highest").textContent =
                `${data.highest_risk.road_id} Â· ${Number(data.highest_risk.risk_score).toFixed(1)}`;

            $("metric-highest-location").textContent =
                `${data.highest_risk.location} Â· ${data.highest_risk.risk_level}`;
        } else {
            $("metric-highest").textContent = "N/A";
            $("metric-highest-location").textContent = "No assessments yet";
        }

        const chart = $("risk-trend-chart");
        const trend = data.trend || [];

        if (!trend.length) {
            chart.innerHTML = '<p class="history-empty">No trend data available yet.</p>';
            return;
        }

        const width = 760;
        const height = 250;
        const left = 42;
        const right = 20;
        const top = 20;
        const bottom = 42;
        const plotWidth = width - left - right;
        const plotHeight = height - top - bottom;

        const x = index => trend.length === 1
            ? left + plotWidth / 2
            : left + index * plotWidth / (trend.length - 1);

        const y = value =>
            top + (100 - Number(value)) / 100 * plotHeight;

        const points = trend.map((item, index) =>
            `${x(index)},${y(item.average_risk)}`
        ).join(" ");

        const grid = [0, 25, 50, 75, 100].map(value => {
            const position = y(value);

            return `
                <line x1="${left}" y1="${position}"
                      x2="${width - right}" y2="${position}"
                      stroke="#344139" stroke-width="1"
                      stroke-dasharray="4 5" />
                <text x="${left - 10}" y="${position + 4}"
                      text-anchor="end" fill="#87958a"
                      font-size="11">${value}</text>
            `;
        }).join("");

        const markers = trend.map((item, index) => {
            const px = x(index);
            const py = y(item.average_risk);

            const title = escapeHTML(
                `${item.session_id} | ${item.analysed_at} | Average risk: ${item.average_risk}`
            );

            return `
                <circle cx="${px}" cy="${py}" r="5"
                        fill="#a8e6d0" stroke="#101310" stroke-width="2">
                    <title>${title}</title>
                </circle>
                <text x="${px}" y="${height - 14}"
                      text-anchor="middle" fill="#a8e6d0"
                      font-size="11">S${index + 1}</text>
            `;
        }).join("");

        chart.innerHTML = `
            <svg viewBox="0 0 ${width} ${height}"
                 role="img"
                 aria-label="Average risk score across analysis sessions"
                 style="width:100%;height:auto;display:block;">
                ${grid}
                <polyline points="${points}"
                          fill="none"
                          stroke="#ff713b"
                          stroke-width="3"
                          stroke-linecap="round"
                          stroke-linejoin="round" />
                ${markers}
            </svg>
        `;

    } catch (error) {
        console.error("Intelligence loading error:", error);
        $("risk-trend-chart").textContent =
            "Unable to load intelligence metrics.";
    }
}
$("session-filter").addEventListener("change", loadHistory);

// Load saved analysis history when the dashboard starts.
loadHistory();
loadIntelligence();

// =====================================================
// INTERVENTION OPERATIONS LOGIC
// =====================================================

let interventions = [];

function populateInterventionRoads() {
    const selector = $("intervention-road");

    if (!selector) return;

    const previousValue = selector.value;

    selector.innerHTML = `
        <option value="">SELECT ROAD</option>
        ${roads.map(road => `
            <option value="${escapeHTML(road.road_id)}">
                ${escapeHTML(road.road_id)} / ${escapeHTML(road.location)}
            </option>
        `).join("")}
    `;

    if (roads.some(road => road.road_id === previousValue)) {
        selector.value = previousValue;
    }
}

async function loadInterventions() {
    const container = $("intervention-list");

    try {
        const data = await api("/api/interventions");

        interventions = Array.isArray(data)
            ? data
            : (data.interventions || []);

        renderInterventions();
        renderSafetyAnalytics();
        renderPriorityAlerts();

    } catch (error) {
        console.error("Intervention loading error:", error);

        container.innerHTML = `
            <p class="empty-state">
                Unable to load intervention records: ${escapeHTML(error.message)}
            </p>
        `;
    }
}

function renderInterventions() {
    const total = interventions.length;
    const pending = interventions.filter(item => item.status === "PENDING").length;
    const progress = interventions.filter(item => item.status === "IN_PROGRESS").length;
    const completed = interventions.filter(item => item.status === "COMPLETED").length;

    $("intervention-total").textContent = String(total).padStart(2, "0");
    $("intervention-pending").textContent = String(pending).padStart(2, "0");
    $("intervention-progress").textContent = String(progress).padStart(2, "0");
    $("intervention-completed").textContent = String(completed).padStart(2, "0");

    const container = $("intervention-list");

    if (!total) {
        container.innerHTML = `
            <p class="empty-state">
                No intervention directives registered yet.
            </p>
        `;
        return;
    }

    container.innerHTML = interventions.map(item => {
        const priority = String(item.priority || "LOW").toLowerCase();
        const status = String(item.status || "PENDING").toLowerCase();

        const created = item.created_at
            ? escapeHTML(item.created_at)
            : "N/A";

        const updated = item.updated_at
            ? escapeHTML(item.updated_at)
            : "N/A";

        return `
            <article class="intervention-card">
                <div class="intervention-card-top">
                    <div>
                        <span class="intervention-id">
                            FIELD DIRECTIVE / #${Number(item.id)}
                        </span>

                        <h4>${escapeHTML(item.intervention)}</h4>

                        <p>
                            ${escapeHTML(item.road_id)} /
                            ${escapeHTML(item.location)}
                        </p>
                    </div>

                    <span class="intervention-priority priority-${priority}">
                        ${escapeHTML(item.priority)}
                    </span>
                </div>

                <div class="intervention-card-meta">
                    <span class="intervention-status status-${status}">
                        ${escapeHTML(item.status)}
                    </span>
                </div>

                ${item.notes ? `
                    <p class="intervention-notes">
                        ${escapeHTML(item.notes)}
                    </p>
                ` : ""}

                <div class="intervention-time">
                    CREATED: ${created}<br>
                    LAST UPDATED: ${updated}
                </div>

                <div class="intervention-card-actions">
                    <label>
                        UPDATE STATUS
                        <select data-intervention-status="${Number(item.id)}">
                            <option value="PENDING" ${item.status === "PENDING" ? "selected" : ""}>PENDING</option>
                            <option value="IN_PROGRESS" ${item.status === "IN_PROGRESS" ? "selected" : ""}>IN PROGRESS</option>
                            <option value="COMPLETED" ${item.status === "COMPLETED" ? "selected" : ""}>COMPLETED</option>
                        </select>
                    </label>

                    <button type="button"
                            data-save-intervention="${Number(item.id)}">
                        UPDATE &#8599;
                    </button>
                </div>
            </article>
        `;
    }).join("");

    container.querySelectorAll("[data-save-intervention]").forEach(button => {
        button.addEventListener("click", async () => {
            const id = Number(button.dataset.saveIntervention);
            const selector = container.querySelector(
                `[data-intervention-status="${id}"]`
            );

            const newStatus = selector.value;

            button.disabled = true;
            button.textContent = "SAVING...";

            try {
                await api(`/api/interventions/${id}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        status: newStatus
                    })
                });

                await loadInterventions();

            } catch (error) {
                alert(`Unable to update intervention: ${error.message}`);
                button.disabled = false;
                button.textContent = "UPDATE &#8599;";
            }
        });
    });
}

// Create a new field intervention.
$("intervention-form").addEventListener("submit", async event => {
    event.preventDefault();

    const form = event.target;
    const button = form.querySelector('button[type="submit"]');
    const payload = Object.fromEntries(new FormData(form).entries());

    button.disabled = true;
    button.textContent = "CREATING DIRECTIVE...";

    try {
        await api("/api/interventions", {
            method: "POST",
            body: JSON.stringify(payload)
        });

        form.reset();

        await loadInterventions();

        alert("Intervention directive created successfully.");

    } catch (error) {
        alert(`Unable to create intervention: ${error.message}`);

    } finally {
        button.disabled = false;
        button.innerHTML = 'CREATE FIELD DIRECTIVE <span>&#8599;</span>';
    }
});

// Manually refresh intervention records.
$("refresh-interventions").addEventListener("click", loadInterventions);

// Load intervention records when the dashboard starts.
loadInterventions();


// INTERACTIVE ROAD RISK MAP
function renderRiskMap() {
    const container = $("risk-map-markers");
    if (!container) return;

    const positions = [
        [15, 70], [32, 42], [49, 57], [67, 28], [82, 60],
        [22, 22], [42, 78], [60, 48], [76, 18], [89, 82]
    ];

    container.innerHTML = roads.map((road, index) => {
        const position = positions[index % positions.length];
        const level = String(road.risk_level || "LOW").toLowerCase();
        const active = selectedRoad === road.road_id ? " active" : "";

        return `
            <button type="button"
                class="risk-map-marker risk-${escapeHTML(level)}${active}"
                style="left:${position[0]}%;top:${position[1]}%"
                data-road="${encodeURIComponent(road.road_id)}"
                title="${escapeHTML(road.location)} &#8212; ${Number(road.risk_score).toFixed(1)} / 100">
                <span class="marker-pulse"></span>
                <span class="marker-label">${escapeHTML(road.road_id)}</span>
            </button>
        `;
    }).join("");

    container.querySelectorAll(".risk-map-marker").forEach(marker => {
        marker.addEventListener("click", () => {
            selectRoad(decodeURIComponent(marker.dataset.road));
        });
    });
}


// ROAD INTELLIGENCE DETAIL PANEL
function renderRoadDetails(road) {
    if (!road) return;

    $("detail-road-name").textContent = road.location;
    $("detail-road-id").textContent = road.road_id;

    $("detail-risk-score").textContent =
        Number(road.risk_score).toFixed(1);

    $("detail-risk-level").textContent = road.risk_level;

    $("detail-speed-limit").textContent = road.speed_limit;
    $("detail-average-speed").textContent = road.avg_speed;
    $("detail-traffic").textContent = road.traffic_density;
    $("detail-visibility").textContent = road.visibility;
    $("detail-condition").textContent = road.road_condition;
    $("detail-accidents").textContent = road.accident_history;

    const level = String(road.risk_level).toLowerCase();
    $("detail-risk").className = "detail-risk risk-" + level;

    $("detail-actions").innerHTML =
        (road.recommendations || []).map(item => `
            <div class="detail-action-item">
                <span>${escapeHTML(item.factor)}</span>
                <p>${escapeHTML(item.action)}</p>
            </div>
        `).join("") || "<p>No recommendations available.</p>";
}


// CREATE INTERVENTION DIRECTLY FROM ROAD INTELLIGENCE
$("create-directive-from-road").addEventListener("click", () => {
    const road = roads.find(r => r.road_id === selectedRoad);
    if (!road) return;

    const form = $("intervention-form");
    const actions = road.recommendations || [];

    form.elements["road_id"].value = road.road_id;

    form.elements["intervention"].value = actions.length
        ? actions.map(item => item.action).join("; ")
        : "Conduct road safety improvements and monitoring.";

    form.elements["priority"].value = road.risk_level;

    form.elements["notes"].value =
        `Generated from road intelligence. Risk score: ${Number(road.risk_score).toFixed(1)}/100. ` +
        `Average speed: ${road.avg_speed} km/h; speed limit: ${road.speed_limit} km/h.`;

    form.scrollIntoView({ behavior: "smooth", block: "center" });
});

// ==========================================
// SAFETY IMPACT & PERFORMANCE ANALYTICS
// ==========================================

function renderSafetyAnalytics() {
    const records = Array.isArray(interventions) ? interventions : [];

    const total = records.length;

    const pending = records.filter(
        item => item.status === "PENDING"
    ).length;

    const progress = records.filter(
        item => item.status === "IN_PROGRESS"
    ).length;

    const completed = records.filter(
        item => item.status === "COMPLETED"
    ).length;

    const critical = records.filter(
        item => String(item.priority).toUpperCase() === "CRITICAL"
    ).length;

    const active = pending + progress;

    const completionRate = total
        ? Math.round((completed / total) * 100)
        : 0;

    $("impact-total").textContent = String(total).padStart(2, "0");
    $("impact-completion").textContent = `${completionRate}%`;
    $("impact-critical").textContent = String(critical).padStart(2, "0");
    $("impact-active").textContent = String(active).padStart(2, "0");

    $("impact-pending").textContent = String(pending).padStart(2, "0");
    $("impact-progress").textContent = String(progress).padStart(2, "0");
    $("impact-completed").textContent = String(completed).padStart(2, "0");

    $("impact-progress-label").textContent = `${completionRate}%`;
    $("impact-progress-fill").style.width = `${completionRate}%`;

    const denominator = total || 1;

    document.querySelector("#impact-status-bar .impact-pending").style.width =
        `${(pending / denominator) * 100}%`;

    document.querySelector("#impact-status-bar .impact-progress").style.width =
        `${(progress / denominator) * 100}%`;

    document.querySelector("#impact-status-bar .impact-completed").style.width =
        `${(completed / denominator) * 100}%`;

    const roadGroups = {};

    records.forEach(item => {
        const id = String(item.road_id || "UNKNOWN");
        const location = String(item.location || "Unknown location");

        if (!roadGroups[id]) {
            roadGroups[id] = {
                roadId: id,
                location,
                total: 0,
                pending: 0,
                progress: 0,
                completed: 0
            };
        }

        const group = roadGroups[id];
        group.total += 1;

        if (item.status === "PENDING") group.pending += 1;
        if (item.status === "IN_PROGRESS") group.progress += 1;
        if (item.status === "COMPLETED") group.completed += 1;
    });

    const roadList = Object.values(roadGroups)
        .sort((a, b) => b.total - a.total || a.roadId.localeCompare(b.roadId));

    const roadContainer = $("impact-road-list");

    if (!roadList.length) {
        roadContainer.innerHTML =
            '<p class="empty-state">No road intervention data available.</p>';
        return;
    }

    roadContainer.innerHTML = roadList.map(road => `
        <div class="impact-road-row">
            <div>
                <span class="impact-road-name">
                    ${escapeHTML(road.location)}
                </span>
                <span class="impact-road-id">
                    ${escapeHTML(road.roadId)}
                </span>
            </div>

            <div class="impact-road-counts">
                ${road.total} DIRECTIVE${road.total === 1 ? "" : "S"}
                <small>
                    ${road.completed} completed /
                    ${road.progress} active /
                    ${road.pending} pending
                </small>
            </div>
        </div>
    `).join("");
}


// --------------------------------------------------
// SPEED COMPLIANCE MONITORING
// Uses road-level average speed, not vehicle counts.
// --------------------------------------------------

function renderSpeedCompliance() {
    const total = roads.length;

    const assessed = roads.map(road => {
        const limit = Number(road.speed_limit);
        const average = Number(road.avg_speed);
        const excess = Math.max(0, average - limit);

        let status = "WITHIN LIMIT";
        let severity = "speed-ok";

        if (excess > 0) {
            status = "ABOVE LIMIT";
            severity = "speed-warning";

            if (excess / limit >= 0.20) {
                status = "SEVERE EXCESS";
                severity = "speed-severe";
            } else if (excess / limit >= 0.10) {
                status = "ELEVATED";
            }
        }

        return {
            ...road,
            limit,
            average,
            excess,
            status,
            severity
        };
    });

    const violations = assessed.filter(road => road.excess > 0);
    const compliant = total - violations.length;
    const complianceRate = total
        ? (compliant / total) * 100
        : 0;

    const averageExcess = violations.length
        ? violations.reduce((sum, road) => sum + road.excess, 0) / violations.length
        : 0;

    $("speed-total").textContent = total;
    $("speed-violations").textContent = violations.length;
    $("speed-compliant").textContent = compliant;
    $("speed-rate").textContent = `${complianceRate.toFixed(1)}%`;

    $("speed-bar-compliant").textContent = compliant;
    $("speed-bar-violations").textContent = violations.length;

    $("speed-compliant-fill").style.width =
        `${total ? (compliant / total) * 100 : 0}%`;

    $("speed-violation-fill").style.width =
        `${total ? (violations.length / total) * 100 : 0}%`;

    const container = $("speed-road-list");

    if (!total) {
        container.innerHTML = `
            <tr><td colspan="5">No road data available.</td></tr>
        `;
        return;
    }

    assessed.sort((a, b) => b.excess - a.excess);

    container.innerHTML = assessed.map(road => `
        <tr>
            <td>
                <strong>${escapeHTML(road.location)}</strong>
                <small>${escapeHTML(road.road_id)}</small>
            </td>
            <td>${road.limit.toFixed(0)} km/h</td>
            <td>${road.average.toFixed(1)} km/h</td>
            <td class="${road.excess > 0 ? "speed-excess" : "speed-normal"}">
                ${road.excess > 0 ? "+" : ""}${road.excess.toFixed(1)} km/h
            </td>
            <td>
                <span class="speed-status ${road.severity}">
                    ${road.status}
                </span>
            </td>
        </tr>
    `).join("");
}

// ==========================================
// 08 / PRIORITY ALERT CENTRE
// ==========================================

function renderPriorityAlerts() {
    const container = $("alert-list");
    if (!container) return;

    const alerts = [];
    let criticalCount = 0;
    let speedCount = 0;
    let visibilityCount = 0;
    let unaddressedCount = 0;

    roads.forEach(road => {
        const roadItems = interventions.filter(
            item => item.road_id === road.road_id
        );

        const hasAction = roadItems.length > 0;

        if (!hasAction) unaddressedCount++;

        const actionStatus = roadItems.some(item => item.status === "IN_PROGRESS")
            ? "FIELD ACTION IN PROGRESS"
            : roadItems.some(item => item.status === "PENDING")
                ? "FIELD ACTION PENDING"
                : roadItems.some(item => item.status === "COMPLETED")
                    ? "SAFETY ACTION COMPLETED"
                    : "NO FIELD DIRECTIVE REGISTERED";

        function addAlert(type, severity, title, description) {
            alerts.push({
                road,
                type,
                severity,
                title,
                description,
                actionStatus
            });
        }

        if (road.risk_level === "CRITICAL" || road.risk_level === "HIGH") {
            addAlert(
                "RISK",
                road.risk_level,
                `${road.risk_level} ROAD RISK DETECTED`,
                `Risk assessment score: ${Number(road.risk_score).toFixed(1)}/100. Review recommended safety actions.`
            );

            if (road.risk_level === "CRITICAL") criticalCount++;
        }

        const limit = Number(road.speed_limit);
        const average = Number(road.avg_speed);

        if (average > limit) {
            const excess = average - limit;

            addAlert(
                "SPEED",
                excess / limit >= 0.2 ? "CRITICAL" : "HIGH",
                "SPEED LIMIT EXCEEDED",
                `Average speed: ${average} km/h. Speed limit: ${limit} km/h. Excess: ${excess.toFixed(1)} km/h.`
            );

            speedCount++;
        }

        if (String(road.visibility).toLowerCase() === "low") {
            addAlert(
                "VISIBILITY",
                "HIGH",
                "LOW VISIBILITY CONDITION",
                "Reduced visibility reported. Review lighting and warning signage."
            );

            visibilityCount++;
        }
    });

    const order = { CRITICAL: 0, HIGH: 1, MODERATE: 2, LOW: 3 };
    alerts.sort((a, b) => order[a.severity] - order[b.severity]);

    $("alert-total").textContent = alerts.length;
    $("alert-critical").textContent = criticalCount;
    $("alert-speed").textContent = speedCount;
    $("alert-visibility").textContent = visibilityCount;
    $("alert-unaddressed").textContent = unaddressedCount;

    if (!alerts.length) {
        container.innerHTML = `
            <div class="alert-empty">
                NO ACTIVE THREATS DETECTED IN THE CURRENT ASSESSMENT.
            </div>
        `;
        return;
    }

    container.innerHTML = alerts.map(alert => `
        <article class="alert-card alert-${alert.severity.toLowerCase()}">
            <div class="alert-indicator"></div>
            <div class="alert-card-content">
                <div class="alert-card-meta">
                    <span class="alert-severity">${alert.severity}</span>
                    <span>${alert.type} ALERT</span>
                    <span>${alert.road.road_id}</span>
                </div>
                <h3>${alert.title}</h3>
                <p><strong>${alert.road.location}</strong> &#8212; ${alert.description}</p>
                <span class="alert-action-status">${alert.actionStatus}</span>
            </div>
            <button type="button"
                    class="alert-road-button"
                    data-road="${alert.road.road_id}">
                VIEW ROAD &#8599;
            </button>
        </article>
    `).join("");

    container.querySelectorAll(".alert-road-button").forEach(button => {
        button.addEventListener("click", () => {
            selectRoad(button.dataset.road);
            $("road-detail-panel").scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        });
    });
}

$("refresh-alerts").addEventListener("click", renderPriorityAlerts);





