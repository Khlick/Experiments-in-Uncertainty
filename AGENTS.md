# Editorial rules for Experiments in Uncertainty

- Write every published page as a self-contained textbook for experimenters. Never refer to lectures, slides, decks, course numbers, or classroom materials in reader-facing text, labels, captions, metadata, or credits. Use the author's teaching materials privately to inform the narrative. Preserve necessary attribution to original authors and primary sources.
- Give every dataset and simulation context before readers interpret a graph. Explain the question, what one observation represents, variables and units, collection or generation process, population, sample size, and limits on conclusions. State when details are unknown. Never invent provenance.
- For observed data, give the relevant place, time, sampling method, transformations, and measurement limitations when known. Put a short source credit near the figure and full citations and stable links in the references. Verify reuse terms. For constructed data, explain the purpose and construction. For simulated data, identify the model, parameter choices and assumptions, and distinguish a demonstration from field evidence.
- Introduce plot names in context. Explain the axes, marks and scales. Connect the controls to a prediction, a mathematical result, an assumption worth challenging, and a way to evaluate the answer.
- Before finishing, check the affected pages, including dynamic text and the lesson template, for these rules. Test any numerical examples against the data or model.

## Accuracy and evidence

- Never invent facts, results, datasets, units, citations, quotes, or source details. Distinguish supplied examples, hypothetical scenarios, simulated results, and verified observations. If evidence is missing, explain the uncertainty or omit the claim.
- Treat lecture notes, slides and existing demos as teaching references, not authorities. Before publishing, independently check their claims, formulas, assumptions, data definitions and examples against reliable primary sources or established textbooks. Use the web to verify specialized claims, links and bibliographic details. Use the verified result and report material discrepancies to the author. Do not reproduce errors or attribute unverified data to real experiments.
- Recalculate numerical examples from raw values before rounding. Test implementations against known cases, boundary conditions and an independent calculation. Distinguish descriptive statistics from assumptions needed for inference, and theoretical quantities from finite-sample estimates.
- Preserve source links near the material or in a references section. Be explicit about what was verified and any limits of the review. Run node --test tests/*.test.mjs when changing the mathematics.


## Required end references

- Always find, verify and cite the original data and credible mathematical references. End every chapter and standalone lesson with a visible “Data and references” section, or “References” when there is no external dataset. Include stable direct links, authors, titles, dates when known, and the exact source table, subset and transformations used. Keep the nearby data credit as well.
- Check every observation against the primary source when transcribing small datasets. Resolve discrepancies in favor of verified records and tell the author. Cite the theory behind simulated examples and identify which inputs were constructed. Never invent a citation or present an illustrative model as collected data.

- Give every invented or simulated dataset a brief, visible source line beside its first display, even when the surrounding prose explains the example. Use plain wording such as “Data · Constructed for illustration” or “Data · Simulated from a normal model.” For a modified real dataset, cite the original and name the illustrative change. Never imply that invented values were measured or attach a fictional source.

## Link behavior

- Keep book navigation, downloads and fragments in the same tab. External HTTP(S) citations open in a new tab with target="_blank" and rel="noopener noreferrer". Keep src/book.js on every page for generated links. Use relative URLs for GitHub Pages and stable unique fragment IDs. Update cross-links and redirect former fragments when moving a lesson.
- Audit in-book destinations, anchors and external citation URLs before publishing. Report access failures separately from verified broken links.

## Chapter and lesson transitions

- When adding, removing, splitting or reordering chapters or lessons, use the reading order in `src/contents.js` to review every affected page and its neighbors at both the old and new locations.
- Read each closing paragraph, forward link and next opening together. Connect the current example or unresolved question to the next page’s opening question or first experiment. Use a descriptive link that matches the destination. Update any opening references that assume a different preceding lesson.
- Follow each affected link in the browser, including links across chapter and part boundaries. Verify the destination, reading order and narrative continuity in both directions. Check that the first and last pages still make sense at the ends of the published sequence.

## Interactive figure convention

- Apply this layout to new and imported figures. Keep playback, step, batch, reset, speed and fullscreen in the top toolbar. Put experiment inputs such as sample size and bin count near the plots. Keep critical values and estimates on the plots, results underneath each plot and any compact comparison strip below the plots.
- Put optional inference controls in one collapsed “Inference settings” footer inside the relevant .lab. Use alphaControl and confidence for significance and intervals. Mark a standalone confidence label with data-inference="level" or group effects display and bias controls under data-inference="effects". Use src/lesson.js and src/chance.css. For labs built after DOMContentLoaded call inferenceFooter(lab) from src/inference-footer.js after binding controls. Extend its summary for new setting types.
- Show current settings in the closed summary. Omit irrelevant controls and hide empty footers. Keep settings local to each experiment, synchronize linked views of one sample, and preserve draws when changing inference overlays. Test keyboard, narrow screens, fullscreen, hidden modes and summary updates.
