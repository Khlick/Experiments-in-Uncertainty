# Experiments in Uncertainty

[Read the interactive textbook](https://khrisgriffis.com/Experiments-in-Uncertainty/)

**How do we make sense of an uncertain world?**

An interactive textbook on probability, statistics and numerical methods for experimenters. Predict an outcome, change the assumptions and compare the result with the mathematics.

The book has 47 lessons across five parts — Observation, Inference, Space and time, Computation, and Learning from Data. Each lesson begins with a question, then an experiment you can change.

## Start exploring

- [Seeing data](https://khrisgriffis.com/Experiments-in-Uncertainty/seeing-data.html) — What can a graph reveal that an average hides?
- [Learning from samples](https://khrisgriffis.com/Experiments-in-Uncertainty/clt.html) — How much can one sample tell us about a population?
- [Finding relationships](https://khrisgriffis.com/Experiments-in-Uncertainty/nonlinear.html) — When does a pattern in our data help us predict a new observation?
- [Bayesian inference](https://khrisgriffis.com/Experiments-in-Uncertainty/bayes.html) — How much should a positive test change our estimate of risk?
- [Orbital trajectories](https://khrisgriffis.com/Experiments-in-Uncertainty/orbits.html) — How can we tell whether a prediction fails because of the time step or the physics?
- [Learning from Data](https://khrisgriffis.com/Experiments-in-Uncertainty/#learning) — When should yesterday’s evidence change tomorrow’s decision?

The [homepage](https://khrisgriffis.com/Experiments-in-Uncertainty/#chapters) lists every chapter in reading order.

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

The orbit page follows NASA/JPL Horizons states for Europa Clipper, Earth, the Moon, Mars, Jupiter and Europa. Playback runs from launch through the planned Jupiter arrival on April 11, 2030. Extra samples through July 14, 2030 support 90-day scenarios. The page uses the Cloudflare cache when that copy is valid, and otherwise falls back to `src/data/clipper.json`.

The [GitHub refresh](.github/workflows/update-clipper.yml) stays available as a manual backup under Actions.

### Deploy the cache

Use a Cloudflare account with a workers.dev subdomain enabled and permission to deploy Workers, Workflows and KV. From the project root with a supported Node.js LTS release, run

```sh
npm ci
npm run clipper:login
npm run clipper:deploy
```

Authorize Wrangler in the browser. If you have several accounts, select the intended one with the CLOUDFLARE_ACCOUNT_ID environment variable. Never commit API tokens. Wrangler provisions the TRAJECTORIES KV binding and the refresh-clipper workflow. The script triggers a first refresh and checks the public /clipper.json response, including cross-origin access, dates and all six series. Check Cloudflare Workflows for errors if verification times out. A failed setup may leave deployed resources, but the site stays on its existing configuration.

Review the generated endpoint in src/js/clipper-endpoint.js, any Wrangler binding changes and the removal of the schedule in .github/workflows/update-clipper.yml. Run `npm test`, preview orbits.html and publish the site changes together. Until the changes reach main, GitHub will continue to run its existing job. Updating the Worker code in Git alone does not redeploy it.

At 05:37 UTC each day the Worker starts a Workflow. It requests NASA Horizons data serially, retries failed steps with backoff and writes one complete snapshot to KV. No visitor can trigger a refresh. The public endpoint accepts GET and HEAD and permits an hour of browser caching. Check [Cloudflare's plan limits](https://developers.cloudflare.com/workflows/reference/limits/) for CPU and storage allowances. If needed, trigger a refresh with `npx wrangler workflows trigger refresh-clipper`.

The lesson shows which source supplied the data. An unavailable or invalid endpoint falls back to the repository. After three days the reader compares cached and bundled dates and prefers the newer usable copy. To roll back, clear the endpoint string, restore the GitHub schedule and republish. Also remove the Cloudflare trigger when retiring the Worker.

For a local update, run `python tools/update_clipper.py` from the project root with Python 3.10 or newer. The script queries NASA/JPL Horizons for the tracking cutoff and six sets of heliocentric states. It replaces `src/data/clipper.json` only after checking coverage and spacing. Run `node --test tests/orbits.test.mjs` and review the changed snapshot before publishing.

## Attribution and reuse

© 2026-2027 Khris Griffis, [Experiments in Uncertainty](https://khrisgriffis.com/Experiments-in-Uncertainty/).

Original prose and figures are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original software is licensed under the [Apache License 2.0](LICENSE). Retain applicable [attribution notices](NOTICE). Both allow commercial and noncommercial use under their terms.

Please credit Khris Griffis and link to the relevant lesson when embedding an interactive. Each page includes a suggested citation under **Attribution and reuse**. Third-party data, images and other materials remain subject to their own terms.
