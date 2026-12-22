import { axiosInstance } from "@core/lib/axios";
import type { User } from "@core/lib/auth";

export interface UpdateProfileRequest {
  display_name?: string;
  avatar_s3_key?: string;
  email_notifications?: boolean;
  bio?: string | null;
  website?: string | null;
  social_twitter?: string | null;
  social_instagram?: string | null;
  social_github?: string | null;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

export async function updateProfile(data: UpdateProfileRequest): Promise<User> {
  const res = await axiosInstance.patch<User>("/users/me", data);
  return res.data;
}

export async function changePassword(data: ChangePasswordRequest): Promise<void> {
  await axiosInstance.patch("/users/me/password", data);
}
