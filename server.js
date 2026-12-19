const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let sensorState = {
  temperature: 26.4,
  humidity: 58.2,
  soil: 47.0,
  water: 78.5,
  solar: 5.4,
  manualOverride: false,
  updatedAt: new Date().toISOString()
};

const sensorHistory = [];
const sseClients = new Set();

const houses = [
  { id: 1, name: "Ağalı Ev 01", price: 125000, area: 120, land: 6, rooms: "3 otaq", type: "həyət evi", status: "satılır", solarKw: 5.2, image: "https://cdn.ev10.az/uploaded_images/medium_quality/c115e95f6e964eacb6bac381e104afb5.webp" },
  { id: 2, name: "Ağalı Ev 02", price: 150000, area: 145, land: 8, rooms: "4 otaq", type: "villa", status: "satılıb", solarKw: 6.5, image: "https://asgroup.az/storage/778/conversions/AT4U4924-lg.jpg" },
  { id: 3, name: "Ağalı Ev 03", price: 138000, area: 130, land: 7, rooms: "3 otaq", type: "həyət evi", status: "satılır", solarKw: 5.8, image: "https://axar.az/media/2022/01/25/agali-kend.jpg" },
  { id: 4, name: "Ağalı Ev 04", price: 175000, area: 165, land: 10, rooms: "5 otaq", type: "villa", status: "satılır", solarKw: 7.4, image: "https://sumqayitxeber.com/files/uploads/2021/11/1636709918_1636708468_030900029577.jpeg" },
  { id: 5, name: "Ağalı Ev 05", price: 98000, area: 95, land: 4, rooms: "2 otaq", type: "həyət evi", status: "satılır", solarKw: 4.0, image: "https://images.unsplash.com/photo-1568605114967-8130f3a36994" },
  { id: 6, name: "Ağalı Ev 06", price: 210000, area: 190, land: 12, rooms: "6 otaq", type: "villa", status: "satılır", solarKw: 8.5, image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be" },
  { id: 7, name: "Ağalı Ev 07", price: 115000, area: 110, land: 5, rooms: "3 otaq", type: "kottec", status: "satılıb", solarKw: 4.8, image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750" },
  { id: 8, name: "Ağalı Ev 08", price: 165000, area: 150, land: 9, rooms: "4 otaq", type: "villa", status: "satılır", solarKw: 7.0, image: "https://images.unsplash.com/photo-1600585154526-990dced4db0d" }
];

function evaluateAiIrrigation(sensors) {
  if (sensors.soil < 40) return { irrigation: "ON", level: "alert", message: "🚿 Torpaq qurudur. Avtomatik suvarma aktivləşdirildi." };
  if (sensors.soil < 60) return { irrigation: "Standby", level: "warning", message: "⚠ Torpaq rütubəti orta səviyyədədir. Sistem gözləmədədir." };
  return { irrigation: "OFF", level: "ok", message: "✅ Torpaq kifayət qədər nəmdir. Suvarma tələb olunmur." };
}

function broadcastEvent(eventName, payload) {
  const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) res.write(data);
}

function tickSensors() {
  if (!sensorState.manualOverride) {
    const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
    sensorState = {
      ...sensorState,
      temperature: Number(clamp(sensorState.temperature + (Math.random() - 0.5) * 1.6, 18, 38).toFixed(1)),
      humidity: Number(clamp(sensorState.humidity + (Math.random() - 0.5) * 4, 35, 88).toFixed(1)),
      soil: Number(clamp(sensorState.soil + (Math.random() - 0.5) * 6, 25, 92).toFixed(1)),
      water: Number(clamp(sensorState.water + (Math.random() - 0.5) * 3, 40, 100).toFixed(1)),
      solar: Number(clamp(sensorState.solar + (Math.random() - 0.5) * 1.2, 0.8, 9.8).toFixed(1)),
      updatedAt: new Date().toISOString()
    };
  }
  const ai = evaluateAiIrrigation(sensorState);
  const point = { time: new Date().toLocaleTimeString("az-AZ"), temperature: sensorState.temperature, soil: sensorState.soil, solar: sensorState.solar };
  sensorHistory.push(point);
  if (sensorHistory.length > 20) sensorHistory.shift();
  broadcastEvent("sensors", { sensors: sensorState, ai, point });
}

tickSensors();
setInterval(tickSensors, 3000);

app.get("/api/sensors", (req, res) => res.json({ sensors: sensorState, ai: evaluateAiIrrigation(sensorState) }));
app.get("/api/sensors/history", (req, res) => res.json({ history: sensorHistory }));

app.post("/api/sensors/override", (req, res) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Sor?u g?vd?si (JSON obyekt) t?l?b olunur." });
  }

  const allowedKeys = ["temperature", "humidity", "soil", "water", "solar"];
  const updates = {};

  for (const key of allowedKeys) {
    if (body[key] !== undefined) {
      const num = Number(body[key]);
      if (!Number.isFinite(num)) {
        return res.status(400).json({ error: `"${key}" parametri r?q?m olmal?d?r.` });
      }
      updates[key] = num;
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      error: "Yenil?nm?k ???n ?n az? bir sensor sah?si g?nd?rilm?lidir.",
      allowedKeys
    });
  }

  sensorState = {
    ...sensorState,
    ...updates,
    manualOverride: true,
    updatedAt: new Date().toISOString()
  };

  if (Array.isArray(sensorHistory)) {
    sensorHistory.push({ ...sensorState });
    if (sensorHistory.length > 100) sensorHistory.shift();
  }

  return res.json({
    sensors: sensorState,
    ai: typeof evaluateAiIrrigation === "function" ? evaluateAiIrrigation(sensorState) : null
  });
});

