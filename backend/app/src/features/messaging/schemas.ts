import { z } from "zod";

const conversationListingSchema = z.object({
  id: z.string(),
  title: z.string(),
  price_ron: z.number().nullable(),
  category: z.string(),
  cover_url: z.string().nullable(),
  seller_verified: z.boolean(),
  posted_at: z.string(),
  active: z.boolean(),
  expires_at: z.string(),
  listing_hidden: z.boolean(),
});

const counterpartySchema = z.object({
  id: z.string(),
  display_name: z.string().nullable(),
  avatar_url: z.string().nullable(),
});

export const conversationSummarySchema = z.object({
  id: z.string(),
  listing: conversationListingSchema,
  counterparty: counterpartySchema,
  last_message: z
    .object({
      body: z.string(),
      sender_id: z.string(),
      created_at: z.string(),
    })
    .nullable(),
  unread_count: z.number(),
  last_message_at: z.string(),
});

export const messageSchema = z.object({
  id: z.string(),
  conversation_id: z.string(),
  sender_id: z.string(),
  body: z.string(),
  read_at: z.string().nullable(),
  created_at: z.string(),
});

export const unreadCountSchema = z.object({ count: z.number() });
