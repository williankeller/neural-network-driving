const carCanvas = document.getElementById("carCanvas");
carCanvas.width = 200;

const sideColumn = document.getElementById("network-config");
const networkCanvas = document.getElementById("networkCanvas");
networkCanvas.width = sideColumn.offsetWidth;

const dangerColor = getComputedStyle(document.documentElement)
  .getPropertyValue("--bs-danger")
  .trim();
const primaryColor = getComputedStyle(document.documentElement)
  .getPropertyValue("--bs-primary")
  .trim();

const carCtx = carCanvas.getContext("2d");
const networkCtx = networkCanvas.getContext("2d");

const road = new Road(carCanvas.width / 2, carCanvas.width * 0.9);

const isTraining = () => {
  return localStorage.getItem("trainingMode");
};

const isTrainingMode = isTraining();

const getTotalCars = () => {
  return localStorage.getItem("totalCars") ?? 1;
};

const startTrainingButton = document.getElementById(
  "start-training-mode-button"
);
const stopTrainingButton = document.getElementById("stop-training-mode-button");
if (isTrainingMode) {
  console.log("Training mode with " + getTotalCars() + " cars");
  startTrainingButton.classList.add("d-none");
  stopTrainingButton.classList.remove("d-none");
} else {
  console.log("Running mode");
  startTrainingButton.classList.remove("d-none");
  stopTrainingButton.classList.add("d-none");
}

document.getElementById("training-cars").value = getTotalCars();

const trainingCars = isTrainingMode ? getTotalCars() : 1;
const cars = generateCars(trainingCars);

let bestCar = cars[0];

if (localStorage.getItem("bestBrain")) {
  for (let i = 0; i < cars.length; i++) {
    cars[i].brain = JSON.parse(localStorage.getItem("bestBrain"));
    if (i != 0) {
      NeuralNetwork.mutate(cars[i].brain, 0.1);
    }
  }
}

const traffic = [
  new Car(road.getLaneCenter(1), -100, 30, 50, "DUMMY", 2),
  new Car(road.getLaneCenter(0), -300, 30, 50, "DUMMY", 2),
  new Car(road.getLaneCenter(2), -300, 30, 50, "DUMMY", 2),
  new Car(road.getLaneCenter(0), -500, 30, 50, "DUMMY", 2),
  new Car(road.getLaneCenter(1), -500, 30, 50, "DUMMY", 2),
  new Car(road.getLaneCenter(1), -700, 30, 50, "DUMMY", 2),
  new Car(road.getLaneCenter(2), -700, 30, 50, "DUMMY", 2),
];

// --- Loss tracking for backpropagation mode ---
const lossHistory = [];
const MAX_LOSS_POINTS = 300;

// --- Restore learning mode from localStorage ---
const savedLearningMode = localStorage.getItem("learningMode") || "evolution";
document.getElementById("learning-mode").value = savedLearningMode;
applyLearningMode(savedLearningMode);

animate();

function save() {
  localStorage.setItem("bestBrain", JSON.stringify(bestCar.brain));
}

function discard() {
  localStorage.removeItem("bestBrain");
}

const reloadTraining = () => {
  location.reload();
};

const startTraining = () => {
  const trainingCars = document.getElementById("training-cars").value;
  localStorage.setItem("totalCars", trainingCars);
  localStorage.setItem("trainingMode", true);

  location.reload();
};

const stopTraining = () => {
  localStorage.removeItem("trainingMode");
  localStorage.setItem("totalCars", 1);
  document.getElementById("training-cars").value = 1;

  location.reload();
};

// Show discard button only if there is a best brain
if (localStorage.getItem("bestBrain")) {
  document.getElementById("discard-button").classList.remove("d-none");
}

// --- UI Event Handlers ---

function onTemperatureChange(value) {
  Car.temperature = parseFloat(value);
  document.getElementById("temperature-value").textContent =
    parseFloat(value).toFixed(2);
}

function onLearningRateChange(value) {
  Car.learningRate = parseFloat(value);
  document.getElementById("learning-rate-value").textContent =
    parseFloat(value).toFixed(3);
}

function onLearningModeChange() {
  const mode = document.getElementById("learning-mode").value;
  localStorage.setItem("learningMode", mode);
  applyLearningMode(mode);
}

function applyLearningMode(mode) {
  const lrGroup = document.getElementById("learning-rate-group");
  const lossCurveCard = document.getElementById("loss-curve-card");

  if (mode === "backprop") {
    Car.useBackprop = true;
    lrGroup.style.display = "block";
    lossCurveCard.style.display = "block";
    lossHistory.length = 0;
  } else {
    Car.useBackprop = false;
    lrGroup.style.display = "none";
    lossCurveCard.style.display = "none";
  }
}

// --- Car Generation ---

function generateCars(trainingCars) {
  trainingCars = trainingCars || 1;

  const cars = [];
  for (let i = 1; i <= trainingCars; i++) {
    cars.push(new Car(road.getLaneCenter(1), 100, 30, 50, "AI"));
  }
  return cars;
}

// --- Animation Loop ---

