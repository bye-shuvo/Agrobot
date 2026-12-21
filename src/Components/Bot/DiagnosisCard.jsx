const DiagnosisCard = ({ analysis }) => {
  const isRiceLeaf = analysis.is_rice_leaf === "Yes";
  const condition =
    analysis.overall_condition ||
    (analysis.rice_leaf_type === "Healthy"
      ? "Healthy"
      : analysis.disease_detected === "Yes"
        ? "Concern"
        : "Unknown");
  const hasConcern = condition === "Concern" || analysis.disease_detected === "Yes";
  const conditionLabel = {
    Healthy: "✅ Looks healthy",
    Concern: "⚠️ Possible issue",
    Unknown: "ℹ️ Uncertain",
    "Not applicable": "ℹ️ Not assessed",
  }[condition] || "ℹ️ Uncertain";

  return (
    <section
      className="mb-3 w-full max-w-xl rounded-2xl border border-primary/20 bg-white p-4 sm:p-5"
      aria-label="Agriculture photo analysis"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xl font-bold text-ink">
          Agriculture photo check
        </h3>
        <span
          className={`rounded-full px-3 py-1 text-sm font-bold ${
            hasConcern ? "bg-[#f8e9e5] text-[#7b2c1f]" : "bg-user text-primary"
          }`}
        >
          {conditionLabel}
        </span>
      </div>
      {(analysis.subject_name || analysis.subject_type) && (
        <p className="mt-3 text-lg font-semibold text-ink">
          {[analysis.subject_type, analysis.subject_name].filter(Boolean).join(": ")}
        </p>
      )}
      {isRiceLeaf && analysis.disease_detected === "Yes" && (
        <p className="mt-2 font-semibold text-ink">
          Possible disease: {analysis.disease_name || "Not identified"}
        </p>
      )}
      {(analysis.overall_summary || analysis.disease_description) && (
        <p className="mt-2 leading-relaxed text-ink/85">
          {analysis.overall_summary || analysis.disease_description}
        </p>
      )}
      {analysis.observations?.length > 0 && (
        <div className="mt-3">
          <h4 className="text-sm font-semibold text-ink">What is visible</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink/80">
            {analysis.observations.map((observation) => (
              <li key={observation}>{observation}</li>
            ))}
          </ul>
        </div>
      )}
      {analysis.issues?.length > 0 && (
        <div className="mt-3">
          <h4 className="text-sm font-semibold text-ink">Possible concerns</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink/80">
            {analysis.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:text-base">
        <div>
          <dt className="text-ink/65">Confidence</dt>
          <dd className="font-semibold">{Math.round(Number(analysis.confidence) * 100)}%</dd>
        </div>
        {isRiceLeaf && (
          <div>
            <dt className="text-ink/65">Affected area</dt>
            <dd className="font-semibold">{analysis.diseased_area_percentage}%</dd>
          </div>
        )}
      </dl>
      {analysis.recommendations?.length > 0 && (
        <div className="mt-3">
          <h4 className="text-sm font-semibold text-ink">Practical next steps</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink/80">
            {analysis.recommendations.map((recommendation) => (
              <li key={recommendation}>{recommendation}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 text-sm leading-relaxed text-ink/70">
        This visual assessment is an estimate. Confirm important decisions with a
        local agriculture officer or veterinarian.
      </p>
    </section>
  );
};

export default DiagnosisCard;
