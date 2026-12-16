# Fenek Kit

**FENEK starts with consequential real-world decisions, decomposes them into
scientific questions, and combines analysis and Earth observations into answers
whose evidence, uncertainty and limits can be evaluated.** This public kit illustrates that approach;
it does not run the full implementation. Start here for the intended users, a proposed
evaluation task and the access required, then explore the recorded examples below.

## Start with the decision

The intended value is a defensible answer to a hard question. For an agricultural
adviser supporting a farmer, that might be:

- **"What variety should I plant?"** Compare locally available varieties against
  season length, soil conditions, planting opportunities, costs and the farmer's
  tolerance for risk.
- **"Given the next three to four weeks' outlook, when should I organize my family
  to help with planting?"** Compare feasible windows, soil readiness and false-start
  risk with the family's availability and required notice. Preserve forecast
  uncertainty and identify when to reassess instead of inventing a precise date.
- **"Should I apply the fertilizer I already bought, wait, or split the application?"**
  Assess agronomically appropriate options: moisture for uptake, crop stage,
  fertilizer type, dose and placement, and potential crop injury or nutrient loss.
  Consider rainfall timing and intensity, runoff and drainage, labor and the risk
  of losing both a scarce input investment and the expected yield benefit.

These are intended decision cases, not recommendations or claims that the public
kit can already answer them. They guide the choice of scientific components:
soil-moisture estimation, crop identification, crop physiology, forecast evaluation
and economic analysis are useful when they resolve a consequential part of the
question. Infrastructure makes those components executable; it does not establish
that the resulting advice is sound.

The workflow works backward from feasible actions and their consequences to the
evidence needed to compare them. Each component should be independently testable
and replaceable, while the complete answer retains source provenance, assumptions,
uncertainty and the conditions under which it applies. An improved model fit is
not, by itself, evidence of a better decision.

**"Fail loudly" means making consequential gaps explicit.** Identify the missing
evidence or failed check and exactly which conclusion it prevents. Preserve useful,
supported parts of the answer, but do not silently substitute a default, treat an
unknown as safe, or turn a weak forecast into confident advice. State what evidence
would change the assessment and when it should be revisited.

The simulator and grader must therefore test the full path from question to
evidence to decision—including realistic alternatives, uncertainty, failure and
potential downside—not only whether individual tools return correct numbers.

## Who FENEK is for

The first implementation focus is **weather forecasting for meteorological services**:
help an analyst assemble a forecast or verification product, inspect its evidence,
and decide whether it is ready to release. The immediate next application is
**agrometeorological advice for agriculture ministries, extension services and advisory
providers**: turn weather evidence and explicit agronomic rules into guidance about
planting, harvesting or spraying. These are intended workflows, not a claim that the
public examples are validated operational advice.

**Geospatial analysts** are another intended user group: combining spatial datasets,
checking their alignment and meaning, and producing traceable analyses. Domain packs
supply the scientific methods; the shared machinery coordinates and checks their use.

## Why integration, simulation and grading matter

FENEK's value is in composing and evaluating a solution as data, models and tools
improve. Components should be replaceable: a weak imputation method should not force
us to discard a useful onset definition. Ensembles must demonstrate added value;
more models can also mean correlated errors or overfit weights.

The **simulator** creates controlled cases and interventions, such as missing data,
biased predictions, tool failures and changing conditions. The **grader** assesses
the resulting behavior against explicit contracts, reference evidence and scientific
criteria. The evaluation target spans five layers:

- **Predictions:** skill, calibration, uncertainty and applicability.
- **Answers:** supported claims, correct numbers and units, source links and caveats.
- **Decisions:** outcomes relative to realistic alternatives, costs and timing constraints.
- **Process:** reproducibility, leakage prevention, provenance, failure handling and recovery.
- **Science:** suitable definitions, physical consistency, observational validity and interpretation.

Verified components do not automatically produce a verified solution. Their units,
time windows, spatial support and assumptions must agree, and the complete path from
evidence to decision needs evaluation. The simulator and grader also need independent
checks: unrealistic cases or incorrect reference answers can reward the wrong behavior.

