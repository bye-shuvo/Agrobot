import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import bottomRightOverlay from "../../assets/bottom-right-overlay.png";
import grassLine from "../../assets/grass-line.png";
import headerLeaves from "../../assets/top-left-overlay.png";
import cropData from "../../data/Crops.json";
import unitData from "../../data/Units.json";
import { getGreetingResponse } from "../../lib/greeting.js";
import { createCropGuidance } from "../../lib/cropGuidance.js";
import {
  analyzeAgricultureImage,
  describeAnalysis,
  prepareImage,
  validateImageFile,
} from "../../lib/image.js";
import { sendChatMessage, sendImageQuestion } from "../../lib/openrouter.js";
import Composer from "./Composer.jsx";
import MessageList from "./MessageList.jsx";
import Sidebar from "./Sidebar.jsx";
import SuggestedQuestions from "./SuggestedQuestions.jsx";

const HISTORY_KEY = "agrobot-chat-history-v1";
const starterImageQuestions = [
  "What is shown in this farm photo?",
  "What should I pay attention to?",
];
const cropGuidance = createCropGuidance(cropData, unitData);

const createId = () =>
  globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const createChat = () => ({
  id: createId(),
  title: "New chat",
  messages: [],
  analysis: null,
  thumbnail: null,
  updatedAt: Date.now(),
});

const readChatState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "null");
    if (
      Array.isArray(saved?.chats) &&
      saved.chats.length > 0 &&
      saved.chats.every((chat) => typeof chat.id === "string" && Array.isArray(chat.messages))
    ) {
      const chats = saved.chats.map((chat) => ({
        ...chat,
        messages: chat.messages.map((message) => ({
          ...message,
          createdAt: message.createdAt || chat.updatedAt || Date.now(),
        })),
      }));
      const activeChatId = chats.some((chat) => chat.id === saved.activeChatId)
        ? saved.activeChatId
        : chats[0].id;
      return { chats, activeChatId };
    }
  } catch {
    // Ignore damaged local history and start a fresh chat.
  }

  const firstChat = createChat();
  return { chats: [firstChat], activeChatId: firstChat.id };
};

const makeImageFromThumbnail = (thumbnail) =>
  thumbnail
    ? {
        dataUrl: thumbnail,
        previewUrl: thumbnail,
        thumbnail,
        name: "Agriculture photo",
      }
    : null;

const getRecentTextMessages = (messages) =>
  messages
    .filter((message) => !message.loading && !message.error && message.text)
    .map((message) => ({
      role: message.sender === "user" ? "user" : "assistant",
      content: message.text,
    }))
    .slice(-7);

