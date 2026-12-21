const Sidebar = ({
  chats,
  activeChatId,
  isOpen,
  onClose,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onClearChats,
}) => (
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
      className={`fixed inset-y-0 left-0 z-40 flex w-[min(82vw,18rem)] flex-col bg-sidebar px-3 py-4 text-white transition-transform duration-200 md:static md:z-auto md:w-64 md:translate-x-0 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
      aria-label="Chat history"
    >
      <div className="flex items-center justify-between px-2 pb-5">
        <div className="flex items-center gap-2">
          <i className="fa-solid fa-seedling text-sun" aria-hidden="true"></i>
          <span className="font-display text-2xl font-bold tracking-tight">AGROBOT</span>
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
        onClick={onNewChat}
        className="flex min-h-11 items-center gap-3 rounded-xl border border-white/25 px-3 text-left font-semibold hover:bg-white/10 focus-visible:outline-sun"
      >
        <i className="fa-solid fa-plus text-sun" aria-hidden="true"></i>
        New chat
      </button>

      <h2 className="px-3 pb-2 pt-7 text-sm font-semibold text-white/65">Chat history</h2>
      {chats.length ? (
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto" aria-label="Saved chats">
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
                <i className="fa-solid fa-message mr-2 shrink-0 text-sm text-white/65" aria-hidden="true"></i>
                <span className="truncate">{chat.title || "New chat"}</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteChat(chat.id)}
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
        <p className="min-h-0 flex-1 px-3 text-sm leading-relaxed text-white/65" role="status">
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
    </aside>
  </>
);

export default Sidebar;
