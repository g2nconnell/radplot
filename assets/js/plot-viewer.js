import { PLOT_DATA_STORAGE_KEY } from "./modules/plotDataStorage.js";
import * as PolarPlotter from "./modules/polarplotter.js";
import * as CartesianPlotter from "./modules/cartesianplotter.js";
import * as ImplicitPlotter from "./modules/implicitplotter.js";

export function renderPlotResult(result) {
    if (!result || !result.plotData) {
        throw new TypeError("The plot data is missing or invalid.");
    }

    const polarPlot = document.querySelector("#polarPlot");
    const cartesianPlot = document.querySelector("#cartesianPlot");
    polarPlot.hidden = result.chartType !== "polar";
    cartesianPlot.hidden = result.chartType !== "cartesian";

    if (result.chartType === "polar") {
        PolarPlotter.renderPolarPlot(result.plotData);
        updateRvalueTable(result.plotData);
    } else if (result.chartType === "cartesian") {
        if (result.plotData.plotMode === "implicit") {
            ImplicitPlotter.renderImplicitPlot(result.plotData);
        } else {
            CartesianPlotter.renderCartesianPlot(result.plotData);
            updateXYvalueTable(result.plotData);
        }
    } else {
        throw new RangeError(`Unsupported chart type '${result.chartType}'.`);
    }

    const plotContainer = document.querySelector(".plotContainer");
    if (plotContainer) {
        plotContainer.dataset.chartType = result.chartType;
    }
}

export function initializePlotViewer() {
    try {
        const serializedResult = sessionStorage.getItem(PLOT_DATA_STORAGE_KEY);
        if (!serializedResult) {
            throw new Error("No plot data was found. Return to the inputs page and generate a plot.");
        }
        sessionStorage.removeItem(PLOT_DATA_STORAGE_KEY);
        renderPlotResult(JSON.parse(serializedResult));
    } catch (error) {
        const errorContainer = document.querySelector("#plotError");
        if (errorContainer) {
            errorContainer.textContent = error.message;
            errorContainer.hidden = false;
        }
        console.error(error);
    }
}

export function initializePrintControls() {
    const printMode = document.querySelector("#printMode");
    const printButton = document.querySelector("#printButton");
    if (!printMode || !printButton) {
        return;
    }

    printButton.addEventListener("click", () => {
        document.body.dataset.printMode = printMode.value;
        window.print();
    });
    const resizePlot = () => {
        if (document.body.dataset.printMode === "table") {
            return;
        }
        const graph = document.querySelector(".plotContainer > div:not([hidden])");
        if (graph && window.Plotly?.Plots?.resize) {
            window.Plotly.Plots.resize(graph);
        }
    };
    window.addEventListener("beforeprint", resizePlot);
    const printMedia = window.matchMedia?.("print");
    printMedia?.addEventListener("change", event => {
        if (event.matches) {
            resizePlot();
        }
    });
    window.addEventListener("afterprint", () => {
        delete document.body.dataset.printMode;
        resizePlot();
    });
}

function createResultsTable(id, plotData, headings) {
    const container = document.querySelector(".valuesTableContainer");
    if (!container) {
        return null;
    }

    const table = document.createElement("table");
    table.id = id;
    const caption = document.createElement("caption");
    caption.textContent = plotData.plotName ?? "";
    table.appendChild(caption);

    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    for (const heading of headings) {
        const header = document.createElement("th");
        header.textContent = heading;
        header.scope = "col";
        headerRow.appendChild(header);
    }
    head.appendChild(headerRow);
    table.appendChild(head);
    table.appendChild(document.createElement("tbody"));
    container.replaceChildren(table);
    return table;
}

function updateRvalueTable(plotData) {
    const expressionData = plotData.traces ?? [plotData];
    const includeExpression = expressionData.length > 1;
    const headings = includeExpression
        ? ["Expression", "theta (radians)", "theta (degrees)", "r"]
        : ["theta (radians)", "theta (degrees)", "r"];
    const table = createResultsTable("rValueTable", plotData, headings);
    appendRTableRows(table, expressionData, includeExpression);
}

