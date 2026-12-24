import { describe, expect, it, vi } from "vitest";
import {
    getImplicitPlotData,
    renderImplicitPlot
} from "/assets/js/modules/implicitplotter.js";

describe("implicitplotter", () => {
    it("samples equation residuals on a two-dimensional grid", () => {
        const plotData = getImplicitPlotData({
            calculate: ({ x, y }) => 1 - x * x - y * y,
            currentExpression: "1 = x^2 + y^2",
            xaxisRange: [-1, 1],
            yaxisRange: [-1, 1],
            sampleCount: 3
        });

        expect(plotData.plotMode).toBe("implicit");
        expect(plotData.xValues).toEqual([-1, 0, 1]);
        expect(plotData.yValues).toEqual([-1, 0, 1]);
        expect(plotData.zValues).toEqual([
            [-1, 0, -1],
            [0, 1, 0],
            [-1, 0, -1]
        ]);
        expect(plotData.plotName).toBe("1 = x^2 + y^2");
    });

    it("rejects invalid ranges and grid sizes", () => {
        expect(() => getImplicitPlotData({
            calculate: () => 0,
            xaxisRange: [1, 1]
        })).toThrow("xaxisRange must contain an increasing pair of finite numbers");
        expect(() => getImplicitPlotData({
            calculate: () => 0,
            sampleCount: 1
        })).toThrow("sampleCount must be an integer greater than 1");
    });

    it("renders contour traces and constrains axes to equal scale", () => {
        const newPlot = vi.fn();
        globalThis.Plotly = { newPlot };

        renderImplicitPlot({
            xValues: [-1, 0, 1],
            yValues: [-1, 0, 1],
            zValues: [[-1, 0, -1], [0, 1, 0], [-1, 0, -1]],
            xaxisRange: [-1, 1],
            yaxisRange: [-1, 1],
            layoutTitle: "Circle",
            plotName: "1 = x^2 + y^2"
        });

        expect(newPlot).toHaveBeenCalledWith(
            "cartesianPlot",
            [expect.objectContaining({
                type: "contour",
                contours: expect.objectContaining({ start: 0, end: 0 }),
                z: expect.any(Array)
            })],
            expect.objectContaining({
                title: { text: "Circle" },
                yaxis: expect.objectContaining({
                    range: [-1, 1],
                    scaleanchor: "x",
                    scaleratio: 1
                })
            })
        );
        expect(newPlot.mock.calls[0][2].margin.b).toBe(84);
    });
});
