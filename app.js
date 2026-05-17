// =====================================================
// app.js
// =====================================================

const broker =
"wss://broker.emqx.io:8084/mqtt";

const topic =
"invernadero/fco";

const client =
mqtt.connect(broker);

// =====================================================
// HISTORIAL
// =====================================================

let history = {

temperatura: [],
humedad: [],
gases: [],
radiacion: []

};

let records = [];

// =====================================================
// CHARTS
// =====================================================

let tempChart;
let humChart;
let gasChart;
let radChart;

// =====================================================
// MAPA
// =====================================================

let map;
let marker;
let routePath;

let gpsPath = [];

// =====================================================
// MQTT
// =====================================================

client.on("connect", () => {

updateStatus(
"Conectado",
"#16a34a"
);

client.subscribe(topic);

});

client.on("close", () => {

updateStatus(
"Desconectado",
"#dc2626"
);

});

client.on("error", () => {

updateStatus(
"Error",
"#dc2626"
);

});

client.on(
"message",
(topic, message) => {

try{

const data =
JSON.parse(
message.toString()
);

updateData(data);

}catch(e){

console.log(
"ERROR JSON"
);

}

});

// =====================================================
// STATUS
// =====================================================

function updateStatus(text,color){

document.getElementById(
"connectionStatus"
).textContent = text;

document.getElementById(
"connectionDot"
).style.background =
color;

}

// =====================================================
// UPDATE DATA
// =====================================================

function updateData(data){

setText("temperatura",data.t);
setText("humedad",data.h);
setText("gases",data.g);
setText("radiacion_solar",data.r);

setText("latitud",data.lat);
setText("longitud",data.lon);
setText("altitud",data.alt + " m");
setText("satelites",data.sat);
setText("fecha",data.f);
setText("hora",data.hr);

document.getElementById(
"lastUpdate"
).textContent =
new Date().toLocaleTimeString();

// HISTORIAL

addHistory(
"temperatura",
Number(data.t)
);

addHistory(
"humedad",
Number(data.h)
);

addHistory(
"gases",
Number(data.g)
);

addHistory(
"radiacion",
Number(data.r)
);

// RECORDS

records.push({

fecha:data.f,
hora:data.hr,

temperatura:data.t,
humedad:data.h,
gases:data.g,
radiacion:data.r,

latitud:data.lat,
longitud:data.lon,
altitud:data.alt,

satelites:data.sat

});

// CHARTS

updateCharts();

// MAPA

drawGPS(
data.lat,
data.lon
);

// ALERTAS

checkAlerts(data);

}

// =====================================================
// ALERTAS
// =====================================================

function checkAlerts(data){

const tempMax =
Number(
document.getElementById("tempMax").value
);

const humMin =
Number(
document.getElementById("humMin").value
);

const gasMax =
Number(
document.getElementById("gasMax").value
);

const radMax =
Number(
document.getElementById("radMax").value
);

const alerts =
document.getElementById(
"alertsContainer"
);

alerts.innerHTML = "";

let danger = false;

if(data.t > tempMax){

danger = true;

alerts.innerHTML +=

`<div class="dangerAlert">

⚠ Temperatura alta:
${data.t} °C

</div>`;

}

if(data.h < humMin){

danger = true;

alerts.innerHTML +=

`<div class="warningAlert">

⚠ Humedad baja:
${data.h} %

</div>`;

}

if(data.g > gasMax){

danger = true;

alerts.innerHTML +=

`<div class="dangerAlert">

⚠ Gases elevados:
${data.g}

</div>`;

}

if(data.r > radMax){

danger = true;

alerts.innerHTML +=

`<div class="warningAlert">

⚠ Radiación elevada:
${data.r}

</div>`;

}

if(!danger){

alerts.innerHTML =

`<p class="okAlert">

✅ Condiciones óptimas

</p>`;

}

}

// =====================================================
// DOM
// =====================================================

function setText(id,value){

const el =
document.getElementById(id);

if(el){

el.textContent = value;

}

}

// =====================================================
// HISTORIAL
// =====================================================

function addHistory(key,value){

if(isNaN(value)) return;

history[key].push(value);

if(history[key].length > 20){

history[key].shift();

}

}

// =====================================================
// CREATE CHART
// =====================================================

function createChart(id,label,color){

return new Chart(

document.getElementById(id),

{

type:"line",

data:{

labels:[],

datasets:[{

label:label,

data:[],

borderColor:color,

backgroundColor:color,

tension:0.4

}]

},

options:{

responsive:true,

plugins:{

legend:{

labels:{

color:"white"

}

}

},

scales:{

x:{

ticks:{
color:"white"
}

},

y:{

ticks:{
color:"white"
}

}

}

}

}

);

}

