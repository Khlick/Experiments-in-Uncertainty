# Experiments in Uncertainty

[Read the interactive textbook](https://khrisgriffis.com/Experiments-in-Uncertainty/)

**How do we make sense of an uncertain world?**

Explore probability, statistical inference and numerical methods through interactive experiments. Predict an outcome, change the assumptions and compare the result with the mathematics.

## Start exploring

- [Seeing data](https://khrisgriffis.com/Experiments-in-Uncertainty/seeing-data.html) — What can an average hide?
- [Learning from samples](https://khrisgriffis.com/Experiments-in-Uncertainty/clt.html) — Why does the bell curve keep appearing?
- [Finding relationships](https://khrisgriffis.com/Experiments-in-Uncertainty/nonlinear.html) — Does zero correlation mean independence?
- [Bayesian inference](https://khrisgriffis.com/Experiments-in-Uncertainty/bayes.html) — What does a positive test tell us?

## Run locally

From the repository root, start a static server with Python 3.

```sh
python -m http.server 8137 --bind 127.0.0.1
```

Open [the local textbook](http://127.0.0.1:8137/). No build step is required.

## Development

- Run `npm test` with Node.js to check the numerical models.
- Edit [the table of contents](src/js/contents.js) to organize chapters and lessons.
- Use the [lesson template](lesson-template.html) as the starting point for a new page.

Each chapter includes sources for its data and mathematical methods.

## Updating Europa Clipper

[Refresh Europa Clipper](.github/workflows/update-clipper.yml) runs daily at 05:37 UTC and can also be started from GitHub Actions on `main`. After downloading the data and passing the orbit tests, it commits only a changed snapshot and requests a Pages build. The repository token needs write access to contents and Pages. A failed download or test leaves the published snapshot in place.

For a local update, run `python tools/update_clipper.py` from the project root with Python 3.10 or newer. The script queries NASA/JPL Horizons for the tracking cutoff and five sets of heliocentric states. It replaces `src/data/clipper.json` only after checking coverage and spacing. Run `node --test tests/orbits.test.mjs` and review the changed snapshot before publishing. The static site plays to the latest six-hour sample at or before the reader’s current time, reserving 90 days for scenarios. If updates stop, playback stops advancing once fewer than 90 days of forecast data would remain.

## Attribution and reuse

© 2026-2027 Khris Griffis, [Experiments in Uncertainty](https://khrisgriffis.com/Experiments-in-Uncertainty/).

Original prose and figures are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original software is licensed under the [Apache License 2.0](LICENSE). Retain applicable [attribution notices](NOTICE). Both allow commercial and noncommercial use under their terms.

Please credit Khris Griffis and link to the relevant lesson when embedding an interactive. Each page includes a suggested citation under **Attribution and reuse**. Third-party data, images and other materials remain subject to their own terms.
