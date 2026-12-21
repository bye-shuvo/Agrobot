const starterQuestions = [
  "How do I grow rice well?",
  "What should I do about yellow leaves?",
  "How can I protect my crop from pests?",
];

const SuggestedQuestions = ({
  questions,
  onChoose,
  emptyState = false,
  disabled = false,
}) => {
  const suggestions = emptyState ? starterQuestions : questions;
  if (!suggestions?.length) return null;

  return (
    <div
      role="group"
      className={`flex w-full flex-wrap gap-2 ${emptyState ? "justify-center" : "justify-start"}`}
      aria-label={emptyState ? "Suggested questions" : "Agriculture photo questions"}
    >
      {suggestions.map((question) => (
        <button
          type="button"
          key={question}
          onClick={() => onChoose(question)}
          disabled={disabled}
          className="rounded-full border border-primary/25 bg-white px-3.5 py-2 text-left text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-user disabled:cursor-not-allowed disabled:opacity-50"
        >
          {question}
        </button>
      ))}
    </div>
  );
};

export default SuggestedQuestions;
