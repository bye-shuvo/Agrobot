import { useState } from "react";
import ReactMarkdown from "react-markdown";
import DiagnosisCard from "./DiagnosisCard.jsx";
import SuggestedQuestions from "./SuggestedQuestions.jsx";

const TypingDots = () => (
  <span className="flex items-center gap-1.5 py-2" role="status" aria-label="AGROBOT is replying">
    <span className="h-2 w-2 animate-pulse rounded-full bg-primary/60"></span>
    <span className="h-2 w-2 animate-pulse rounded-full bg-primary/60 [animation-delay:150ms]"></span>
    <span className="h-2 w-2 animate-pulse rounded-full bg-primary/60 [animation-delay:300ms]"></span>
  </span>
);

const LocalCropPlan = ({ plan }) => (
  <section
    className="mb-3 w-full max-w-xl rounded-2xl border border-primary/20 bg-white p-4 sm:p-5"
    aria-label={plan.heading}
  >
    <h3 className="font-display text-xl font-bold text-ink">{plan.heading}</h3>
    {plan.photoNote && (
      <p className="mt-2 text-sm text-ink/75">{plan.photoNote}</p>
    )}
    <p className="mt-3 leading-relaxed text-ink/85">{plan.summary}</p>
    {plan.facts.length > 0 && (
      <dl className="mt-4 grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
        {plan.facts.map(({ label, value }) => (
          <div key={label} className="border-t border-primary/10 pt-2">
            <dt className="text-sm text-ink/65">{label}</dt>
            <dd className="mt-0.5 font-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    )}
    <div className="mt-4 border-t border-primary/15 pt-3">
      <h4 className="text-sm font-semibold text-ink">Planting rate per acre</h4>
      {plan.plantingRates.length > 0 ? (
        <dl className="mt-2 grid grid-cols-2 gap-3 text-sm">
          {plan.plantingRates.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-ink/65">{label}</dt>
              <dd className="font-semibold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-1 text-sm text-ink/75">
          No planting rate is listed for this crop.
        </p>
      )}
    </div>
    {plan.areaEstimate ? (
      <div className="mt-4 border-t border-primary/15 pt-3">
        <h4 className="text-sm font-semibold text-ink">
          Estimated for {plan.areaEstimate.area}
        </h4>
        <p className="mt-1 text-sm text-ink/70">
          About {plan.areaEstimate.acres.toFixed(3)} acres
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-3">
          {plan.areaEstimate.quantities.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-sm text-ink/65">{label}</dt>
              <dd className="font-semibold text-primary">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-ink/70">
          Estimated proportionally from the per-acre rate. Confirm local guidance before sowing.
        </p>
      </div>
    ) : (
      <p className="mt-3 text-sm text-ink/70">
        {plan.areaPrompt}
      </p>
    )}
  </section>
);

const Message = ({
  message,
  onRetry,
  onChoose,
  disabled,
  showEndPhotoChat,
  onEndPhotoChat,
}) => {
  const [copyLabel, setCopyLabel] = useState("Copy reply");
  const isUser = message.sender === "user";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopyLabel("Copied");
    } catch {
      setCopyLabel("Copy unavailable");
    }
    window.setTimeout(() => setCopyLabel("Copy reply"), 1600);
  };

  if (isUser) {
    return (
      <article className="flex justify-end" aria-label="Your message">
        <div className="max-w-[88%] rounded-3xl bg-user px-4 py-3 text-ink sm:max-w-[78%]">
          {message.image && (
            <img
              src={message.image}
              alt="Attached crop photo"
              className="mb-2 max-h-56 max-w-full rounded-xl object-contain"
            />
          )}
          {message.text && <p className="whitespace-pre-wrap break-words leading-relaxed">{message.text}</p>}
          {message.suggestedQuestions?.length > 0 && (
            <div className="mt-3 border-t border-primary/15 pt-3">
              <p className="mb-2 text-xs font-semibold text-ink/75">
                Questions about this photo
              </p>
              <SuggestedQuestions
                questions={message.suggestedQuestions}
                onChoose={onChoose}
                disabled={disabled}
              />
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article className="flex gap-3 text-ink" aria-label="AGROBOT reply">
      <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-user text-primary">
        <i className="fa-solid fa-seedling" aria-hidden="true"></i>
      </span>
      <div className="min-w-0 flex-1">
        {message.loading ? (
          <TypingDots />
        ) : (
          <>
            {message.diagnosis && <DiagnosisCard analysis={message.diagnosis} />}
            {message.localCropPlan && (
              <LocalCropPlan plan={message.localCropPlan} />
            )}
            {!message.localCropPlan && message.text && (
              <div className={`markdown-content ${message.error ? "text-[#8a2c20]" : ""}`}>
                <ReactMarkdown>{message.text}</ReactMarkdown>
              </div>
            )}
            {message.error && message.retryId && (
              <button
                type="button"
                onClick={() => onRetry(message.retryId)}
                className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[#8a2c20]/30 px-3 py-1.5 text-sm font-semibold text-[#8a2c20] hover:bg-[#f8e9e5]"
              >
                <i className="fa-solid fa-rotate-right" aria-hidden="true"></i>
                Retry
              </button>
            )}
            {!message.error && message.text && (
              <button
                type="button"
                onClick={handleCopy}
                className="mt-2 rounded-md px-2 py-1 text-xs text-ink/65 hover:bg-user hover:text-ink"
                aria-label="Copy AGROBOT reply"
              >
                <i className="fa-solid fa-copy mr-1" aria-hidden="true"></i>
                {copyLabel}
              </button>
            )}
            {showEndPhotoChat && (
              <button
                type="button"
                onClick={onEndPhotoChat}
                disabled={disabled}
                className="mt-3 block rounded-lg border border-primary/25 px-3 py-1.5 text-sm font-semibold text-primary hover:bg-user disabled:cursor-not-allowed disabled:opacity-50"
              >
                End photo chat
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
};

export default Message;
