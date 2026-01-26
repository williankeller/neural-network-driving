// --- Canvas Setup ---
const carCanvas = document.getElementById("carCanvas");
const networkCanvas = document.getElementById("networkCanvas");
const carCtx = carCanvas.getContext("2d");
const networkCtx = networkCanvas.getContext("2d");

// --- Dynamic Canvas Sizing ---
function resizeCanvases() {
  const carContainer = carCanvas.parentElement;
  carCanvas.width = carContainer.clientWidth;
  carCanvas.height = carContainer.clientHeight;

  const netPanel = networkCanvas.parentElement;
  networkCanvas.width = netPanel.clientWidth;
  networkCanvas.height = 300;
}
resizeCanvases();
window.addEventListener("resize", resizeCanvases);

// --- Road Setup (centered in canvas) ---
let road = new Road(carCanvas.width / 2, carCanvas.width * 0.45);

// --- State ---
let generationCount = parseInt(localStorage.getItem("generation") || "1");
let bestDistance = 0;
let cars = [];
let bestCar;
let traffic = [];
const lossHistory = [];
const MAX_LOSS_POINTS = 300;

// --- Settings from UI ---
function getCarCount() {
  return parseInt(document.getElementById("carCount").value) || 100;
}

function getMutationRate() {
  return parseInt(document.getElementById("mutationRate").value) / 100;
}

// --- UI References ---
const genCountEl = document.getElementById("genCount");
const aliveCountEl = document.getElementById("aliveCount");
const bestDistanceEl = document.getElementById("bestDistance");
const lossValueEl = document.getElementById("lossValue");
const lossBadge = document.getElementById("lossBadge");
const saveBtn = document.getElementById("saveBtn");
const discardBtn = document.getElementById("discardBtn");
const restartBtn = document.getElementById("restartBtn");
const mutationSlider = document.getElementById("mutationRate");
const mutationValueEl = document.getElementById("mutationValue");
const tempSlider = document.getElementById("temperature-slider");
const tempValueEl = document.getElementById("temperature-value");
const lrSlider = document.getElementById("learning-rate-slider");
const lrValueEl = document.getElementById("learning-rate-value");
const lrRow = document.getElementById("lr-row");
const learningModeSelect = document.getElementById("learning-mode");
const lossSection = document.getElementById("loss-section");

// --- Output indicator elements ---
const outputIndicators = [
  document.getElementById("out-forward"),
  document.getElementById("out-left"),
  document.getElementById("out-right"),
  document.getElementById("out-reverse"),
];
const outputValues = [
  document.getElementById("val-forward"),
  document.getElementById("val-left"),
  document.getElementById("val-right"),
  document.getElementById("val-reverse"),
];

// --- Car Generation ---
function generateCars(count) {
  const arr = [];
  for (let i = 0; i < count; i++) {
    arr.push(new Car(road.getLaneCenter(1), 100, 30, 50, "AI"));
  }
  return arr;
}

// --- Traffic Generation ---
function generateTraffic() {
  return [
    new Car(road.getLaneCenter(1), -100, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -300, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -300, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -500, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -500, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -700, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -700, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -900, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -900, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -1100, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -1100, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -1300, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -1300, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -1500, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -1500, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -1700, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -1700, 30, 50, "DUMMY", 2),
  ];
}

// --- Initialize ---
function init() {
  road = new Road(carCanvas.width / 2, carCanvas.width * 0.45);
  const count = getCarCount();
  cars = generateCars(count);
  traffic = generateTraffic();
  bestCar = cars[0];
  bestDistance = 0;

  if (localStorage.getItem("bestBrain")) {
    for (let i = 0; i < cars.length; i++) {
      cars[i].brain = JSON.parse(localStorage.getItem("bestBrain"));
      if (i !== 0) {
        NeuralNetwork.mutate(cars[i].brain, getMutationRate());
      }
    }
  }

  genCountEl.textContent = generationCount;
}

// --- Restart (no page reload) ---
function restart() {
  generationCount++;
  localStorage.setItem("generation", generationCount);
  lossHistory.length = 0;
  init();
}

