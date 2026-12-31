import Configuration from "./modules/configuration.js";
import * as PolarPlotter from "./modules/polarplotter.js";
import * as CartesianPlotter from "./modules/cartesianplotter.js";
import * as ImplicitPlotter from "./modules/implicitplotter.js";
import { PLOT_DATA_STORAGE_KEY } from "./modules/plotDataStorage.js";

export function generatePlot(event) {
    event.preventDefault();
    const formData = new FormData(event.target)
    try {
        const config = new Configuration(formData);
        const isPolar = config.chartType === 'polar';
        const expressionPlotData = config.expressions.map(expression => {
            const expressionConfig = config.getExpressionConfig(expression);
            return config.plotMode === "implicit"
                ? ImplicitPlotter.getImplicitPlotData(expressionConfig)
                : isPolar
                    ? PolarPlotter.getPolarPlotData(expressionConfig)
                    : CartesianPlotter.getCartesianPlotData(expressionConfig);
        });
        const plotData = expressionPlotData.length > 1
            ? { ...expressionPlotData[0], traces: expressionPlotData }
            : expressionPlotData[0];
        displaySyntaxError({}, true);

        sessionStorage.setItem(PLOT_DATA_STORAGE_KEY, JSON.stringify({
            chartType: config.chartType,
            plotData
        }));
        const plotWindow = window.open("./plot.html", "_blank");
        if (!plotWindow) {
            sessionStorage.removeItem(PLOT_DATA_STORAGE_KEY);
            throw new Error("The plot tab was blocked. Allow popups for this site and try again.");
        }
    } catch (error) {
        if (error instanceof SyntaxError) {
            displaySyntaxError(error);
        } else {
            alert(`An error occurred: ${error.message}`);
            console.log(error.stack);
        }
    }
}

function displaySyntaxError(error, reset=false) {
    const errCont = document.querySelector('div#expressionErrorContainer');
    const textarea = document.querySelector('textarea#functionText');
    const errorInput = document.querySelector('input#errorTextInput');
    if (!reset) {
        errCont.removeAttribute('hidden');
        if (textarea) {
            textarea.classList.add("inputError");
            textarea.setAttribute("aria-invalid", "true");
            textarea.focus();
        }
        if (errorInput) {
            errorInput.value = error.message;
        }
    } else {
        errorInput.value = "";
        textarea.classList.remove("inputError")
        textarea.removeAttribute("aria-invalid");
        errCont.setAttribute('hidden', 'true');
    }
}

export function resetPlotAndInputs() {
    const polarChoice = document.querySelector('input[name="chartType"][value="polar"]');
    const selectedChartType = document.querySelector('input[name="chartType"]:checked')?.value;
    const isPolar = polarChoice ? polarChoice.defaultChecked : selectedChartType === 'polar';
    const checkbox = document.querySelector('input[type="checkbox"]#xValsAreAngles');
    if (checkbox) {    
        checkbox.setAttribute('checked', true);
    }
    const checkboxContainer = document.querySelector('div#xValsAreAnglesContainer');
    if (checkboxContainer) {
        checkboxContainer.style.display = isPolar ? 'none' : 'block';
    }
    const thetaDisplayModeContainer = document.querySelector('div#thetaDisplayModeContainer');
    if (thetaDisplayModeContainer) {
        thetaDisplayModeContainer.style.display = isPolar || checkbox?.checked ? 'block' : 'none';
    }
    const displayModeSelect = document.querySelector('select#displayMode');
    if (displayModeSelect) {
        displayModeSelect.value = 'radians';
    }
    const activeDetails = document.querySelector(
        `details[itemid="${isPolar ? "polarPlotInputs" : "cartesianPlotInputs"}"]`
    );
    const inactiveDetails = document.querySelector(
        `details[itemid="${isPolar ? "cartesianPlotInputs" : "polarPlotInputs"}"]`
    );
    if (activeDetails) {
        activeDetails.removeAttribute('open');
        activeDetails.style.display = 'block';
    }
    if (inactiveDetails) {
        inactiveDetails.removeAttribute('open');
        inactiveDetails.style.display = 'none';
    }
    const polarSamplingContainer = document.querySelector("#polarSamplingContainer");
    if (polarSamplingContainer) {
        polarSamplingContainer.style.display = isPolar ? 'block' : 'none';
    }
    updateAxisRangeControls(isPolar);
    displaySyntaxError({}, true);
}

