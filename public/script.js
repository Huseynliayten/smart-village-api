const darkBtn =
document.getElementById("darkBtn");
darkBtn.addEventListener("click",()=>{
document.body.classList.toggle("dark");
if(
document.body.classList.contains("dark")
){
darkBtn.innerHTML =
"☀ Light Mode";
}
else{
darkBtn.innerHTML =
"🌙 Dark Mode";
}
});
function generateVillageData(){
return{
temperature:
(20 + Math.random()*15).toFixed(1),
humidity:
(40 + Math.random()*40).toFixed(1),
soil:
(30 + Math.random()*60).toFixed(1),
water:
(50 + Math.random()*50).toFixed(1),
solar:
(1 + Math.random()*8).toFixed(1)
};
}
const labels = [];
const tempData = [];
const ctx =
document.getElementById("sensorChart");
const chart =
new Chart(ctx,{
type:"line",
data:{
labels,
datasets:[{
label:"Temperatur °C",
data:tempData,
borderWidth:3,
fill:true,
tension:0.4
}]
},
options:{
responsive:true
}
});
function updateDashboard(){
const data =
generateVillageData();
document.getElementById("temp")
.innerHTML =
data.temperature + " °C";
document.getElementById("humidity")
.innerHTML =
data.humidity + " %";
document.getElementById("soil")
.innerHTML =
data.soil + " %";
document.getElementById("water")
.innerHTML =
data.water + " %";
document.getElementById("solar")
.innerHTML =
data.solar + " kWh";
if(data.soil < 40){
document.getElementById("irrigation")
.innerHTML = "ON";
document.getElementById("aiMessage")
.innerHTML =
"🚿 Torpaq qurudur. Suvarma tövsiyə olunur.";
}
else if(data.soil < 60){
document.getElementById("irrigation")
.innerHTML = "Standby";
document.getElementById("aiMessage")
.innerHTML =
"⚠ Torpaq rütubəti orta səviyyədədir.";
}
else{
document.getElementById("irrigation")
.innerHTML = "OFF";
document.getElementById("aiMessage")
.innerHTML =
"✅ Torpaq kifayət qədər nəmdir.";
}
fetch("/api/sensors/override",{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({
temperature:Number(data.temperature),
humidity:Number(data.humidity),
soil:Number(data.soil),
water:Number(data.water),
solar:Number(data.solar),
manualOverride:true
})
}).catch(()=>{});
labels.push(
new Date().toLocaleTimeString()
);
tempData.push(
Number(data.temperature)
);
if(labels.length > 15){
labels.shift();
tempData.shift();
}
chart.update();
}
setInterval(
updateDashboard,
3000
);
updateDashboard();
const villageCenter =
[39.0833,46.6500];
const map =
L.map("map")
.setView(villageCenter,15
);
L.tileLayer(
"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
{
attribution:"© OpenStreetMap"
}
).addTo(map);
L.marker([39.0833,46.6500])
.addTo(map)
.bindPopup("🌾 Smart Village Mərkəzi");
L.marker([39.0825,46.6480])
.addTo(map)
.bindPopup("💧 Su Quyusu");
L.marker([39.0840,46.6515])
.addTo(map)
.bindPopup("🏢 İdarəetmə Mərkəzi");
map.on("click",function(e){
const lat =
e.latlng.lat;
const lng =
e.latlng.lng;
const temperature =
(25 + (lat - 39.08) * 100).toFixed(1);
const humidity =
(60 + (lng - 46.65) * 50).toFixed(1);
const soil =
(50 + Math.random()*30).toFixed(1);
const solar =
(1 + Math.random()*8).toFixed(1);
L.popup()
.setLatLng(e.latlng)
.setContent(
`
<h3>📍 Sensor Məlumatı</h3>
<p>🌡 Temperatur:
${temperature} °C</p>
<p>💧 Rütubət:
${humidity} %</p>
<p>🌱 Torpaq Nəmliyi:
${soil} %</p>
<p>☀ Günəş Enerjisi:
${solar} kWh</p>
`
)
.openOn(map);
});
const houses = [
{
name:"Ağalı Ev 01",
price:"125000",
area:"120",
land:"6",
rooms:"3 otaq",
type:"həyət evi",
status:"satılır",
image:"https://cdn.ev10.az/uploaded_images/medium_quality/c115e95f6e964eacb6bac381e104afb5.webp"
},
{
name:"Ağalı Ev 02",
price:"150000",
area:"145",
land:"8",
rooms:"4 otaq",
type:"villa",
status:"satılıb",
image:"https://asgroup.az/storage/778/conversions/AT4U4924-lg.jpg"
},
{
name:"Ağalı Ev 03",
price:"138000",
area:"130",
land:"7",
rooms:"3 otaq",
type:"həyət evi",
status:"satılır",
image:"https://axar.az/media/2022/01/25/agali-kend.jpg"
},
{
name:"Ağalı Ev 04",
price:"175000",
area:"165",
land:"10",
rooms:"5 otaq",
type:"villa",
status:"satılır",
image:"https://sumqayitxeber.com/files/uploads/2021/11/1636709918_1636708468_030900029577.jpeg"
},
{
name:"Ağalı Ev 05",
price:"98000",
area:"95",
land:"4",
rooms:"2 otaq",
type:"həyət evi",
status:"satılır",
image:"https://images.unsplash.com/photo-1568605114967-8130f3a36994"
},
{
name:"Ağalı Ev 06",
price:"210000",
area:"190",
land:"12",
rooms:"6 otaq",
type:"villa",
status:"satılır",
image:"https://images.unsplash.com/photo-1570129477492-45c003edd2be"
},
{
name:"Ağalı Ev 07",
price:"115000",
area:"110",
land:"5",
rooms:"3 otaq",
type:"kottec",
status:"satılıb",
image:"https://images.unsplash.com/photo-1512917774080-9991f1c4c750"
},
{
name:"Ağalı Ev 08",
price:"165000",
area:"150",
land:"9",
rooms:"4 otaq",
type:"villa",
status:"satılır",
image:"https://images.unsplash.com/photo-1600585154526-990dced4db0d"
}
];
const searchInput =
document.getElementById("houseSearch");
const searchResults =
document.getElementById("searchResults");
const typeFilter =
document.getElementById("typeFilter");
const roomFilter =
document.getElementById("roomFilter");
function showDetails(name){
const house =
houses.find(
h => h.name === name
);
if(house){
alert(
`${house.name}
Qiymət: ${house.price} AZN
Sahə: ${house.area} m²
Torpaq: ${house.land} sot
Otaq: ${house.rooms}
Status: ${house.status}`
);
}
}
function displayHouses(list){
if(searchResults) searchResults.innerHTML = "";
if(list.length === 0){
if(searchResults) searchResults.innerHTML =
`
<div class="no-result">
❌ Uyğun ev tapılmadı
</div>
`;
return;
}
list.forEach(house=>{
searchResults.innerHTML +=
`
<div class="search-house">
<img src="${house.image}">
<div class="search-house-content">
<h3>${house.name}</h3>
<p><b>Növ:</b>
${house.type}</p>
<p><b>Qiymət:</b>
${house.price} AZN</p>
<p><b>Sahə:</b>
${house.area} m²</p>
<p><b>Torpaq:</b>
${house.land} sot</p>
<p><b>Otaq:</b>
${house.rooms}</p>
<p><b>Status:</b>
${house.status}</p>
<button
class="details-btn"
onclick="showDetails('${house.name}')"
>
Ətraflı Bax
</button>
</div>
</div>
`;
});
}
if(searchResults) searchResults.innerHTML =
`
<div class="no-result">
🔍 Ev axtarmaq üçün məlumat daxil edin
</div>
`;
function filterHouses(){
const value =
searchInput.value
.toLowerCase()
.trim();
const selectedType =
typeFilter.value
.toLowerCase();
const selectedRoom =
roomFilter.value
.toLowerCase();
const filtered =
houses.filter(house=>{
const matchSearch =
value === "" ||
house.name.toLowerCase().includes(value) ||
house.price.includes(value) ||
house.area.includes(value) ||
house.land.includes(value) ||
house.rooms.toLowerCase().includes(value) ||
house.type.toLowerCase().includes(value) ||
house.status.toLowerCase().includes(value);
const matchType =
selectedType === "" ||
house.type.toLowerCase() === selectedType;
const matchRoom =
selectedRoom === "" ||
house.rooms.toLowerCase() === selectedRoom;
return (
matchSearch &&
matchType &&
matchRoom
);
});
displayHouses(filtered);
}
if(searchInput) searchInput.addEventListener(
"keyup",
filterHouses
);
if(typeFilter) typeFilter.addEventListener(
"change",
filterHouses
);
if(roomFilter) roomFilter.addEventListener(
"change",
filterHouses
);
const counters =
document.querySelectorAll(
".stat-card p"
);
function runCounter(){
counters.forEach(counter=>{
const target =
parseInt(
counter.innerText
);
if(isNaN(target)) return;
let count = 0;
const speed =
target / 50;
const update = ()=>{
count += speed;
if(count < target){
counter.innerText =
Math.floor(count);
requestAnimationFrame(
update
);
}
else{
counter.innerText =
target;
}
};
update();
});
}
runCounter();
function updateFooterTime(){
  const footer = document.querySelector(".copyright p");
  if(!footer) return;

  const formatted = new Date().toLocaleString("az-AZ", {
    timeZone: "Asia/Baku",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });

  footer.textContent = "© 2026 Smart Village Management System | " + formatted;
}
setInterval(
updateFooterTime,
1000
);
updateFooterTime();
function calculateAveragePrice(){
const total =
houses.reduce(
(sum,house)=>
sum + Number(house.price),
0
);
const avg =
Math.floor(
total / houses.length
);
const avgEl = document.getElementById("avgPrice"); if(avgEl) avgEl.innerText =
avg.toLocaleString()
+
" AZN";
}
calculateAveragePrice();

async function updateEnergyCards() {
  const cards = document.querySelectorAll(".energy-section .energy-value");
  if (!cards.length) return;

  try {
    const response = await fetch("/api/energy", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("HTTP " + response.status);
    }

    const data = await response.json();
    const solar = Number(data.solarKwh);
    const battery = Number(data.batteryPct);
    const homes = Number(data.homesKwh);
    const streetLights = Number(data.streetLightsKwh);

    if (cards[0] && Number.isFinite(solar)) cards[0].textContent = `${solar} kWh`;
    if (cards[1] && Number.isFinite(battery)) cards[1].textContent = `${battery}%`;
    if (cards[2] && Number.isFinite(homes)) cards[2].textContent = `${homes} kWh`;
    if (cards[3] && Number.isFinite(streetLights)) cards[3].textContent = `${streetLights} kWh`;
  } catch (err) {
    console.error("Energy API sync error:", err);
  }
}

updateEnergyCards();
setInterval(() => {
  updateEnergyCards().catch((err) => console.error(err));
}, 3000);

