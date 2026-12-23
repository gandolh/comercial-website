import { axiosInstance } from "@core/lib/axios";

export interface Order {
  id: string;
  buyer_user_id: string;
  listing_id: string;
  seller_user_id: string;
  amount_ron: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "cancelled";
  provider: string;
  provider_ref: string | null;
  created_at: string;
  paid_at: string | null;
  listing_title: string | null;
  listing_hidden: boolean;
  listing_open: boolean;
  files_updated_at: string | null;
  children: { listing_id: string; title: string }[];
}

export interface CreateOrderResponse {
  order: Order;
  checkout_url: string | null;
  already_paid: boolean;
}

export const ordersService = {
  async createOrder(listingId: string, returnUrl?: string, cancelUrl?: string): Promise<CreateOrderResponse> {
    const res = await axiosInstance.post<CreateOrderResponse>("/orders", {
      listing_id: listingId,
      return_url: returnUrl,
      cancel_url: cancelUrl,
    });
    return res.data;
  },

  async listOrders(): Promise<Order[]> {
    const res = await axiosInstance.get<Order[]>("/orders");
    return res.data;
  },

  async getOrder(orderId: string): Promise<Order> {
    const res = await axiosInstance.get<Order>(`/orders/${orderId}`);
    return res.data;
  },

  async markPaid(orderId: string): Promise<{ message: string; order: Order }> {
    const res = await axiosInstance.post<{ message: string; order: Order }>(`/orders/${orderId}/mark-paid`);
    return res.data;
  },
};
