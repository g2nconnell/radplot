# Software Design

## Purpose and scope

RadPlot is a client-side math plotting application. It accepts mathematical expressions, evaluates them in the browser, and displays polar or Cartesian charts with corresponding result tables. It can also plot implicit Cartesian equations.

The application is a static website with no application server, account system, or server-side data store. User input and generated plot data remain in the browser. The production site is built with Vite and deployed to GitHub Pages.

## System architecture

```mermaid
flowchart TD
    User[User] --> InputPage["index.html"]
    InputPage --> Main["main.js: form and UI orchestration"]
    Main --> Config["Configuration"]
    Config --> Lexer --> Parser --> AST[Expression AST]
    Config --> Plotter{"Plot mode"}
    AST --> Evaluator
    Plotter --> Evaluator
    Plotter --> PlotData["Plot data and table rows"]
    PlotData --> Storage["sessionStorage handoff"]
    Storage --> PlotPage["plot.html / plot-page.js"]
    PlotPage --> Viewer["plot-viewer.js"]
    Viewer --> Plotly["Plotly.js"]
    Viewer --> ResultsTable["HTML results table"]
```

The input page constructs configuration and plot data before opening the result tab. The plot page reads the serialized result, renders the chart and table, and removes the consumed storage item.

## Components

| Component | Responsibility |
| --- | --- |
| [`index.html`](./index.html) | Input form, user guidance, examples, and expression help. |
| [`main.js`](./assets/js/main.js) | Initializes form handlers, updates chart-specific controls, builds plot data, reports input errors, and opens the result page. |
| [`Configuration`](./assets/js/modules/configuration.js) | Reads form values, separates multiple expressions, tokenizes/parses each expression, selects explicit or implicit plot mode, and provides evaluation functions to plotters. |
| [`Lexer`](./assets/js/modules/lexer.js) | Converts expression text into tokens and inserts implicit multiplication where supported. |
| [`Parser`](./assets/js/modules/parser.js) | Converts tokens into an abstract syntax tree (AST), including equations, absolute values, and finite sums. |
| [`Evaluator`](./assets/js/modules/evaluator.js) | Evaluates AST nodes using the supported operators, functions, constants, and variables. |
| [`polarplotter.js`](./assets/js/modules/polarplotter.js) | Samples polar expressions, prepares polar traces and radial-axis layout, and returns table rows. |
| [`cartesianplotter.js`](./assets/js/modules/cartesianplotter.js) | Samples explicit Cartesian functions, builds traces and axis layout, and returns table rows. |
| [`implicitplotter.js`](./assets/js/modules/implicitplotter.js) | Samples the residual of an implicit equation over a Cartesian grid and creates contour data. |
| [`plotterConstants.js`](./assets/js/modules/plotterConstants.js) | Shared trace colors, default polar sample angles, and angle tick values/labels. |
| [`plotDataStorage.js`](./assets/js/modules/plotDataStorage.js) | Defines the session-storage key used to transfer results to the plot tab. |
| [`plot.html`](./plot.html) and [`plot-page.js`](./assets/js/plot-page.js) | Result-page shell; loads Plotly from its CDN, initializes print controls, and starts plot rendering. |
| [`plot-viewer.js`](./assets/js/plot-viewer.js) | Selects the plot renderer, creates the results table, handles missing/invalid plot data, and manages print behavior. |
| [`radplot.css`](./assets/css/radplot.css) | Styles the input and result pages, including print layouts. |

## Expression processing

Each non-empty expression block is processed independently:

1. The lexer converts characters to tokens and inserts implicit multiplication for adjacent values where appropriate.
2. The parser constructs an AST using arithmetic precedence and associativity rules.
3. The evaluator resolves the AST for each sample point using the variables provided by the selected plotter.

The expression language supports numeric literals, identifiers, parentheses, unary `+` and `-`, binary `+`, `-`, `*`, `/`, and `^`, equality, function calls, and absolute values written as `abs(...)` or `|...|`. Supported functions are `sqrt`, `abs`, `max`, `min`, `pow`, `sin`, `cos`, `tan`, `csc`, `sec`, `cot`, `log`, and `ln`. The `sum(expression, index, lower, upper)` form evaluates inclusive integer bounds and enforces a 10,000-term limit per expression evaluation.

