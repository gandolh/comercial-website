import type { ColumnType, Generated } from "kysely";

export interface UsersTable {
  id: Generated<string>;
  email: string;
  password_hash: string;
  display_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  phone_verified: ColumnType<number, number | undefined, number>;
  email_verified: ColumnType<number, number | undefined, number>;
  ward_subject: ColumnType<string | null, string | null | undefined, string | null>;
  email_notifications: ColumnType<number, number | undefined, number>;
  bio: string | null;
  website: string | null;
  social_twitter: string | null;
  social_instagram: string | null;
  social_github: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface ListingsTable {
  id: Generated<string>;
  user_id: string;
  title: string;
  description: string;
  price_ron: number | null;
  category: string;
  active: ColumnType<number, number | undefined, number>;
  view_count: ColumnType<number, number | undefined, number>;
  expires_at: string;
  created_at: Generated<string>;
  updated_at: Generated<string>;
  asset_type: ColumnType<string, string | undefined, string>;
  file_format: string | null;
  file_size_bytes: number | null;
  license_type: ColumnType<string, string | undefined, string>;
  download_count: ColumnType<number, number | undefined, number>;
  reminder_3day_sent_at: string | null;
  reminder_expiry_sent_at: string | null;
  is_bundle: ColumnType<number, number | undefined, number>;
  is_sample: ColumnType<number, number | undefined, number>;
}

export interface BundleItemsTable {
  bundle_listing_id: string;
  child_listing_id: string;
  position: number;
}

export interface ListingAssetsTable {
  id: Generated<string>;
  listing_id: string;
  s3_key: string;
  original_filename: string;
  file_size_bytes: number;
  content_type: string;
  checksum_sha256: string | null;
  position: number;
  created_at: Generated<string>;
}

export interface DownloadsTable {
  id: Generated<string>;
  listing_id: string;
  user_id: string;
  asset_id: string | null;
  downloaded_at: Generated<string>;
}

export interface ListingImagesTable {
  id: Generated<string>;
  listing_id: string;
  s3_key: string;
  position: number;
  width: number | null;
  height: number | null;
  bytes: number | null;
  created_at: Generated<string>;
}

export interface EmailVerificationTokensTable {
  token: string;
  user_id: string;
  expires_at: string;
  used_at: string | null;
  created_at: Generated<string>;
}

export interface PasswordResetTokensTable {
  token: string;
  user_id: string;
  expires_at: string;
  used_at: string | null;
  created_at: Generated<string>;
}

export interface PhoneVerificationCodesTable {
  id: Generated<string>;
  user_id: string;
  phone: string;
  code_hash: string;
  attempts: ColumnType<number, number | undefined, number>;
  expires_at: string;
  consumed_at: string | null;
  created_at: Generated<string>;
}

export interface FavoritesTable {
  user_id: string;
  listing_id: string;
  created_at: Generated<string>;
}

export interface ConversationsTable {
  id: Generated<string>;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  created_at: Generated<string>;
  last_message_at: ColumnType<string, string | undefined, string>;
}

export interface MessagesTable {
  id: Generated<string>;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: Generated<string>;
}

export interface MigrationsTable {
  name: string;
  applied_at: Generated<string>;
}

export interface UserInvoiceProfilesTable {
  user_id: string;
  company_name: string | null;
  cui: string | null;
  reg_com: string | null;
  address: string | null;
  iban: string | null;
  bank_name: string | null;
  email: string | null;
  phone: string | null;
  updated_at: Generated<string>;
}

export interface InvoicesTable {
  id: Generated<string>;
  user_id: string;
  series: ColumnType<string, string | undefined, string>;
  number: number;
  issue_date: string;
  due_date: string | null;
  seller_name: string;
  seller_cui: string | null;
  seller_reg_com: string | null;
  seller_address: string | null;
  seller_iban: string | null;
  seller_bank: string | null;
  seller_email: string | null;
  buyer_name: string;
  buyer_cui: string | null;
  buyer_address: string | null;
  line_items: string;
  currency: ColumnType<string, string | undefined, string>;
  subtotal: number;
  vat_amount: number;
  total: number;
  order_id: number | null;
  created_at: Generated<string>;
}

export interface OrdersTable {
  id: Generated<string>;
  buyer_user_id: string;
  listing_id: string;
  seller_user_id: string;
  amount_ron: number;
  currency: ColumnType<string, string | undefined, string>;
  status: ColumnType<string, string | undefined, string>;
  provider: ColumnType<string, string | undefined, string>;
  provider_ref: string | null;
  created_at: Generated<string>;
  paid_at: string | null;
  platform_fee_ron: ColumnType<number | null, number | null | undefined, number | null>;
  seller_net_ron: ColumnType<number | null, number | null | undefined, number | null>;
}

export interface PayoutsTable {
  id: Generated<string>;
  seller_user_id: string;
  amount_ron: number;
  request_id: string;
  simulated: ColumnType<number, number | undefined, number>;
  created_at: Generated<string>;
}

export interface ReviewsTable {
  id: Generated<string>;
  listing_id: string;
  buyer_user_id: string;
  rating: number;
  body: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface Database {
  users: UsersTable;
  listings: ListingsTable;
  listing_assets: ListingAssetsTable;
  downloads: DownloadsTable;
  listing_images: ListingImagesTable;
  email_verification_tokens: EmailVerificationTokensTable;
  password_reset_tokens: PasswordResetTokensTable;
  phone_verification_codes: PhoneVerificationCodesTable;
  favorites: FavoritesTable;
  conversations: ConversationsTable;
  messages: MessagesTable;
  user_invoice_profiles: UserInvoiceProfilesTable;
  invoices: InvoicesTable;
  orders: OrdersTable;
  reviews: ReviewsTable;
  bundle_items: BundleItemsTable;
  _migrations: MigrationsTable;
  payouts: PayoutsTable;
}
