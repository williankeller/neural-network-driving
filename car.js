class Car {
  // Shared settings controlled by the UI
  static temperature = 1.0;
  static learningRate = 0.01;
  static useBackprop = false;

  constructor(x, y, width, height, controlType, maxSpeed = 3) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;

    this.speed = 0;
    this.acceleration = 0.2;
    this.maxSpeed = maxSpeed;
    this.friction = 0.05;
    this.angle = 0;
    this.collision = false;

    this.useBrain = controlType == "AI";

    if (controlType != "DUMMY") {
      this.sensor = new Sensor(this);
      // Deeper network: 5 inputs -> 8 hidden -> 6 hidden -> 4 outputs
      // Adding depth lets the network learn more complex patterns,
      // similar to how LLMs use many layers to build understanding.
      this.brain = new NeuralNetwork([this.sensor.rayCount, 8, 6, 4]);
    }
    this.controls = new Controls(controlType);

    // Backpropagation state
    this.lastOffsets = null;
    this.lastLoss = 0;
  }

  update(roadBorders, traffic) {
    if (!this.collision) {
      this.#move();
      this.polygon = this.#createPolygon();
      this.collision = this.#assessCrash(roadBorders, traffic);
    }
    if (this.sensor) {
      this.sensor.update(roadBorders, traffic);
      const offsets = this.sensor.readings.map((s) =>
        s == null ? 0 : 1 - s.offset
      );
      this.lastOffsets = offsets;

      const outputs = NeuralNetwork.feedForward(
        offsets,
        this.brain,
        Car.temperature
      );

      if (this.useBrain) {
        // With sigmoid, outputs are continuous 0-1 values.
        // Threshold at 0.5 for control decisions.
        this.controls.forward = outputs[0] > 0.5;
        this.controls.left = outputs[1] > 0.5;
        this.controls.right = outputs[2] > 0.5;
        this.controls.reverse = outputs[3] > 0.5;
      }

      // Backpropagation: learn from a heuristic "teacher" each frame
      if (Car.useBackprop && this.useBrain && !this.collision) {
        const targets = Car.computeTargets(offsets);
        this.lastLoss = NeuralNetwork.backpropagate(
          this.brain,
          targets,
          Car.learningRate
        );
      }
    }
  }

  /**
   * Compute target outputs from sensor readings.
   *
   * This acts as the "training data" — like how LLMs learn from text
   * examples, the network learns from these rule-based targets.
   * The rules encode simple driving intuition:
   *   - Go forward unless blocked ahead
   *   - Turn away from nearby obstacles
   *   - Reverse only when fully stuck
   *
   * @param {number[]} offsets - Sensor readings [leftFar, left, center, right, rightFar]
   *                             0 = no obstacle, 1 = very close
   */
  static computeTargets(offsets) {
    const targets = [0, 0, 0, 0];

    // Forward: drive forward unless center sensor detects obstacle
    targets[0] = 1.0 - offsets[2] * 0.8;

    // Left: turn left when right side has obstacles
    const rightDanger = (offsets[3] + offsets[4]) / 2;
    targets[1] = rightDanger * 0.7;

    // Right: turn right when left side has obstacles
    const leftDanger = (offsets[0] + offsets[1]) / 2;
    targets[2] = leftDanger * 0.7;

    // Reverse: only when very blocked in front
    targets[3] = offsets[2] > 0.9 ? 0.3 : 0;

    return targets;
  }

  #assessCrash(roadBorders, traffic) {
    for (let i = 0; i < roadBorders.length; i++) {
      if (polysIntersect(this.polygon, roadBorders[i])) {
        return true;
      }
    }
    for (let i = 0; i < traffic.length; i++) {
      if (polysIntersect(this.polygon, traffic[i].polygon)) {
        return true;
      }
    }
    return false;
  }

  #createPolygon() {
    const points = [];
    const rad = Math.hypot(this.width, this.height) / 2;
    const alpha = Math.atan2(this.width, this.height);
    points.push({
      x: this.x - Math.sin(this.angle - alpha) * rad,
      y: this.y - Math.cos(this.angle - alpha) * rad,
    });
    points.push({
      x: this.x - Math.sin(this.angle + alpha) * rad,
      y: this.y - Math.cos(this.angle + alpha) * rad,
    });
    points.push({
      x: this.x - Math.sin(Math.PI + this.angle - alpha) * rad,
      y: this.y - Math.cos(Math.PI + this.angle - alpha) * rad,
    });
    points.push({
      x: this.x - Math.sin(Math.PI + this.angle + alpha) * rad,
      y: this.y - Math.cos(Math.PI + this.angle + alpha) * rad,
    });
    return points;
  }

  #move() {
    if (this.controls.forward) {
      this.speed += this.acceleration;
    }
    if (this.controls.reverse) {
      this.speed -= this.acceleration;
    }

    if (this.speed > this.maxSpeed) {
      this.speed = this.maxSpeed;
    }
    if (this.speed < -this.maxSpeed / 2) {
      this.speed = -this.maxSpeed / 2;
    }

    if (this.speed > 0) {
      this.speed -= this.friction;
    }
    if (this.speed < 0) {
      this.speed += this.friction;
    }
    if (Math.abs(this.speed) < this.friction) {
      this.speed = 0;
    }

    if (this.speed != 0) {
      const flip = this.speed > 0 ? 1 : -1;
      if (this.controls.left) {
        this.angle += 0.03 * flip;
      }
      if (this.controls.right) {
        this.angle -= 0.03 * flip;
      }
    }

    this.x -= Math.sin(this.angle) * this.speed;
    this.y -= Math.cos(this.angle) * this.speed;
  }

  /**
   * Draw the car on the canvas context provided.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} color
   * @param {boolean} drawSensor
   */
  draw(ctx, color, drawSensor = false) {
    if (this.collision) {
      ctx.fillStyle = "gray";
    } else {
      ctx.fillStyle = color;
    }
    ctx.beginPath();
    ctx.moveTo(this.polygon[0].x, this.polygon[0].y);
    for (let i = 1; i < this.polygon.length; i++) {
      ctx.lineTo(this.polygon[i].x, this.polygon[i].y);
    }
    ctx.fill();

    if (this.sensor && drawSensor) {
      this.sensor.draw(ctx);
    }
  }
}