// --- Save / Discard ---
function save() {
  localStorage.setItem("bestBrain", JSON.stringify(bestCar.brain));
  // Visual feedback
  saveBtn.textContent = "\u2713 Saved!";
  saveBtn.style.background = "linear-gradient(135deg, #00ff88, #00f5ff)";
  saveBtn.style.color = "#0a0a0f";
  saveBtn.style.border = "none";
  setTimeout(() => {
    saveBtn.textContent = "Save Best";
    saveBtn.style.background = "";
    saveBtn.style.color = "";
    saveBtn.style.border = "";
  }, 1500);
}

function discard() {
  localStorage.removeItem("bestBrain");
  localStorage.removeItem("generation");
  generationCount = 1;
  init();
}

// --- Button Handlers ---
saveBtn.addEventListener("click", save);
discardBtn.addEventListener("click", discard);
restartBtn.addEventListener("click", restart);

// --- Mutation Rate Slider ---
mutationSlider.addEventListener("input", () => {
  mutationValueEl.textContent = mutationSlider.value + "%";
});

// --- Temperature ---
tempSlider.addEventListener("input", () => {
  Car.temperature = parseFloat(tempSlider.value);
  tempValueEl.textContent = parseFloat(tempSlider.value).toFixed(2);
});

// --- Learning Rate ---
lrSlider.addEventListener("input", () => {
  Car.learningRate = parseFloat(lrSlider.value);
  lrValueEl.textContent = parseFloat(lrSlider.value).toFixed(3);
});

// --- Learning Mode ---
function applyLearningMode(mode) {
  if (mode === "backprop") {
    Car.useBackprop = true;
    lrRow.classList.remove("hidden");
    lossSection.classList.remove("hidden");
    lossBadge.classList.remove("hidden");
    lossHistory.length = 0;
  } else {
    Car.useBackprop = false;
    lrRow.classList.add("hidden");
    lossSection.classList.add("hidden");
    lossBadge.classList.add("hidden");
  }
}

learningModeSelect.addEventListener("change", () => {
  const mode = learningModeSelect.value;
  localStorage.setItem("learningMode", mode);
  applyLearningMode(mode);
});

// Restore saved learning mode
const savedMode = localStorage.getItem("learningMode") || "evolution";
learningModeSelect.value = savedMode;
applyLearningMode(savedMode);

// --- Update Output Indicators ---
function updateOutputIndicators(outputs, softmaxProbs) {
  if (!outputs) return;

  const labels = ["forward", "left", "right", "reverse"];
  for (let i = 0; i < 4; i++) {
    const val = outputs[i];
    const el = outputIndicators[i];
    const valEl = outputValues[i];

    if (val > 0.5) {
      el.classList.add("active");
    } else {
      el.classList.remove("active");
    }
    valEl.textContent = val.toFixed(2);
  }

  // Update softmax bars
  if (softmaxProbs && softmaxProbs.length === 4) {
    for (let i = 0; i < 4; i++) {
      const pct = (softmaxProbs[i] * 100).toFixed(1);
      const bar = document.getElementById("sm-bar-" + i);
      const pctEl = document.getElementById("sm-pct-" + i);
      if (bar) bar.style.width = pct + "%";
      if (pctEl) pctEl.textContent = pct + "%";
    }
  }
}

