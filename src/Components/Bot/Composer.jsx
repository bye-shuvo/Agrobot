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
}) => {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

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
        className="rounded-3xl border border-primary/20 bg-white shadow-[0_8px_28px_rgba(35,71,47,0.08)] focus-within:border-primary/45"
      >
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
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-primary hover:bg-user focus-within:ring-2 focus-within:ring-primary"
            aria-label="Attach a crop photo"
            title="Attach a crop photo"
          >
            <i className="fa-solid fa-paperclip text-lg" aria-hidden="true"></i>
          </button>
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder}
            aria-label="Message AGROBOT"
            className="max-h-[200px] min-h-11 min-w-0 flex-1 resize-none bg-transparent px-1 py-2.5 leading-6 text-ink placeholder:text-ink/60"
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
              disabled={isBusy || (!value.trim() && !attachment)}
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
