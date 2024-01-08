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
  // Add "d-none" class to the button
  startTrainingButton.classList.add("d-none");
  stopTrainingButton.classList.remove("d-none");
} else {
  console.log("Running mode");
  // Remove "d-none" class from the button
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
  // get value from the "training-cars" input
  const trainingCars = document.getElementById("training-cars").value;
  localStorage.setItem("totalCars", trainingCars);
  localStorage.setItem("trainingMode", true);

  location.reload();
};

const stopTraining = () => {
  localStorage.removeItem("trainingMode");
  localStorage.setItem("totalCars", 1);
  // Set the number of cars to 1 on the "training-cars" input
  document.getElementById("training-cars").value = 1;

  location.reload();
};

// Show discard button only if there is a best brain
if (localStorage.getItem("bestBrain")) {
  document.getElementById("discard-button").classList.remove("d-none");
}

/**
 * Generate obstacles on the course
 *
 * @param {integer} trainingCars
 * @returns
 */
function generateCars(trainingCars) {
  trainingCars = trainingCars || 1;

  const cars = [];
  for (let i = 1; i <= trainingCars; i++) {
    cars.push(new Car(road.getLaneCenter(1), 100, 30, 50, "AI"));
  }
  return cars;
}

function animate(time) {
  for (let i = 0; i < traffic.length; i++) {
    traffic[i].update(road.borders, []);
  }
  for (let i = 0; i < cars.length; i++) {
    cars[i].update(road.borders, traffic);
  }
  bestCar = cars.find((c) => c.y == Math.min(...cars.map((c) => c.y)));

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
  displayInputsInTable(
    "output-table-container",
    "output",
    bestCar.brain.levels[1].outputs
  );
}

function displayInputsInTable(tableName, tableAction, biases) {
  const table = document.getElementById(tableName);
  table.innerHTML = ""; // Clear previous contents

  // Add biases to the table
  biases.forEach((bias, index) => {
    const row = document.createElement("tr");
    const cellIndex = document.createElement("td");
    const cellValue = document.createElement("td");

    if (tableAction === "output") {
      cellValue.textContent = bias.toFixed(0);
      switch (index) {
        case 0:
          cellIndex.textContent = "Forward";
          break;
        case 1:
          cellIndex.textContent = "Left";
          break;
        case 2:
          cellIndex.textContent = "Right";
          break;
        case 3:
          cellIndex.textContent = "Reverse";
          break;
      }
    } else {
      cellIndex.textContent = `${tableAction} ${index + 1}`;
      cellValue.textContent = bias.toFixed(4);
    }

    row.appendChild(cellIndex);
    row.appendChild(cellValue);
    table.appendChild(row);
  });
}
