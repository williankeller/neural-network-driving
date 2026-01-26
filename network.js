class NeuralNetwork {
  constructor(neuronCounts) {
    this.levels = [];
    for (let i = 0; i < neuronCounts.length - 1; i++) {
      this.levels.push(new Level(neuronCounts[i], neuronCounts[i + 1]));
    }
    this.softmaxOutputs = [];
  }

  /**
   * Forward pass: propagate inputs through all layers.
   * Hidden layers use standard sigmoid activation.
   * The output layer uses temperature-scaled sigmoid — low temperature
   * pushes outputs toward 0 or 1 (confident), high temperature pushes
   * them toward 0.5 (uncertain). This mirrors how LLMs use temperature
   * to control generation randomness.
   */
  static feedForward(givenInputs, network, temperature = 1.0) {
    let outputs = Level.feedForward(givenInputs, network.levels[0]);
    for (let i = 1; i < network.levels.length; i++) {
      const isOutputLayer = i === network.levels.length - 1;
      const temp = isOutputLayer ? temperature : 1.0;
      outputs = Level.feedForward(outputs, network.levels[i], temp);
    }

    // Compute softmax probability distribution over outputs.
    // In LLMs, softmax converts raw logits into token probabilities.
    // Here it shows how confident the network is in each action.
    network.softmaxOutputs = softmax(outputs, temperature);

    return outputs;
  }

  /**
   * Mutation (evolutionary learning): randomly perturb weights and biases.
   * This is a simpler form of learning — no error signal, just random
   * exploration. Kept alongside backpropagation for comparison.
   */
  static mutate(network, amount = 1) {
    network.levels.forEach((level) => {
      for (let i = 0; i < level.biases.length; i++) {
        level.biases[i] = lerp(
          level.biases[i],
          Math.random() * 2 - 1,
          amount
        );
      }
      for (let i = 0; i < level.weights.length; i++) {
        for (let j = 0; j < level.weights[i].length; j++) {
          level.weights[i][j] = lerp(
            level.weights[i][j],
            Math.random() * 2 - 1,
            amount
          );
        }
      }
    });
  }

  /**
   * Backpropagation: the core learning algorithm behind LLMs and
   * modern neural networks.
   *
   * 1. Compare network outputs to target values (the "right answer")
   * 2. Compute how much each output was wrong (error)
   * 3. Propagate that error backward through every layer
   * 4. Adjust each weight and bias proportionally to its contribution
   *    to the error, scaled by the learning rate
   *
   * Returns the mean squared error (loss) for this step.
   */
  static backpropagate(network, targets, learningRate = 0.01) {
    const lastLevel = network.levels[network.levels.length - 1];

    // Step 1: Compute output layer deltas
    // delta = (target - output) * sigmoid'(output)
    let currentDeltas = [];
    for (let i = 0; i < lastLevel.outputs.length; i++) {
      const error = targets[i] - lastLevel.outputs[i];
      currentDeltas.push(error * sigmoidDerivative(lastLevel.outputs[i]));
    }

    // Step 2: Propagate backward through each layer
    for (let l = network.levels.length - 1; l >= 0; l--) {
      const level = network.levels[l];
      const nextDeltas = new Array(level.inputs.length).fill(0);

      for (let i = 0; i < level.outputs.length; i++) {
        // Update bias: shift toward reducing error
        level.biases[i] += learningRate * currentDeltas[i];

        for (let j = 0; j < level.inputs.length; j++) {
          // Update weight: adjust proportionally to input and delta
          level.weights[j][i] +=
            learningRate * currentDeltas[i] * level.inputs[j];

          // Accumulate error contribution for previous layer
          nextDeltas[j] += currentDeltas[i] * level.weights[j][i];
        }
      }

      // Compute deltas for the previous layer using its sigmoid derivative
      if (l > 0) {
        const prevLevel = network.levels[l - 1];
        currentDeltas = nextDeltas.map(
          (d, j) => d * sigmoidDerivative(prevLevel.outputs[j])
        );
      }
    }

    // Step 3: Compute and return Mean Squared Error (loss)
    let loss = 0;
    for (let i = 0; i < targets.length; i++) {
      loss += (targets[i] - lastLevel.outputs[i]) ** 2;
    }
    return loss / targets.length;
  }
}

class Level {
  constructor(inputCount, outputCount) {
    this.inputs = new Array(inputCount);
    this.outputs = new Array(outputCount);
    this.biases = new Array(outputCount);

    this.weights = [];
    for (let i = 0; i < inputCount; i++) {
      this.weights[i] = new Array(outputCount);
    }

    Level.#randomize(this);
  }

  static #randomize(level) {
    for (let i = 0; i < level.inputs.length; i++) {
      for (let j = 0; j < level.outputs.length; j++) {
        level.weights[i][j] = Math.random() * 2 - 1;
      }
    }

    for (let i = 0; i < level.biases.length; i++) {
      level.biases[i] = Math.random() * 2 - 1;
    }
  }

  /**
   * Forward propagation through a single layer using sigmoid activation.
   *
   * For each output neuron:
   *   1. Compute weighted sum of inputs
   *   2. Add the bias (shifts the activation threshold)
   *   3. Divide by temperature (scales confidence)
   *   4. Apply sigmoid to get a continuous 0-1 output
   *
   * Unlike the old binary threshold (output = sum > bias ? 1 : 0),
   * sigmoid produces nuanced values like 0.73 — meaning "73% confident
   * this control should be active."
   */
  static feedForward(givenInputs, level, temperature = 1.0) {
    for (let i = 0; i < level.inputs.length; i++) {
      level.inputs[i] = givenInputs[i];
    }

    for (let i = 0; i < level.outputs.length; i++) {
      let sum = 0;
      for (let j = 0; j < level.inputs.length; j++) {
        sum += level.inputs[j] * level.weights[j][i];
      }

      // Sigmoid activation with additive bias and temperature scaling.
      // Old: if (sum > bias) output = 1 else output = 0
      // New: output = sigmoid((sum + bias) / temperature)
      level.outputs[i] = sigmoid((sum + level.biases[i]) / temperature);
    }

    return level.outputs;
  }
}
