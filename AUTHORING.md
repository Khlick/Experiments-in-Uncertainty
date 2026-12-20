# Experiments in Uncertainty

The book is a static site. Serve this directory over HTTP so the browser can load JavaScript modules. There is no build step. Keep lesson HTML in the root, JavaScript in src/js, styles in src/css, static images in src/images and datasets in src/data. The chapter list in src/js/contents.js drives the homepage and lesson navigation.

## Add a chapter

Open [src/js/contents.js](src/js/contents.js). Find the part you want and insert a chapter object in its chapters array. Separate adjacent objects with commas. For example, insert this after Probability distributions in Observation.

```js
{
  id: 'measurement',
  title: 'Measurement and resolution',
  question: 'What if the instrument rounds every reading?',
  lessons: []
}
```

Save and refresh. The chapter appears as Planned. The order of the arrays controls the order of the book. CSS numbers the parts and chapters automatically. Keep IDs unique across the whole page, lowercase and hyphenated. Leave them unchanged when you move or rename a chapter so existing links such as ./#measurement still work.

## Publish a lesson

1. Copy [lesson-template.html](lesson-template.html) to a descriptive filename at the project root, for example resolution.html. Keeping lesson pages at the root makes the relative paths work on GitHub Pages.
2. Edit the browser title, opening question and five sections. Add the figure and accessible controls in Explore. For a separate script, create src/js/resolution.js and add `<script type="module" src="src/js/resolution.js"></script>` before the closing body tag. Keep src/js/lesson.js for the chapter link.
3. Replace the chapter’s empty lessons array with the following. Add more objects to this array for more lessons in the same chapter.

```js
lessons: [
  { title: 'What did the display round away?', href: 'resolution.html' }
]
```

4. Refresh the homepage and click through. Check the chapter link above the lesson title, both themes, keyboard controls and narrow screens. Verify the browser console is clear. The existing local preview is http://127.0.0.1:8137/ when running. To restart from the repository root, run `http-server . -a 127.0.0.1 -p 8137 -c-1` with http-server installed.

## Add a part

Insert an object into the outer parts array. Its chapters array holds the same chapter objects described above.

```js
{
  id: 'decisions',
  title: 'Decisions under uncertainty',
  question: 'What does a wrong decision cost?',
  chapters: []
}
```

The homepage supplies a default illustration. To customize it, add an entry keyed by the part ID in the illustrations object in src/js/home.js. Use SVG coordinates in the 360 by 190 view box.

## Editorial notes

Prioritize the existing lecture material. Use the chapter map below to place examples. Add lessons as they become ready. The homepage Start reading and Experiment links currently feature seeing-data.html and can be changed in index.html.

Future directions include spatial and temporal dependence, experimental design, inference, information theory (mutual information and maximal information coefficient), Bayesian computation (including MCMC), scientific programming, linear algebra and differential equations. Use a numerical error test, a sensitivity check or a simulation where each best answers the lesson question.


## Give readers the background first

Follow [the repository editorial rules](AGENTS.md). Write a standalone explanation of the question, the unit of observation, what the axes measure and how the observations were obtained. Explain what the data can and cannot tell us.

## Cite the data

For every public dataset, place a short credit beside the figure linked to a visible Data and references section. Include the creators, year, title, publisher or repository, DOI or stable source link, version if available, and the original study when applicable. Describe fields, units, filtering and transformations. Check reuse terms before distributing a local copy, preserve required notices and link the exact data used where permitted. See seeing-data.html for examples. For simulations label the model and parameters explicitly and distinguish them from observations.

## Keep the chapters connected

Before adding a visualization, identify the observation, the decision and the one new question readers can answer. If a figure already answers that question, link to its anchor. When a later chapter needs the same experiment, change the question or the unit of analysis.

| Chapter | What readers do | Where the next question belongs |
| --- | --- | --- |
| Seeing data | Compare individual cycles and see how spread affects a deadline. | Use the ant placements in Comparing experiments to quantify group separation. |
| Understanding chance | Define events and conditional probabilities, then compare simulated litters under a null model and an empirical distribution. | Use the rod inspection in Probability distributions for a count without a fixed trial total. |
| Probability distributions | Translate between count, distance and probability. Check a model against an empirical CDF. | Ask how to isolate a process change before comparing pass rates. |
| Designing experiments | Assign lubricants to bearings, block by lot and balance the run order. | Revisit dependence when studying paired records and repeated measures. |
| Learning from samples | Follow one statistic across fresh batches from a known model. | Resample one observed batch before comparing groups. |
| Comparing experiments | Use randomization and power to judge an observed difference. | Extend the same ant study to bread and filling interactions within this chapter. |
| Finding relationships | Look for dependence and fit a calibration line. | Use the earlier calibration as prior information in Bayesian inference. |

