This math function plotter supports both Polar and Cartesian charts. 
Polar charts support both radian and degree axis ticks and values.
Cartesian charts support either X-values being numbers or angles (radian or degrees).
Both charts generate a table of the inputs and corresponding outputs.
For Polar charts, the input is an angular measure and the output is an r-value.
For Cartesian charts, the input is either numeric or angular.
Generated plots and their results tables open in a separate browser tab. Allow popups for this site to use this feature.

More than one equation can be displayed at the same time.  Equations are delimited by a blank line.

In Cartesian mode, an expression without an equals sign keeps the existing behavior and is interpreted as `y = expression`. Enter a complete equation to plot an implicit curve, for example `1 = x^2 + y^2` for a circle or `y = x^2` for a parabola. Implicit equations use the configured x- and y-axis ranges.

Absolute values can be written as `|x - 2|` or as `abs(x - 2)`. The parser also supports sin, cos, tan, min, max, pow, sqrt and all the basic arithmetic operators.

Finite sums use `sum(expression, index, lower, upper)`, with inclusive integer bounds. For example, `4/pi * sum(sin((2*n - 1)*x)/(2*n - 1), n, 1, 50)` plots a 50-term square-wave Fourier approximation. A single expression is limited to 10,000 total summation terms, including nested sums.

### Try It Out!
[Try Math Plotter](https://g2nconnell.github.io/radplot/)

## Design and development

See [SOFTWARE-DESIGN.md](./docs/SOFTWARE-DESIGN.md) for the application architecture, component responsibilities, expression pipeline, plot-data flow, coordinate conventions, and print behavior.

## Screenshots
### Plot Inputs
![Math Plotter version 1.4.0 plot setup screen. The heading says Create a plot, followed by Set up your chart, enter an expression, then generate a plot and results table. The form includes Plot details with Plot title, Plot name optional, and Polar or Cartesian chart type; Axes and units with Angle display, X-axis range, Y-axis range, and X-axis tick count; Expression or equation; and Results table and sampling with fields for specific result-table values and polar plot sample angles. A More polar plot options section appears above the Generate Plot and Reset buttons. A note says the plot opens in a new tab. The light-colored form is centered beneath a dark Math Plotter header, with blue headings and controls.](./assets/images/screenshot-of-plotinputs.gif)

### Polar Plot
![Screenshot of Polar Plot](./assets/images/screenshot-of-polarplot.gif)

### Cartesian Plot
![Screenshot of Cartesian Plot](./assets/images/screenshot-of-cartesianplot.gif)