const Chatbot = () => {
  const [chatState, setChatState] = useState(readChatState);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("ai");
  const [guidedForm, setGuidedForm] = useState({
    cropName: "",
    topicId: "",
    area: "",
    unitName: "Acre",
  });
  const [attachment, setAttachment] = useState(null);
  const [photoContext, setPhotoContext] = useState(() => {
    const initialChat =
      chatState.chats.find((chat) => chat.id === chatState.activeChatId) ||
      chatState.chats[0];
    const image = makeImageFromThumbnail(initialChat?.thumbnail);
    return initialChat?.analysis && image
      ? { image, analysis: initialChat.analysis }
      : null;
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const [isCheckingImage, setIsCheckingImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const [storageError, setStorageError] = useState(false);
  const activeRequestRef = useRef(null);
  const imageRequestRef = useRef(null);
  const imageSelectionRef = useRef(0);
  const attachmentGenerationRef = useRef(0);
  const sendLockRef = useRef(false);
  const imageCacheRef = useRef(new Map());
  const retryActionsRef = useRef(new Map());

  const activeChat = useMemo(
    () =>
      chatState.chats.find((chat) => chat.id === chatState.activeChatId) ||
      chatState.chats[0],
    [chatState],
  );
  const messages = activeChat?.messages || [];

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(chatState));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [chatState]);

  const updateChat = (chatId, updater) => {
    setChatState((previous) => {
      const chats = previous.chats
        .map((chat) =>
          chat.id === chatId
            ? { ...updater(chat), updatedAt: Date.now() }
            : chat,
        )
        .sort((first, second) => second.updatedAt - first.updatedAt);

      return { ...previous, chats };
    });
  };

  const appendMessage = (chatId, message) => {
    updateChat(chatId, (chat) => ({
      ...chat,
      messages: [
        ...chat.messages,
        { id: createId(), createdAt: Date.now(), ...message },
      ],
      title:
        chat.title === "New chat" && message.sender === "user" && message.text
          ? message.text.slice(0, 38)
          : chat.title,
    }));
  };

  const replaceMessage = (chatId, messageId, replacement) => {
    updateChat(chatId, (chat) => ({
      ...chat,
      messages: chat.messages.flatMap((message) =>
        message.id === messageId
          ? replacement
            ? [
                {
                  ...replacement,
                  id: messageId,
                  createdAt: message.createdAt || Date.now(),
                },
              ]
            : []
          : [message],
      ),
    }));
  };

  const handleStop = () => {
    imageSelectionRef.current += 1;
    activeRequestRef.current?.abort();
    imageRequestRef.current?.abort();
    activeRequestRef.current = null;
    imageRequestRef.current = null;
    setIsGenerating(false);
    setIsCheckingImage(false);
  };

  const handleNewChat = () => {
    handleStop();
    attachmentGenerationRef.current += 1;
    const chat = createChat();
    setChatState((previous) => ({
      chats: [chat, ...previous.chats.filter((item) => item.messages.length > 0)],
      activeChatId: chat.id,
    }));
    setAttachment(null);
    setPhotoContext(null);
    setIsPreparingImage(false);
    setInput("");
    setImageError("");
    setIsSidebarOpen(false);
  };

  const handleSelectChat = (chatId) => {
    if (chatId === activeChat.id) {
      setIsSidebarOpen(false);
      return;
    }
    handleStop();
    attachmentGenerationRef.current += 1;
    setChatState((previous) => ({ ...previous, activeChatId: chatId }));
    const chat = chatState.chats.find((item) => item.id === chatId);
    const cachedImage = imageCacheRef.current.get(chatId);
    const image = cachedImage || makeImageFromThumbnail(chat?.thumbnail);
    setPhotoContext(chat?.analysis && image
      ? { image, analysis: chat.analysis }
      : null);
    setAttachment(null);
    setIsPreparingImage(false);
    setInput("");
    setImageError("");
    setIsSidebarOpen(false);
  };

  const handleDeleteChat = (chatId) => {
    const chat = chatState.chats.find((item) => item.id === chatId);
    if (!chat) return;

    const remainingChats = chatState.chats.filter(
      (item) => item.id !== chatId && item.messages.length > 0,
    );
    imageCacheRef.current.delete(chatId);
    retryActionsRef.current.clear();

    if (chatId === chatState.activeChatId) {
      handleStop();
      attachmentGenerationRef.current += 1;
      const newChat = createChat();
      setChatState({
        chats: [newChat, ...remainingChats],
        activeChatId: newChat.id,
      });
      setAttachment(null);
      setPhotoContext(null);
      setIsPreparingImage(false);
      setInput("");
      setImageError("");
      return;
    }

    setChatState((previous) => ({
      ...previous,
      chats: previous.chats.filter((item) => item.id !== chatId),
    }));
  };

  const handleClearChats = () => {
    if (
      !window.confirm(
        "Clear all saved chats? This permanently deletes every conversation.",
      )
    ) {
      return;
    }

    handleStop();
    attachmentGenerationRef.current += 1;
    imageCacheRef.current.clear();
    retryActionsRef.current.clear();
    const newChat = createChat();
    setChatState({ chats: [newChat], activeChatId: newChat.id });
    setAttachment(null);
    setPhotoContext(null);
    setIsPreparingImage(false);
    setInput("");
    setImageError("");
  };

  const runRequest = async ({ chatId, request, offlineFallback }) => {
    if (activeRequestRef.current) return;
    const controller = new AbortController();
    activeRequestRef.current = controller;
    const pendingId = createId();
    flushSync(() => {
      appendMessage(chatId, {
        id: pendingId,
        sender: "assistant",
        loading: true,
      });
      setIsGenerating(true);
    });

    try {
      const text = await request(controller.signal);
      if (controller.signal.aborted) {
        replaceMessage(chatId, pendingId, null);
        return;
      }
      replaceMessage(chatId, pendingId, {
        sender: "assistant",
        text,
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        const localCropPlan = offlineFallback?.();
        if (localCropPlan) {
          replaceMessage(chatId, pendingId, {
            sender: "assistant",
            text: localCropPlan.copyText,
            localCropPlan,
          });
        } else {
          const retryId = createId();
          replaceMessage(chatId, pendingId, {
            sender: "assistant",
            text: error.message || "AGROBOT could not reply. Please retry.",
            error: true,
            retryId,
          });
          retryActionsRef.current.set(retryId, () =>
            runRequest({ chatId, request, offlineFallback }),
          );
        }
      } else {
        replaceMessage(chatId, pendingId, null);
      }
    } finally {
      if (activeRequestRef.current === controller) {
        activeRequestRef.current = null;
        setIsGenerating(false);
      }
    }
  };

  const handleRetry = (retryId) => {
    const retry = retryActionsRef.current.get(retryId);
    if (!retry) return;
    retryActionsRef.current.delete(retryId);
    retry();
  };

  const handleGuidedFormChange = (field, value) => {
    setGuidedForm((previous) => ({
      ...previous,
      [field]: value,
      ...(field === "cropName" ? { topicId: "" } : {}),
    }));
  };

  const handleSendMessage = async (suggestedText) => {
    const text =
      mode === "form"
        ? cropGuidance.buildGuidedQuestion({
            ...guidedForm,
            additionalQuestion: suggestedText ?? input,
          })
        : (suggestedText ?? input).trim();
    const image = attachment;
    const offlineFallback =
      mode === "form"
        ? (photoWasNotAnalyzed = false) =>
            cropGuidance.buildLocalCropAnswer({
              ...guidedForm,
              additionalQuestion: suggestedText ?? input,
              photoWasNotAnalyzed,
            })
        : undefined;
    if (
      (!text && !image) ||
      (mode === "form" && !isGuidedFormValid) ||
      sendLockRef.current ||
      activeRequestRef.current ||
      imageRequestRef.current ||
      isGenerating ||
      isCheckingImage ||
      isPreparingImage ||
      !activeChat
    ) {
      return;
    }

    const greeting = !image && !photoContext?.analysis
      ? getGreetingResponse(text)
      : null;
    if (greeting) {
      sendLockRef.current = true;
      setInput("");
      appendMessage(activeChat.id, { sender: "user", text });
      appendMessage(activeChat.id, {
        sender: "assistant",
        text: greeting,
      });
      sendLockRef.current = false;
      return;
    }

    sendLockRef.current = true;
    const chatId = activeChat.id;
    const history = getRecentTextMessages(messages);
    const imageMessageId = createId();
    flushSync(() => {
      setInput("");
      setAttachment(null);
      setImageError("");
      appendMessage(chatId, {
        id: imageMessageId,
        sender: "user",
        ...(text ? { text } : {}),
        ...(image ? { image: image.thumbnail || image.previewUrl } : {}),
      });
      if (image) {
        setPhotoContext({ image, analysis: null });
        imageCacheRef.current.set(chatId, image);
        updateChat(chatId, (chat) => ({
          ...chat,
          analysis: null,
          thumbnail: image.thumbnail,
          messages: chat.messages.map((message) =>
            message.image ? { ...message, suggestedQuestions: [] } : message,
          ),
        }));
      }
    });

    try {
      if (image) {
        await runImageAnalysis({
          image,
          chatId,
          imageMessageId,
          question: text,
          history,
          selectionId: imageSelectionRef.current,
          offlineFallback,
        });
        return;
      }

      if (photoContext?.analysis && photoContext.image) {
        await runRequest({
          chatId,
          request: (signal) =>
            sendImageQuestion(
              photoContext.image,
              photoContext.analysis,
              text,
              history,
              signal,
            ),
          offlineFallback,
        });
        return;
      }

      await runRequest({
        chatId,
        request: (signal) => sendChatMessage(text, history, signal),
        offlineFallback,
      });
    } finally {
      sendLockRef.current = false;
    }
  };

  const runImageAnalysis = async ({
    image,
    chatId,
    imageMessageId,
    question,
    history = [],
    selectionId,
    offlineFallback,
  }) => {
    if (
      imageRequestRef.current ||
      selectionId !== imageSelectionRef.current
    ) {
      return null;
    }
    const controller = new AbortController();
    imageRequestRef.current = controller;
    const pendingId = createId();
    flushSync(() => {
      setIsCheckingImage(true);
      appendMessage(chatId, {
        id: pendingId,
        sender: "assistant",
        loading: true,
      });
    });

    try {
      const { analysis, questions } = await analyzeAgricultureImage(
        image,
        controller.signal,
      );
      if (
        controller.signal.aborted ||
        selectionId !== imageSelectionRef.current
      ) {
        replaceMessage(chatId, pendingId, null);
        return null;
      }

      if (analysis.is_agriculture_related === "No") {
        imageCacheRef.current.delete(chatId);
        if (chatState.activeChatId === chatId) {
          setPhotoContext(null);
        }
        updateChat(chatId, (chat) => ({ ...chat, analysis: null, thumbnail: null }));
        replaceMessage(chatId, imageMessageId, {
          sender: "user",
          ...(question ? { text: question } : {}),
          image: image.thumbnail,
          suggestedQuestions: [],
        });
        replaceMessage(chatId, pendingId, {
          sender: "assistant",
          text: describeAnalysis(analysis),
        });
        return analysis;
      }

      imageCacheRef.current.set(chatId, image);
      setPhotoContext({ image, analysis });
      updateChat(chatId, (chat) => ({
        ...chat,
        analysis,
        thumbnail: image.thumbnail,
      }));

      const unsure =
        Number(analysis.confidence) < 0.5 ||
        analysis.overall_condition === "Unknown";
      replaceMessage(chatId, imageMessageId, {
        sender: "user",
        ...(question ? { text: question } : {}),
        image: image.thumbnail || image.previewUrl,
        suggestedQuestions: unsure ? [] : questions,
      });
      replaceMessage(chatId, pendingId, {
        sender: "assistant",
        diagnosis: analysis,
      });
      if (question) {
        await runRequest({
          chatId,
          request: (signal) =>
            sendImageQuestion(image, analysis, question, history, signal),
          offlineFallback,
        });
      }
      return analysis;
    } catch (error) {
      if (
        !controller.signal.aborted &&
        selectionId === imageSelectionRef.current
      ) {
        const localCropPlan = offlineFallback?.(true);
        if (localCropPlan) {
          replaceMessage(chatId, pendingId, {
            sender: "assistant",
            text: localCropPlan.copyText,
            localCropPlan,
          });
        } else {
          const retryId = createId();
          replaceMessage(chatId, pendingId, {
            sender: "assistant",
            text: error.message || "Couldn't analyze, try again.",
            error: true,
            retryId,
          });
          retryActionsRef.current.set(retryId, () =>
            runImageAnalysis({
              image,
              chatId,
              imageMessageId,
              question,
              history,
              selectionId,
              offlineFallback,
            }),
          );
        }
      } else {
        replaceMessage(chatId, pendingId, null);
      }
      return null;
    } finally {
      if (imageRequestRef.current === controller) {
        imageRequestRef.current = null;
        setIsCheckingImage(false);
      }
    }
  };

  const handleFiles = async (files) => {
    const selectedFiles = Array.from(files || []);
    if (!selectedFiles.length) return;
    const file = selectedFiles[0];
    if (!activeChat) return;

    const selectionId = ++attachmentGenerationRef.current;
    setIsPreparingImage(false);
    try {
      validateImageFile(file);
    } catch (error) {
      setImageError(error.message);
      return;
    }

    setAttachment(null);
    setIsPreparingImage(true);
    setImageError("");
    try {
      const image = await prepareImage(file);
      if (selectionId === attachmentGenerationRef.current) setAttachment(image);
    } catch (error) {
      if (selectionId === attachmentGenerationRef.current) {
        setImageError(
          error.message || "Could not use that image. Choose a different photo.",
        );
      }
    } finally {
      if (selectionId === attachmentGenerationRef.current) {
        setIsPreparingImage(false);
      }
    }
  };

  const handleRemoveAttachment = () => {
    attachmentGenerationRef.current += 1;
    setIsPreparingImage(false);
    setAttachment(null);
    setImageError("");
  };

  const handleEndPhotoChat = () => {
    if (!activeChat) return;
    setPhotoContext(null);
    imageCacheRef.current.delete(activeChat.id);
    updateChat(activeChat.id, (chat) => ({
      ...chat,
      messages: chat.messages.map((message) =>
        message.image ? { ...message, suggestedQuestions: [] } : message,
      ),
      analysis: null,
      thumbnail: null,
    }));
  };

  const savedChats = chatState.chats.filter((chat) => chat.messages.length > 0);
  const isEmpty = messages.length === 0;
  const isRequestBusy = isGenerating || isCheckingImage;
  const isBusy = isRequestBusy || isPreparingImage;
  const hasGuidedSelection = Boolean(guidedForm.cropName && guidedForm.topicId);
  const isGuidedAreaValid = cropGuidance.isValidArea(
    guidedForm.area,
    guidedForm.unitName,
  );
  const isGuidedFormValid = hasGuidedSelection && isGuidedAreaValid;
  const composerProps = {
    value: input,
    onChange: setInput,
    onSubmit: () => handleSendMessage(),
    onFiles: handleFiles,
    attachment,
    onRemoveAttachment: handleRemoveAttachment,
    attachmentQuestions: starterImageQuestions,
    onChooseAttachmentQuestion: (question) => handleSendMessage(question),
    isBusy,
    isRequestBusy,
    preparingImage: isPreparingImage,
    imageError,
    placeholder: attachment || photoContext?.analysis
      ? "Ask anything about this farm photo..."
      : mode === "form"
        ? "Add a specific question (optional)…"
        : "Ask about your crop…",
    onStop: handleStop,
    mode,
    guidedForm,
    onGuidedFormChange: handleGuidedFormChange,
    isGuidedFormValid,
    cropGroups: cropGuidance.cropGroups,
    cropUnits: cropGuidance.units,
    getCropTopics: cropGuidance.getCropTopics,
  };

  return (
    <div
      className="flex h-dvh w-full overflow-hidden bg-page text-ink"
      onDragOver={(event) => {
        if (Array.from(event.dataTransfer.types).includes("Files")) {
          event.preventDefault();
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        handleFiles(event.dataTransfer.files);
      }}
    >
      <Sidebar
        chats={savedChats}
        activeChatId={activeChat.id}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        onClearChats={handleClearChats}
        mode={mode}
        onModeChange={(nextMode) => {
          setMode(nextMode);
          setIsSidebarOpen(false);
        }}
      />
      <main className="relative isolate flex min-w-0 flex-1 flex-col overflow-hidden">
        <img
          src={headerLeaves}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-14 z-0 h-24 object-cover object-top opacity-[0.25] md:top-0 md:h-60"
        />
        <img
          src={bottomRightOverlay}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 z-0 h-auto max-h-[55%] w-[min(25rem,85%)] object-contain object-right-bottom opacity-[0.2] sm:w-[min(16rem,75%)]"
        />
        <header className="relative z-10 flex h-14 shrink-0 items-center gap-3 border-b border-primary/10 px-4 md:hidden">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-primary hover:bg-user"
            aria-label="Open chat history"
          >
            <i className="fa-solid fa-bars" aria-hidden="true"></i>
          </button>
          <span className="font-display text-xl font-bold text-primary">AGROBOT</span>
          <button
            type="button"
            onClick={handleNewChat}
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg text-primary hover:bg-user"
            aria-label="Start a new chat"
          >
            <i className="fa-solid fa-plus" aria-hidden="true"></i>
          </button>
        </header>

        {isEmpty ? (
          <section className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto pt-5">
            <div className="flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 py-6 text-center">
              <div>
                <h1 className="font-display text-3xl font-bold leading-tight text-primary sm:text-4xl">
                  Hello! 👋 Welcome to AGROBOT
                </h1>
                <p className="mx-auto mt-3 max-w-xl text-lg leading-relaxed text-ink/80 sm:text-xl">
                  Get practical farm advice and an overall analysis of agriculture photos.
                </p>
              </div>
              <SuggestedQuestions
                emptyState
                onChoose={(question) => handleSendMessage(question)}
              />
            </div>
            <div className="w-full">
              <div className="mx-auto w-full max-w-3xl">
                <Composer {...composerProps} />
              </div>
              <div
                aria-hidden="true"
                className="mt-3 h-6 w-full max-w-none bg-sidebar opacity-90"
                style={{
                  maskImage: `url(${grassLine})`,
                  maskSize: "cover",
                  maskPosition: "top",
                  maskRepeat: "no-repeat",
                  WebkitMaskImage: `url(${grassLine})`,
                  WebkitMaskSize: "cover",
                  WebkitMaskPosition: "top",
                  WebkitMaskRepeat: "no-repeat",
                }}
              />
            </div>
          </section>
        ) : (
          <>
            <MessageList
              key={activeChat.id}
              messages={messages}
              onRetry={handleRetry}
              onChoose={(question) => handleSendMessage(question)}
              disabled={isBusy}
              hasPhotoContext={Boolean(photoContext?.analysis)}
              onEndPhotoChat={handleEndPhotoChat}
            />
            {activeChat.analysis && !photoContext?.image && (
              <p
                className="mx-auto w-full max-w-3xl px-5 pb-2 text-sm text-ink/70"
                role="status"
              >
                Attach the photo again to ask follow-up questions about this analysis.
              </p>
            )}
            <div className="relative z-10 shrink-0 border-t border-primary/10 bg-page/95 pt-3">
              <Composer {...composerProps} />
            </div>
          </>
        )}
        {storageError && (
          <p className="relative z-10 px-3 pb-2 text-center text-xs text-[#8a2c20]" role="status">
            Chat history could not be saved in this browser.
          </p>
        )}
      </main>
    </div>
  );
};

export default Chatbot;
