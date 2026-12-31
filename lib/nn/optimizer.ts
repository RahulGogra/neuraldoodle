export type OptimizerName = "sgd" | "adam";

/** Changes the parameters in place to reduce the loss. */
export type Optimizer = (parameters: Float64Array[], gradients: Float64Array[]) => void;

export function createOptimizer(name: OptimizerName, learningRate: number): Optimizer {
    return name === "sgd" ? sgd(learningRate) : adam(learningRate);
}

function sgd(learningRate: number): Optimizer {
    return (parameters, gradients) =>
        parameters.forEach((p, n) => {
            const g = gradients[n];
            for (let k = 0; k < p.length; k++) p[k] -= learningRate * g[k];
        });
}

/** Adam (Kingma & Ba, 2015): momentum plus a step size for each parameter. */
function adam(learningRate: number, beta1 = 0.9, beta2 = 0.999, epsilon = 1e-8): Optimizer {
    let means: Float64Array[] | undefined;
    let squares: Float64Array[] | undefined;
    let step = 0;
    return (parameters, gradients) => {
        means ??= parameters.map((p) => new Float64Array(p.length));
        squares ??= parameters.map((p) => new Float64Array(p.length));
        step++;
        // Both averages start at zero, so early values need scaling up.
        const correction1 = 1 - beta1 ** step;
        const correction2 = 1 - beta2 ** step;
        for (let n = 0; n < parameters.length; n++) {
            const [p, g, m, v] = [parameters[n], gradients[n], means[n], squares[n]];
            for (let k = 0; k < p.length; k++) {
                m[k] = beta1 * m[k] + (1 - beta1) * g[k];
                v[k] = beta2 * v[k] + (1 - beta2) * g[k] * g[k];
                p[k] -=
                    (learningRate * (m[k] / correction1)) /
                    (Math.sqrt(v[k] / correction2) + epsilon);
            }
        }
    };
}
