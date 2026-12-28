import { describe, expect, it } from "vitest";
import Configuration from "/assets/js/modules/configuration.js";
import { getCartesianPlotData } from "/assets/js/modules/cartesianplotter.js";

function formData(values = {}) {
    return {
        get(name) {
            return values[name] ?? null;
        }
    };
}

describe("Configuration", () => {
    describe("constructor", () => {
        it("loads form values and builds the expression AST", () => {
            const config = new Configuration(formData({
                ignoreRvalueBeyond: 0,
                chartType: "polar",
                thetasToUse: "0,90,180",
                layoutTitle: "Polar plot",
                plotName: "Cardioid",
                xaxisTickCount: "24",
                thetaDisplayMode: "radians",
                xaxisRange: "-2,2",
                traceMode: "full",
                desiredXValues: "-0.5, 0.5",
                functionText: "2 * theta"
            }));

            expect(config.currentExpression).toBe("2 * theta");
            expect(config.thetafn).toEqual(expect.any(Function));
            expect(config.ignoreRvalueBeyond).toBe(0);
            expect(config.thetasToUse).toEqual([0, 90, 180]);
            expect(config.layoutTitle).toBe("Polar plot");
            expect(config.plotName).toBe("Cardioid       ");
            expect(config.xaxisTickCount).toBe("24");
            expect(config.displayMode).toBe("radians");
            expect(config.xaxisRange).toEqual([-2, 2]);
            expect(config.traceMode).toBe("full");
            expect(config.optionalDesiredXValues).toEqual([-0.5, 0.5]);
            expect(config.includeExpressionInTitle).toBe(true);
            expect(config.ast).toEqual({
                type: "BinaryExpression",
                operator: "*",
                left: { type: "NumberLiteral", value: 2 },
                right: { type: "Identifier", name: "theta" }
            });
        });

        it("wraps invalid expressions in a SyntaxError", () => {
            expect(() => new Configuration(formData({
                functionText: "theta @ 2"
            }))).toThrowError(new SyntaxError(
                "Unexpected character '@' at position 6"
            ));
        });

        it("parses multiple expressions separated by blank lines", () => {
            const config = new Configuration(formData({
                functionText: "theta\r\n\r\n2 * theta"
            }));

            expect(config.expressions.map(({ expression }) => expression)).toEqual([
                "theta",
                "2 * theta"
            ]);
            expect(config.getExpressionConfig(config.expressions[1]).calculate({ theta: 3 })).toBe(6);
        });

        it("keeps no-equals Cartesian expressions as y=f(x)", () => {
            const config = new Configuration(formData({
                chartType: "cartesian",
                functionText: "x^2"
            }));

            expect(config.plotMode).toBe("cartesian");
            expect(config.getExpressionConfig(config.expressions[0]).calculate({ x: 3 })).toBe(9);
        });

        it("samples an absolute-value expression as a Cartesian graph", () => {
            const config = new Configuration(formData({
                chartType: "cartesian",
                functionText: "|x|",
                xaxisRange: "-2,2",
                sampleCount: "5"
            }));
            const plotData = getCartesianPlotData(
                config.getExpressionConfig(config.expressions[0])
            );

            expect(plotData.xValues).toEqual([-2, -1, 0, 1, 2]);
            expect(plotData.yValues).toEqual([2, 1, 0, 1, 2]);
        });

        it("samples a finite Fourier series as a Cartesian graph", () => {
            const config = new Configuration(formData({
                chartType: "cartesian",
                functionText: "4/pi * sum(sin((2*n - 1)*x)/(2*n - 1), n, 1, 5)",
                xaxisRange: "-1.5707963267948966,1.5707963267948966",
                sampleCount: "3"
            }));
            const plotData = getCartesianPlotData(
                config.getExpressionConfig(config.expressions[0])
            );
            const expectedAtHalfPi = 4 / Math.PI * (
                1 - 1 / 3 + 1 / 5 - 1 / 7 + 1 / 9
            );

            expect(plotData.yValues[0]).toBeCloseTo(-expectedAtHalfPi);
            expect(plotData.yValues[1]).toBeCloseTo(0);
            expect(plotData.yValues[2]).toBeCloseTo(expectedAtHalfPi);
        });

        it("evaluates complete equations as residuals for implicit plots", () => {
            const config = new Configuration(formData({
                chartType: "cartesian",
                functionText: "1 = x^2 + y^2"
            }));

            expect(config.plotMode).toBe("implicit");
            expect(config.getExpressionConfig(config.expressions[0]).calculate({ x: 1, y: 0 })).toBe(0);
            expect(config.getExpressionConfig(config.expressions[0]).calculate({ x: 0, y: 0 })).toBe(1);
        });

        it("interprets no-equals expressions as y=expression in a mixed implicit plot", () => {
            const config = new Configuration(formData({
                chartType: "cartesian",
                functionText: "x^2\n\n1 = x^2 + y^2"
            }));

            expect(config.plotMode).toBe("implicit");
            expect(config.getExpressionConfig(config.expressions[0]).calculate({ x: 2, y: 4 })).toBe(0);
        });

        it("rejects implicit equations in Polar mode", () => {
            expect(() => new Configuration(formData({
                chartType: "polar",
                functionText: "1 = x^2 + y^2"
            }))).toThrowError(new SyntaxError(
                "Implicit equations require Cartesian chart type."
            ));
        });

        it("identifies which expression contains a syntax error", () => {
            expect(() => new Configuration(formData({
                functionText: "theta\n\n2 @ theta"
            }))).toThrowError(new SyntaxError(
                "Expression 2: Unexpected character '@' at position 2"
            ));
        });

        it("rejects input containing no expressions", () => {
            expect(() => new Configuration(formData({
                functionText: " \n\n "
            }))).toThrowError(new SyntaxError("Enter at least one expression."));
        });
    });

    describe("calculate", () => {
        it("evaluates the configured expression with supplied variables", () => {
            const config = new Configuration(formData({
                functionText: "theta + offset"
            }));

            expect(config.calculate({ theta: 2, offset: 5 })).toBe(7);
        });

        it("returns undefined when no AST is configured", () => {
            const config = new Configuration(formData({ functionText: "1" }));
            config.ast = null;

            expect(config.calculate()).toBeUndefined();
        });
    });

    describe("getThetasToUse", () => {
        it("converts a comma-separated list to numbers", () => {
            const config = new Configuration(formData({ functionText: "1" }));

            expect(config.getThetasToUse(formData({
                thetasToUse: "0, 45.5,180"
            }))).toEqual([0, 45.5, 180]);
        });

        it("returns null when no theta list is provided", () => {
            const config = new Configuration(formData({ functionText: "1" }));

            expect(config.getThetasToUse(formData())).toBeNull();
        });
    });

    it("rejects malformed or non-finite table inputs", () => {
        expect(() => new Configuration(formData({
            functionText: "x",
            desiredXValues: "0, nope"
        }))).toThrow("Desired table values must be a comma-separated list of finite numbers.");
    });

    describe("xaxisRange", () => {
        it("converts the configured range endpoints to numbers", () => {
            const config = new Configuration(formData({
                functionText: "1",
                xaxisRange: "-5,15"
            }));

            expect(config.xaxisRange).toEqual([-5, 15]);
        });

        it("returns null when no range is provided", () => {
            const config = new Configuration(formData({ functionText: "1" }));

            expect(config.xaxisRange).toBeNull();
        });
    });

    describe("getRvalueFn", () => {
        it("returns positive and negative radial values for a nonnegative result", () => {
            const config = new Configuration(formData({
                chartType: "polar",
                ignoreRvalueBeyond: 0,
                functionText: "theta"
            }));
            const rValueFn = config.getRvalueFn();

            expect(rValueFn(2, config)).toEqual(["2.0", "-2.0"]);
        });

        it("returns NaN for negative results", () => {
            const config = new Configuration(formData({
                chartType: "polar",
                ignoreRvalueBeyond: 0,
                functionText: "-theta"
            }));

            expect(config.getRvalueFn()(2, config)).toEqual([NaN]);
        });

        it("returns NaN when the configured upper limit is exceeded", () => {
            const config = new Configuration(formData({
                chartType: "polar",
                ignoreRvalueBeyond: 5,
                functionText: "theta"
            }));

            expect(config.getRvalueFn()(6, config)).toEqual([NaN]);
        });
    });
});
