import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createCropGuidance } from "./cropGuidance.js";

const cropData = JSON.parse(
  readFileSync(new URL("../data/Crops.json", import.meta.url), "utf8"),
);
const unitData = JSON.parse(
  readFileSync(new URL("../data/Units.json", import.meta.url), "utf8"),
);
const {
  buildGuidedQuestion,
  buildLocalCropAnswer,
  getCropTopics,
  isValidArea,
} = createCropGuidance(cropData, unitData);

test("crop topics reflect the available crop reference fields", () => {
  const riceTopics = getCropTopics("Rice");

  assert.ok(riceTopics.some((topic) => topic.id === "conditions"));
  assert.ok(riceTopics.some((topic) => topic.id === "season"));
  assert.ok(riceTopics.some((topic) => topic.id === "planting-quantity"));
  assert.deepEqual(getCropTopics("Unknown crop"), []);
});

test("guided questions include crop facts and convert farm area to acres", () => {
  const question = buildGuidedQuestion({
    cropName: "Rice",
    topicId: "conditions",
    area: "2",
    unitName: "Bigha",
    additionalQuestion: "How often should I irrigate?",
  });

  assert.match(question, /What growing conditions does Rice need\?/);
  assert.match(question, /Warm, humid climate with plenty of water/);
  assert.match(question, /2 Bigha \(about 0\.661 acres\)/);
  assert.match(question, /How often should I irrigate\?/);
});

test("guided questions reject invalid farm areas", () => {
  for (const area of ["-1", "0.001"]) {
    assert.equal(
      buildGuidedQuestion({
        cropName: "Rice",
        topicId: "overview",
        area,
        unitName: "Acre",
      }),
      "",
    );
  }
  assert.equal(isValidArea("1e308", "Hectare"), false);
});

test("local crop plans provide a structured planting estimate", () => {
  const plan = buildLocalCropAnswer({
    cropName: "Rice",
    topicId: "planting-quantity",
    area: "2",
    unitName: "Bigha",
  });

  assert.equal(plan.heading, "Rice Planting Estimate");
  assert.deepEqual(plan.plantingRates, [{ label: "seeds", value: "40 - 50" }]);
  assert.deepEqual(plan.areaEstimate.quantities, [
    { label: "seeds", value: "26.45–33.06" },
  ]);
  assert.ok(
    plan.facts.some(
      ({ label, value }) =>
        label === "Growing conditions" &&
        value === "Warm, humid climate with plenty of water",
    ),
  );
  assert.doesNotMatch(
    plan.copyText,
    /AI could not be reached|does not specify a measurement unit|JSON/i,
  );
});

test("local crop plans have topic-specific headings and area prompts", () => {
  const seasonPlan = buildLocalCropAnswer({
    cropName: "Wheat",
    topicId: "season",
    area: "",
    unitName: "Acre",
  });
  const conditionPlan = buildLocalCropAnswer({
    cropName: "Wheat",
    topicId: "conditions",
    area: "",
    unitName: "Acre",
  });

  assert.equal(seasonPlan.heading, "Wheat Season Guide");
  assert.equal(conditionPlan.heading, "Wheat Growing Conditions");
  assert.equal(seasonPlan.areaEstimate, null);
});

test("local crop plans show an area prompt when no area is provided", () => {
  const plan = buildLocalCropAnswer({
    cropName: "Rice",
    topicId: "overview",
    area: "",
    unitName: "Acre",
  });

  assert.equal(plan.heading, "Rice Overview");
  assert.match(plan.copyText, /Add a land area in the planner/);
});

test("local crop plans scale single-value planting data", () => {
  const plan = buildLocalCropAnswer({
    cropName: "Mango",
    topicId: "planting-quantity",
    area: "1",
    unitName: "Hectare",
  });

  assert.deepEqual(plan.plantingRates, [{ label: "plants", value: "200" }]);
  assert.deepEqual(plan.areaEstimate.quantities, [
    { label: "plants", value: "494.21" },
  ]);
});
