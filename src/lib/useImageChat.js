import { useCallback, useEffect, useRef, useState } from "react";
import { prepareImage } from "./prepareImage.js";

export const STARTER_QUESTIONS = [
  "What is shown in this farm photo?",
  "What should I pay attention to?",
];
export const NOT_AGRICULTURE =
  "⚠️ This photo does not appear to show an agricultural subject. Please upload a clear photo of a crop, animal, field, soil, produce, or farm equipment.";
export const NOT_RICE = NOT_AGRICULTURE;

async function postChat(body, signal) {
  // Own controller for the timeout (AbortSignal.any is missing on older phones).
  const timed = new AbortController();
  const stop = () => timed.abort();
  signal.addEventListener("abort", stop);
  const timer = setTimeout(stop, 45000);

  let res;
  try {
    res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: timed.signal,
    });
  } catch {
    throw new Error("Network problem. Your photo is still here, please retry.");
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    // A non-JSON reply usually means the API route is not running at all.
    throw new Error(data?.message || `The server could not be reached (HTTP ${res.status}).`);
  }
  return data;
}

export function describeAnalysis(a) {
  if (a.is_agriculture_related === "No") return NOT_AGRICULTURE;
  const percent = Math.round(a.confidence * 100);
  if (a.confidence < 0.5) {
    return `The result is uncertain (${percent}% confidence). Please take a clearer photo of the subject in good light.`;
  }
  return [
    a.subject_name && `${a.subject_type}: ${a.subject_name}`,
    a.overall_summary,
    ...a.observations.map((observation) => `Observed: ${observation}`),
    ...a.issues.map((issue) => `Possible issue: ${issue}`),
    a.is_rice_leaf === "Yes" && a.disease_detected === "Yes"
      ? `Probable disease: ${a.disease_name || "not identifiable from this photo"}`
      : "",
    `Confidence: ${percent}%`,
    a.is_rice_leaf === "Yes" && a.disease_detected === "Yes" &&
      `Severity: ${a.severity} (about ${Math.round(a.diseased_area_percentage)}% of the leaf)`,
    ...a.recommendations.map((r) => `• ${r}`),
  ].filter(Boolean).join("\n");
}

/**
 * One pending or analyzed photo at a time. Selecting a photo never calls the API.
 * addMessage({ sender, text, image? }) appends to the chat.
 */
export function useImageChat(addMessage) {
  const [attachment, setAttachment] = useState(null);
  const [photoContext, setPhotoContext] = useState(null);
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState("");
  const [failedQuestion, setFailedQuestion] = useState("");
  const request = useRef(null);
  const selection = useRef(0);
  const currentAttachment = useRef(null);
  const currentPhotoContext = useRef(null);
  const history = useRef([]);

  const updateAttachment = useCallback((next) => {
    currentAttachment.current = next;
    setAttachment(next);
  }, []);

  const updatePhotoContext = useCallback((next) => {
    currentPhotoContext.current = next;
    setPhotoContext(next);
  }, []);

  const reset = useCallback(() => {
    selection.current += 1;
    request.current?.abort();
    request.current = null;
    history.current = [];
    setBusy(false);
    setPreparing(false);
    setError("");
    setFailedQuestion("");
  }, []);

  const remove = useCallback(() => {
    selection.current += 1;
    setPreparing(false);
    setError("");
    updateAttachment(null);
  }, [updateAttachment]);

  const endPhotoChat = useCallback(() => {
    reset();
    remove();
    history.current = [];
    updatePhotoContext(null);
  }, [remove, reset, updatePhotoContext]);

  useEffect(() => () => request.current?.abort(), []);

  const selectFile = useCallback(async (event) => {
    const input = event.target;
    const file = input.files?.[0];
    input.value = ""; // lets the same file be chosen again
    if (!file) return; // dialog cancelled: keep what we have
    const id = ++selection.current;
    setPreparing(true);
    setError("");
    try {
      const image = await prepareImage(file);
      if (id === selection.current) updateAttachment(image);
    } catch (e) {
      if (id === selection.current) setError(e.message);
    } finally {
      if (id === selection.current) setPreparing(false);
    }
  }, [updateAttachment]);

  const ask = useCallback(async (rawQuestion) => {
    const question = rawQuestion.trim();
    const pendingAttachment = currentAttachment.current;
    const savedContext = currentPhotoContext.current;
    const start = pendingAttachment || savedContext?.image;
    if ((!question && !pendingAttachment) || !start || request.current) return false;
    if (savedContext?.analysis?.is_agriculture_related === "No") return false;

    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    const isRetry = question === failedQuestion && !pendingAttachment;
    setFailedQuestion("");
    if (pendingAttachment) {
      updateAttachment(null);
      updatePhotoContext({ image: pendingAttachment, analysis: null, questions: [] });
    }
    if (!isRetry) {
      addMessage({
        sender: "user",
        ...(question ? { text: question } : {}),
        ...(pendingAttachment ? { image: pendingAttachment.thumbnail } : {}),
      });
    }

    try {
      let analysis = pendingAttachment ? null : savedContext?.analysis;
      if (!analysis) {
        const result = await postChat({ type: "analyze", image: start.dataUrl }, controller.signal);
        if (controller.signal.aborted) return false;
        analysis = result.analysis;
        if (analysis.is_agriculture_related !== "Yes") {
          updatePhotoContext(null);
        } else {
          updatePhotoContext({ image: start, analysis, questions: result.questions });
        }
        addMessage({ sender: "bot", text: describeAnalysis(analysis) });
        history.current = [{ role: "assistant", content: describeAnalysis(analysis) }];
        if (!question || analysis.is_agriculture_related !== "Yes") return true;
      }
      const { reply } = await postChat(
        { type: "followup", image: start.dataUrl, analysis, question, history: history.current },
        controller.signal,
      );
      if (controller.signal.aborted) return false;
      history.current.push({ role: "user", content: question }, { role: "assistant", content: reply });
      addMessage({ sender: "bot", text: reply });
      return true;
    } catch (e) {
      if (!controller.signal.aborted) {
        setError(e.message);
        setFailedQuestion(question);
      }
      return false;
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }, [addMessage, failedQuestion, updateAttachment, updatePhotoContext]);

  const retry = useCallback(() => ask(failedQuestion), [ask, failedQuestion]);

  return {
    attachment,
    photoContext,
    busy,
    preparing,
    error,
    canRetry: Boolean(failedQuestion),
    selectFile,
    ask,
    retry,
    remove,
    endPhotoChat,
  };
}
