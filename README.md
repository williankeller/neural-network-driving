# Neural Network Self-Driving Car

A browser-based self-driving car simulator built from scratch with vanilla JavaScript. Cars use a feedforward neural network to learn how to navigate a road and avoid traffic through an evolutionary approach.

This project was created as a study exercise to understand how neural networks work at a fundamental level — specifically how **Inputs**, **Biases**, and **Outputs** interact to produce decisions, much like the building blocks behind large language models and other AI systems.

## How It Works

### The Neural Network

The core of the project is a custom feedforward neural network with the following architecture:

```
Input Layer (5 neurons)  -->  Hidden Layer (6 neurons)  -->  Output Layer (4 neurons)
   [Sensor readings]           [Weighted sums + Bias]        [Driving controls]
```

**Forward propagation** follows these steps for each neuron:

1. Compute the weighted sum of all inputs: `sum = input[0] * weight[0] + input[1] * weight[1] + ...`
2. Compare against the neuron's **bias** value
3. If `sum > bias`, the neuron fires (`output = 1`), otherwise it stays off (`output = 0`)

This binary threshold activation is intentionally simple, making it easier to observe how weights and biases shape the network's behavior.

### Inputs — Sensor Readings

Each car has 5 sensor rays spread across a 90-degree arc in front of it. These rays detect obstacles (road borders and traffic) and produce a normalized distance value:

- `1.0` = obstacle is very close (touching the car)
- `0.0` = no obstacle detected within range
- Values in between represent proportional distance

These 5 values are the neural network's only perception of the world.

### Bias — The Decision Threshold

Each neuron in the hidden and output layers has a **bias** value (randomly initialized between -1 and 1). The bias acts as a threshold that determines how easily a neuron activates:

- A **low bias** means the neuron fires easily (needs less input signal)
- A **high bias** means the neuron requires stronger input to activate

The bias is what allows the network to make non-trivial decisions. Without it, the network could only represent linear mappings from inputs to outputs.

### Outputs — Driving Controls

The 4 output neurons map directly to car controls:

| Output | Action  |
|--------|---------|
| 0      | Forward |
| 1      | Left    |
| 2      | Right   |
| 3      | Reverse |

Each output is binary (0 or 1), so the car either applies a control or it doesn't.

## How the Car Learns

The learning mechanism uses an **evolutionary / genetic algorithm** approach rather than backpropagation:

1. **Spawn** multiple cars (configurable) at the starting position, each with a neural network
2. If a previously saved brain exists, the first car gets an exact copy and the rest get **mutated** variants (10% mutation strength)
3. **Mutation** works by blending each weight and bias toward a new random value: `new = lerp(old, random, 0.1)`
4. All cars drive simultaneously — the one that travels the **furthest without crashing** is considered the best
5. **Save** the best car's brain to `localStorage` and repeat

Over many generations, the network converges on weights and biases that produce effective driving behavior.

## Project Structure

```
index.html      Entry point — two canvases, control panel, and info tables
main.js         Application loop, training controls, car generation, animation
network.js      NeuralNetwork and Level classes (feedforward + mutation)
car.js          Car physics, collision detection, and neural network integration
sensor.js       Raycasting system (5 rays, 150px range, 90-degree spread)
visualizer.js   Real-time neural network graph on canvas
controls.js     Input handling (keyboard, dummy, or AI-driven)
road.js         Road geometry and lane calculations
utils.js        Linear interpolation, line intersection, polygon collision
style.css       Minimal custom styles (Bootstrap handles the rest)
```

## Running the Project

No build tools or dependencies required. Open `index.html` in a browser:

```bash
# Using Python
python3 -m http.server 8080

# Using Node.js
npx serve .
```

Then open `http://localhost:8080` in your browser.

## Interface

The interface is split into three columns:

- **Left** — Top-down simulation view showing the road, AI cars (blue), and traffic (red)
- **Center** — Training controls and real-time tables displaying Input sensor values, Bias values, and Output decisions
- **Right** — Live visualization of the neural network graph with color-coded connections (red = positive weight, blue = negative weight)

### Controls

| Button           | Action                                                  |
|------------------|---------------------------------------------------------|
| Reload training  | Restart the current training session                    |
| Start training   | Enable multi-car training mode                          |
| Stop training    | Return to single-car mode                               |
| Save model       | Persist the best car's brain to `localStorage`          |
| Discard model    | Remove the saved brain and start fresh                  |

## Technologies

- HTML5 Canvas for rendering
- Vanilla JavaScript (ES6+ with classes and private methods)
- Bootstrap 5.3 for UI layout
- `localStorage` for model persistence
- No external ML libraries — the neural network is implemented from scratch