This is the design standard, not a claim that every layer is already validated.
Software conformance, predictive skill and decision value require different evidence.
Verification claims must state their tested scope; unresolved judgments remain unresolved.

## A concrete proposed GCAM hackathon task

**User:** a meteorological analyst supporting an agricultural extension officer.
**Task:** for a specified Kenyan area and issue date, produce an onset and dry-spell
assessment and a draft planting advisory for human review. Use an explicitly chosen
onset definition, daily rainfall observations and an ensemble forecast available at
that issue time. Report the probability of onset within a specified window, the risk
of a subsequent dry spell, coverage limitations and the evidence behind each claim.
Apply an agreed agronomic decision rule; if required evidence is inadequate, return
a clear hold or unresolved result rather than invent advice.

Participants would build or adapt a bounded component or workflow—such as a source
adapter, onset definition, probability method or advisory step—and submit executable
outputs and evidence for evaluation. The organizers must freeze the area, period,
input versions, definitions, decision rule and rubric before scoring. This is a
proposed task, not a completed benchmark or a published hackathon result.

Compare three explicit baselines:

| Baseline | What the comparison tests |
|---|---|
| A raw LLM given the question and the same evidence bundle | Whether the answer adds unsupported claims or misreads the evidence; this is an answer-quality baseline, not a forecast model. |
| A generic coding/tool-calling agent with the same permitted tools, data and resource budget | Whether FENEK's composition and checks improve end-to-end reliability and evidence quality. |
| A fixed scientific script using the same definitions and inputs | Whether the agentic workflow preserves numerical correctness while handling requests and failure cases the fixed workflow does not cover. |

Separately compare predictive skill with climatology and the unmodified forecast.
Use held-out observations and leakage checks, independent numerical references,
controlled faults and repeated runs. Report correctness, unsupported claims,
appropriate holds, recovery, latency and cost separately. A numerically correct onset
calculation is not proof of better planting decisions; that needs agronomic review
and decision-outcome evidence beyond the hackathon software test.

## Access and clearance: public kit versus full evaluation

