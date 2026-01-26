# Neural Network Self-Driving Car

A browser-based self-driving car simulator built from scratch with vanilla JavaScript. Cars use a feedforward neural network to learn how to navigate a road and avoid traffic — using techniques found in real neural networks and LLMs.

This project was created as a study exercise to understand how neural networks work at a fundamental level — specifically how **Inputs**, **Biases**, and **Outputs** interact to produce decisions, much like the building blocks behind large language models and other AI systems.

## How It Works

### The Neural Network

The core of the project is a custom feedforward neural network with a deeper architecture:

```
Input (5)  -->  Hidden (8)  -->  Hidden (6)  -->  Output (4)
[Sensors]      [Layer 1]       [Layer 2]       [Controls]
```

**Forward propagation** follows these steps for each neuron:

1. Compute the weighted sum of all inputs: `sum = input[0] * weight[0] + input[1] * weight[1] + ...`
2. Add the neuron's **bias** value: `sum + bias`
3. Divide by **temperature** (output layer only): `(sum + bias) / temperature`
4. Apply the **sigmoid** activation function: `output = 1 / (1 + e^-x)`

The result is a continuous value between 0 and 1 — not a binary on/off, but a degree of confidence like "73% sure this control should be active."

### Inputs — Sensor Readings

Each car has 5 sensor rays spread across a 90-degree arc in front of it. These rays detect obstacles (road borders and traffic) and produce a normalized distance value:

- `1.0` = obstacle is very close (touching the car)
- `0.0` = no obstacle detected within range
- Values in between represent proportional distance

These 5 values are the neural network's only perception of the world.

### Bias — The Decision Threshold

Each neuron in the hidden and output layers has a **bias** value (randomly initialized between -1 and 1). The bias shifts the activation threshold:

- A **negative bias** means the neuron fires easily (needs less input signal)
- A **positive bias** means the neuron requires stronger input to activate

The bias is what allows the network to make non-trivial decisions. Without it, the network could only represent linear mappings from inputs to outputs.

### Outputs — Driving Controls

The 4 output neurons map directly to car controls:

| Output | Action  |
|--------|---------|
| 0      | Forward |
| 1      | Left    |
| 2      | Right   |
| 3      | Reverse |

Each output is a continuous sigmoid value (0.0 - 1.0). Values above 0.5 activate the corresponding control.

### Softmax Probabilities

After the sigmoid outputs, a **softmax** function converts the raw values into a probability distribution that sums to 100%. This is the same mechanism LLMs use to pick the next token — it shows how confident the network is in each action relative to the others.

## How the Car Learns

The project supports two learning modes, selectable from the UI:

### Evolution Mode (mutation)

The original approach — learning through random exploration:

1. **Spawn** multiple cars (configurable, default 100) at the starting position
2. If a saved brain exists, the first car gets an exact copy, the rest get **mutated** variants
3. **Mutation** blends each weight and bias toward a random value: `new = lerp(old, random, rate)`
4. The car that travels **furthest without crashing** is considered the best
5. **Save** the best car's brain to `localStorage` and start a new generation (no page reload)

### Backpropagation Mode (gradient)

The mechanism behind LLMs and modern deep learning:

1. Each frame, the network produces outputs from sensor inputs (forward pass)
2. A heuristic "teacher" computes **target outputs** — what the car *should* do based on sensor readings (e.g., "turn left if right side has obstacles")
3. The **loss function** (Mean Squared Error) measures how wrong the network was
4. **Backpropagation** calculates how much each weight contributed to the error, propagating the error signal backward through every layer
5. Each weight and bias is adjusted proportionally to its contribution, scaled by the **learning rate**
6. A **loss curve** shows the error decreasing in real time as the network learns

This is fundamentally how LLMs learn from text — they predict the next token, measure the error against the actual token, and adjust weights to reduce that error.

## LLM Concepts Demonstrated

| Concept | Where It Appears |
|---------|-----------------|
| **Sigmoid activation** | Every neuron produces continuous 0-1 outputs instead of binary |
| **Softmax** | Output probabilities sum to 100%, just like LLM token selection |
| **Temperature** | Slider controls confidence — low = decisive, high = uncertain |
| **Backpropagation** | Weights adjust based on error signals, not random mutation |
| **Loss function** | MSE measures how wrong the network is each frame |
| **Loss curve** | Visual proof the network is learning (loss decreases over time) |
| **Learning rate** | Controls how aggressively weights update (too high = unstable) |
| **Deep network** | Multiple hidden layers (5 → 8 → 6 → 4) build layered understanding |
| **Bias** | Shifts activation thresholds, enabling non-linear decisions |

## Project Structure

```
index.html      Entry point — CSS Grid layout, canvases, control panel, info cards
main.js         App loop, generation tracking, in-place restart, stats, UI integration
network.js      NeuralNetwork and Level classes (feedforward, backprop, mutation)
car.js          Car physics, collision detection, target computation, neural network
sensor.js       Raycasting system (5 rays, 150px range, 90-degree spread)
visualizer.js   Real-time neural network graph with glow effects and color-coded weights
controls.js     Input handling (keyboard, dummy, or AI-driven)
road.js         Road geometry and lane calculations
utils.js        Sigmoid, softmax, linear interpolation, collision detection
style.css       Dark cyberpunk theme with CSS custom properties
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

The interface uses a dark cyberpunk theme with a two-column CSS Grid layout:

- **Left** — Top-down simulation canvas showing the road, AI cars (cyan), and traffic (magenta), with overlay stat badges for generation count, cars alive, and best distance. Below the canvas are three info cards explaining inputs, sigmoid+bias, and softmax outputs.
- **Right** — Network panel with live neural network visualization (glow effects, color-coded connections), output direction indicators, softmax probability bars, simulation settings, and LLM feature controls.

### Simulation Controls

| Button | Action |
|--------|--------|
| **Save Best** | Persist the best car's brain to `localStorage` (visual feedback on save) |
| **Reset Brain** | Remove the saved brain and reset generation counter |
| **New Generation** | Restart simulation in-place without page reload |

### Settings

| Control | Effect |
|---------|--------|
| **Number of Cars** | How many AI cars spawn each generation (1-500) |
| **Mutation Rate** | How much each car's brain varies from the saved best (1-50%) |
| **Learning Mode** | Switch between Evolution (mutation) and Backpropagation (gradient) |
| **Temperature** | 0.1 (confident/decisive) to 3.0 (uncertain/exploratory) |
| **Learning Rate** | 0.001 (slow/stable) to 0.1 (fast/volatile) — backprop mode only |

### Live Data

- **Output Indicators** — 4 direction boxes showing sigmoid values with active glow when > 0.5
- **Softmax Probabilities** — Animated gradient bars showing probability distribution (sums to 100%)
- **Loss Curve** — Real-time chart showing MSE decreasing as the network learns (backprop mode)
- **Network Visualizer** — Live graph with cyan active neurons, yellow/magenta weight connections, bias arcs, and value labels

## Technologies

- HTML5 Canvas for rendering
- Vanilla JavaScript (ES6+ with classes and private methods)
- CSS Grid + custom properties for layout and dark theme
- Google Fonts (JetBrains Mono + Space Grotesk)
- `localStorage` for model and generation persistence
- No external ML libraries — the neural network, backpropagation, sigmoid, and softmax are all implemented from scratch
