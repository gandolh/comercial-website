import type React from "react";
import type { MessageResponse } from "../services/messaging";
import { format } from "date-fns";
import { serverDate } from "@core/lib/formatters";

interface Props {
  message: MessageResponse;
  isMe: boolean;
  sender: string;
}

export const MessageBubble: React.FC<Props> = ({ message, isMe, sender }) => {
  return (
    <div className={`mb-4 flex flex-col ${isMe ? "items-end" : "items-start"}`}>
      <div
        className={`max-w-[70%] rounded-2xl p-3 text-sm ${
          isMe
            ? "rounded-br-none bg-secondary-container text-on-secondary-container"
            : "rounded-bl-none bg-surface-container text-on-surface"
        }`}
      >
        <p className="break-words whitespace-pre-wrap">
          <span className="sr-only">{sender}: </span>
          {message.body}
        </p>
      </div>
      <span className="mt-1 text-label text-on-surface-variant">{format(serverDate(message.created_at), "HH:mm")}</span>
    </div>
  );
};
