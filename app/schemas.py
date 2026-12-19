from pydantic import BaseModel, Field


class ReadingIn(BaseModel):
    sensor_id: str = Field(..., min_length=1)
    city: str = Field(..., min_length=1)
    temp_c: float
    pm25: float = Field(..., ge=0)


class ReadingOut(ReadingIn):
    id: str
    ts: str
    is_anomaly: bool
    alert_reason: str | None = None


class ChaosConfig(BaseModel):
    fail_rate: float = Field(0.0, ge=0.0, le=1.0)
    latency_ms: int = Field(0, ge=0, le=10000)
