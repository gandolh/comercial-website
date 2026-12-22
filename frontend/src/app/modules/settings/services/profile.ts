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

export interface AvatarUploadResponse {
  public_url: string;
  s3_key: string;
}

export interface UploadAvatarOptions {
  onUploadProgress?: (progress: number) => void;
}

export async function updateProfile(data: UpdateProfileRequest): Promise<User> {
  const res = await axiosInstance.patch<User>("/users/me", data);
  return res.data;
}

export async function changePassword(data: ChangePasswordRequest): Promise<void> {
  await axiosInstance.patch("/users/me/password", data);
}

export async function uploadAvatar(file: File, options?: UploadAvatarOptions): Promise<AvatarUploadResponse> {
  const form = new FormData();
  form.append("file", file, file.name);

  const res = await axiosInstance.post<AvatarUploadResponse>("/users/me/avatar", form, {
    onUploadProgress: (event) => {
      if (!options?.onUploadProgress || !event.total) return;
      const progress = Math.round((event.loaded * 100) / event.total);
      options.onUploadProgress(progress);
    },
  });

  return res.data;
}
