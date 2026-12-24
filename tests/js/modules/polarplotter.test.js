import { describe, expect, it, vi } from "vitest";
import {
    getAxisTickLabels,
    getPolarPlotData,
    getPolarPlotLayout,
    getTraceData,
    renderPolarPlot
} from "/assets/js/modules/polarplotter.js";

describe("polarplotter", () => {
    describe("getAxisTickLabels", () => {
        it.each([
            [24, "π/12", "15°"],
            [12, "π/6", "30°"],
            [8, "π/4", "45°"],
            [4, "π/2", "90°"]
        ])("returns labels for %s slices", (sliceCount, radianLabel, degreeLabel) => {
            const labels = getAxisTickLabels(sliceCount);
            const zeroIndex = sliceCount * 3;

            expect(labels.tickValues).toHaveLength(sliceCount * 6 + 1);
            expect(labels.tickValues[0]).toBe(-1080);
            expect(labels.tickValues.at(-1)).toBe(1080);
            expect(labels.radianTickLabels).toHaveLength(sliceCount * 6 + 1);
            expect(labels.degreeTickLabels).toHaveLength(sliceCount * 6 + 1);
            expect(labels.radianTickLabels[0]).toBe("-6π");
            expect(labels.radianTickLabels.at(-1)).toBe("6π");
            expect(labels.degreeTickLabels[0]).toBe("-1080°");
            expect(labels.degreeTickLabels.at(-1)).toBe("1080°");
            expect(labels.tickValues[zeroIndex + 1]).toBe(360 / sliceCount);
            expect(labels.radianTickLabels[zeroIndex + 1]).toBe(radianLabel);
            expect(labels.degreeTickLabels[zeroIndex + 1]).toBe(degreeLabel);
        });
    });

    describe("getPolarPlotLayout", () => {
        it("uses radians by default and includes the radial range", () => {
            const layout = getPolarPlotLayout({
                title: "Polar Plot",
                displayMode: "radians",
                xaxisTickCount: 4,
                xaxisRange: [0, 5]
            });

            expect(layout.title).toEqual({ text: "Polar Plot" });
            expect(layout.legend).toEqual({
                orientation: "v",
                x: 0.5,
                xanchor: "center",
                y: -0.2,
                yanchor: "top"
            });
            expect(layout.margin.b).toBe(84);
            expect(layout.polar.angularaxis.tickvals).toEqual(getAxisTickLabels(4).tickValues);
            expect(layout.polar.angularaxis.ticktext).toEqual(getAxisTickLabels(4).radianTickLabels);
            expect(layout.polar.radialaxis.range).toEqual([0, 5]);
        });

        it("uses degree labels for degree display mode", () => {
            const layout = getPolarPlotLayout({
                title: "Degrees",
                displayMode: "degrees",
                xaxisTickCount: 4,
                xaxisRange: [-2, 2]
            });

            expect(layout.polar.angularaxis.ticktext).toEqual(getAxisTickLabels(4).degreeTickLabels);
            expect(layout.polar.angularaxis.period).toBe(360);
        });
    });

    describe("getTraceData", () => {
        it("uses radians when the display mode is radians", () => {
            expect(getTraceData([1, 2], [0, Math.PI], [0, 180], {
                displayMode: "radians",
                plotName: "Radius",
                mode: "lines",
                color: "peru"
            })).toEqual({
                r: [1, 2],
                theta: [0, Math.PI],
                thetaunit: "radians",
                mode: "lines",
                connectgaps: false,
                name: "Radius",
                line: { color: "peru" },
                marker: {
                    color: "#247f9b",
                    symbol: "square",
                    size: 10
                },
                type: "scatterpolar"
            });
        });

        it("uses degree values for degree display mode", () => {
            const trace = getTraceData([1], [Math.PI / 2], [90], {
                displayMode: "degrees",
                plotName: "Degrees",
                mode: "lines+markers",
                color: "lightcoral"
            });

            expect(trace.theta).toEqual([90]);
            expect(trace.thetaunit).toBe("degrees");
            expect(trace.mode).toBe("lines+markers");
            expect(trace.line.color).toBe("lightcoral");
        });
    });

    describe("renderPolarPlot", () => {
        it("renders one trace when negative values are absent", () => {
            const newPlot = vi.fn();
            globalThis.Plotly = { newPlot };
            const plotData = {
                rValues: [1],
                thetaValues: [0],
                degreeValues: [0],
                displayMode: "radians",
                plotName: "Radius",
                traceMode: "lines",
                layoutTitle: "Plot",
                xaxisTickCount: 4,
                xaxisRange: [0, 2]
            };

            renderPolarPlot(plotData);

            expect(newPlot).toHaveBeenCalledWith(
                "polarPlot",
                [expect.objectContaining({ name: "Radius" })],
                expect.objectContaining({
                    title: { text: "Plot" },
                    polar: expect.objectContaining({
                        radialaxis: { range: [0, 2] }
                    })
                })
            );
        });

        it("renders a second trace when negative values are present", () => {
            const newPlot = vi.fn();
            globalThis.Plotly = { newPlot };
            const plotData = {
                rValues: [1],
                minusRValues: ["-1.0"],
                thetaValues: [0],
                degreeValues: [0],
                displayMode: "degrees",
                plotName: "Radius",
                traceMode: "lines",
                layoutTitle: "Plot",
                xaxisTickCount: 4,
                xaxisRange: [0, 2]
            };

            renderPolarPlot(plotData);

            const traces = newPlot.mock.calls[0][1];
            expect(newPlot.mock.calls[0][2].margin.b).toBe(108);
            expect(traces).toHaveLength(2);
            expect(traces[1].name).toBe("Radius (Negative r)             ");
            expect(traces[1].line.color).toBe("lightcoral");
        });

        it("renders multiple expressions together and distinguishes negative-radius traces", () => {
            const newPlot = vi.fn();
            globalThis.Plotly = { newPlot };

            renderPolarPlot({
                traces: [
                    {
                        rValues: ["1.0"],
                        minusRValues: ["-1.0"],
                        thetaValues: [0],
                        degreeValues: [0],
                        displayMode: "radians",
                        plotName: "r = 1",
                        traceMode: "lines"
                    },
                    {
                        rValues: ["2.0"],
                        minusRValues: null,
                        thetaValues: [0],
                        degreeValues: [0],
                        displayMode: "radians",
                        plotName: "r = 2",
                        traceMode: "lines"
                    }
                ]
            });

            const traces = newPlot.mock.calls[0][1];
            expect(traces).toHaveLength(3);
            expect(traces.map(trace => trace.name)).toEqual([
                "r = 1",
                "r = 1 (Negative r)",
                "r = 2"
            ]);
            expect(traces[0].line.color).toBe(traces[1].line.color);
            expect(traces[1].line.dash).toBe("dot");
            expect(traces[0].line.color).not.toBe(traces[2].line.color);
        });
    });

    describe("getPolarPlotData", () => {
        it("converts selected degree values and builds plot data", () => {
            const config = {
                thetasToUse: [0, 90],
                getRvalueFn: () => () => ["1.0", "-1.0"],
                calculate: () => 1,
                ignoreRvalueBeyond: 0,
                layoutTitle: "Plot r vs theta",
                currentExpression: "theta",
                plotName: "Radius",
                xaxisTickCount: 4,
                displayMode: "radians",
                xaxisRange: [0, 2]
            };

            expect(getPolarPlotData(config)).toEqual({
                chartType: undefined,
                xValsAreAngles: undefined,
                rValues: ["1.0", "1.0"],
                minusRValues: ["-1.0", "-1.0"],
                degreeValues: [0, 90],
                thetaValues: [0, Math.PI / 2],
                layoutTitle: "Plot r = theta vs theta",
                plotName: "Radius",
                xaxisTickCount: 4,
                displayMode: "radians",
                xaxisRange: [0, 2],
                tableRows: [
                    { thetaRadians: 0, thetaDegrees: 0, rValue: 1 },
                    { thetaRadians: Math.PI / 2, thetaDegrees: 90, rValue: 1 }
                ]
            });
        });

        it("evaluates requested table angles independently from plot sample angles", () => {
            const config = {
                chartType: "polar",
                thetasToUse: [0, 90],
                optionalDesiredXValues: [45],
                getRvalueFn: () => theta => [String(theta)],
                calculate: ({ theta }) => theta,
                ignoreRvalueBeyond: 0,
                layoutTitle: "Polar Plot",
                currentExpression: "theta",
                plotName: "Radius",
                xaxisTickCount: 4,
                displayMode: "radians",
                xaxisRange: [0, 2]
            };

            const plotData = getPolarPlotData(config);

            expect(plotData.degreeValues).toEqual([0, 90]);
            expect(plotData.tableRows).toHaveLength(1);
            expect(plotData.tableRows[0].thetaDegrees).toBe(45);
            expect(plotData.tableRows[0].thetaRadians).toBeCloseTo(Math.PI / 4);
            expect(plotData.tableRows[0].rValue).toBeCloseTo(Math.PI / 4);
        });

        it("keeps undefined requested polar values in the table rows", () => {
            const config = {
                chartType: "polar",
                thetasToUse: [0],
                optionalDesiredXValues: [90],
                getRvalueFn: () => () => [NaN],
                calculate: () => NaN,
                ignoreRvalueBeyond: 0,
                layoutTitle: "Polar Plot",
                currentExpression: "theta",
                plotName: "Radius",
                xaxisTickCount: 4,
                displayMode: "radians",
                xaxisRange: [0, 2]
            };

            expect(getPolarPlotData(config).tableRows).toEqual([
                { thetaRadians: Math.PI / 2, thetaDegrees: 90, rValue: null }
            ]);
        });

        it("shows defined polar values even when the plot filters them out", () => {
            const config = {
                chartType: "polar",
                thetasToUse: [0],
                optionalDesiredXValues: [45, 90],
                getRvalueFn: () => () => [NaN],
                calculate: ({ theta }) => theta < 1 ? -1 : 200,
                ignoreRvalueBeyond: 100,
                layoutTitle: "Polar Plot",
                currentExpression: "theta",
                plotName: "Radius",
                xaxisTickCount: 4,
                displayMode: "radians",
                xaxisRange: [0, 2]
            };

            expect(getPolarPlotData(config).tableRows.map(row => row.rValue)).toEqual([-1, 200]);
        });

        it("uses the expression as the plot name when the configured name is blank", () => {
            const config = {
                thetasToUse: [0],
                getRvalueFn: () => () => [NaN],
                calculate: () => NaN,
                ignoreRvalueBeyond: 0,
                layoutTitle: "Polar Plot",
                currentExpression: "sin(theta)",
                plotName: "       ",
                xaxisTickCount: 24,
                displayMode: "radians",
                xaxisRange: [0, 1]
            };

            expect(getPolarPlotData(config).plotName).toBe("r = sin(theta)");
            expect(getPolarPlotData(config).minusRValues).toBeNull();
        });
    });
});
