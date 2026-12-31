import { beforeEach, describe, expect, it, vi } from "vitest";
import { PLOT_DATA_STORAGE_KEY } from "/assets/js/modules/plotDataStorage.js";
import {
    initializePlotViewer,
    initializePrintControls,
    renderPlotResult
} from "/assets/js/plot-viewer.js";

const plotlyMock = {
    newPlot: vi.fn(),
    Plots: { resize: vi.fn() }
};

describe("plot viewer", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.stubGlobal("Plotly", plotlyMock);
        window.alert = vi.fn();
        vi.spyOn(console, "error").mockImplementation(() => {});
        sessionStorage.clear();
        document.body.innerHTML = `
            <p id="plotError" role="alert" hidden></p>
            <div class="plotContainer">
                <div id="polarPlot"></div>
                <div id="cartesianPlot"></div>
            </div>
            <div class="valuesTableContainer"></div>
        `;
    });

    it("renders a polar chart and its requested table rows", () => {
        renderPlotResult({
            chartType: "polar",
            plotData: {
                tableRows: [
                    { rValue: 3, thetaDegrees: 180, thetaRadians: Math.PI },
                    { rValue: 1, thetaDegrees: 0, thetaRadians: 0 }
                ],
                displayMode: "radians",
                plotName: "Polar Plot",
                traceMode: "lines",
                layoutTitle: "Polar Plot",
                xaxisTickCount: 4,
                xaxisRange: [0, 3]
            }
        });

        expect(plotlyMock.newPlot).toHaveBeenCalledWith(
            "polarPlot",
            expect.any(Array),
            expect.any(Object)
        );
        expect(document.querySelector("#polarPlot").hidden).toBe(false);
        expect(document.querySelector("#cartesianPlot").hidden).toBe(true);
        expect(document.querySelector(".plotContainer").dataset.chartType).toBe("polar");
        expect(document.querySelectorAll("#rValueTable tbody tr")).toHaveLength(2);
        expect(document.querySelector("#rValueTable tbody tr:first-child").textContent).toBe("0.00000.0001.000");
    });

    it("prints the selected plot, table, or combined content", () => {
        document.body.innerHTML = `
            <div class="plotContainer"><div id="polarPlot"></div></div>
            <select id="printMode">
                <option value="both">Plot + table</option>
                <option value="plot">Plot only</option>
                <option value="table">Table only</option>
            </select>
            <button id="printButton" type="button">Print</button>
        `;
        const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
        initializePrintControls();

        const mode = document.querySelector("#printMode");
        const button = document.querySelector("#printButton");
        mode.value = "plot";
        button.click();
        expect(document.body.dataset.printMode).toBe("plot");

        window.dispatchEvent(new Event("beforeprint"));
        expect(plotlyMock.Plots.resize).toHaveBeenCalledWith(document.querySelector("#polarPlot"));
        window.dispatchEvent(new Event("afterprint"));
        expect(document.body.dataset.printMode).toBeUndefined();
        expect(plotlyMock.Plots.resize).toHaveBeenCalledTimes(2);

        mode.value = "table";
        button.click();
        expect(document.body.dataset.printMode).toBe("table");

        window.dispatchEvent(new Event("beforeprint"));
        expect(plotlyMock.Plots.resize).toHaveBeenCalledTimes(2);
        window.dispatchEvent(new Event("afterprint"));
        expect(plotlyMock.Plots.resize).toHaveBeenCalledTimes(3);
        mode.value = "both";
        button.click();
        expect(document.body.dataset.printMode).toBe("both");
        expect(printSpy).toHaveBeenCalledTimes(3);
    });

    it("renders a Cartesian chart and its requested table rows", () => {
        renderPlotResult({
            chartType: "cartesian",
            plotData: {
                tableRows: [
                    { xValue: 90, yValue: 2 },
                    { xValue: 0, yValue: 1 }
                ],
                xValsAreAngles: true,
                displayMode: "radians",
                plotName: "Cartesian Plot",
                xaxisRange: [0, 180]
            }
        });

        expect(plotlyMock.newPlot).toHaveBeenCalledWith(
            "cartesianPlot",
            expect.any(Array),
            expect.any(Object)
        );
        expect(document.querySelector("#polarPlot").hidden).toBe(true);
        expect(document.querySelector("#cartesianPlot").hidden).toBe(false);
        expect(document.querySelector(".plotContainer").dataset.chartType).toBe("cartesian");
        expect(document.querySelectorAll("#xyValueTable tbody tr")).toHaveLength(2);
        expect(document.querySelector("#xyValueTable thead").textContent).toBe("theta (radians)f(x)");
        expect(document.querySelector("#xyValueTable tbody tr:first-child").textContent).toBe("0.00001.000");
        expect(document.querySelector("#xyValueTable tbody tr:last-child").textContent).toBe("1.57082.000");
    });

    it("renders implicit equations as contours without a function-value table", () => {
        renderPlotResult({
            chartType: "cartesian",
            plotData: {
                plotMode: "implicit",
                xValues: [-1, 0, 1],
                yValues: [-1, 0, 1],
                zValues: [[-1, 0, -1], [0, 1, 0], [-1, 0, -1]],
                xaxisRange: [-1, 1],
                yaxisRange: [-1, 1],
                plotName: "1 = x^2 + y^2"
            }
        });

        expect(plotlyMock.newPlot).toHaveBeenCalledWith(
            "cartesianPlot",
            [expect.objectContaining({ type: "contour" })],
            expect.any(Object)
        );
        expect(document.querySelector("#xyValueTable")).toBeNull();
    });

    it("does not mutate the plot data when rendering the table", () => {
        const plotData = {
            xValues: [0, 1],
            yValues: [0, 1],
            optionalDesiredXValues: [1]
        };

        renderPlotResult({ chartType: "cartesian", plotData });

        expect(plotData.xValues).toEqual([0, 1]);
        expect(plotData.yValues).toEqual([0, 1]);
    });

    it("labels rows for each expression in a multi-trace result", () => {
        renderPlotResult({
            chartType: "cartesian",
            plotData: {
                plotName: "y = x",
                traces: [
                    {
                        xValues: [0, 1],
                        yValues: [0, 1],
                        plotName: "y = x"
                    },
                    {
                        xValues: [0, 1],
                        yValues: [0, 2],
                        plotName: "y = 2x"
                    }
                ]
            }
        });

        expect(document.querySelector("#xyValueTable thead").textContent).toContain("Expression");
        expect(document.querySelectorAll("#xyValueTable tbody tr")).toHaveLength(4);
        expect(document.querySelector("#xyValueTable tbody tr:first-child td").textContent).toBe("y = x");
        expect(document.querySelector("#xyValueTable tbody tr:nth-child(3) td").textContent).toBe("y = 2x");
    });

    it("marks undefined requested values inline without an alert", () => {
        renderPlotResult({
            chartType: "cartesian",
            plotData: {
                tableRows: [
                    { xValue: 1, yValue: 3 },
                    { xValue: 8, yValue: null }
                ],
                plotName: "Cartesian Plot"
            }
        });

        expect(window.alert).not.toHaveBeenCalled();
        expect(document.querySelectorAll("#xyValueTable tbody tr")).toHaveLength(2);
        expect(document.querySelector("#xyValueTable tbody tr:last-child").textContent).toBe("8.0000undefined");
        expect(document.querySelector(".table-status").textContent).toContain("marked");
    });

    it("labels polar traces and alerts when none of their requested angles match", () => {
        renderPlotResult({
            chartType: "polar",
            plotData: {
                plotName: "Polar traces",
                traces: [
                    {
                        plotName: "r = 1",
                        rValues: ["1"],
                        degreeValues: [0],
                        thetaValues: [0]
                    },
                    {
                        plotName: "r = 2",
                        rValues: ["2", "3"],
                        degreeValues: [90, 180],
                        thetaValues: [Math.PI / 2, Math.PI],
                        optionalDesiredXValues: [45]
                    }
                ]
            }
        });

        expect(document.querySelector("#rValueTable thead").textContent).toContain("Expression");
        expect(document.querySelectorAll("#rValueTable tbody tr")).toHaveLength(3);
        expect(document.querySelector("#rValueTable tbody tr:last-child").textContent).toBe("r = 23.1416180.0003.000");
        expect(window.alert).not.toHaveBeenCalled();
    });

    it("renders undefined Cartesian values without angle conversion", () => {
        renderPlotResult({
            chartType: "cartesian",
            plotData: {
                xValues: [2],
                yValues: [null],
                plotName: "Discontinuous",
                displayMode: "degrees"
            }
        });

        expect(document.querySelector("#xyValueTable tbody tr").textContent).toBe("2.0000undefined");
    });

    it("renders plots without a results table when its container is absent", () => {
        document.querySelector(".valuesTableContainer").remove();

        renderPlotResult({
            chartType: "cartesian",
            plotData: {
                xValues: [0],
                yValues: [1]
            }
        });

        expect(plotlyMock.newPlot).toHaveBeenCalledTimes(1);
        expect(document.querySelector("#xyValueTable")).toBeNull();
    });

    it("leaves the caption blank and skips incomplete polar traces", () => {
        renderPlotResult({
            chartType: "polar",
            plotData: {
                traces: [
                    { rValues: ["1"], degreeValues: [0] },
                    {}
                ]
            }
        });

        expect(document.querySelector("#rValueTable caption").textContent).toBe("");
        expect(document.querySelectorAll("#rValueTable tbody tr")).toHaveLength(0);
    });

    it("rejects missing plot data and unsupported chart types", () => {
        expect(() => renderPlotResult(null)).toThrow(TypeError);
        expect(() => renderPlotResult({ chartType: "unknown", plotData: {} }))
            .toThrow("Unsupported chart type 'unknown'.");
    });

    it("loads and removes the stored result before rendering it", () => {
        sessionStorage.setItem(PLOT_DATA_STORAGE_KEY, JSON.stringify({
            chartType: "cartesian",
            plotData: {
                xValues: [0, 1],
                yValues: [0, 1],
                plotName: "Line",
                xaxisRange: [0, 1]
            }
        }));

        initializePlotViewer();

        expect(sessionStorage.getItem(PLOT_DATA_STORAGE_KEY)).toBeNull();
        expect(plotlyMock.newPlot).toHaveBeenCalledTimes(1);
    });

    it("shows an explicit message when no plot data was provided", () => {
        initializePlotViewer();

        expect(document.querySelector("#plotError").hidden).toBe(false);
        expect(document.querySelector("#plotError").textContent).toContain("No plot data was found");
    });

    it("shows a message when stored plot data cannot be parsed", () => {
        sessionStorage.setItem(PLOT_DATA_STORAGE_KEY, "{");

        initializePlotViewer();

        expect(document.querySelector("#plotError").hidden).toBe(false);
        expect(document.querySelector("#plotError").textContent).toContain("JSON");
        expect(sessionStorage.getItem(PLOT_DATA_STORAGE_KEY)).toBeNull();
        expect(console.error).toHaveBeenCalledWith(expect.any(SyntaxError));
    });

    it("logs initialization errors when the error container is absent", () => {
        document.querySelector("#plotError").remove();

        initializePlotViewer();

        expect(console.error).toHaveBeenCalledWith(expect.any(Error));
    });
});
