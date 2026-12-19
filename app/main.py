import asyncio
from contextlib import asynccontextmanager
import json
from pathlib import Path
import random
from fastapi import FastAPI, Header, HTTPException, Request, WebSocket, WebSocketDisconnect, status
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from app.engine import engine
from app.limiter import IdempotencyStore, SlidingWindowLimiter
from app.schemas import ChaosConfig, ReadingIn, ReadingOut

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"
IMAGES_DIR = BASE_DIR / "images"

limiter = SlidingWindowLimiter(max_requests=25, window_sec=10)
idem_store = IdempotencyStore(ttl_sec=300)


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(engine.simulator_loop())
    yield
    task.cancel()


app = FastAPI(title="Zəngilan Smart Village Anomaly Stream API", version="2.1.0", lifespan=lifespan)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
if IMAGES_DIR.exists():
    app.mount("/images", StaticFiles(directory=IMAGES_DIR), name="images")


@app.middleware("http")
async def chaos_and_limit_middleware(request: Request, call_next):
    if request.url.path.startswith("/api/"):
        try:
            limiter.check(request)
        except HTTPException as exc:
            return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail}, headers=exc.headers)
        if engine.latency_ms > 0:
            await asyncio.sleep(engine.latency_ms / 1000)
        if engine.fail_rate > 0 and random.random() < engine.fail_rate:
            return JSONResponse(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, content={"detail": "Chaos fault injected"})
    return await call_next(request)


@app.get("/")
async def home():
    return FileResponse(STATIC_DIR / "index.html")


@app.post("/api/v1/readings", response_model=ReadingOut, status_code=status.HTTP_201_CREATED)
async def ingest_reading(payload: ReadingIn, idempotency_key: str | None = Header(default=None, alias="Idempotency-Key")):
    cached = idem_store.get(idempotency_key)
    if cached:
        return cached
    event = engine.evaluate(payload.sensor_id, payload.city, payload.temp_c, payload.pm25)
    idem_store.set(idempotency_key, event)
    await engine.publish(event)
    return event


@app.get("/api/v1/readings")
async def get_recent(anomalies_only: bool = False, limit: int = 30):
    items = list(engine.history)
    if anomalies_only:
        items = [x for x in items if x["is_anomaly"]]
    return {"count": len(items[-limit:]), "items": items[-limit:]}


@app.get("/api/v1/stream")
async def sse_stream():
    q = engine.subscribe()

    async def event_gen():
        try:
            while True:
                event = await q.get()
                yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
        finally:
            engine.unsubscribe(q)

    return StreamingResponse(event_gen(), media_type="text/event-stream")


@app.websocket("/ws/sensors")
async def websocket_stream(ws: WebSocket):
    await ws.accept()
    q = engine.subscribe()
    try:
        while True:
            event = await q.get()
            await ws.send_json(event)
    except WebSocketDisconnect:
        engine.unsubscribe(q)


@app.post("/admin/chaos")
async def update_chaos(cfg: ChaosConfig):
    engine.fail_rate = cfg.fail_rate
    engine.latency_ms = cfg.latency_ms
    return {"status": "updated", "fail_rate": cfg.fail_rate, "latency_ms": cfg.latency_ms}
