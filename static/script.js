const darkBtn = document.getElementById("darkBtn");
darkBtn?.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  darkBtn.textContent = document.body.classList.contains("dark") ? "☀️ Light Mode" : "🌙 Dark Mode";
});

const houses = [
  { name: "Ağalı Ev 01", price: 125000, area: 120, rooms: "3 otaq", type: "hayat evi", status: "satılır", image: "https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800" },
  { name: "Ağalı Ev 02", price: 150000, area: 145, rooms: "4 otaq", type: "villa", status: "satılır", image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800" },
  { name: "Ağalı Ev 03", price: 138000, area: 130, rooms: "3 otaq", type: "hayat evi", status: "satılıb", image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800" },
  { name: "Ağalı Ev 04", price: 175000, area: 165, rooms: "5 otaq", type: "kottec", status: "satılır", image: "https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800" }
];

function showDetails(name) {
  const h = houses.find(x => x.name === name);
  if (h) alert(`${h.name}\nQiymət: ${h.price.toLocaleString()} AZN\nSahə: ${h.area} m²\nOtaq: ${h.rooms}\nStatus: ${h.status}`);
}

function displayHouses(list) {
  const grid = document.getElementById("houseGrid");
  if (!grid) return;
  grid.innerHTML = list.map(h => `
    <div class="house-card">
      <img src="${h.image}" alt="${h.name}">
      <div class="house-content">
        <h3>${h.name}</h3>
        <p><strong>Qiymət:</strong> ${h.price.toLocaleString()} AZN</p>
        <p><strong>Sahə:</strong> ${h.area} m²</p>
        <p><strong>Otaq:</strong> ${h.rooms}</p>
        <p><strong>Status:</strong> <span class="status ${h.status === "satılır" ? "sale" : "sold"}">${h.status}</span></p>
        <button class="details-btn" type="button" onclick="showDetails('${h.name}')">Ətraflı Bax</button>
      </div>
    </div>
  `).join("");
}

function filterHouses() {
  const q = (document.getElementById("houseSearch")?.value || "").toLowerCase().trim();
  const typeVal = (document.getElementById("typeFilter")?.value || "").toLowerCase();
  const roomVal = (document.getElementById("roomFilter")?.value || "").toLowerCase();
  const filtered = houses.filter(h =>
    (!q || `${h.name} ${h.price} ${h.area} ${h.rooms} ${h.type} ${h.status}`.toLowerCase().includes(q)) &&
    (!typeVal || h.type === typeVal) &&
    (!roomVal || h.rooms === roomVal)
  );
  displayHouses(filtered);
  const res = document.getElementById("searchResults");
  if (res) res.innerHTML = `<p style="margin-top:10px;font-weight:600;">Tapılan ev sayı: ${filtered.length}</p>`;
}

document.getElementById("houseSearch")?.addEventListener("input", filterHouses);
document.getElementById("typeFilter")?.addEventListener("change", filterHouses);
document.getElementById("roomFilter")?.addEventListener("change", filterHouses);
displayHouses(houses);

const avgPriceEl = document.getElementById("avgPrice");
if (avgPriceEl) {
  const avg = Math.floor(houses.reduce((s, h) => s + h.price, 0) / houses.length);
  avgPriceEl.innerText = `${avg.toLocaleString()} AZN`;
}

if (typeof L !== "undefined" && document.getElementById("map")) {
  const map = L.map("map").setView([39.0833, 46.65], 15);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(map);
  L.marker([39.0833, 46.65]).addTo(map).bindPopup("🌾 Smart Village Mərkəz");
  L.marker([39.0825, 46.648]).addTo(map).bindPopup("💧 Su Quyusu");
  L.marker([39.0848, 46.6515]).addTo(map).bindPopup("🏛️ İdarəetmə Mərkəzi");
}

const labels = [];
const tempData = [];
const chartCanvas = document.getElementById("sensorChart");
const chart = chartCanvas && typeof Chart !== "undefined" ? new Chart(chartCanvas.getContext("2d"), {
  type: "line",
  data: { labels, datasets: [{ label: "Temperatur °C", data: tempData, borderColor: "#2e7d32", backgroundColor: "rgba(46,125,50,0.15)", fill: true, tension: 0.4 }] },
  options: { responsive: true, animation: false }
}) : null;

function applyReading(e) {
  const tempEl = document.getElementById("temp");
  if (tempEl) tempEl.innerText = `${e.temp_c} °C`;
  const soilEl = document.getElementById("soil");
  if (soilEl) soilEl.innerText = `PM2.5: ${e.pm25}`;
  const irrEl = document.getElementById("irrigation");
  if (irrEl) irrEl.innerText = e.is_anomaly ? "ALERT" : "ON";
  if (chart) {
    labels.push(new Date(e.ts || Date.now()).toLocaleTimeString());
    tempData.push(Number(e.temp_c));
    if (labels.length > 15) { labels.shift(); tempData.shift(); }
    chart.update();
  }
}

async function setChaos(fail_rate, latency_ms) {
  const r = await fetch("/admin/chaos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fail_rate, latency_ms }) });
  const d = await r.json();
  const info = document.getElementById("chaosInfo");
  if (info) info.textContent = `Chaos: fail_rate=${d.fail_rate}, latency_ms=${d.latency_ms}`;
}

async function sendAnomalyTest() {
  const r = await fetch("/api/v1/readings", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": "ui-" + Date.now() },
    body: JSON.stringify({ sensor_id: "AGALI-PM-01", city: "Ağalı", temp_c: 28.5, pm25: 64.0 })
  });
  if (r.ok) applyReading(await r.json());
  else alert(`Cavab: ${r.status}`);
}

async function startStream() {
  try {
    const r = await fetch("/api/v1/readings?limit=10");
    if (r.ok) (await r.json()).items.forEach(applyReading);
  } catch (_) {}
  const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws/sensors`);
  const st = document.getElementById("wsStatus");
  ws.onopen = () => { if (st) st.textContent = "WS: Aktiv"; };
  ws.onclose = () => { if (st) st.textContent = "WS: Kəsildi"; };
  ws.onmessage = (m) => applyReading(JSON.parse(m.data));
}
startStream();
