function lerp(A, B, t) {
  return A + (B - A) * t;
}

/**
 * Sigmoid activation function.
 * Maps any real number to a value between 0 and 1.
 * This is the core activation used in neural networks — unlike the
 * binary threshold, it produces continuous outputs that represent
 * degrees of confidence.
 */
function sigmoid(x) {
  return 1 / (1 + Math.exp(-x));
}

/**
 * Derivative of the sigmoid function, computed from its output.
 * Used during backpropagation to determine how much each neuron
 * contributed to the error.
 */
function sigmoidDerivative(output) {
  return output * (1 - output);
}

/**
 * Softmax function — converts raw values into a probability distribution.
 * This is how LLMs turn output logits into token probabilities.
 *
 * Temperature controls the distribution shape:
 *   - Low temperature (0.1) = peaked, confident (picks one action)
 *   - Temperature 1.0 = standard probabilities
 *   - High temperature (3.0) = flat, uncertain (all actions equally likely)
 */
function softmax(values, temperature = 1.0) {
  const scaled = values.map((v) => v / Math.max(temperature, 0.01));
  const max = Math.max(...scaled);
  const exps = scaled.map((v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

/**
 * Get intersection of two line segments AB and CD
 * @param {*} A
 * @param {*} B
 * @param {*} C
 * @param {*} D
 * @returns {object} {x, y, offset} or null - offset is the distance from the start of the ray to the intersection
 */
function getIntersection(A, B, C, D) {
  const tTop = (D.x - C.x) * (A.y - C.y) - (D.y - C.y) * (A.x - C.x);
  const uTop = (C.y - A.y) * (A.x - B.x) - (C.x - A.x) * (A.y - B.y);
  const bottom = (D.y - C.y) * (B.x - A.x) - (D.x - C.x) * (B.y - A.y);

  if (bottom != 0) {
    const t = tTop / bottom;
    const u = uTop / bottom;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return {
        x: lerp(A.x, B.x, t),
        y: lerp(A.y, B.y, t),
        offset: t,
      };
    }
  }
  return null;
}

function polysIntersect(poly1, poly2) {
  for (let i = 0; i < poly1.length; i++) {
    for (let j = 0; j < poly2.length; j++) {
      const touch = getIntersection(
        poly1[i],
        poly1[(i + 1) % poly1.length],
        poly2[j],
        poly2[(j + 1) % poly2.length]
      );
      if (touch) {
        return true;
      }
    }
  }
  return false;
}

function getRGBA(value) {
  const alpha = Math.abs(value);
  const R = value < 0 ? 0 : 255;
  const G = R;
  const B = value > 0 ? 0 : 255;
  return "rgba(" + R + "," + G + "," + B + "," + alpha + ")";
}