// =====================================================
// INIT CHARTS
// =====================================================

function initCharts(){

tempChart =
createChart(
"tempChart",
"Temperatura",
"#facc15"
);

humChart =
createChart(
"humChart",
"Humedad",
"#4ade80"
);

gasChart =
createChart(
"gasChart",
"Gases",
"#38bdf8"
);

radChart =
createChart(
"radChart",
"Radiación Solar",
"#f97316"
);

}

// =====================================================
// UPDATE CHARTS
// =====================================================

function updateCharts(){

const labels =
history.temperatura.map(
(_,i)=>i+1
);

tempChart.data.labels =
labels;

tempChart.data.datasets[0].data =
history.temperatura;

tempChart.update();

humChart.data.labels =
labels;

humChart.data.datasets[0].data =
history.humedad;

humChart.update();

gasChart.data.labels =
labels;

gasChart.data.datasets[0].data =
history.gases;

gasChart.update();

radChart.data.labels =
labels;

radChart.data.datasets[0].data =
history.radiacion;

radChart.update();

}

// =====================================================
// MAPA
// =====================================================

function initMap(){

map = L.map('map').setView(
[19.4326, -99.1332],
15
);

L.tileLayer(
'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
{

attribution:
'© OpenStreetMap'

}

).addTo(map);

marker = L.marker(
[19.4326, -99.1332]
).addTo(map);

routePath = L.polyline(
[],
{
color:'gold',
weight:4
}
).addTo(map);

}

// =====================================================
// GPS
// =====================================================

function drawGPS(lat,lng){

if(!lat || !lng)
return;

const pos = [

parseFloat(lat),
parseFloat(lng)

];

marker.setLatLng(pos);

map.setView(pos,18);

gpsPath.push(pos);

routePath.setLatLngs(gpsPath);

}

// =====================================================
// DOWNLOAD CSV
// =====================================================

function downloadCSV(){

if(records.length === 0){

alert("No hay datos");

return;

}

let csv =
"Fecha,Hora,Temperatura,Humedad,Gases,Radiacion,Latitud,Longitud,Altitud,Satelites\n";

records.forEach(r => {

csv +=
`${r.fecha},${r.hora},${r.temperatura},${r.humedad},${r.gases},${r.radiacion},${r.latitud},${r.longitud},${r.altitud},${r.satelites}\n`;

});

const blob =
new Blob(
[csv],
{
type:"text/csv;charset=utf-8;"
}
);

const url =
URL.createObjectURL(blob);

const link =
document.createElement("a");

link.href = url;

link.download =
"SEMI_Historico.csv";

link.click();

}

// =====================================================
// DOWNLOAD PDF
// =====================================================

function downloadPDF(){

if(records.length === 0){

alert("No hay datos");

return;

}

const { jsPDF } =
window.jspdf;

const doc =
new jsPDF("landscape");

doc.setFontSize(18);

doc.text(
"S.E.M.I Reporte MQTT",
20,
20
);

doc.setFontSize(9);

let y = 40;

// =====================================================
// ENCABEZADOS
// =====================================================

doc.text("Fecha",10,y);

doc.text("Hora",35,y);

doc.text("Temp",60,y);

doc.text("Hum",80,y);

doc.text("Gas",100,y);

doc.text("Rad",120,y);

doc.text("Latitud",145,y);

doc.text("Longitud",175,y);

doc.text("Altitud",210,y);

doc.text("Sat",240,y);

y += 10;

// =====================================================
// DATOS
// =====================================================

records.forEach((r)=>{

doc.text(
String(r.fecha),
10,
y
);

doc.text(
String(r.hora),
35,
y
);

doc.text(
String(r.temperatura),
60,
y
);

doc.text(
String(r.humedad),
80,
y
);

doc.text(
String(r.gases),
100,
y
);

doc.text(
String(r.radiacion),
120,
y
);

doc.text(
String(r.latitud),
145,
y
);

doc.text(
String(r.longitud),
175,
y
);

doc.text(
String(r.altitud),
210,
y
);

doc.text(
String(r.satelites),
240,
y
);

y += 10;

// NUEVA PAGINA

if(y > 180){

doc.addPage();

y = 20;

}

});

doc.save(
"SEMI_Reporte.pdf"
);

}

// =====================================================
// START
// =====================================================

initCharts();

window.onload =
initMap;