Expressions without an equals sign are explicit functions for the selected chart type. In Cartesian mode, an equation such as `1 = x^2 + y^2` selects implicit contour plotting. If an expression set contains an equation, non-equation expressions in that set are treated as equations of the form `y = expression`. Implicit equations are not supported in Polar mode.

No JavaScript `eval` is used. User expressions are parsed into the application's own AST and evaluated through the allowlisted evaluator.

## Plot modes and coordinate conventions

### Polar

- Expressions are functions of `theta`; the evaluator receives `theta` in radians.
- Polar sample angles and custom result-table input angles are entered in degrees and converted where needed.
- The **Radius (r) range** input maps to the Plotly radial-axis range. It is not an angular range.
- If no polar sample angles are provided, the default sample set is 0 through 359 degrees.
- Plot data contains radial values, angle values, optional negative-radius data, trace metadata, and table rows.

### Explicit Cartesian

- The X range is either a numeric `x` range or, when **X values are angles** is selected, an angular range entered in degrees.
- For angular Cartesian plots, entered degree values are converted to radians before expression evaluation. Angle display controls tick labels and table presentation, not expression input units.
- The Y range controls the visible Cartesian Y-axis. It is also used to filter out-of-range values for angular Cartesian sampling.
- Plot data contains sampled X/Y values, trace metadata, and table rows.

### Implicit Cartesian

- An equation is converted to a residual by subtracting its right side from its left side.
- The implicit plotter evaluates that residual over a rectangular grid using the configured X and Y ranges.
- Plotly renders the zero-level contour. Implicit plots do not generate a function-value results table.

## Plot-data handoff and rendering

`main.js` creates one plot-data object per expression. When there are multiple expressions, it groups them in a `traces` array while retaining shared result metadata. The complete result has a `chartType` and `plotData` property and is serialized under `PLOT_DATA_STORAGE_KEY` before `plot.html` is opened.

The result page reads and removes that storage entry, then calls the matching renderer:

- Polar results use `renderPolarPlot`.
- Explicit Cartesian results use `renderCartesianPlot`.
- Implicit Cartesian results use `renderImplicitPlot`.

The viewer creates a separate HTML results table for Polar and explicit Cartesian charts. Multiple expressions are labeled in both the chart legend and table. Undefined table values are displayed as `undefined`. Plotly is loaded from `https://cdn.plot.ly/plotly-4.1.0.min.js`, so chart rendering requires access to that CDN.

## Print behavior

The result page offers **Plot + table**, **Plot only**, and **Table only** print modes. The selected mode is exposed as `body[data-print-mode]`; the rendered chart type is exposed as `.plotContainer[data-chart-type]`, with values `polar` or `cartesian`.

Print-specific rules live in the `@media print` section of `radplot.css`. Chart-type-specific rules can target selectors such as:

```css
body[data-print-mode="plot"] .plotContainer[data-chart-type="polar"] {
    /* Polar plot print layout */
}

body[data-print-mode="plot"] .plotContainer[data-chart-type="cartesian"] {
    /* Cartesian plot print layout */
}
```

The viewer asks Plotly to resize the active chart before printing, when print media is activated, and after printing so the chart fits the corresponding layout.

## State and error handling

- Form state stays on the input page; each generated plot opens in a separate tab.
- Plot data is transient browser session storage, not durable application storage.
- Expression parse and syntax errors are shown beside the expression input. Other plot-generation and form-validation errors are alerted and logged.
- If the browser blocks the result tab, the temporary storage entry is removed and the user is notified.
- If the result page has no usable plot data or receives an unsupported chart type, it reports an error instead of silently rendering a fallback.

## Build, deployment, and tests

The project uses native JavaScript ES modules, Vite, and Vitest with the jsdom environment.

- `npm run dev` starts the local development server.
- `npm run build` creates the static production site in `dist/`.
- `npm test` runs the unit and UI tests.
- `npm run docs` generates JSDoc output in `docs/`.

The GitHub Actions workflow builds the app and deploys `dist/` to GitHub Pages. The generated `docs/` directory is ignored by Git, so this authored design document is kept at the repository root.

Tests are organized by component under [`tests/js`](./tests/js): expression lexer/parser/evaluator, configuration, each plotter, and page/UI behavior.
