import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useParams, useNavigate, Link } from "@core/lib/router";
import { ErrorCard } from "@core/components/ui/ErrorCard";
import { useConversationMessages } from "../hooks/useConversationMessages";
import { useConversations } from "../hooks/useConversations";
import { MessageBubble } from "../components/MessageBubble";
import { MessageComposer } from "../components/MessageComposer";
import { messagingService } from "../services/messaging";
import type { ConversationSummary, MessageResponse } from "../services/messaging";
import { useAuth } from "@core/lib/auth";
import { isFree, formatPrice } from "@core/lib/formatters";

export const ConversationPage: React.FC = () => {
  const { t } = useTranslation();
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const listRef = useRef<HTMLDivElement>(null);

  const conversationsQuery = useConversations();
  const messagesQuery = useConversationMessages(conversationId);
  const { data: conversations } = conversationsQuery;
  const { data: messages } = messagesQuery;

  const currentConversation = conversations?.find((c: ConversationSummary) => c.id === conversationId);
  const [missingId, setMissingId] = useState<string>();
  const absent = conversations !== undefined && !currentConversation;
  if (absent && !conversationsQuery.isFetching && missingId !== conversationId) setMissingId(conversationId);

  // Only the list scrolls: scrollIntoView would move the whole page with it.
  const shownId = currentConversation?.id;
  useEffect(() => {
    const list = listRef.current;
    if (list && messages && shownId) list.scrollTop = list.scrollHeight;
  }, [messages, shownId]);

  const unread = currentConversation?.unread_count ?? 0;
  useEffect(() => {
    if (!conversationId) return;
    void messagingService
      .markAsRead(conversationId)
      .then(() => {
        if (unread === 0) return;
        void queryClient.invalidateQueries({ queryKey: ["conversations"] });
        void queryClient.invalidateQueries({ queryKey: ["unread-count"] });
        void queryClient.invalidateQueries({ queryKey: ["me", "stats"] });
      })
      // Silent: it runs again with the next message.
      .catch(() => {});
  }, [conversationId, messages?.length, unread, queryClient]);

  const handleSendMessage = async (body: string) => {
    if (!conversationId) return;
    await messagingService.postMessage(conversationId, body);
    await queryClient.invalidateQueries({ queryKey: ["conversation", conversationId, "messages"] });
    void queryClient.invalidateQueries({ queryKey: ["conversations"] });
  };

  const loadFailed =
    (conversationsQuery.isError && !conversations) || (messagesQuery.isError && !messages && currentConversation);
  if (loadFailed) {
    return (
      <ErrorCard
        message={t("common:messaging.conversation_error")}
        onRetry={() => {
          void conversationsQuery.refetch();
          void messagesQuery.refetch();
        }}
      />
    );
  }

  // Not in the list, and the list is not on its way: it doesn't exist or isn't this person's. Once known, that
  // holds through the list's later refetches.
  if (absent && missingId === conversationId) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="font-medium text-on-surface">{t("common:messaging.not_found")}</p>
        <Link to="/mesaje" className="font-bold text-primary hover:underline">
          {t("common:messaging.back_to_messages")}
        </Link>
      </div>
    );
  }

  if (!messages || !currentConversation) {
    return (
      <div className="flex flex-1 items-center justify-center" role="status">
        <div className="h-8 w-8 rounded-full border-b-2 border-primary motion-safe:animate-spin" aria-hidden="true" />
        <span className="sr-only">{t("common:messaging.loading")}</span>
      </div>
    );
  }

  const counterpartyName = currentConversation.counterparty.display_name || t("common:messaging.unknown_user");

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-surface-container-low bg-surface-container-lowest px-4 py-3">
        <button
          onClick={() => navigate("/mesaje")}
          aria-label={t("common:messaging.back_to_messages")}
          className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container md:hidden"
        >
          <span className="material-symbols-outlined text-xl" aria-hidden="true">
            arrow_back
          </span>
        </button>

        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-container"
          aria-hidden="true"
        >
          {currentConversation.counterparty.avatar_url ? (
            <img src={currentConversation.counterparty.avatar_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-sm font-bold text-on-surface-variant">
              {(currentConversation.counterparty.display_name || "U").charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="truncate font-headline text-sm font-bold text-on-surface">{counterpartyName}</h2>
          <div className="flex items-center gap-1 text-xs text-on-surface-variant">
            <span className="truncate">{currentConversation.listing.title}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0 font-semibold text-gold-ink tabular-nums">
              {isFree(currentConversation.listing.price_ron)
                ? t("common:listing.free")
                : formatPrice(currentConversation.listing.price_ron)}
            </span>
          </div>
        </div>

        {!currentConversation.listing.listing_hidden && (
          <Link
            to={`/anunturi/${currentConversation.listing.id}`}
            className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
            title={t("common:messaging.view_listing")}
            aria-label={t("common:messaging.view_listing")}
          >
            <span className="material-symbols-outlined text-xl" aria-hidden="true">
              info
            </span>
          </Link>
        )}
      </div>

      <div
        ref={listRef}
        role="log"
        aria-label={t("common:messaging.message_list", { name: counterpartyName })}
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface-container-low p-4 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-inset"
      >
        {messages.map((msg: MessageResponse) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isMe={msg.sender_id === user?.id}
            sender={msg.sender_id === user?.id ? t("common:messaging.you") : counterpartyName}
          />
        ))}
      </div>

      <MessageComposer onSend={handleSendMessage} placeholder={t("common:messaging.type_message")} />
    </div>
  );
};
