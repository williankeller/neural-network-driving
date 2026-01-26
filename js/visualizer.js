class Visualizer {
    static drawNetwork(ctx, network, width, height) {
        const margin = 50;
        const left = margin;
        const top = margin;
        const drawWidth = width - margin * 2;
        const drawHeight = height - margin * 2;

        const levelHeight = drawHeight / network.levels.length;

        // Draw connections and neurons from back to front
        for (let i = network.levels.length - 1; i >= 0; i--) {
            const levelTop = top + lerp(
                drawHeight - levelHeight,
                0,
                network.levels.length === 1 ? 0.5 : i / (network.levels.length - 1)
            );

            ctx.setLineDash([7, 3]);
            Visualizer.drawLevel(ctx, network.levels[i],
                left, levelTop,
                drawWidth, levelHeight,
                i === network.levels.length - 1
                    ? ['⬆', '⬅', '➡', '⬇']
                    : []
            );
        }
    }

    static drawLevel(ctx, level, left, top, width, height, outputLabels) {
        const right = left + width;
        const bottom = top + height;

        const { inputs, outputs, weights, biases } = level;
        const nodeRadius = 18;

        // Draw connections
        for (let i = 0; i < inputs.length; i++) {
            for (let j = 0; j < outputs.length; j++) {
                ctx.beginPath();
                ctx.moveTo(
                    Visualizer.#getNodeX(inputs, i, left, right),
                    bottom
                );
                ctx.lineTo(
                    Visualizer.#getNodeX(outputs, j, left, right),
                    top
                );
                ctx.lineWidth = 2;

                const weight = weights[i][j];
                const isActive = inputs[i] > 0.5 && outputs[j] > 0.5;

                if (weight > 0) {
                    ctx.strokeStyle = isActive
                        ? `rgba(245, 255, 0, ${Math.abs(weight) * 0.8 + 0.2})`
                        : `rgba(245, 255, 0, ${Math.abs(weight) * 0.3})`;
                } else {
                    ctx.strokeStyle = isActive
                        ? `rgba(255, 0, 170, ${Math.abs(weight) * 0.8 + 0.2})`
                        : `rgba(255, 0, 170, ${Math.abs(weight) * 0.3})`;
                }
                ctx.stroke();
            }
        }

        // Draw input neurons
        for (let i = 0; i < inputs.length; i++) {
            const x = Visualizer.#getNodeX(inputs, i, left, right);
            const value = inputs[i];

            // Glow effect for active neurons
            if (value > 0.5) {
                ctx.beginPath();
                ctx.arc(x, bottom, nodeRadius + 8, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(0, 245, 255, 0.2)";
                ctx.fill();
            }

            ctx.beginPath();
            ctx.arc(x, bottom, nodeRadius, 0, Math.PI * 2);
            ctx.fillStyle = value > 0.5 ? "#00f5ff" : "#333344";
            ctx.fill();
            ctx.strokeStyle = "#00f5ff";
            ctx.lineWidth = 2;
            ctx.stroke();

            // Input value
            ctx.fillStyle = value > 0.5 ? "#0a0a0f" : "#888";
            ctx.font = "bold 10px JetBrains Mono";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(value.toFixed(1), x, bottom);
        }

        // Draw output neurons
        for (let i = 0; i < outputs.length; i++) {
            const x = Visualizer.#getNodeX(outputs, i, left, right);
            const value = outputs[i];

            // Glow effect for active neurons
            if (value > 0.5) {
                ctx.beginPath();
                ctx.arc(x, top, nodeRadius + 10, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(0, 245, 255, 0.3)";
                ctx.fill();
            }

            ctx.beginPath();
            ctx.arc(x, top, nodeRadius, 0, Math.PI * 2);
            ctx.fillStyle = value > 0.5 ? "#00f5ff" : "#333344";
            ctx.fill();
            ctx.strokeStyle = "#00f5ff";
            ctx.lineWidth = 2;
            ctx.stroke();

            // Bias indicator (small arc at bottom of neuron)
            const biasNormalized = (biases[i] + 1) / 2; // normalize from [-1,1] to [0,1]
            ctx.beginPath();
            ctx.arc(x, top, nodeRadius - 5, 0, Math.PI * 2 * biasNormalized);
            ctx.strokeStyle = biases[i] > 0 ? "#f5ff00" : "#ff00aa";
            ctx.lineWidth = 3;
            ctx.stroke();

            // Output labels
            if (outputLabels[i]) {
                ctx.fillStyle = value > 0.5 ? "#00f5ff" : "#555";
                ctx.font = "16px sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(outputLabels[i], x, top - nodeRadius - 15);
            }
        }
    }

    static #getNodeX(nodes, index, left, right) {
        return lerp(
            left,
            right,
            nodes.length === 1 ? 0.5 : index / (nodes.length - 1)
        );
    }
}
