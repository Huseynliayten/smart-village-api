import random
from datetime import datetime, timezone
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.schemas import HouseStatusRequest, SensorOverrideRequest

app = FastAPI(title="Smart Village Management API (Python)")

state = {
    "sensors": {
        "temperature": 26.1,
        "humidity": 61.3,
        "soil": 50.1,
        "water": 80.3,
        "solar": 3.9,
        "manualOverride": False,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    },
    "energy": {
        "solarKwh": 237,
        "batteryPct": 80,
        "homesKwh": 122.3,
        "streetLightsKwh": 44.1,
        "gridBalanceKwh": 70.6,
    },
    "houses": {
        1: {"id": 1, "name": "House 1", "status": "Active"},
        2: {"id": 2, "name": "House 2", "status": "Active"},
    },
}


def build_ai_status(soil: float) -> dict:
    if soil < 35:
        return {
            "irrigation": "Active",
            "level": "alert",
            "message": "Torpaq rütubəti aşağıdır. Suvarma aktivdir.",
        }
    if soil < 60:
        return {
            "irrigation": "Standby",
            "level": "warning",
            "message": "Torpaq rütubəti orta səviyyədədir. Sistem gözləmədədir.",
        }
    return {
        "irrigation": "Off",
        "level": "ok",
        "message": "Torpaq rütubəti normaldır.",
    }


@app.get("/api/sensors")
def get_sensors():
    soil = state["sensors"]["soil"]
    return {
        "sensors": state["sensors"],
        "ai": build_ai_status(soil),
    }


@app.get("/api/energy")
def get_energy():
    energy = state["energy"]
    energy["solarKwh"] = round(max(50.0, energy["solarKwh"] + random.uniform(-4.5, 6.0)), 1)
    energy["batteryPct"] = int(max(15, min(100, energy["batteryPct"] + random.choice([-2, -1, 0, 1, 2]))))
    energy["homesKwh"] = round(max(40.0, energy["homesKwh"] + random.uniform(-2.0, 2.5)), 1)
    energy["streetLightsKwh"] = round(max(10.0, energy["streetLightsKwh"] + random.uniform(-1.0, 1.2)), 1)
    energy["gridBalanceKwh"] = round(
        energy["solarKwh"] - (energy["homesKwh"] + energy["streetLightsKwh"]), 1
    )
    return energy


@app.post("/api/sensors/override")
def override_sensors(payload: SensorOverrideRequest):
    if payload.soil is None:
        raise HTTPException(status_code=400, detail="soil sahəsi mütləqdir")
    state["sensors"]["soil"] = payload.soil
    state["sensors"]["manualOverride"] = True
    state["sensors"]["updatedAt"] = datetime.now(timezone.utc).isoformat()
    return {
        "sensors": state["sensors"],
        "ai": build_ai_status(payload.soil),
    }


@app.patch("/api/houses/{house_id}/status")
def update_house_status(house_id: int, payload: HouseStatusRequest):
    house = state["houses"].get(house_id)
    if not house:
        raise HTTPException(status_code=404, detail="House not found")
    house["status"] = payload.status
    return {"house": house}


if Path("public").exists():
    app.mount("/", StaticFiles(directory="public", html=True), name="public")

