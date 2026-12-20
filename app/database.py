import sqlite3
import os
import uuid

DB_PATH = "data/saferoad.db"


def initialize_database():
    os.makedirs("data", exist_ok=True)

    connection = sqlite3.connect(DB_PATH)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS road_analysis (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            road_id TEXT,
            location TEXT,
            risk_score REAL,
            risk_level TEXT,
            analysed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    columns = [
        row[1]
        for row in connection.execute(
            "PRAGMA table_info(road_analysis)"
        ).fetchall()
    ]

    if "session_id" not in columns:
        connection.execute(
            "ALTER TABLE road_analysis ADD COLUMN session_id TEXT"
        )

        connection.execute("""
            UPDATE road_analysis
            SET session_id = 'LEGACY-' ||
                REPLACE(REPLACE(analysed_at, '-', ''), ':', '')
            WHERE session_id IS NULL
        """)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS interventions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            road_id TEXT NOT NULL,
            location TEXT NOT NULL,
            intervention TEXT NOT NULL,
            priority TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'PENDING',
            notes TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    connection.commit()
    connection.close()


def save_results(results):
    connection = sqlite3.connect(DB_PATH)
    session_id = "RUN-" + uuid.uuid4().hex[:10].upper()

    try:
        for road in results:
            connection.execute("""
                INSERT INTO road_analysis
                (road_id, location, risk_score, risk_level, session_id)
                VALUES (?, ?, ?, ?, ?)
            """, (
                road["road_id"],
                road["location"],
                road["risk_score"],
                road["risk_level"],
                session_id
            ))

        connection.commit()
        return session_id

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def get_history(session_id=None):
    connection = sqlite3.connect(DB_PATH)

    if session_id:
        records = connection.execute("""
            SELECT road_id, location, risk_score, risk_level,
                   analysed_at, session_id
            FROM road_analysis
            WHERE session_id = ?
            ORDER BY id DESC
        """, (session_id,)).fetchall()
    else:
        records = connection.execute("""
            SELECT road_id, location, risk_score, risk_level,
                   analysed_at, session_id
            FROM road_analysis
            ORDER BY id DESC
        """).fetchall()

    connection.close()
    return records


def get_sessions():
    connection = sqlite3.connect(DB_PATH)

    sessions = connection.execute("""
        SELECT session_id,
               MAX(analysed_at),
               COUNT(*)
        FROM road_analysis
        GROUP BY session_id
        ORDER BY MAX(id) DESC
    """).fetchall()

    connection.close()
    return sessions


def create_intervention(road_id, location, intervention, priority, notes=""):
    connection = sqlite3.connect(DB_PATH)

    try:
        cursor = connection.execute("""
            INSERT INTO interventions
            (road_id, location, intervention, priority, notes)
            VALUES (?, ?, ?, ?, ?)
        """, (road_id, location, intervention, priority, notes))

        connection.commit()
        return cursor.lastrowid

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def get_interventions():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row

    try:
        records = connection.execute("""
            SELECT * FROM interventions
            ORDER BY
                CASE priority
                    WHEN 'CRITICAL' THEN 1
                    WHEN 'HIGH' THEN 2
                    WHEN 'MODERATE' THEN 3
                    ELSE 4
                END,
                id DESC
        """).fetchall()

        return [dict(row) for row in records]

    finally:
        connection.close()


def update_intervention(intervention_id, status, notes=None):
    connection = sqlite3.connect(DB_PATH)

    try:
        if notes is None:
            cursor = connection.execute("""
                UPDATE interventions
                SET status = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (status, intervention_id))
        else:
            cursor = connection.execute("""
                UPDATE interventions
                SET status = ?, notes = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (status, notes, intervention_id))

        connection.commit()
        return cursor.rowcount > 0

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()