function updateAxisRangeControls(isPolar) {
    const xaxisRangeLabel = document.querySelector("#xaxisRangeLabel");
    if (xaxisRangeLabel) {
        xaxisRangeLabel.textContent = isPolar ? "Radius (r) range" : "X-axis range";
    }
    const yaxisRangeContainer = document.querySelector("#yaxisRangeContainer");
    if (yaxisRangeContainer) {
        yaxisRangeContainer.style.display = isPolar ? 'none' : 'block';
    }
}

export function onXaxisValuesAreAnglesCheckboxChange(event) {
    const isPolar = document.querySelector('input[name="chartType"]:checked').value === 'polar';
    const checkbox = document.querySelector('input[type="checkbox"]#xValsAreAngles');
    if (checkbox && checkbox.checked && !isPolar) {
        const thetaDisplayModeContainer = document.querySelector('div#thetaDisplayModeContainer'); 
        thetaDisplayModeContainer.style.display = 'block';
    } else {
        const thetaDisplayModeContainer = document.querySelector('div#thetaDisplayModeContainer'); 
        thetaDisplayModeContainer.style.display = 'none';
    }
    const xaxisRangeInput = document.querySelector('input#xaxisRange');
    if (xaxisRangeInput) {
        if (checkbox && checkbox.checked) {
            xaxisRangeInput.value = "-360,360";
        } else {
            xaxisRangeInput.value = "-10, 10";
        }
    }
}

export function onChartTypeChange(event) {
    const isPolar = document.querySelector('input[name="chartType"]:checked').value === 'polar';
    const xaxisRangeInput = document.querySelector('input#xaxisRange');
    if (isPolar && xaxisRangeInput) {
        xaxisRangeInput.value = "0,10";
    }
    const detailsToShow = isPolar ? document.querySelector('details[itemid="polarPlotInputs"]') : document.querySelector('details[itemid="cartesianPlotInputs"]');
    const detailsToHide = isPolar ? document.querySelector('details[itemid="cartesianPlotInputs"]') : document.querySelector('details[itemid="polarPlotInputs"]');  
    detailsToShow.style.display = 'block';
    detailsToHide.style.display = 'none';
    const checkboxContainer = document.querySelector('div#xValsAreAnglesContainer');
    if (checkboxContainer) {
        const checkbox = document.querySelector('input#xValsAreAngles');
        checkbox.checked = isPolar; // default to unchecked for cartesianchecked for polar
        checkboxContainer.style.display = isPolar ? 'none' : 'block';
    }
    const thetaDisplayModeContainer = document.querySelector('div#thetaDisplayModeContainer');
    if (thetaDisplayModeContainer) {
        thetaDisplayModeContainer.style.display = isPolar ? 'block' : 'none';
    }
    const polarSamplingContainer = document.querySelector("#polarSamplingContainer");
    if (polarSamplingContainer) {
        polarSamplingContainer.style.display = isPolar ? 'block' : 'none';
    }
    updateAxisRangeControls(isPolar);
}

export function initializeUI() {
    const form = document.querySelector('form#plotConfigForm');
    form.addEventListener('submit', generatePlot, false);
    const createplotActionElements = document.querySelectorAll("[data-action='createplot']");
    for (const btn of createplotActionElements) {
        btn.addEventListener('click', generatePlot, false);
    }
    const resetplotActionElements = document.querySelectorAll("[data-action='resetplot']");
    for (const btn of resetplotActionElements) {
        btn.addEventListener('click', resetPlotAndInputs, false);
    }
    const chartTypeElements = document.querySelectorAll('input[name="chartType"]');
    for (const radio of chartTypeElements) {
        radio.addEventListener('change', onChartTypeChange, false);
    }
    const xValsAreAnglesCheckbox = document.querySelector('input[type="checkbox"]#xValsAreAngles');
    if (xValsAreAnglesCheckbox) {
        xValsAreAnglesCheckbox.addEventListener('change', onXaxisValuesAreAnglesCheckboxChange, false);
    }
    updateAxisRangeControls(
        document.querySelector('input[name="chartType"]:checked')?.value === 'polar'
    );
}

document.addEventListener("DOMContentLoaded", initializeUI, false);