| Activity | Requirements and external access |
|---|---|
| Read this kit and replay its saved examples | Browser and downloaded files; no credentials, model endpoint or external dataset access required. Replays do not recompute the original analysis. |
| Run this kit's automated tests | Node 18 or later; no installed dependencies or network calls. |
| Use the optional live toy demo | OpenRouter account/key and permission to send the demo prompts to the selected model. Sign-in itself contacts OpenRouter. See [Live mode](#live-mode-optional). This is not the full FENEK harness. |
| Inspect the full implementation snapshot | An invitation to the private evaluation mirror; see [access instructions](MIRROR.md#asking-for-access). Repository access does not grant data or model access. |
| Run the proposed scientific evaluation | A separately agreed inventory of executable skills/tools, model IDs and providers, dataset versions/licenses, endpoints, credentials, storage, execution permissions and data leaving the evaluator's environment. The frozen task manifest must specify these before a participant requests clearance. |

Existing recorded examples used CHIRPS rainfall, ECMWF IFS ensemble forecasts and
GLW3 livestock data; the toy economic example includes a Kenya social accounting
matrix. Their uses and licenses are listed [below](#licence). They are examples,
not a finalized dependency list for the proposed hackathon. This public kit neither
provisions those services nor implies clearance to use them. The private snapshot
may omit components or differ from the deployed system.

## Explore the public demonstration

**Four historical recorded runs of a controlled agentic workflow, each walked through step by step, with a short pre-read.**
Three pages:

- **`runs.html`, the runs.** Pick one of four recorded runs and follow it step by step: who did each step and why (one sentence per step,
  built from the record), where the run was (request and plan, approval, calculation, checks, release or hold),
  and why the result was released or held. The authors report they were recorded on the
  full system with live models and sanitised. The page plays the stored records back; it does not recompute
  them. The full workflow diagram and every recorded row are one click away.
- **`index.html`, the pre-read.** Six tabs, one idea each, so the run makes sense: **Who decides**, **Model
  tiers**, **Approving the goal**, **Checks** (a scripted fault simulator on a toy question: inject a fault and
  see which check stops it) **Unresolved** (unresolved is never a pass) and **The whole system** (a diagram of the full system). It ends with "Now watch a run".
- **`examples.html`, worked examples, separate from the runs.** **Maize comparison** (does short- or
  long-duration maize meet a return target, on synthetic seasons), **Index cover and basis risk** (the same
  seasons without and with a toy index payout) and **Toy economic impact** (a recipe chaining public methods on
  openly licensed Kenya data: adoption, surplus, and an economy-wide step). See [Maize example](#maize-example-synthetic) below.

About: Fenek Kit is a public, from-scratch illustration of Fenek. The implementation is private; an
authorized evaluation snapshot (a curated export without history, not every internal component and not
necessarily the latest build) is available on request through the private mirror (see [MIRROR.md](MIRROR.md)).

> **Recorded run (replayed, not live)** and, by default, **scripted model replies**. Works locally without
> model calls by default. Only the optional sign-in (which contacts OpenRouter as soon as you press it, before Live mode is
> ticked) and Live mode requests contact OpenRouter.

## Quickstart

For the distinction between historical examples and evolving implementations, see
[responsibilities and approval boundaries](docs/evolution.md) and the
[gallery maintenance and rerun proposals](docs/gallery-maintenance.md). These describe
concepts and proposed comparisons, not newly executed results or a newly published engine release.

1. Download or clone this repository.
2. Open `index.html` in a browser (double-click it; no server, build step, install or key is needed) and read
   the six tabs in order.
3. Press **Now watch a run**. On the run page, press **Play** (a few seconds per step) or **Next**, and read the
   sentence at the top: who did what, and why. Tick **Show all steps** to step through every recorded row.
4. Optional: open `examples.html` and read the default maize result, then change one assumption.
5. Optional: run the tests with Node 18 or later: `node tests/run.js`.

To host it, enable GitHub Pages for the repository root of `main`. The page makes no network call unless a
visitor presses "Sign in with OpenRouter" or sends a Live mode request.

## Maize example (synthetic)

The **Maize comparison** tab of `examples.html` asks one question of invented scenarios labelled by three real
Kenyan counties (Trans Nzoia, Nakuru and Machakos): for each scenario and maize duration, does net return on total
seasonal cost reach at least 25% in at least 75% of all listed years? On screen: pass requires all 10 seasons to
be evaluable and at least 8 to return 25% or more; the cards count seasons that meet the target, fall below it,
and cannot be evaluated, separately. Equality counts. The **Index cover and basis risk** tab shows the same
seasons without and with cover, side by side. The 25% threshold is tested on one of two returns:

- **Uninsured:** net return = (harvest revenue − operating cost − interest) ÷ (operating cost + interest).
- **Insured** (the "With cover" column of the index cover tab): the premium is part of total seasonal cost and a payout is a
  receipt, so net return = (harvest revenue + payout − operating cost − interest − premium) ÷ (operating cost +
  interest + premium). The payout is zero in a season where the index does not trigger; a season whose index is
  incomplete has no insured return and stays unresolved.

Operating cost is seed plus other costs; interest is simple interest on the borrowed share of operating cost.

- **Geo**: the data place each county label by an approximate town marker (Kitale, Nakuru town, Machakos town),
  rounded from public gazetteer and municipal records. The page shows no map; no boundaries, wards, centroids or
  map of where maize is grown.
- **Weather** supplies synthetic daily temperature, rain and volumetric soil moisture (m³/m³) for a 180-day season.
- **Agriculture** accumulates modified growing degree days in °C·days (10 °C base, 30 °C cap on both daily
  extremes) against illustrative short (1,050) and long (1,550) requirements. These are demo assumptions, not
  calibrated Kenyan cultivars. Yield is supplied separately and is never derived from rain, soil or GDD.
- **Finance** computes upfront cost, simple interest on the borrowed share until maturity, harvest revenue, net
  profit and the screen. Loan principal finances costs already counted, so it is not added twice.
  Optional **index cover** pays a fixed amount when both a rain total and a run of soil-moisture days cross a
  transparent synthetic threshold in a season window. The premium is a cost, paid from cash; a payout is a
  receipt. Excess wetness is a proxy, not observed flooding or crop damage. Basis risk runs both ways (a payout
  without a loss, a loss without a payout), and this example has no observed losses with which to measure it.
- **Impact** is not calculated: a farmer's return does not by itself establish population-level impact.

Everything is **synthetic**: ten invented seasons labelled 2014 to 2023, not local estimates, observations or a
real hindcast. The yields, price, costs, loan and insurance terms are illustrative and adjustable. It is not
advice, and the engine is not run: ordinary code in the page does the arithmetic. Some seasons are deliberately
incomplete (a missing temperature, a missing yield, a requirement not reached in the season). They stay in the
denominator as unresolved, are never counted as zero or as a loss, and prevent a pass. An historical backtest of
a fixed rule would need real weather, observed or modelled yields and documented heat-unit requirements, and is
still not a forecast hindcast. Each county is screened on its own, with no pooling.

A proposed pattern for checking a model's reading of a request (System 1 observations from the kept original
source, then a language model's interpretation; a small-model referee is added only for the goal-fidelity check,
not for field extraction or evidence support; code applies only an authorised choice) is described in the docs,
not on the pages. That pattern is a proposal and is not executed in the browser; see
[docs/vision.md](docs/vision.md).

**Scenario matrix from the command line.** With Node 18 or later and nothing installed:

```sh
node tools/maize-scenarios.js                  # 12 cases as CSV: 4 return cases, 8 insurance cases
node tools/maize-scenarios.js --json           # assumptions, county screens and every season row
node tools/maize-scenarios.js --analysis insurance --hazard flood --duration long --counties trans-nzoia,nakuru
node tools/maize-scenarios.js --help
```

The default matrix covers two durations, Trans Nzoia alone and all three counties, and both index types: 240
county-season rows, which repeat the same invented seasons across scenarios and are not 240 independent
observations. `flood` means the excess-wetness proxy. It prints to standard output and writes no files. It uses
the same data and arithmetic as the tab (`data/maize-synthetic.js`, `js/maize-model.js`).

Town-marker sources: [Kitale municipal board](https://kmcboard.transnzoia.go.ke/about-us/) (1°00′56″N,
35°00′22″E), the [UNGEGN city entry for Nakuru](https://ungegn.un.org/dashboard/cities/details?id=3371) and a
[place record for Machakos linked to GeoNames](https://digital.library.unt.edu/explore/locations/p13441/).

## What you can do in 30 seconds

- Press **Play** on "Rainfall onset map": the person chooses the workflow; System 1 observes each outgoing
  message and code acts on most of those observations, deferring one message to a WORKHORSE model and one skill
  choice to an EFFICIENT model while the goal carries on; three compilers agree on the goal; the person approves
  that exact goal in a separate step; the controller reads and runs the pack skills and replays them; and code,
  not a model, releases the result.
- Pick **Privacy hold**: the request carried names and phone numbers (made up for the test). System 1, the small
  typed-inference model, did the privacy check: it read the outgoing message, observed it as possibly personal, and code
  stopped the send; a block is final, so nothing was re-asked, sent on or released. Four rows: no analysis model was
  called after the check.
- Compare the four runs in "The four recorded runs side by side": code steps, System 1 observations code acted on
  and steps it deferred, and model calls by tier.
- In the pre-read's **Checks** tab (the fault simulator), in scripted mode, start the planner on the **EFFICIENT** tier: its first plan asks for
  a tool that is not registered, the gate refuses it, and the next tier up gets the job. Or inject a fault and see which gate
  stops it.

## The recorded runs

New here? Press **Guided tour**: four short steps through the rainfall onset run, each with a caption.

At the end of a released run, pick one of the **selected traced values** under "Inspect a reported value": selected numbers from the
onset and dry-spell runs link to sanitised descriptions of the skill that computed them, the input, the check,
the replay the record reports, and the gate that released them. The heat-stress run has no number-level trace
here. This is a sanitised recorded trace played back, not independently replayable evidence: the page does not
recompute these numbers, and the source inputs and original receipts are not included.

| Run | Analysis track | What it shows |
|---|---|---|
| Rainfall onset map | Rainfall onset | Release, two steps deferred to larger models |
| Dry spells, eastern Kenya | Dry spells | Released; no System 1 steps deferred |
| Privacy hold | Rainfall onset | Held: nothing released |
| Livestock heat stress | Heat stress | Release, with System 1 unavailable once |

The authors report that they were recorded on the full system in December 2026; the records are unverified
outside the private provenance, which is kept out of this repository. They were sanitised before publication: no model names,
prompts or replies (only a short description of each call), no System 1 confidence values, no costs, no internal
names, ids, paths or labels, and no data-product names in the run data (the licence note below and the foot of `runs.html` name and credit the sources). Times, durations, token counts and outcomes are the run's
own records; a time marked `~` was inferred from the neighbouring records, because that step writes no time of
its own. A pipeline model call's token count is its total input (cached input included) plus its output. The
answer-check calls' records keep only uncached input tokens, so their total input is not recorded: the pane
shows their output tokens only and says so. Tiers are roles, not models: REASONING (the largest language model), WORKHORSE (mid-size), EFFICIENT (small and
fast), TYPED INFERENCE (System 1, a small typed-inference model) and CODE. What each role runs on today is stated in
[docs/roles/model-tiers.md](docs/roles/model-tiers.md) as a fact about the current build. Geospatial runs are not in the gallery: geo qualification used synthetic inputs with real computations, and
this gallery shows only runs on real data.
The narrative groups consecutive rows by the same actor in the same place into one step (the 49-row onset run is
told in 28 steps). Each step's sentence is a generated plain-language summary of the sanitised record fields; the
verbatim fields and the recorded reason sit under "Technical record". The page observes each run's records; it
drives nothing.

Where this is going, in one screen: [docs/vision.md](docs/vision.md).

## Packs (concepts)

The full system's work falls into five packs: **Weather** (environmental inputs), **Geo** (places and land),
**Agriculture** (domain formulas and their reading, in two groups: crop and agronomy, and livestock),
**Finance** and **Impact**. A recipe combines tools and data from one or more packs, and the controller runs
the recipes. Predicting the maximum temperature is Weather; the temperature-humidity index and the livestock
limits are Agriculture, so the heat-stress run consumes Weather data. See [docs/packs.md](docs/packs.md); it
names the concepts only, not how far each is implemented.

## Toy economic impact (illustrative)

The **Toy economic impact** tab of `examples.html` runs a fixed four-step recipe in your browser, using Kenya's
drought-tolerant hybrid maize as the example:

1. **Agriculture, adoption:** a Bass diffusion path (Bass 1969), the discrete step with the imitation term on the
   adopted share of eventual adopters.
2. **Agriculture, cost shift:** the yield gain turned into a downward supply shift as a share of the price,
   K = yield gain ÷ supply elasticity − cost change ÷ (1 + yield gain), as in Alston, Norton & Pardey (1995) and
   the IFPRI DREAM manual (Wood, You & Baitx 2001), times adoption. A "unit-cost view", yield gain ÷ (1 + yield
   gain), the fall in unit cost itself, is a labelled option.
3. **Impact, who gains:** closed-economy producer and consumer surplus per year (linear curves, parallel shift)
   and the present value of those gross gains, before any research or rollout costs: a teaching scenario, not a
   net present value or programme valuation.
4. **Impact, the wider economy:** the final year's gain spread through the 2019 Kenya macro social accounting
   matrix (Thurlow 2021, CC BY 4.0) with fixed-price multipliers (Pyatt & Round 1979): producer surplus paid to
   households (unconstrained), or the extra maize output as a supply-side change with crops supply-constrained
   (semi-input-output, as in Haggblade, Hazell & Brown 1989). The two are alternatives, never added together.

Defaults come from Willy et al. (2021, CC BY 4.0): output, the 42% yield gain, the 65% adoption ceiling, the 10%
discount rate and the 20-year horizon. The Bass coefficients, both elasticities and the maize price have no open
source and are labelled on the page as assumptions. Every input has a range; the plan must have exactly the
recipe's four steps with exactly their argument keys, and each value inside its range; inputs that together give a
peak supply shift K above 0.5 or a peak price fall above 30% are refused too; anything refused becomes a drafted
request. Every calculation leaves a receipt with its inputs, method, assumptions, licence and
result. Parts of steps 1 to 3 are ported from CREAMpy (MIT; see [NOTICE](NOTICE)). It is an illustration built from
public methods and data: not the private model, not a recorded run and not a forecast. Full citations are on the
page under "Sources and credits".

## Who decides

The pre-read's **Who decides** tab is a small interactive teaching ladder of fixed examples: code first for anything typed
with an exact rule, then System 1 for a short closed choice (it observes; code acts), then the larger
language-model roles for open-ended language and reasoning, and a person for any preference, spend or
irreversible act. It is illustrative, not a live router.

## Why it is built this way

As the authors describe it, the full system lets language models help with the parts they are good at (reading a question, drafting a goal
and a plan, judging whether a statement matches evidence) while code keeps every authority: running the
calculation, checking it, recomputing it, and deciding whether it may be released. A person authorizes the exact
goal, bound to a fingerprint (in this demo that approval is simulated: you choose it in the controls). The [design principles](docs/principles.md) list the rules; the
[explainer pages](docs/README.md) describe each part.

## Files

| Path | What it is |
|---|---|
| `index.html`, `js/tabs.js`, `js/tiers.js`, `js/app.js` | The pre-read: its tabs, the tier list and the fault simulator. |
| `runs.html` | The four recorded runs, step by step. |
| `examples.html` | The worked examples: maize comparison, index cover, toy economic impact. |
| `css/style.css` | The styles for all three pages. |
| `data/runs.js` | The recorded runs, as data. |
| `js/replay-model.js`, `js/replay.js` | The run page: diagram boxes, badge vocabulary, schema check, tally and the narrative beats; the run view. |
| `js/engine.js` | The deterministic toy engine: data, onset rule, fingerprint, stages, gates, replay, release, grader. |
| `js/script.js` | The scripted model replies. Edit freely; the gates check them like any reply. |
| `js/live.js` | Optional Live mode through OpenRouter. |
| `js/principles.js` | The principle texts shown in the side panel (kept in step with `docs/principles.md` by a test). |
| `data/maize-synthetic.js`, `js/maize-model.js`, `js/maize.js` | The maize example: its synthetic seasons, its arithmetic (GDD, maturity, the screen, seasonal finance, index cover) and its two tabs. |
| `data/sam-kenya-2019.js`, `js/impact-model.js`, `js/impact.js` | The toy economic impact example: the Kenya 2019 macro SAM, the recipe and its four stages, and its tab. |
| `tools/maize-scenarios.js` | The maize scenario matrix from the command line; plain Node, prints to standard output. |
| `tests/run.js`, `tests/fake-dom.js` | The test suite, and the small fake DOM it loads the page in: no dependencies, no network. |
| `docs/` | One page per role, the principles, and an overview. |

## Tests

`node tests/run.js` checks the recorded runs for internal consistency (every row matches the trace schema and is
drawn in a box of the diagram, no forbidden field or giveaway is published, the declared tally matches the rows,
escalations reach the right tier, a final block is never escalated and nothing is released after it; this says
nothing about the runs' original provenance), checks the maize example's arithmetic against its own recorded
results and a hand reconstruction of one season, checks each stage of the toy economic impact recipe against
worked numbers (Bass path, K, surplus, NPV, unconstrained and supply-constrained SAM multipliers), loads each page in a small fake DOM to check that the maize tab
opens first on the examples page with its disclosures, that its stated pass rule is the model's rule, that its bad
inputs are refused and Reset restores them and that it makes no network call; checks that the run page's
narrative uses only recorded text, covers every row once and never scrolls on a step; then checks each tab's disclosure,
the empty-replay state, the mode label, Forget key, tab keys and the tour, and runs every what-if input combination (864) through the engine and checks that each step names a
role, its permissions, a gate and a principle; that every model step has a scripted reply; that the verification
step's replies state the replayed onset day and totals (or "no onset") and no other day or millimetre figure, with
corrupted replies as negative controls; that the grader agrees with every outcome; and each failure path. Live
mode is tested against a mocked fetch: the call cap (also under concurrent calls, after a key or model change, and across sessions in one page load),
the token cap, the timeout, the fallback, the key never being stored or logged, the exact browser-storage writes
across sign-in, and the PKCE state, expiry and replay cases.

## Live mode (optional)

Switch it on under "Live mode" to send the agent steps to a real model; each reply is labelled live, or scripted
fallback when a call fails or is not made. System 1 always stays scripted.

- **Sign in with OpenRouter** (OAuth PKCE) issues a key to you, so you never paste one. Pressing it contacts
  OpenRouter at once, whether or not Live mode is ticked. It needs the page served
  over https (for example GitHub Pages) or from localhost; opened from disk, paste a key instead. The sign-in
  pre-fills a one-day expiry and a small credit limit, which you can change on OpenRouter's page.
- **Models:** Claude Haiku 5.5 by default (`anthropic/claude-haiku-5.5`), or one of two free-tier models. Free
  models on OpenRouter come and go; if one has been withdrawn, its calls fail and the scripted reply is used.
- **Hard limits, enforced in code and tested:** at most 10 calls per page load, 300 output tokens per call, a 20
  second timeout. The key is held in the page's memory only (never in browser storage, never logged, sent only
  to openrouter.ai; the page's content security policy allows no other host). A failed call or a spent cap falls
  back to the scripted reply and says so.
- **The same gates check live replies.** A live plan that names an unregistered tool is refused exactly as the
  scripted one is.
- **Tiers are simulated in Live mode:** every rung of the tier ladder calls the one model you picked, and the
  step says so.
- **Sign-in safety:** the sign-in carries a random state and expires after 10 minutes; a reply that does not
  match this tab's sign-in, or arrives twice, exchanges nothing. The key exchange has a 20 second timeout.

Sources for how this works: OpenRouter's
[OAuth PKCE guide](https://openrouter.ai/docs/guides/overview/auth/oauth) (the sign-in flow and the key exchange,
shown as a browser fetch with no client secret), the
[API overview](https://openrouter.ai/docs/api-reference/overview) (the chat completions endpoint, headers and
response shape), and the [Broadcast guide](https://openrouter.ai/docs/guides/features/broadcast), which states that
browser requests from another origin pass the API's CORS preflight. The chat completions reference itself does not
discuss browser use, and this build was not tested against the live service.

A possible later option, not built: a small hosted relay holding a key on a server, so visitors need no account.
That is a decision for the owner, with costs and abuse controls to settle first.

## What is not included, and why

- **The real code.** Nothing here is copied from the full system. This is a clean-room illustration of its roles,
  contracts and principles, written to be read.
- **Full scientific artifacts and source inputs.** The replay includes selected released numbers and their
  traces, but not the runs' maps, figures, full outputs or raw inputs. The what-if rainfall is invented; its
  numbers are the ones this page computes and its tests reproduce.
- **Evaluation results, model comparisons and costs from the full system.** They depend on conditions this demo
  cannot reproduce, so they are left out rather than quoted.
- **Checkpoints, resume, child processes, metering, other domain packs.** They matter in the full system but would
  hide the shape of a run here.

## Licence

The code is licensed under the Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). `js/impact-model.js`
includes code ported from CREAMpy v1.0.0, MIT License; its copyright and permission notice are in NOTICE.

**The code licence does not cover any data.** The original synthetic datasets invented for this demo (the two
rows below) are dedicated to the public domain under
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/): you may copy, change and reuse them
for any purpose without asking or attributing. Third-party sources keep their own licences, listed separately
below; CC0 here covers none of them.

| Data | Where it appears | Licence | Attribution |
|---|---|---|---|
| Toy rainfall season | `js/engine.js` (the pre-read's Checks tab) | Original synthetic data: CC0 1.0 | none needed |
| Synthetic maize seasons | `data/maize-synthetic.js` (maize and index cover tabs, and `tools/maize-scenarios.js`) | Original synthetic data: CC0 1.0. County names are real; the town-marker coordinates are rounded public facts from the sources listed under the maize example, not part of the invented data | none needed |

Third-party data sources, each under its own licence:

| Data | Where it appears | Licence | Attribution |
|---|---|---|---|
| CHIRPS daily rainfall | inputs of the rainfall onset, dry-spell and privacy-hold runs; the replay holds only released results derived from it | Public domain: the producers waived copyright (CC0) | Climate Hazards Center, UC Santa Barbara. Funk, C. et al. (2015), *Scientific Data* 2, 150066, doi:10.1038/sdata.2015.66 |
| ECMWF open data, IFS ensemble forecast | input of the heat-stress run | CC BY 4.0, with the [ECMWF terms of use](https://apps.ecmwf.int/datasets/licences/general/) ([open data](https://www.ecmwf.int/en/forecasts/datasets/open-data)) | European Centre for Medium-Range Weather Forecasts (ECMWF), doi:10.21957/open-data |
| Gridded Livestock of the World (GLW3), cattle 2010 | input of the heat-stress run | CC0 1.0 | Gilbert, M. et al., Harvard Dataverse, doi:10.7910/DVN/GIVQ75; Gilbert, M. et al. (2018), *Scientific Data* 5, 180227, doi:10.1038/sdata.2018.227 |
| Kenya 2019 macro social accounting matrix | `data/sam-kenya-2019.js` (toy economic impact tab) | CC BY 4.0. Changed: values re-entered by hand, each cell placed so rows and columns match the printed totals to within 1 KSh bn (the printed table's own rounding) | Thurlow, J. (2021), *2019 Social Accounting Matrix for Kenya: A Nexus Project SAM*, Data Paper, IFPRI, Table 10, doi:10.2499/p15738coll2.134819 (the detailed SAM: IFPRI (2021), Harvard Dataverse, V1, doi:10.7910/DVN/ALUXSI) |
| Kenya maize values: output, yield gain, adoption ceiling, discount rate, horizon, exchange rate | `js/impact-model.js` (toy economic impact tab defaults) | CC BY 4.0 | Willy, D. K. et al. (2021), Economic impact of DroughtTEGO hybrid maize in Kenya, *Journal of Development and Agricultural Economics* 13(3): 215-226, doi:10.5897/JDAE2021.1274 |

The replayed runs ship no source data: only timings, roles, outcomes and the released numbers shown for
tracing, which are results computed from the sources above.

## Kenya short-rains workflow replay

The homepage links to [a recorded Kenya short-rains workflow](gallery/kenya-short-rains.html).
This self-contained page has 13 grouped steps, the saved map and a downloadable
[sanitised replay record](gallery/kenya-short-rains.json). It runs from local files without
an API key, a server or a model call; its content security policy blocks network connections.
The earlier chat export is labelled as in progress, while later saved records establish
completion. This is a reconstructed account, not the raw transcript or a screenshot of the
original pane. The advisory reviewer is explicitly marked as not run. Counts describe grid
cells, not people or farms; matching results do not establish independent scientific validity.
The map has identifying PNG text metadata removed, with pixels checked unchanged by the
record author. This prototype is not for operational decisions.

## Recipe gallery

[Start with a question](gallery/index.html): nine questions, each with one canonical recorded example: rainfall onset, dry spells, livestock heat, maize finance, soil moisture, forecast verification, maize maturity, heavy rain and false starts. See [settings and replay limits](docs/recipe-gallery.md).