For space and time, revisit the eruption order lost in a histogram. For computation, revisit numerical integration of a density and the simulation error in an estimated probability.

## Inference roadmap

Each chapter has a distinct question. Add depth through lessons within these chapters. Keep published experiments at their existing URLs.

- **Learning from samples** develops sampling variation, standard error and the central limit theorem using fresh batches from a known population. Follow with uncertainty in a measurement, bootstrap intervals and coverage.
- **Comparing experiments** starts with Student and Welch comparisons of catalyst yields, then Big Box and Two Box null models alongside bootstrap effects. Follow with shuffled ant counts. Keep paired sign flips and whole-pair resampling on the paired design page. Use that experiment for one-way and factorial ANOVA. Connect effect size, errors, power, multiple comparisons and reproducibility to decisions. In the paired and categorical lesson, develop matched designs, contingency tables and goodness of fit. Extend the deadline example to rare events and zero observed failures.
- **Finding relationships** opens with values, ranks, residuals and inference for correlation and linear regression. Continue with dependence beyond a straight line, binned and nearest-neighbor mutual information and nonlinear least squares. Keep the numerical solver details in Computation.
- **Bayesian inference** builds on the conditional probability example in Understanding chance. Connect screening, beta-binomial updating and the Monty Hall host policy. Reserve MCMC for Computation.

Integrate scientific communication into each experiment. Ask readers to identify the unit of observation, state an estimate with uncertainty, disclose assumptions and explain what another team would need to repeat the work.

## Space and time roadmap

### Spectral analysis of time series

Start with the original Old Faithful order. Compare it with a shuffled copy with identical descriptive summaries. Distinguish total order from elapsed time, sampling intervals, gaps and direction. Use the author’s publication on circadian and ultradian rhythms after verifying its citation, measurement protocol and data permissions.

Build a Fourier spectrum from known components before interpreting the biological recording. Compare independent resampling, moving blocks, circular blocks, the stationary bootstrap and an autocorrelation correction suited to the estimator. Check interval coverage on simulated dependent signals.

Develop the Mt. Fuji plot as the author’s proposed display of statistically significant spectral magnitudes. Define the correlated-noise null model, window, frequency grid, normalization and correction for multiple frequencies. Distinguish a confidence interval for a magnitude from a test against noise. Check false positives and recovery of known rhythms before interpreting observed peaks.

### Spatial statistics

For images, compare pixel and spatial block resampling. Explore patch size, edge handling and directional dependence. Identify the independent units when several images come from one specimen.

### Spatial and temporal clustering

Return to the water pump example. Compare the same points with null maps that account for the population at risk. Add time and vary the neighborhood radius and time window. Ask which apparent clusters persist.

## Computation visualization plan

Use one experiment per chapter to connect methods. Preserve the input data, controls and scales when switching methods.

| Chapter | Shared experiment and views |
| --- | --- |
| Scientific computing and numerical error | Trace a sensor record through import, indexing, conditionals and loops. Vary precision and inspect the accumulated error. |
| Interpolation and numerical calculus | Sample a known trajectory. Compare interpolants, differentiate to estimate velocity and integrate speed to recover distance. |
| Numerical linear algebra and least squares | Apply loads to a spring chain. Show matrix transformations, LU and conditioning, then estimate loads from noisy displacement measurements. |
| Iteration and nonlinear equations | Link fixed-point diagrams to residual histories. Compare bisection, secant and Newton iterations on the same equation. |
| Numerical optimization | Move from a line search to a two-variable beam design. Overlay the feasible region and compare search paths. |
| Numerical methods for differential equations | Begin with a single cooling temperature and Euler and Runge–Kutta steps. Extend to heat flow on a plate, comparing finite differences and spectral approximations. |
| Monte Carlo methods | Estimate the same probability using independent sampling and Markov chain Monte Carlo. Compare traces, autocorrelation and simulation error. |

## Computation source map

The local index at http://127.0.0.1:8081/ links 22 pages including a combined 18/19. Verify examples before publication.

- 01–04 cover MATLAB, import, visualization, arrays, indexing, conditionals and loops. Develop scripts into reusable functions with tests and debugging examples.
- 05–08 connect sensor interpolation, splines and PCHIP to quadrature, error bounds, noisy derivatives and uneven spacing.
- 09–11 revisit probability and sampling. Link back to existing chapters. Extend this sequence with Monte Carlo error and MCMC.
- 12–16 connect linear maps and spring systems to LU, least squares, floating point, iterative maps and root finding. Link to Finding relationships for regression interpretation.
- 17–21 move from objectives and line searches to multivariable and constrained design. Revisit the access point and beam examples.
- 22 introduces Euler and Runge–Kutta integration. Use 23 to check stopping rules and error checks across methods. PDEs and spectral methods extend the course sequence.
