# Packs: the five concepts

A pack groups domain capability. The five packs below describe ownership of methods and interpretation;
they are not a list of features installed in every build. A configured route determines what a particular
installation can run.

| Pack | What it covers |
|---|---|
| **Weather** | Environmental inputs: observed and forecast rainfall, temperature and humidity, and the events found in them, such as the onset of the rains. |
| **Geo** | Places and land: boundaries, land cover and areas. |
| **Agriculture** | The domain formulas and how to read them, in two capability groups: **crops (agronomy)** and **livestock**. |
| **Finance** | Financial analysis. |
| **Impact** | Economy-wide effects of a change. |

**Where two packs meet.** Weather supplies the inputs, and Agriculture owns the formulas and their reading.
Predicting the maximum temperature is Weather. The temperature-humidity index (THI) and the livestock
limits it is compared with are Agriculture. A livestock heat-stress recipe therefore consumes Weather data;
it is not part of Weather. Geo supplies spatial context when needed. Finance and Impact address different
downstream questions about value and consequences, using their own explicit assumptions. This is a conceptual
ownership example, not a claim that the browser runs a complete five-pack pipeline.

**Packs, recipes, skills, tools.** A pack groups domain capability; a recipe describes a configured
workflow; a skill describes how to perform a task; a tool is a callable operation. A recipe can combine
capabilities from several packs. The controller executes the configured workflow; it is not itself a pack.

**A maize example across packs.** Geo identifies an area and, where available, a dated maize-area layer.
Weather supplies daily minimum/maximum temperature, rainfall and soil moisture. Agriculture accumulates
growing degree days from planting to compare the heat requirements of short- and long-duration maize;
rain and soil moisture add water context but do not themselves establish yield. Finance combines explicitly
supplied yields, seed and other costs, borrowing terms and harvest prices to compare seasonal returns.
One possible screen asks whether at least three quarters of the evaluated seasons exceed a specified net
return on total cost. The person chooses that threshold and the remaining trade-off.

The same weather series can illustrate drought or excess-wetness index insurance: a declared trigger
determines a payout, and Finance compares returns after premium and payout. Excess wetness is not proof
of flooding. The index can pay without a crop loss or fail to pay despite a loss. This is a conceptual
cross-pack example; it does not claim a calibrated insurance product, a validated yield model or a deployed
maize workflow. Any illustrative county parameters must be distinguished from measured historical data.

The toy economic impact tab combines Agriculture and Impact: Agriculture traces adoption of a
higher-yielding maize variety and turns its yield gain into a downward supply shift; Impact splits the gain
between producers and consumers, discounts it, and spreads it through a public social accounting matrix
for Kenya, with and without a supply constraint. It uses public methods and openly licensed data only,
with the unsourced values labelled as assumptions. No real-economy forecast is implied.

---
Fenek Kit v0.1.0. See [MIRROR.md](../MIRROR.md).
