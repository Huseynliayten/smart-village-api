from typing import Literal
from pydantic import BaseModel, Field


class SensorOverrideRequest(BaseModel):
    soil: float | None = Field(default=None, ge=0, le=100)


class HouseStatusRequest(BaseModel):
    status: Literal["Active", "Standby", "Maintenance"]
