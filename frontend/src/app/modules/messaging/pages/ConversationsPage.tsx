import { PAGE_TITLE } from "@core/components/brand";
import type React from "react";
import { ErrorCard } from "@core/components/ui/ErrorCard";
import { useTranslation } from "react-i18next";
import { Outlet, useRouterState } from "@tanstack/react-router";
import { useConversations } from "../hooks/useConversations";
import type { ConversationSummary } from "../services/messaging";
import { ConversationListItem } from "../components/ConversationListItem";
import { EmptyInbox } from "../components/EmptyInbox";

export const ConversationsPage: React.FC = () => {
  const { t } = useTranslation();
  const routerState = useRouterState();
  const { data: conversations, isLoading, isError, refetch } = useConversations();

  const pathname = routerState.location.pathname;
  const conversationId = pathname.startsWith("/mesaje/") ? pathname.replace("/mesaje/", "") : undefined;

  // The screen less what is always on it: the header (h-14, md:h-16), its frieze (h-3.5) and, on phones, the bottom bar.
  return (
    <div className="flex h-[calc(100svh-3.5rem-0.875rem-4rem-env(safe-area-inset-bottom))] flex-col pt-8 md:h-[calc(100svh-4rem-0.875rem)]">
      <div className="mx-auto flex min-h-0 w-full max-w-310 flex-1 gap-4 px-4 pb-6">
        <aside
          className={`flex w-full shrink-0 flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-ambient md:w-80 ${
            conversationId ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="border-b border-surface-container-low p-4">
            <h1 className={`${PAGE_TITLE} text-xl text-on-surface`}>{t("common:messaging.messages")}</h1>
          </div>
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="flex h-32 items-center justify-center" role="status">
                <div
                  className="h-8 w-8 rounded-full border-b-2 border-primary motion-safe:animate-spin"
                  aria-hidden="true"
                />
                <span className="sr-only">{t("common:messaging.loading")}</span>
              </div>
            ) : isError && !conversations ? (
              <ErrorCard message={t("common:messaging.load_error")} onRetry={() => void refetch()} />
            ) : conversations && conversations.length > 0 ? (
              conversations.map((conv: ConversationSummary) => (
                <ConversationListItem key={conv.id} conversation={conv} isActive={conversationId === conv.id} />
              ))
            ) : (
              <div className="p-8 text-center text-sm text-on-surface-variant">
                {t("common:messaging.no_conversations")}
              </div>
            )}
          </div>
        </aside>

        <main
          className={`flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-ambient ${
            !conversationId ? "hidden md:flex" : "flex"
          }`}
        >
          {conversationId ? <Outlet /> : <EmptyInbox />}
        </main>
      </div>
    </div>
  );
};
