import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@core/lib/auth";
import {
  updateProfile,
  changePassword,
  uploadAvatar,
  type UpdateProfileRequest,
  type ChangePasswordRequest,
} from "../services/profile";

export function useUpdateProfile() {
  const setUser = useAuth((state) => state.setUser);
  return useMutation({
    mutationFn: (data: UpdateProfileRequest) => updateProfile(data),
    onSuccess: (user) => {
      setUser(user);
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (data: ChangePasswordRequest) => changePassword(data),
  });
}

export function useAvatarUpload() {
  return useMutation({
    mutationFn: async ({ file }: { file: File; contentType: string }) => {
      const result = await uploadAvatar(file);
      return { s3_key: result.s3_key, public_url: result.public_url };
    },
  });
}
