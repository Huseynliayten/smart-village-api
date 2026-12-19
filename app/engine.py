import asyncio
from collections import deque
from datetime import datetime, timezone
import random
import uuid


class StreamEngine:
    def __init__(self, history_size: int = 200):
        self.history: deque[dict] = deque(maxlen=history_size)
        self.subscribers: set[asyncio.Queue] = set()
        self.fail_rate: float = 0.0
        self.latency_ms: int = 0

    def evaluate(self, sensor_id: str, city: str, temp_c: float, pm25: float) -> dict:
        reasons = []
        if pm25 > 35:
            reasons.append("PM2.5 > 35 həddi aşıldı")
        if temp_c > 38 or temp_c < -10:
            reasons.append("Temperatur normadan kənardır")
        is_anomaly = len(reasons) > 0
        event = {
            "id": uuid.uuid4().hex[:8],
            "ts": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "sensor_id": sensor_id,
            "city": city,
            "temp_c": temp_c,
            "pm25": pm25,
            "is_anomaly": is_anomaly,
            "alert_reason": "; ".join(reasons) if reasons else None,
        }
        self.history.append(event)
        return event

    async def publish(self, event: dict) -> None:
        for q in list(self.subscribers):
            if q.full():
                try:
                    q.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            await q.put(event)

    def subscribe(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue(maxsize=100)
        self.subscribers.add(q)
        return q

    def unsubscribe(self, q: asyncio.Queue) -> None:
        self.subscribers.discard(q)

    async def simulator_loop(self) -> None:
        cities = [("AGALI-01", "Ağalı"), ("ZNG-02", "Zəngilan"), ("BAK-01", "Bakı")]
        while True:
            await asyncio.sleep(3)
            sensor_id, city = random.choice(cities)
            temp_c = round(random.uniform(14.0, 39.5), 1)
            pm25 = round(random.uniform(10.0, 65.0), 1)
            event = self.evaluate(sensor_id, city, temp_c, pm25)
            await self.publish(event)


engine = StreamEngine()