app.get("/api/houses", (req, res) => {
  const q = (req.query.q || "").toLowerCase().trim();
  const type = (req.query.type || "").toLowerCase().trim();
  const rooms = (req.query.rooms || "").toLowerCase().trim();
  const status = (req.query.status || "").toLowerCase().trim();

  const filtered = houses.filter((h) => {
    const matchQ = !q || h.name.toLowerCase().includes(q) || String(h.price).includes(q) || String(h.area).includes(q) || String(h.land).includes(q) || h.rooms.toLowerCase().includes(q) || h.type.toLowerCase().includes(q) || h.status.toLowerCase().includes(q);
    const matchType = !type || h.type.toLowerCase() === type;
    const matchRooms = !rooms || h.rooms.toLowerCase() === rooms;
    const matchStatus = !status || h.status.toLowerCase() === status;
    return matchQ && matchType && matchRooms && matchStatus;
  });

  const avgPrice = houses.length > 0 ? Math.floor(houses.reduce((acc, h) => acc + h.price, 0) / houses.length) : 0;
  res.json({ total: filtered.length, avgPrice, houses: filtered });
});

app.get("/api/houses/:id", (req, res) => {
  const house = houses.find((h) => h.id === Number(req.params.id));
  if (!house) return res.status(404).json({ error: "Ev tapılmadı" });
  res.json(house);
});

app.patch("/api/houses/:id/status", (req, res) => {
  const id = String(req.params.id || "").trim();
  const status = req.body && typeof req.body.status === "string" ? req.body.status.trim() : "";

  if (!status) {
    return res.status(400).json({ error: "status sah?si bo? ola bilm?z." });
  }

  if (typeof houses === "undefined" || !Array.isArray(houses)) {
    return res.status(404).json({ error: "Evl?r siyah?s? tap?lmad?." });
  }

  const house = houses.find((h) => String(h.id) === id);
  if (!house) {
    return res.status(404).json({ error: `ID="${id}" olan ev tap?lmad?.` });
  }

  house.status = status;
  return res.json({ house });
});

app.get("/api/energy", (req, res) => {
  const solarKwh = Number((180 + sensorState.solar * 12 + Math.random() * 15).toFixed(1));
  const homesKwh = Number((110 + Math.random() * 25).toFixed(1));
  const streetLightsKwh = Number((42 + Math.random() * 10).toFixed(1));
  const batteryPct = Math.min(100, Math.max(20, Math.round(70 + sensorState.solar * 2.5)));
  res.json({ solarKwh, batteryPct, homesKwh, streetLightsKwh, gridBalanceKwh: Number((solarKwh - homesKwh - streetLightsKwh).toFixed(1)) });
});

app.get("/api/stats", (req, res) => {
  const avgPrice = Math.floor(houses.reduce((sum, h) => sum + h.price, 0) / houses.length);
  res.json({ totalHouses: 200, population: 850, solarPanels: 180, farmlandHa: 450, waterSensors: 85, iotDevices: 350, avgPrice });
});

app.get("/api/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  sseClients.add(res);
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  req.on("close", () => sseClients.delete(res));
});

app.listen(PORT, () => console.log(`🌾 Smart Village API işləyir: http://localhost:${PORT}`));