function updateXYvalueTable(plotData) {
    const expressionData = plotData.traces ?? [plotData];
    const includeExpression = expressionData.length > 1;
    const isAngle = expressionData.some(expression => expression.xValsAreAngles);
    const inputHeading = isAngle
        ? `theta (${expressionData[0]?.displayMode === "radians" ? "radians" : "degrees"})`
        : "x";
    const headings = includeExpression
        ? ["Expression", inputHeading, "f(x)"]
        : [inputHeading, "f(x)"];
    const table = createResultsTable("xyValueTable", plotData, headings);
    appendXYTableRows(table, expressionData, includeExpression);
}

function appendRTableRows(table, expressionData, includeExpression) {
    let hasUndefinedValues = false;
    for (const plotData of expressionData) {
        const rows = getPolarTableRows(plotData);
        if (table && rows) {
            for (const values of sortRows(rows, row => row.thetaDegrees)) {
                const row = document.createElement("tr");
                if (includeExpression) {
                    appendCell(row, plotData.plotName);
                }
                appendCell(row, formatNumber(values.thetaRadians, 4));
                appendCell(row, formatNumber(values.thetaDegrees, 3));
                appendCell(row, formatNumber(values.rValue, 3));
                hasUndefinedValues = hasUndefinedValues || isUndefinedValue(values.rValue);
                table.tBodies[0].appendChild(row);
            }
        }
    }
    addUndefinedStatus(table, hasUndefinedValues);
}

function appendXYTableRows(table, expressionData, includeExpression) {
    let hasUndefinedValues = false;
    for (const plotData of expressionData) {
        const rows = getCartesianTableRows(plotData);
        if (table && rows) {
            for (const values of sortRows(rows, row => row.xValue)) {
                const row = document.createElement("tr");
                if (includeExpression) {
                    appendCell(row, plotData.plotName);
                }
                let xValue = values.xValue;
                if (plotData.xValsAreAngles && plotData.displayMode === "radians") {
                    xValue = Number(xValue) * Math.PI / 180;
                }
                appendCell(row, formatNumber(xValue, 4));
                appendCell(row, formatNumber(values.yValue, 3));
                hasUndefinedValues = hasUndefinedValues || isUndefinedValue(values.yValue);
                table.tBodies[0].appendChild(row);
            }
        }
    }
    addUndefinedStatus(table, hasUndefinedValues);
}

function getCartesianTableRows(plotData) {
    if (Array.isArray(plotData?.tableRows)) {
        return plotData.tableRows;
    }
    if (!plotData?.xValues || !plotData.yValues) {
        return null;
    }
    return plotData.xValues.map((xValue, index) => ({
        xValue,
        yValue: plotData.yValues[index]
    }));
}

function getPolarTableRows(plotData) {
    if (Array.isArray(plotData?.tableRows)) {
        return plotData.tableRows;
    }
    if (!plotData?.rValues || !plotData.degreeValues || !plotData.thetaValues) {
        return null;
    }
    return plotData.rValues.map((rValue, index) => ({
        rValue,
        thetaDegrees: plotData.degreeValues[index],
        thetaRadians: plotData.thetaValues[index]
    }));
}

function sortRows(rows, getValue) {
    return [...rows].sort((left, right) => getValue(left) - getValue(right));
}

function formatNumber(value, decimals) {
    if (isUndefinedValue(value)) {
        return "undefined";
    }
    return Number(value).toFixed(decimals);
}

function isUndefinedValue(value) {
    return value === null || value === undefined || !Number.isFinite(Number(value));
}

function addUndefinedStatus(table, hasUndefinedValues) {
    if (!table || !hasUndefinedValues) {
        return;
    }
    const status = document.createElement("p");
    status.className = "table-status";
    status.setAttribute("role", "status");
    status.textContent = "Undefined function values are marked in the table.";
    table.after(status);
}

function appendCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.appendChild(cell);
}
