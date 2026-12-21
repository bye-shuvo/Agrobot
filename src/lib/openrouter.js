const postChat = async (payload, signal) => {
  const controller = new AbortController();
  let timedOut = false;
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 45_000);

  let response;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(
      timedOut
        ? "The AI service timed out. Your photo is still here; please retry."
        : "Network problem. Your photo is still here; please retry.",
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`The server returned an invalid response (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(
      typeof data?.message === "string"
        ? data.message
        : `The server could not complete the request (HTTP ${response.status}).`,
    );
  }
  return data;
};

export const sendChatMessage = async (question, history = [], signal) => {
  const data = await postChat({ type: "chat", question, history }, signal);
  if (typeof data.reply !== "string" || !data.reply.trim()) {
    throw new Error("The AI returned an empty answer. Please retry.");
  }
  return data.reply.trim();
};

export const sendImageAnalysis = async (image, signal) => {
  const imageData = typeof image === "string" ? image : image?.dataUrl;
  const data = await postChat({ type: "analyze", image: imageData }, signal);
  if (!data.analysis || !Array.isArray(data.questions)) {
    throw new Error("The AI returned an invalid analysis. Please retry.");
  }
  return data;
};

export const sendImageQuestion = async (
  image,
  analysis,
  question,
  history = [],
  signal,
) => {
  const imageData = typeof image === "string" ? image : image?.dataUrl;
  const data = await postChat(
    { type: "followup", image: imageData, analysis, question, history },
    signal,
  );
  if (typeof data.reply !== "string" || !data.reply.trim()) {
    throw new Error("The AI returned an empty answer. Please retry.");
  }
  return data.reply.trim();
};
