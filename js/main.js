const carCanvas = document.getElementById("carCanvas");
const networkCanvas = document.getElementById("networkCanvas");

function resizeCanvases() {
    const carContainer = carCanvas.parentElement;
    carCanvas.width = carContainer.clientWidth;
    carCanvas.height = carContainer.clientHeight;

    const networkContainer = networkCanvas.parentElement;
    networkCanvas.width = networkContainer.clientWidth;
    networkCanvas.height = 400;
}

resizeCanvases();
window.addEventListener('resize', resizeCanvases);

const carCtx = carCanvas.getContext("2d");
const networkCtx = networkCanvas.getContext("2d");

const road = new Road(carCanvas.width / 2, 200);

let N = parseInt(document.getElementById("carCount").value) || 100;
let mutationAmount = parseInt(document.getElementById("mutationRate").value) / 100 || 0.1;
let generation = parseInt(localStorage.getItem("generation")) || 1;
let bestDistance = parseFloat(localStorage.getItem("bestDistance")) || 0;

document.getElementById("genCount").textContent = generation;
document.getElementById("bestDistance").textContent = Math.round(bestDistance);

let cars = generateCars(N);
let bestCar = cars[0];

if (localStorage.getItem("bestBrain")) {
    for (let i = 0; i < cars.length; i++) {
        cars[i].brain = JSON.parse(localStorage.getItem("bestBrain"));
        if (i !== 0) {
            NeuralNetwork.mutate(cars[i].brain, mutationAmount);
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
    new Car(road.getLaneCenter(0), -900, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -900, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -1100, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -1300, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -1300, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -1500, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -1500, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -1700, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -1900, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -1900, 30, 50, "DUMMY", 2),
];

function generateCars(N) {
    const cars = [];
    for (let i = 0; i < N; i++) {
        cars.push(new Car(road.getLaneCenter(1), 100, 30, 50, "AI"));
    }
    return cars;
}

// Event Listeners
document.getElementById("saveBtn").addEventListener("click", save);
document.getElementById("deleteBtn").addEventListener("click", discard);
document.getElementById("restartBtn").addEventListener("click", restart);

document.getElementById("carCount").addEventListener("change", (e) => {
    N = parseInt(e.target.value) || 100;
});

document.getElementById("mutationRate").addEventListener("input", (e) => {
    mutationAmount = parseInt(e.target.value) / 100;
    document.getElementById("mutationValue").textContent = e.target.value + "%";
});

function save() {
    localStorage.setItem("bestBrain", JSON.stringify(bestCar.brain));
    localStorage.setItem("bestDistance", bestCar.fitness);
    localStorage.setItem("generation", generation);

    // Visual feedback
    const btn = document.getElementById("saveBtn");
    btn.textContent = "Saved!";
    btn.style.background = "linear-gradient(135deg, #00ff88, #00f5ff)";
    setTimeout(() => {
        btn.textContent = "Save Best";
        btn.style.background = "";
    }, 1500);
}

function discard() {
    localStorage.removeItem("bestBrain");
    localStorage.removeItem("bestDistance");
    localStorage.removeItem("generation");
    generation = 1;
    bestDistance = 0;
    document.getElementById("genCount").textContent = generation;
    document.getElementById("bestDistance").textContent = "0";
    restart();
}

function restart() {
    generation++;
    document.getElementById("genCount").textContent = generation;

    cars = generateCars(N);

    if (localStorage.getItem("bestBrain")) {
        for (let i = 0; i < cars.length; i++) {
            cars[i].brain = JSON.parse(localStorage.getItem("bestBrain"));
            if (i !== 0) {
                NeuralNetwork.mutate(cars[i].brain, mutationAmount);
            }
        }
    }

    bestCar = cars[0];

    // Reset traffic positions
    traffic.forEach((car, i) => {
        car.y = -100 - i * 200;
    });
}

function updateOutputIndicators(outputs) {
    const ids = ['out-forward', 'out-left', 'out-right', 'out-reverse'];
    ids.forEach((id, i) => {
        const el = document.getElementById(id);
        if (outputs && outputs[i]) {
            el.classList.add('active');
        } else {
            el.classList.remove('active');
        }
    });
}

function animate(time) {
    // Update traffic
    for (let i = 0; i < traffic.length; i++) {
        traffic[i].update(road.borders, []);
    }

    // Update cars
    let aliveCount = 0;
    for (let i = 0; i < cars.length; i++) {
        cars[i].update(road.borders, traffic);
        if (!cars[i].damaged) aliveCount++;
    }

    document.getElementById("aliveCount").textContent = aliveCount;

    // Find best car
    bestCar = cars.find(c =>
        c.fitness === Math.max(...cars.map(c => c.fitness))
    );

    if (bestCar.fitness > bestDistance) {
        bestDistance = bestCar.fitness;
        document.getElementById("bestDistance").textContent = Math.round(bestDistance);
    }

    // Resize and clear canvases
    carCanvas.height = carCanvas.parentElement.clientHeight;
    carCanvas.width = carCanvas.parentElement.clientWidth;

    // Update road center based on canvas width
    road.x = carCanvas.width / 2;
    road.left = road.x - road.width / 2;
    road.right = road.x + road.width / 2;

    carCtx.save();
    carCtx.translate(0, -bestCar.y + carCanvas.height * 0.7);

    road.draw(carCtx);

    // Draw traffic
    for (let i = 0; i < traffic.length; i++) {
        traffic[i].draw(carCtx, "#ff00aa");
    }

    // Draw all cars (semi-transparent)
    carCtx.globalAlpha = 0.2;
    for (let i = 0; i < cars.length; i++) {
        cars[i].draw(carCtx, "#00f5ff");
    }
    carCtx.globalAlpha = 1;

    // Draw best car
    bestCar.draw(carCtx, "#00f5ff", true);

    carCtx.restore();

    // Draw neural network
    networkCanvas.width = networkCanvas.parentElement.clientWidth;
    networkCanvas.height = 400;
    networkCtx.fillStyle = "#12121a";
    networkCtx.fillRect(0, 0, networkCanvas.width, networkCanvas.height);

    networkCtx.lineDashOffset = -time / 50;
    Visualizer.drawNetwork(networkCtx, bestCar.brain, networkCanvas.width, networkCanvas.height);

    // Update output indicators
    if (bestCar.brain && bestCar.brain.levels.length > 0) {
        const lastLevel = bestCar.brain.levels[bestCar.brain.levels.length - 1];
        updateOutputIndicators(lastLevel.outputs);
    }

    requestAnimationFrame(animate);
}

animate();
