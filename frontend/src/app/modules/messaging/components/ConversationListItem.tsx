import type React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@core/lib/router";
import type { ConversationSummary } from "../services/messaging";
import { formatDistanceToNow } from "date-fns";
import { ro } from "date-fns/locale";
import { serverDate } from "@core/lib/formatters";

interface Props {
  conversation: ConversationSummary;
  isActive: boolean;
}

export const ConversationListItem: React.FC<Props> = ({ conversation, isActive }) => {
  const { t } = useTranslation();
  const name = conversation.counterparty.display_name || t("common:messaging.unknown_user");

  return (
    <Link
      to={`/mesaje/${conversation.id}`}
      aria-current={isActive ? "page" : undefined}
      className={`flex items-center border-b border-surface-container-low p-4 transition-colors ${
        isActive ? "bg-surface-container" : "hover:bg-surface-container-low"
      }`}
    >
      <div className="relative shrink-0" aria-hidden="true">
        <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-surface-container">
          {conversation.counterparty.avatar_url ? (
            <img src={conversation.counterparty.avatar_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-sm font-bold text-on-surface-variant">{name.charAt(0)}</span>
          )}
        </div>
        {conversation.unread_count > 0 && (
          <div className="absolute -top-1 -right-1 rounded-full bg-error px-1.5 py-0.5 text-label font-bold text-on-error">
            {conversation.unread_count}
          </div>
        )}
      </div>

      <div className="ml-4 min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="truncate text-sm font-semibold text-on-surface">{name}</h2>
          <span className="shrink-0 text-xs text-on-surface-variant">
            {formatDistanceToNow(serverDate(conversation.last_message_at), {
              addSuffix: true,
              locale: ro,
            })}
          </span>
        </div>
        {conversation.unread_count > 0 && (
          <span className="sr-only">{t("common:messaging.unread", { count: conversation.unread_count })}</span>
        )}
        <p className="mt-0.5 truncate text-xs text-on-surface-variant">{conversation.listing.title}</p>
        <p
          className={`mt-1 truncate text-sm ${conversation.unread_count > 0 ? "font-bold text-on-surface" : "text-on-surface-variant"}`}
        >
          {conversation.last_message?.body || t("common:messaging.no_messages")}
        </p>
      </div>
    </Link>
  );
};
