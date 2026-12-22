import { useEffect, useRef } from "react";
import SuggestedQuestions from "./SuggestedQuestions.jsx";

const Composer = ({
  value,
  onChange,
  onSubmit,
  onFiles,
  attachment,
  onRemoveAttachment,
  attachmentQuestions,
  onChooseAttachmentQuestion,
  isBusy,
  isRequestBusy,
  preparingImage,
  imageError,
  placeholder,
  onStop,
  mode,
  guidedForm,
  onGuidedFormChange,
  isGuidedFormValid,
  cropGroups,
  cropUnits,
  getCropTopics,
}) => {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const cropTopics = getCropTopics(guidedForm.cropName);

  const handleRemoveAttachment = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
    onRemoveAttachment();
  };

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  }, [value]);

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onSubmit();
    }
  };

  const handlePaste = (event) => {
    const clipboardFiles = Array.from(event.clipboardData.items)
      .filter((item) => item.kind === "file")
      .map((item) => item.getAsFile())
      .filter(Boolean);
    const imageFile = [...clipboardFiles, ...Array.from(event.clipboardData.files)].find((file) =>
      file.type.startsWith("image/"),
    );
    if (imageFile) {
      event.preventDefault();
      onFiles([imageFile]);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    onFiles(event.dataTransfer.files);
  };

  return (
    <div
      className="mx-auto w-full max-w-3xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6"
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="rounded-3xl border border-primary/20 bg-white shadow-[0_8px_28px_rgba(35,71,47,0.08)]"
      >
        {mode === "form" && (
          <div className="space-y-3 border-b border-primary/10 px-4 pb-4 pt-4">
            <div className="flex items-center gap-2 text-primary">
              <i className="fa-solid fa-seedling" aria-hidden="true"></i>
              <h2 className="font-semibold">Plan crop and seed needs by area</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-semibold text-ink">
                Crop
                <select
                  required
                  value={guidedForm.cropName}
                  onChange={(event) =>
                    onGuidedFormChange("cropName", event.target.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-primary/20 bg-page px-3 font-normal text-ink focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <option value="">Choose a crop</option>
                  {cropGroups.map((group) => (
                    <optgroup
                      key={`${group.type}-${group.category}`}
                      label={`${group.category} · ${group.type}`}
                    >
                      {group.crops.map((crop) => (
                        <option key={crop.name} value={crop.name}>
                          {crop.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold text-ink">
                What do you need help with?
                <select
                  required
                  value={guidedForm.topicId}
                  onChange={(event) =>
                    onGuidedFormChange("topicId", event.target.value)
                  }
                  disabled={!guidedForm.cropName}
                  className="min-h-11 w-full rounded-xl border border-primary/20 bg-page px-3 font-normal text-ink focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="">Choose a topic</option>
                  {cropTopics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold text-ink">
                Farm area <span className="font-normal text-ink/70">(optional)</span>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={guidedForm.area}
                  onChange={(event) =>
                    onGuidedFormChange("area", event.target.value)
                  }
                  placeholder="e.g. 2"
                  className="min-h-11 w-full rounded-xl border border-primary/20 bg-page px-3 font-normal text-ink placeholder:text-ink/60 focus-visible:outline-2 focus-visible:outline-primary"
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold text-ink">
                Area unit
                <select
                  value={guidedForm.unitName}
                  onChange={(event) =>
                    onGuidedFormChange("unitName", event.target.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-primary/20 bg-page px-3 font-normal text-ink focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {cropUnits.map((unit) => (
                    <option key={unit.name} value={unit.name}>
                      {unit.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {!guidedForm.cropName || !guidedForm.topicId ? (
              <p className="text-sm text-ink/70">
                Choose a crop and topic to send a guided question.
              </p>
            ) : !isGuidedFormValid ? (
              <p className="text-sm text-ink/70">
                Enter an area of at least 0.01, or leave it blank.
              </p>
            ) : null}
          </div>
        )}
        {attachment && (
          <div className="mx-3 mt-3 flex items-center gap-3 rounded-2xl bg-user/70 p-2">
            <img
              src={attachment.thumbnail || attachment.previewUrl}
              alt="Attached crop photo preview"
              className="h-16 w-16 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {attachment.name || "Crop photo attached"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRemoveAttachment}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink/70 hover:bg-white focus-visible:outline-2 focus-visible:outline-primary"
              aria-label="Remove image"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>
        )}
        {preparingImage && (
          <div className="mx-3 mt-3 flex items-center gap-3 rounded-2xl bg-user/70 p-3">
            <span
              className="h-5 w-5 animate-spin rounded-full border-2 border-primary/25 border-t-primary"
              role="status"
              aria-label="Preparing image"
            ></span>
            <span className="flex-1 text-sm text-ink/75">Preparing photo…</span>
            <button
              type="button"
              onClick={handleRemoveAttachment}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink/70 hover:bg-white focus-visible:outline-2 focus-visible:outline-primary"
              aria-label="Remove image"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>
        )}
        {attachment && (
          <div className="px-3 pt-3">
            <SuggestedQuestions
              questions={attachmentQuestions}
              onChoose={onChooseAttachmentQuestion}
              disabled={isBusy}
            />
          </div>
        )}
        {imageError && (
          <p className="px-5 pt-3 text-sm text-[#8a2c20]" role="alert">
            {imageError}
          </p>
        )}
        <div className="flex items-end gap-2 p-2 sm:gap-3 sm:p-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="sr-only"
            id="agrobot-image-input"
            onChange={(event) => {
              onFiles(event.target.files);
              event.target.value = "";
            }}
            aria-label="Attach a crop photo"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-primary hover:bg-user"
            aria-label="Attach a crop photo"
            title="Attach a crop photo"
          >
            <i className="fa-solid fa-paperclip text-lg" aria-hidden="true"></i>
          </button>
          <textarea
            ref={textareaRef}
            id="agrobot-message-input"
            rows={1}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder}
            aria-label={
              mode === "form"
                ? "Add a specific question (optional)"
                : "Message AGROBOT"
            }
            className="max-h-[200px] min-h-11 min-w-0 flex-1 resize-none bg-transparent px-1 py-2.5 leading-6 text-ink outline-none placeholder:text-ink/60"
          />
          {isRequestBusy ? (
            <button
              type="button"
              onClick={onStop}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-sidebar"
              aria-label="Stop response"
              title="Stop"
            >
              <i className="fa-solid fa-stop text-sm" aria-hidden="true"></i>
            </button>
          ) : (
            <button
              type="submit"
              disabled={
                isBusy ||
                (mode === "form" && !isGuidedFormValid) ||
                (!value.trim() && !attachment && mode !== "form")
              }
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-sidebar disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send message"
              title="Send message"
            >
              <i className="fa-solid fa-arrow-up text-lg" aria-hidden="true"></i>
            </button>
          )}
        </div>
      </form>
      <p className="mt-2 text-center text-xs text-ink/60">
        AGROBOT can make mistakes. Confirm important crop decisions locally.
      </p>
    </div>
  );
};

export default Composer;
