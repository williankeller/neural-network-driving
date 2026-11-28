# Neural Network Self-Driving Car

A browser-based self-driving car simulator built from scratch with vanilla JavaScript. Cars use a feedforward neural network to learn how to navigate a road and avoid traffic through an evolutionary approach.

This project was created as a study exercise to understand how neural networks work at a fundamental level — specifically how **Inputs**, **Biases**, and **Outputs** interact to produce decisions, much like the building blocks behind large language models and other AI systems.

Built with vanilla JavaScript and HTML5 Canvas. No frameworks, no build tools, no ML libraries. Part of the neural network trilogy alongside [neural-network-numbers](https://github.com/williankeller/neural-network-numbers) and [embedding-space-explorer](https://github.com/williankeller/embedding-space-explorer).

![Architecture: 5 → 6 → 4](https://img.shields.io/badge/architecture-5→6→4-00f5ff?style=flat-square)
![Learning: Genetic Algorithm](https://img.shields.io/badge/learning-genetic%20algorithm-ff00aa?style=flat-square)
![Cars: up to 500](https://img.shields.io/badge/cars-up%20to%20500-f5ff00?style=flat-square)
![No Dependencies](https://img.shields.io/badge/dependencies-none-00ff88?style=flat-square)

## Demo

Hosted version: [williankeller.github.io/neural-network-driving](https://williankeller.github.io/neural-network-driving/)

![Cars learning to drive over several generations](docs/demo.gif)

Or run it locally — see [Running the Project](#running-the-project).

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

1. **Spawn** multiple cars (default 100, configurable via UI) at the starting position, each with a neural network
2. If a previously saved brain exists, the first car gets an exact copy and the rest get **mutated** variants
3. **Mutation** works by blending each weight and bias toward a new random value: `new = lerp(old, random, amount)` — the mutation rate is adjustable (1%–50%, default 10%)
4. All cars drive simultaneously — the one that travels the **furthest without crashing** (highest fitness = greatest negative Y position) is considered the best
5. **Save** the best car's brain to `localStorage` and repeat

Over many generations, the network converges on weights and biases that produce effective driving behavior.

## Project Structure

```
index.html        Entry point — two canvases, header controls, info cards, and settings
style.css         Custom dark theme (Space Grotesk + JetBrains Mono, CSS grid layout)
js/
  network.js      NeuralNetwork and Level classes (feedforward + mutation)
  car.js          Car physics, collision detection, and neural network integration
  sensor.js       Raycasting system (5 rays, 150px range, 90-degree spread)
  visualizer.js   Real-time neural network graph on canvas
  road.js         Road geometry and lane calculations (3-lane road)
  utils.js        Linear interpolation, line intersection, polygon collision
  main.js         Application loop, event listeners, car generation, animation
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

The interface uses a two-column layout:

- **Left — Simulation area**: Top-down view showing the road, AI cars (cyan, semi-transparent) with the best car highlighted, and traffic cars (magenta). An overlay displays live stats: Generation count, Cars Alive, and Best Distance. Below the canvas, three info cards explain Inputs, Bias, and Outputs.
- **Right — Network panel**: Live neural network visualization with color-coded connections (yellow = positive weight, magenta = negative weight) and active neuron highlighting (cyan glow). Below the graph: output indicators (Forward, Left, Right, Reverse), simulation settings (number of cars, mutation rate slider), and a network legend.

### Controls

| Button           | Action                                                  |
|------------------|---------------------------------------------------------|
| Save Best        | Persist the best car's brain to `localStorage`          |
| Reset Brain      | Remove the saved brain and start fresh                  |
| New Generation   | Restart with a new generation of cars                   |

### Settings

| Setting          | Description                                             |
|------------------|---------------------------------------------------------|
| Number of Cars   | How many AI cars to spawn per generation (1–500)        |
| Mutation Rate    | How aggressively to mutate saved brains (1%–50%)        |

## Technologies

- HTML5 Canvas for rendering
- Vanilla JavaScript (ES6+ with classes and private methods)
- Custom CSS with CSS Grid layout
- Google Fonts (Space Grotesk, JetBrains Mono)
- `localStorage` for model persistence
- No external ML libraries — the neural network is implemented from scratch

## License

[MIT](LICENSE)
