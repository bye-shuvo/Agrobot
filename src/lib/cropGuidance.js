export const createCropGuidance = (cropData, unitData) => {
  const cropGroups = cropData.crops.flatMap((type) =>
    type.category.map((category) => ({
      type: type.type,
      category: category.name,
      crops: category.crops,
    })),
  );
  const units = unitData.units;
  const cropCatalog = cropGroups.flatMap((group) =>
    group.crops.map((crop) => ({
      ...crop,
      category: group.category,
      type: group.type,
    })),
  );
  const cropsByName = new Map(cropCatalog.map((crop) => [crop.name, crop]));
  const getCrop = (cropName) => cropsByName.get(cropName);
  const getValue = (details, snakeCase, camelCase) =>
    details[snakeCase] || details[camelCase];

  const getCropTopics = (cropName) => {
    const crop = getCrop(cropName);
    if (!crop) return [];

    const details = crop.details || {};
    const topics = [
      crop.description && {
        id: "overview",
        label: "General crop guidance",
        question: `Give me practical growing guidance for ${crop.name}.`,
        reference: crop.description,
      },
      getValue(details, "growing_conditions", "growingCondition") && {
        id: "conditions",
        label: "Growing conditions",
        question: `What growing conditions does ${crop.name} need?`,
        reference: getValue(details, "growing_conditions", "growingCondition"),
      },
      getValue(details, "main_season", "mainSeason") && {
        id: "season",
        label: "Growing season",
        question: `When is the best season to grow ${crop.name}?`,
        reference: getValue(details, "main_season", "mainSeason"),
      },
      Array.isArray(details.key_varieties) &&
        details.key_varieties.length > 0 && {
          id: "varieties",
          label: "Crop varieties",
          question: `Which ${crop.name} varieties may suit my farm?`,
          reference: details.key_varieties.join(", "),
        },
      crop.lifespan && {
        id: "duration",
        label: "Growing period",
        question: `How long does ${crop.name} take to grow?`,
        reference: crop.lifespan,
      },
      crop.quantityPerAcre &&
        Object.keys(crop.quantityPerAcre).length > 0 && {
          id: "planting-quantity",
          label: "Planting quantity per acre",
          question: `What is the planting quantity for ${crop.name} per acre?`,
          reference: Object.entries(crop.quantityPerAcre)
            .map(([kind, amount]) => `${kind}: ${amount}`)
            .join(", "),
        },
    ];

    return topics.filter(Boolean);
  };

  const parseQuantity = (value) => {
    if (typeof value === "number" && Number.isFinite(value)) {
      return { minimum: value, maximum: value };
    }

    const text = String(value).trim();
    const range = text.match(
      /^(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)$/i,
    );
    if (range) {
      return { minimum: Number(range[1]), maximum: Number(range[2]) };
    }

    const singleValue = Number(text);
    return Number.isFinite(singleValue)
      ? { minimum: singleValue, maximum: singleValue }
      : null;
  };

  const formatQuantity = (value) => String(Number(value.toFixed(2)));
  const isValidArea = (area, unitName) => {
    const areaValue = String(area || "").trim();
    if (!areaValue) return true;

    const amount = Number(areaValue);
    const unit = units.find((item) => item.name === unitName);
    return (
      Number.isFinite(amount) &&
      amount >= 0.01 &&
      Boolean(unit) &&
      Number.isFinite(amount * unit.acres)
    );
  };

  const buildGuidedQuestion = ({
    cropName,
    topicId,
    area,
    unitName,
    additionalQuestion = "",
  }) => {
    const crop = getCrop(cropName);
    const topic = getCropTopics(cropName).find((item) => item.id === topicId);
    if (!crop || !topic) return "";

    const parts = [
      topic.question,
      `Crop: ${crop.name} (${crop.category}, ${crop.type}).`,
      `Crop reference: ${topic.reference}`,
    ];
    const areaValue = String(area || "").trim();
    if (areaValue) {
      const amount = Number(areaValue);
      const unit = units.find((item) => item.name === unitName);
      if (!isValidArea(areaValue, unitName)) return "";
      const acres = amount * unit.acres;
      parts.push(
        `Farm area: ${amount} ${unit.name} (about ${acres.toFixed(3)} acres).`,
      );
    }

    const extra = additionalQuestion.trim();
    if (extra) parts.push(`My specific question: ${extra}`);
    parts.push("Please tailor your practical advice to these details.");
    return parts.join(" ");
  };

  const buildLocalCropAnswer = ({
    cropName,
    topicId,
    area,
    unitName,
    photoWasNotAnalyzed = false,
  }) => {
    const crop = getCrop(cropName);
    const topic = getCropTopics(cropName).find((item) => item.id === topicId);
    if (!crop || !topic) return "";

    const areaValue = String(area || "").trim();
    let selectedArea = null;
    if (areaValue) {
      const amount = Number(areaValue);
      const unit = units.find((item) => item.name === unitName);
      if (!isValidArea(areaValue, unitName)) return "";
      const acres = amount * unit.acres;
      selectedArea = { amount, unit, acres };
    }

    const details = crop.details || {};
    const topicHeadings = {
      overview: "Overview",
      conditions: "Growing Conditions",
      season: "Season Guide",
      varieties: "Variety Guide",
      duration: "Growing Timeline",
      "planting-quantity": "Planting Estimate",
    };
    const heading = `${crop.name} ${topicHeadings[topic.id] || "Crop Plan"}`;
    const topicSummaries = {
      overview: crop.description,
      conditions: `${crop.name} grows best in ${topic.reference}.`,
      season: `${crop.name} is grown in the ${topic.reference} season.`,
      varieties: `The listed ${crop.name} varieties are ${topic.reference}.`,
      duration: `${crop.name} has a growing period of ${topic.reference}.`,
      "planting-quantity": `The per-acre planting rate for ${crop.name} is ${topic.reference}.`,
    };
    const summary = topicSummaries[topic.id] || topic.reference;
    const facts = [
      { label: "Crop group", value: `${crop.category} · ${crop.type}` },
    ];

    if (crop.lifespan && topic.id !== "duration") {
      facts.push({ label: "Growing period", value: crop.lifespan });
    }
    const growingConditions = getValue(
      details,
      "growing_conditions",
      "growingCondition",
    );
    if (growingConditions && topic.id !== "conditions") {
      facts.push({ label: "Growing conditions", value: growingConditions });
    }
    const mainSeason = getValue(details, "main_season", "mainSeason");
    if (mainSeason && topic.id !== "season") {
      facts.push({ label: "Main season", value: mainSeason });
    }
    if (
      Array.isArray(details.key_varieties) &&
      details.key_varieties.length &&
      topic.id !== "varieties"
    ) {
      facts.push({
        label: "Listed varieties",
        value: details.key_varieties.join(", "),
      });
    }

    const plantingRates = Object.entries(crop.quantityPerAcre || {}).map(
      ([label, value]) => ({ label, value: String(value) }),
    );
    const areaEstimate = selectedArea
      ? {
          area: `${selectedArea.amount} ${selectedArea.unit.name}`,
          acres: selectedArea.acres,
          quantities: plantingRates.flatMap((rate) => {
            const parsed = parseQuantity(rate.value);
            if (!parsed) return [];
            const minimum = parsed.minimum * selectedArea.acres;
            const maximum = parsed.maximum * selectedArea.acres;
            if (!Number.isFinite(minimum) || !Number.isFinite(maximum)) {
              return [];
            }
            const value =
              minimum === maximum
                ? formatQuantity(minimum)
                : `${formatQuantity(minimum)}–${formatQuantity(maximum)}`;
            return [{ label: rate.label, value }];
          }),
        }
      : null;
    const photoNote = photoWasNotAnalyzed
      ? "I couldn't inspect the photo, but here's the crop information."
      : "";
    const areaPrompt = "Add a land area in the planner to see the planting estimate.";
    const copyText = [
      heading,
      photoNote,
      summary,
      ...facts.map(({ label, value }) => `${label}: ${value}`),
      plantingRates.length
        ? `Planting rate per acre: ${plantingRates.map(({ label, value }) => `${label}: ${value}`).join("; ")}`
        : "",
      areaEstimate
        ? `Estimate for ${areaEstimate.area} (about ${areaEstimate.acres.toFixed(3)} acres): ${areaEstimate.quantities.map(({ label, value }) => `${label}: ${value}`).join("; ")}`
        : areaPrompt,
    ]
      .filter(Boolean)
      .join("\n\n");

    return {
      heading,
      summary,
      facts,
      plantingRates,
      areaEstimate,
      photoNote,
      areaPrompt,
      copyText,
    };
  };

  return {
    cropGroups,
    units,
    isValidArea,
    getCropTopics,
    buildGuidedQuestion,
    buildLocalCropAnswer,
  };
};