// --- Loss Curve Drawing ---
function drawLossCurve(ctx, history) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0a0a0f";
  ctx.fillRect(0, 0, width, height);

  if (history.length < 2) {
    ctx.fillStyle = "#555566";
    ctx.font = "12px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("Waiting for data\u2026", width / 2, height / 2);
    return;
  }

  const padding = 10;
  const maxLoss = Math.max(...history, 0.01);

  // Grid lines
  ctx.strokeStyle = "#1a1a25";
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= 4; i++) {
    const y = padding + (i / 4) * (height - 2 * padding);
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  // Loss curve
  ctx.beginPath();
  ctx.strokeStyle = "#00ff88";
  ctx.lineWidth = 1.5;
  ctx.shadowColor = "#00ff88";
  ctx.shadowBlur = 4;

  for (let i = 0; i < history.length; i++) {
    const x = padding + (i / (history.length - 1)) * (width - 2 * padding);
    const y =
      height - padding - (history[i] / maxLoss) * (height - 2 * padding);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Label
  ctx.fillStyle = "#8888aa";
  ctx.font = "10px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";
  ctx.fillText(
    "Loss: " + history[history.length - 1].toFixed(4),
    padding + 2,
    padding + 10
  );
}

// --- Animation Loop ---
function animate(time) {
  // Update traffic
  for (let i = 0; i < traffic.length; i++) {
    traffic[i].update(road.borders, []);
  }

  // Update cars
  for (let i = 0; i < cars.length; i++) {
    cars[i].update(road.borders, traffic);
  }

  // Find best car (furthest forward = smallest y)
  bestCar = cars.find((c) => c.y === Math.min(...cars.map((c) => c.y)));

  // Track stats
  const alive = cars.filter((c) => !c.collision).length;
  const dist = Math.round(-bestCar.y + 100);
  if (dist > bestDistance) bestDistance = dist;

  aliveCountEl.textContent = alive;
  bestDistanceEl.textContent = bestDistance;

  // Track loss in backprop mode
  if (Car.useBackprop && bestCar.lastLoss > 0) {
    lossHistory.push(bestCar.lastLoss);
    if (lossHistory.length > MAX_LOSS_POINTS) {
      lossHistory.shift();
    }
    lossValueEl.textContent = bestCar.lastLoss.toFixed(4);
  }

  // --- Draw car canvas ---
  carCanvas.height = carCanvas.parentElement.clientHeight;
  carCanvas.width = carCanvas.parentElement.clientWidth;

  // Recenter road if canvas resized
  road.x = carCanvas.width / 2;
  road.left = road.x - road.width / 2;
  road.right = road.x + road.width / 2;
  road.borders[0][0].x = road.left;
  road.borders[0][1].x = road.left;
  road.borders[1][0].x = road.right;
  road.borders[1][1].x = road.right;

  carCtx.save();
  carCtx.translate(0, -bestCar.y + carCanvas.height * 0.7);

  road.draw(carCtx);

  // Draw traffic
  for (let i = 0; i < traffic.length; i++) {
    traffic[i].draw(carCtx, "#ff00aa");
  }

  // Draw all cars (transparent)
  carCtx.globalAlpha = 0.2;
  for (let i = 0; i < cars.length; i++) {
    cars[i].draw(carCtx, "#00f5ff");
  }

  // Draw best car (opaque, with sensor)
  carCtx.globalAlpha = 1;
  bestCar.draw(carCtx, "#00f5ff", true);

  carCtx.restore();

  // --- Draw network canvas ---
  const netWidth = networkCanvas.parentElement.clientWidth;
  const netHeight = 300;
  networkCanvas.width = netWidth;
  networkCanvas.height = netHeight;

  networkCtx.fillStyle = "#12121a";
  networkCtx.fillRect(0, 0, netWidth, netHeight);

  networkCtx.lineDashOffset = -time / 50;
  Visualizer.drawNetwork(networkCtx, bestCar.brain, netWidth, netHeight);

  // --- Update UI ---
  const lastLevel = bestCar.brain.levels[bestCar.brain.levels.length - 1];
  updateOutputIndicators(lastLevel.outputs, bestCar.brain.softmaxOutputs);

  // Draw loss curve if in backprop mode
  if (Car.useBackprop) {
    const lossCanvas = document.getElementById("lossCanvas");
    if (lossCanvas) {
      const lossCtx = lossCanvas.getContext("2d");
      lossCanvas.width = lossCanvas.parentElement.clientWidth - 40;
      lossCanvas.height = 100;
      drawLossCurve(lossCtx, lossHistory);
    }
  }

  requestAnimationFrame(animate);
}

// --- Start ---
init();
animate();