function animate(time) {
  for (let i = 0; i < traffic.length; i++) {
    traffic[i].update(road.borders, []);
  }
  for (let i = 0; i < cars.length; i++) {
    cars[i].update(road.borders, traffic);
  }
  bestCar = cars.find((c) => c.y == Math.min(...cars.map((c) => c.y)));

  // Track loss in backprop mode
  if (Car.useBackprop && bestCar.lastLoss > 0) {
    lossHistory.push(bestCar.lastLoss);
    if (lossHistory.length > MAX_LOSS_POINTS) {
      lossHistory.shift();
    }
  }

  carCanvas.height = window.innerHeight;
  networkCanvas.height = sideColumn.offsetHeight - 80;

  carCtx.save();
  carCtx.translate(0, -bestCar.y + carCanvas.height * 0.7);

  road.draw(carCtx);
  for (let i = 0; i < traffic.length; i++) {
    traffic[i].draw(carCtx, dangerColor);
  }
  carCtx.globalAlpha = 0.2;
  for (let i = 0; i < cars.length; i++) {
    cars[i].draw(carCtx, primaryColor);
  }
  carCtx.globalAlpha = 1;
  bestCar.draw(carCtx, primaryColor, true);

  carCtx.restore();

  networkCtx.lineDashOffset = -time / 50;

  Visualizer.drawNetwork(networkCtx, bestCar.brain);
  requestAnimationFrame(animate);

  // Display data tables
  const lastLevelIndex = bestCar.brain.levels.length - 1;

  displayInputsInTable(
    "input-table-container",
    "Sensor",
    bestCar.brain.levels[0].inputs
  );
  displayInputsInTable(
    "bias-table-container",
    "Bias",
    bestCar.brain.levels[0].biases
  );
  displayOutputTable(
    "output-table-container",
    bestCar.brain.levels[lastLevelIndex].outputs
  );
  displaySoftmaxTable(
    "softmax-table-container",
    bestCar.brain.softmaxOutputs
  );

  // Draw loss curve if in backprop mode
  if (Car.useBackprop) {
    const lossCanvas = document.getElementById("lossCanvas");
    const lossCtx = lossCanvas.getContext("2d");
    lossCanvas.width = lossCanvas.parentElement.offsetWidth - 32;
    drawLossCurve(lossCtx, lossHistory);
  }
}

// --- Display Functions ---

const OUTPUT_LABELS = ["Forward", "Left", "Right", "Reverse"];

function displayInputsInTable(tableName, tableAction, values) {
  const table = document.getElementById(tableName);
  table.innerHTML = "";

  if (!values) return;

  values.forEach((value, index) => {
    const row = document.createElement("tr");
    const cellIndex = document.createElement("td");
    const cellValue = document.createElement("td");

    cellIndex.textContent = `${tableAction} ${index + 1}`;
    cellValue.textContent = value.toFixed(4);

    row.appendChild(cellIndex);
    row.appendChild(cellValue);
    table.appendChild(row);
  });
}

function displayOutputTable(tableName, outputs) {
  const table = document.getElementById(tableName);
  table.innerHTML = "";

  if (!outputs) return;

  outputs.forEach((value, index) => {
    const row = document.createElement("tr");
    const cellLabel = document.createElement("td");
    const cellValue = document.createElement("td");

    cellLabel.textContent = OUTPUT_LABELS[index] || `Output ${index}`;
    // Show continuous sigmoid value (0.00 - 1.00) instead of binary 0/1
    cellValue.textContent = value.toFixed(4);

    // Highlight active outputs (above threshold)
    if (value > 0.5) {
      row.classList.add("table-success");
    }

    row.appendChild(cellLabel);
    row.appendChild(cellValue);
    table.appendChild(row);
  });
}

function displaySoftmaxTable(tableName, probabilities) {
  const table = document.getElementById(tableName);
  table.innerHTML = "";

  if (!probabilities || probabilities.length === 0) return;

  probabilities.forEach((prob, index) => {
    const row = document.createElement("tr");
    const cellLabel = document.createElement("td");
    const cellBar = document.createElement("td");

    cellLabel.textContent = OUTPUT_LABELS[index] || `Action ${index}`;
    cellLabel.style.width = "90px";

    const pct = (prob * 100).toFixed(1);
    const barContainer = document.createElement("div");
    barContainer.className = "prob-bar-bg";
    const bar = document.createElement("div");
    bar.className = "prob-bar";
    bar.style.width = pct + "%";
    barContainer.appendChild(bar);

    const label = document.createElement("small");
    label.textContent = pct + "%";
    label.className = "text-muted";

    cellBar.appendChild(barContainer);
    cellBar.appendChild(label);

    row.appendChild(cellLabel);
    row.appendChild(cellBar);
    table.appendChild(row);
  });
}

// --- Loss Curve Drawing ---

function drawLossCurve(ctx, history) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;

  ctx.clearRect(0, 0, width, height);

  if (history.length < 2) {
    ctx.fillStyle = "#666";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Waiting for data...", width / 2, height / 2);
    return;
  }

  const padding = 10;
  const maxLoss = Math.max(...history, 0.01);

  // Draw grid lines
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= 4; i++) {
    const y = padding + (i / 4) * (height - 2 * padding);
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  // Draw loss curve
  ctx.beginPath();
  ctx.strokeStyle = "#00ff88";
  ctx.lineWidth = 1.5;

  for (let i = 0; i < history.length; i++) {
    const x =
      padding + (i / (history.length - 1)) * (width - 2 * padding);
    const y =
      height -
      padding -
      (history[i] / maxLoss) * (height - 2 * padding);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Label
  ctx.fillStyle = "#aaa";
  ctx.font = "10px Arial";
  ctx.textAlign = "left";
  ctx.fillText(
    "Loss: " + history[history.length - 1].toFixed(4),
    padding + 2,
    padding + 10
  );
}
