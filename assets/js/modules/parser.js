/*
    Parser constructs an abstract syntax tree AST from Tokens

    A parser would turn:
    sqrt(6 * cos(-30) - 4)
    into something like an abstract syntax tree:
    Function: sqrt
    └── Subtract
        ├── Multiply
        │   ├── 6
        │   └── Function: cos
        │       └── -30
        └── 4

    The AST uses these node types:
        NumberLiteral
        UnaryExpression
        BinaryExpression
        CallExpression
        Identifier
        Equation
        absolute-value expressions as abs CallExpressions
        SummationExpression
*/


/**
 * Constructs an abstract syntax tree from tokens.
 */
/**
 * Constructs a parser for the given tokens.
 * @param {Array} tokens - Tokens to parse.
 */
export default class Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.position = 0;
    }

    current() {
        return this.tokens[this.position];
    }

    advance() {
        return this.tokens[this.position++];
    }

    match(type) {
        if (this.current().type === type) {
            this.position++;
            return true;
        }

        return false;
    }

    expect(type) {
        const token = this.current();

        if (token.type !== type) {
            throw new Error(
                `Expected ${type}, but found ${token.type}`
            );
        }

        this.position++;
        return token;
    }

    parse() {
        const left = this.expression();
        const expression = this.match("EQUALS")
            ? {
                type: "Equation",
                left,
                right: this.expression()
            }
            : left;

        this.expect("EOF");

        return expression;
    }

    // expression → term (("+" | "-") term)*
    expression(stopAtBar = false) {
        let node = this.term(stopAtBar);

        while (
            this.current().type === "PLUS" ||
            this.current().type === "MINUS"
        ) {
            const operator = this.advance();

            const right = this.term(stopAtBar);

            node = {
                type: "BinaryExpression",
                operator: operator.value,
                left: node,
                right: right
            };
        }

        return node;
    }

    // term → power (("*" | "/") power | implicit multiplication)*
    term(stopAtBar = false) {
        let node = this.power();
        let lastFactorWasAbsoluteValue = this.isAbsoluteValue(node);

        while (true) {
            const token = this.current();
            const isExplicitOperator = token.type === "MULTIPLY" || token.type === "DIVIDE";
            const implicitAbsoluteValue = !stopAtBar && token.type === "BAR";
            const implicitAfterAbsoluteValue = lastFactorWasAbsoluteValue &&
                ["NUMBER", "IDENTIFIER", "LPAREN", "BAR"].includes(token.type);
            if (!isExplicitOperator && !implicitAbsoluteValue && !implicitAfterAbsoluteValue) {
                break;
            }

            const operator = isExplicitOperator ? this.advance().value : "*";
            const right = this.power();

            node = {
                type: "BinaryExpression",
                operator,
                left: node,
                right: right
            };
            lastFactorWasAbsoluteValue = this.isAbsoluteValue(right);
        }

        return node;
    }

    isAbsoluteValue(node) {
        if (node.type === "CallExpression" && node.name === "abs") {
            return true;
        }

        if (node.type === "UnaryExpression") {
            return this.isAbsoluteValue(node.argument);
        }

        return node.type === "BinaryExpression" &&
            (node.operator === "*" && this.isAbsoluteValue(node.right) ||
                node.operator === "^" && this.isAbsoluteValue(node.left));
    }

    // power → unary ("^" power)?
    power() {
        let node = this.unary();

        if (this.match("POWER")) {
            const right = this.power();

            node = {
                type: "BinaryExpression",
                operator: "^",
                left: node,
                right: right
            };
        }

        return node;
    }

    // unary → ("+" | "-") unary | primary
    unary() {
        if (
            this.current().type === "PLUS" ||
            this.current().type === "MINUS"
        ) {
            const operator = this.advance();

            return {
                type: "UnaryExpression",
                operator: operator.value,
                argument: this.unary()
            };
        }

        return this.primary();
    }

    //     primary   → NUMBER
    //           | IDENTIFIER
    //           | IDENTIFIER "(" arguments ")"
    //           | "(" expression ")"
    //           | "|" expression "|"
    // arguments → expression ("," expression)*
    primary() {
        const token = this.current();

        // Number
        if (token.type === "NUMBER") {
            this.advance();

            return {
                type: "NumberLiteral",
                value: token.value
            };
        }

        // Identifier or function call
        if (token.type === "IDENTIFIER") {
            this.advance();

            // Function call
            if (this.match("LPAREN")) {
                const args = [];

                // Handle empty argument list: foo()
                if (!this.match("RPAREN")) {
                    // First argument
                    args.push(this.expression());

                    // Additional arguments
                    while (this.match("COMMA")) {
                        args.push(this.expression());
                    }

                    // Closing parenthesis
                    this.expect("RPAREN");
                }

                if (token.value === "sum") {
                    if (args.length !== 4) {
                        throw new Error(
                            "sum expects an expression, an index variable, and two bounds"
                        );
                    }
                    if (args[1].type !== "Identifier") {
                        throw new Error("The summation index must be a variable name");
                    }

                    return {
                        type: "SummationExpression",
                        expression: args[0],
                        index: args[1].name,
                        lowerBound: args[2],
                        upperBound: args[3]
                    };
                }

                return {
                    type: "CallExpression",
                    name: token.value,
                    arguments: args
                };
            }

            // Variable / constant
            return {
                type: "Identifier",
                name: token.value
            };
        }

        // Parenthesized expression
        if (this.match("LPAREN")) {
            const node = this.expression();

            this.expect("RPAREN");

            return node;
        }

        if (this.match("BAR")) {
            const argument = this.expression(true);
            this.expect("BAR");

            return {
                type: "CallExpression",
                name: "abs",
                arguments: [argument]
            };
        }

        throw new Error(
            `Unexpected token ${token.type}`
        );
    }
}
