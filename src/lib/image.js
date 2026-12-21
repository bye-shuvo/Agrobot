import { sendImageAnalysis } from "./openrouter.js";
import { prepareImage, validateImageFile } from "./prepareImage.js";

export { prepareImage, validateImageFile };

export const agriculturePhotoSchema = {
  type: "object",
  properties: {
    is_agriculture_related: { type: "string", enum: ["Yes", "No"] },
    subject_type: {
      type: "string",
      enum: [
        "Crop",
        "Livestock",
        "Soil",
        "Field",
        "Equipment",
        "Produce",
        "Pest",
        "Irrigation",
        "Other",
        "Unknown",
      ],
    },
    subject_name: { type: "string" },
    overall_condition: {
      type: "string",
      enum: ["Healthy", "Concern", "Unknown", "Not applicable"],
    },
    overall_summary: { type: "string" },
    observations: { type: "array", items: { type: "string" } },
    issues: { type: "array", items: { type: "string" } },
    is_rice_leaf: { type: "string", enum: ["Yes", "No"] },
    rice_leaf_type: { type: "string", enum: ["Healthy", "Diseased", "Unknown"] },
    disease_detected: { type: "string", enum: ["Yes", "No"] },
    disease_name: { type: "string" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    severity: { type: "string", enum: ["Mild", "Moderate", "Severe", "Unknown"] },
    diseased_area_percentage: { type: "number", minimum: 0, maximum: 100 },
    symptoms: { type: "array", items: { type: "string" } },
    disease_description: { type: "string" },
    recommendations: { type: "array", items: { type: "string" } },
  },
  required: [
    "is_agriculture_related",
    "subject_type",
    "subject_name",
    "overall_condition",
    "overall_summary",
    "observations",
    "issues",
    "is_rice_leaf",
    "rice_leaf_type",
    "disease_detected",
    "disease_name",
    "confidence",
    "severity",
    "diseased_area_percentage",
    "symptoms",
    "disease_description",
    "recommendations",
  ],
  additionalProperties: false,
};

export const riceLeafSchema = agriculturePhotoSchema;

const isValidAnalysis = (analysis) =>
  analysis &&
  ["Yes", "No"].includes(analysis.is_agriculture_related) &&
  agriculturePhotoSchema.properties.subject_type.enum.includes(analysis.subject_type) &&
  typeof analysis.subject_name === "string" &&
  agriculturePhotoSchema.properties.overall_condition.enum.includes(analysis.overall_condition) &&
  typeof analysis.overall_summary === "string" &&
  Array.isArray(analysis.observations) &&
  analysis.observations.every((observation) => typeof observation === "string") &&
  Array.isArray(analysis.issues) &&
  analysis.issues.every((issue) => typeof issue === "string") &&
  ["Yes", "No"].includes(analysis.is_rice_leaf) &&
  ["Healthy", "Diseased", "Unknown"].includes(analysis.rice_leaf_type) &&
  ["Yes", "No"].includes(analysis.disease_detected) &&
  typeof analysis.disease_name === "string" &&
  Number.isFinite(analysis.confidence) &&
  analysis.confidence >= 0 &&
  analysis.confidence <= 1 &&
  ["Mild", "Moderate", "Severe", "Unknown"].includes(analysis.severity) &&
  Number.isFinite(analysis.diseased_area_percentage) &&
  analysis.diseased_area_percentage >= 0 &&
  analysis.diseased_area_percentage <= 100 &&
  Array.isArray(analysis.symptoms) &&
  analysis.symptoms.every((symptom) => typeof symptom === "string") &&
  typeof analysis.disease_description === "string" &&
  Array.isArray(analysis.recommendations) &&
  analysis.recommendations.every((recommendation) => typeof recommendation === "string");

export const parseAgricultureAnalysis = (text) => {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) {
    throw new Error("The AI returned invalid analysis JSON.");
  }

  let analysis;
  try {
    analysis = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new Error("The AI returned invalid analysis JSON.");
  }
  if (!isValidAnalysis(analysis)) {
    throw new Error("The AI returned invalid analysis JSON.");
  }
  return analysis;
};

export const parseRiceLeafAnalysis = parseAgricultureAnalysis;

export const analyzeAgricultureImage = async (image, signal) => {
  const result = await sendImageAnalysis(image.dataUrl, signal);
  if (!isValidAnalysis(result.analysis)) {
    throw new Error("The AI returned invalid analysis.");
  }
  return {
    analysis: result.analysis,
    questions: result.questions,
  };
};

export const analyzeRiceImage = analyzeAgricultureImage;

export const describeAnalysis = (analysis) => {
  if (
    analysis.is_agriculture_related === "No" ||
    (analysis.is_agriculture_related === undefined && analysis.is_rice_leaf !== "Yes")
  ) {
    return "⚠️ This photo does not appear to show an agricultural subject. Please upload a clear photo of a crop, animal, field, soil, produce, or farm equipment.";
  }
  if (analysis.confidence < 0.5) {
    return `The result is uncertain (${Math.round(analysis.confidence * 100)}% confidence). Please take a clearer photo of the subject in good light.`;
  }

  const details = [
    analysis.subject_name
      ? `${analysis.subject_type}: ${analysis.subject_name}`
      : "",
    analysis.overall_summary || analysis.disease_description,
    ...((analysis.observations || []).map((observation) => `Observed: ${observation}`)),
    ...((analysis.issues || []).map((issue) => `Possible issue: ${issue}`)),
    analysis.disease_detected === "Yes"
      ? `Probable disease: ${analysis.disease_name || "not identifiable from this photo"}`
      : analysis.is_rice_leaf === "Yes" && analysis.rice_leaf_type === "Healthy"
        ? "The rice leaf looks healthy."
        : "",
    `Confidence: ${Math.round(analysis.confidence * 100)}%`,
    analysis.is_rice_leaf === "Yes" && analysis.disease_detected === "Yes"
      ? `Severity: ${analysis.severity} (about ${Math.round(analysis.diseased_area_percentage)}% of the leaf)`
      : "",
    analysis.is_rice_leaf === "Yes" && analysis.symptoms.length
      ? `Visible signs: ${analysis.symptoms.join(", ")}`
      : "",
    ...analysis.recommendations.map((recommendation) => `• ${recommendation}`),
    "This is an estimate. Confirm important decisions with a local agriculture officer or veterinarian.",
  ];
  return details.filter(Boolean).join("\n");
};
