import { PlotterConstants } from "./plotterConstants.js";
import { getCartesianPlotLayout } from "./cartesianplotter.js";

/**
 * Validates a range to ensure it is an array of two finite numbers in increasing order.
 * Throws a RangeError if the range is invalid.
 * @param {number[]} range - The range to validate, expected to be an array of two finite numbers in increasing order.
 * @param {string} name - The name of the range being validated, used in error messages.
 */
function validateRange(range, name) {
    if (!Array.isArray(range) || range.length !== 2 ||
        !range.every(Number.isFinite) || range[0] >= range[1]) {
        throw new RangeError(`${name} must contain an increasing pair of finite numbers`);
    }
}

/**
 * Samples an implicit equation's residual over a rectangular grid.
 * @param {Object} config - Plot configuration options.
 * @returns {Object} Sampled implicit plot data.
 */
export function getImplicitPlotData(config = {}) {
    const xaxisRange = config.xaxisRange ?? [-5, 5];
    const yaxisRange = config.yaxisRange ?? [-5, 5];
    const sampleCount = config.sampleCount ?? 100;
    validateRange(xaxisRange, "xaxisRange");
    validateRange(yaxisRange, "yaxisRange");
    if (!Number.isInteger(sampleCount) || sampleCount < 2) {
        throw new RangeError("sampleCount must be an integer greater than 1");
    }

    const xValues = Array.from({ length: sampleCount }, (_, index) =>
        xaxisRange[0] + index * (xaxisRange[1] - xaxisRange[0]) / (sampleCount - 1)
    );
    const yValues = Array.from({ length: sampleCount }, (_, index) =>
        yaxisRange[0] + index * (yaxisRange[1] - yaxisRange[0]) / (sampleCount - 1)
    );
    const zValues = yValues.map(y => xValues.map(x => {
        const residual = config.calculate({ x, y });
        return Number.isFinite(residual) ? residual : null;
    }));

    return {
        plotMode: "implicit",
        xValues,
        yValues,
        zValues,
        xaxisRange,
        yaxisRange,
        layoutTitle: config.layoutTitle ?? "Implicit Plot",
        plotName: config.plotName?.trim()
            ? config.plotName
            : config.currentExpression ?? "",
        traceMode: config.traceMode ?? "lines"
    };
}

/**
 * Generates a contour trace for a given implicit plot data and index.
 * @param {Object} plotData - Sampled implicit plot data.
 * @param {number} index - Index of the trace, used to determine the line color.
 * @returns {Object} Plotly contour trace configuration.
 */
function getContourTrace(plotData, index) {
    return {
        x: plotData.xValues,
        y: plotData.yValues,
        z: plotData.zValues,
        name: plotData.plotName ?? "",
        type: "contour",
        contours: {
            start: 0,
            end: 0,
            size: 1,
            coloring: "none"
        },
        line: {
            color: PlotterConstants.TraceColors[index % PlotterConstants.TraceColors.length],
            width: 2
        },
        showscale: false,
        connectgaps: false
    };
}

/**
 * Renders one or more implicit-equation contours.
 * @param {Object} plotData - Sampled implicit plot data.
 */
export function renderImplicitPlot(plotData = {}) {
    const expressionData = plotData.traces ?? [plotData];
    const traces = expressionData.map(getContourTrace);
    const layout = getCartesianPlotLayout({
        title: plotData.layoutTitle,
        xaxisRange: plotData.xaxisRange,
        yaxisRange: plotData.yaxisRange,
        chartType: "cartesian",
        xValsAreAngles: false,
        legendItemCount: traces.length
    });
    layout.yaxis.scaleanchor = "x";
    layout.yaxis.scaleratio = 1;

    Plotly.newPlot("cartesianPlot", traces, layout);
}
