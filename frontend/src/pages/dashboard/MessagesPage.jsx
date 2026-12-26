import React, { useEffect, useState } from "react";
import { Send, MessageSquare } from "lucide-react";
import { messageService } from "../../services/otherServices";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { PageLoader, EmptyState } from "../../components/ui/UIPrimitives";
import { formatDateTime, getErrorMessage } from "../../utils/format";

export function MessagesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadConversations = async () => {
    try {
      const res = await messageService.getConversations();
      const list = res.conversations || [];
      setConversations(list);
      if (!active && list.length > 0) setActive(list[0]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!active) return;
    messageService
      .getThread(active.item._id, active.otherUser._id)
      .then((res) => setMessages(res.messages || []))
      .catch(() => {});
  }, [active]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !active) return;
    setSending(true);
    try {
      const res = await messageService.sendMessage({
        itemId: active.item._id,
        recipientId: active.otherUser._id,
        body: draft.trim(),
      });
      setMessages((prev) => [...prev, res.message]);
      setDraft("");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (loading) return <PageLoader label="Loading conversations..." />;

  if (conversations.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Messages</h1>
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Contact an item owner or respond to a finder from any item listing page."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Private Messages</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[500px]">
        <div className="glass-card p-3 space-y-1.5 overflow-y-auto max-h-[540px]">
          {conversations.map((conv) => (
            <button
              key={conv.key}
              onClick={() => setActive(conv)}
              className={`w-full text-left rounded-xl p-3 transition border ${
                active?.key === conv.key
                  ? "bg-emerald-500/15 border-emerald-500/40"
                  : "border-transparent hover:bg-slate-100 dark:hover:bg-navy-800"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {conv.otherUser?.name}
                </p>
                {conv.unreadCount > 0 && (
                  <span className="h-5 min-w-[20px] rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold text-white flex items-center justify-center">
                    {conv.unreadCount}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 truncate">
                {conv.item?.itemCode} • {conv.item?.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1">
                {conv.lastMessage?.body}
              </p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 glass-card flex flex-col max-h-[540px]">
          {active && (
            <>
              <div className="p-4 border-b border-slate-200 dark:border-slate-800">
                <p className="font-bold text-sm text-slate-900 dark:text-white">
                  {active.otherUser?.name}
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  {active.item?.title} ({active.item?.itemCode})
                </p>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg) => {
                  const mine = msg.sender?._id === user?._id || msg.sender === user?._id;
                  return (
                    <div key={msg._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                          mine
                            ? "bg-gradient-to-r from-emerald-500 to-green-600 text-white"
                            : "bg-slate-100 dark:bg-navy-800 text-slate-800 dark:text-slate-100"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                        <p className={`text-[10px] mt-1 ${mine ? "text-emerald-100" : "text-slate-400"}`}>
                          {formatDateTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSend} className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="input-field"
                />
                <button type="submit" disabled={sending || !draft.trim()} className="btn-primary shrink-0">
                  <Send className="h-4 w-4" /> Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
