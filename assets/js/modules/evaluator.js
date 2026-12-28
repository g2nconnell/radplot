
/**
 * Provides mathematical functions available to the evaluator.
 */
const functions = {
    sqrt: Math.sqrt,

    abs: Math.abs,

    max: Math.max,

    min: Math.min,

    pow: Math.pow,

    sin: x => Math.sin(x),

    cos: x => Math.cos(x),

    tan: x => Math.tan(x),

    csc: x => 1 / Math.sin(x),

    sec: x => 1 / Math.cos(x),

    cot: x => 1 / Math.tan(x),

    log: Math.log10,

    ln: Math.log
};

export function isFunctionName(name) {
    return name === "sum" || Object.prototype.hasOwnProperty.call(functions, name);
}

const MAX_SUMMATION_ITERATIONS = 10000;

/**
 * Evaluates mathematical expressions represented by an abstract syntax tree.
 */
/**
 * Constructs an evaluator with optional variables.
 * @param {Object} variables - Additional variables available to the evaluator.
 */
export default class Evaluator {
    constructor(variables = {}) {
        this.variables = {
            pi: Math.PI,
            e: Math.E,
            ...variables
        };
        this.evaluationDepth = 0;
        this.summationIterations = 0;
    }

    evaluate(node) {
        if (this.evaluationDepth === 0) {
            this.summationIterations = 0;
        }
        this.evaluationDepth++;

        try {
            switch (node.type) {

                case "NumberLiteral":
                    return node.value;

                case "Identifier":
                    return this.evaluateIdentifier(node);

                case "UnaryExpression":
                    return this.evaluateUnary(node);

                case "BinaryExpression":
                    return this.evaluateBinary(node);

                case "CallExpression":
                    return this.evaluateCall(node);

                case "SummationExpression":
                    return this.evaluateSummation(node);

                default:
                    throw new Error(
                        `Unknown AST node type: ${node.type}`
                    );
            }
        } finally {
            this.evaluationDepth--;
        }
    }

    evaluateIdentifier(node) {
        if (!(node.name in this.variables)) {
            throw new Error(
                `Unknown variable '${node.name}'`
            );
        }

        return this.variables[node.name];
    }

    evaluateUnary(node) {
        const value = this.evaluate(node.argument);

        switch (node.operator) {
            case "+":
                return value;

            case "-":
                return -value;

            default:
                throw new Error(
                    `Unknown unary operator '${node.operator}'`
                );
        }
    }

    evaluateBinary(node) {
        const left = this.evaluate(node.left);
        const right = this.evaluate(node.right);

        switch (node.operator) {
            case "+":
                return left + right;

            case "-":
                return left - right;

            case "*":
                return left * right;

            case "/":
                return left / right;

            case "^":
                return Math.pow(left, right);

            default:
                throw new Error(
                    `Unknown operator '${node.operator}'`
                );
        }
    }

    evaluateCall(node) {
        const functionName = node.name;

        if (!(functionName in functions)) {
            throw new Error(
                `Unknown function '${functionName}'`
            );
        }

        // Evaluate every argument
        const args = node.arguments.map(
            argument => this.evaluate(argument)
        );

        // Call the JavaScript function with all arguments
        return functions[functionName](...args);
    }

    evaluateSummation(node) {
        const lowerBound = this.evaluate(node.lowerBound);
        const upperBound = this.evaluate(node.upperBound);
        if (!Number.isSafeInteger(lowerBound) || !Number.isSafeInteger(upperBound)) {
            throw new RangeError("Summation bounds must be safe integers.");
        }

        const termCount = Math.max(0, upperBound - lowerBound + 1);
        if (termCount > MAX_SUMMATION_ITERATIONS) {
            throw new RangeError(
                `A summation cannot exceed ${MAX_SUMMATION_ITERATIONS} terms.`
            );
        }

        const hadPreviousValue = Object.prototype.hasOwnProperty.call(
            this.variables,
            node.index
        );
        const previousValue = this.variables[node.index];
        let total = 0;

        try {
            for (let index = lowerBound; index <= upperBound; index++) {
                if (this.summationIterations >= MAX_SUMMATION_ITERATIONS) {
                    throw new RangeError(
                        `An expression cannot evaluate more than ${MAX_SUMMATION_ITERATIONS} summation terms.`
                    );
                }
                this.summationIterations++;
                Object.defineProperty(this.variables, node.index, {
                    value: index,
                    configurable: true,
                    enumerable: true,
                    writable: true
                });
                total += this.evaluate(node.expression);
            }
        } finally {
            if (hadPreviousValue) {
                Object.defineProperty(this.variables, node.index, {
                    value: previousValue,
                    configurable: true,
                    enumerable: true,
                    writable: true
                });
            } else {
                delete this.variables[node.index];
            }
        }

        return total;
    }
}
