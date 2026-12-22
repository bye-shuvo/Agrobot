import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import sidebarBelow from "../../assets/sidebar-below.png";

const Sidebar = ({
  chats,
  activeChatId,
  isOpen,
  onClose,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onClearChats,
}) => {
  const [chatToDelete, setChatToDelete] = useState(null);
  const cancelDeleteRef = useRef(null);
  const confirmDeleteRef = useRef(null);
  const deleteButtonRef = useRef(null);
  const newChatButtonRef = useRef(null);

  useEffect(() => {
    if (!chatToDelete) return undefined;

    const fallbackTarget = newChatButtonRef.current;
    cancelDeleteRef.current?.focus();
    return () => {
      const returnTarget = deleteButtonRef.current?.isConnected
        ? deleteButtonRef.current
        : fallbackTarget;
      returnTarget?.focus();
    };
  }, [chatToDelete]);

  const handleDeleteDialogKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setChatToDelete(null);
      return;
    }

    if (event.key === "Tab") {
      const firstButton = cancelDeleteRef.current;
      const lastButton = confirmDeleteRef.current;
      if (event.shiftKey && document.activeElement === firstButton) {
        event.preventDefault();
        lastButton?.focus();
      } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault();
        firstButton?.focus();
      }
    }
  };

  const handleConfirmDelete = () => {
    onDeleteChat(chatToDelete.id);
    setChatToDelete(null);
  };

  return (
  <>
    {isOpen && (
      <button
        type="button"
        className="fixed inset-0 z-30 bg-black/35 md:hidden"
        aria-label="Close chat history"
        onClick={onClose}
      />
    )}
    <aside
      className={`fixed inset-y-0 left-0 z-40 isolate overflow-hidden bg-sidebar w-[min(82vw,18rem)] px-3 py-4 text-white transition-transform duration-200 md:static md:z-auto md:w-64 md:translate-x-0 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
      aria-label="Chat history"
    >
      <img
        src={sidebarBelow}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-1 h-50 w-full object-cover object-bottom opacity-[0.28]"
      />
      <div className="relative z-10 flex h-full flex-col">
        <div className="flex items-center justify-between px-2 pb-5">
          <div className="flex items-center gap-2">
            <i className="fa-solid fa-seedling text-sun" aria-hidden="true"></i>
            <span className="font-display text-2xl font-bold tracking-tight">
              AGROBOT
            </span>
          </div>
          <button
            type="button"
            className="rounded-lg px-3 py-2 text-white/85 hover:bg-white/10 focus-visible:outline-sun md:hidden"
            onClick={onClose}
            aria-label="Close chat history"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>

        <button
          type="button"
          ref={newChatButtonRef}
          onClick={onNewChat}
          className="flex min-h-11 items-center gap-3 rounded-xl border border-white/25 px-3 text-left font-semibold hover:bg-white/10 focus-visible:outline-sun"
        >
          <i className="fa-solid fa-plus text-sun" aria-hidden="true"></i>
          New chat
        </button>

        <h2 className="px-3 pb-2 pt-7 text-sm font-semibold text-white/65">
          Chat history
        </h2>
        {chats.length ? (
          <nav
            className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto"
            aria-label="Saved chats"
          >
            {chats.map((chat) => (
              <div key={chat.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectChat(chat.id)}
                  aria-current={chat.id === activeChatId ? "page" : undefined}
                  className={`flex min-w-0 flex-1 items-center rounded-lg px-3 py-2.5 text-left text-[0.98rem] focus-visible:outline-sun ${
                    chat.id === activeChatId
                      ? "bg-white/15 text-white"
                      : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  <i
                    className="fa-solid fa-message mr-2 shrink-0 text-sm text-white/65"
                    aria-hidden="true"
                  ></i>
                  <span className="truncate">{chat.title || "New chat"}</span>
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    deleteButtonRef.current = event.currentTarget;
                    setChatToDelete(chat);
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 hover:text-white focus-visible:outline-sun"
                  aria-label={`Delete chat: ${chat.title || "New chat"}`}
                  title="Delete chat"
                >
                  <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
                </button>
              </div>
            ))}
          </nav>
        ) : (
          <p
            className="min-h-0 flex-1 px-3 text-sm leading-relaxed text-white/65"
            role="status"
          >
            No previous conversations yet. Your chats will appear here.
          </p>
        )}
        <button
          type="button"
          onClick={onClearChats}
          disabled={!chats.length}
          className="mt-3 flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-sun disabled:cursor-not-allowed disabled:opacity-40"
        >
          <i className="fa-solid fa-trash-can text-sun" aria-hidden="true"></i>
          Clear all chats
        </button>
        <p className="px-3 pt-4 text-sm text-white/65">
          Practical help for healthier harvests.
        </p>
      </div>
    </aside>
    {chatToDelete &&
      createPortal(
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-black/45 px-4 py-6"
          onKeyDown={handleDeleteDialogKeyDown}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-chat-title"
            aria-describedby="delete-chat-description"
            className="w-full max-w-sm rounded-2xl border border-primary/15 bg-page p-6 text-ink shadow-[0_16px_48px_rgba(20,40,25,0.24)]"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#f7e8e5] text-[#8a2c20]">
              <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
            </div>
            <h2 id="delete-chat-title" className="font-display text-xl font-bold text-primary">
              Delete this chat?
            </h2>
            <p id="delete-chat-description" className="mt-2 break-words text-sm leading-relaxed text-ink/75">
              “{chatToDelete.title || "New chat"}” will be permanently removed.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                ref={cancelDeleteRef}
                type="button"
                onClick={() => setChatToDelete(null)}
                className="min-h-10 rounded-lg border border-primary/20 px-4 font-semibold text-primary hover:bg-user focus-visible:outline-2 focus-visible:outline-primary"
              >
                Cancel
              </button>
              <button
                ref={confirmDeleteRef}
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-10 rounded-lg bg-[#8a2c20] px-4 font-semibold text-white hover:bg-[#702318] focus-visible:outline-2 focus-visible:outline-[#8a2c20]"
              >
                Delete chat
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
  </>
  );
};

export default Sidebar;
