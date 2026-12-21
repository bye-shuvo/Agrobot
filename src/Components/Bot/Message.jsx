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
            {message.text && (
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
