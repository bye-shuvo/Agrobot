import { useEffect, useRef } from "react";
import Message from "./Message.jsx";

const MessageList = ({
  messages,
  onRetry,
  onChoose,
  disabled,
  hasPhotoContext,
  onEndPhotoChat,
}) => {
  const listRef = useRef(null);
  const nearBottomRef = useRef(true);
  const latestAnswer = [...messages]
    .reverse()
    .find((message) =>
      message.sender === "assistant" &&
      !message.loading &&
      !message.error &&
      (message.text || message.diagnosis),
    );

  const handleScroll = () => {
    const element = listRef.current;
    if (!element) return;
    nearBottomRef.current =
      element.scrollHeight - element.scrollTop - element.clientHeight < 120;
  };

  useEffect(() => {
    const element = listRef.current;
    if (element && nearBottomRef.current) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages]);

  return (
    <div
      ref={listRef}
      onScroll={handleScroll}
      className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6"
      aria-label="Conversation"
      aria-live="polite"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
        {messages.map((message) => (
          <Message
            key={message.id}
            message={message}
            onRetry={onRetry}
            onChoose={onChoose}
            disabled={disabled}
            showEndPhotoChat={
              hasPhotoContext && message.id === latestAnswer?.id
            }
            onEndPhotoChat={onEndPhotoChat}
          />
        ))}
      </div>
    </div>
  );
};

export default MessageList;
