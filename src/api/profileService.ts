import { apiClient } from "../lib/api-client";
import type { SupportedLanguage } from "../i18n/languages";

export interface UserProfile {
  language?: string;
}

export async function fetchProfile(): Promise<UserProfile> {
  return apiClient.get<UserProfile>("/profile");
}

export async function updateProfileLanguage(
  language: SupportedLanguage,
): Promise<UserProfile> {
  return apiClient.patch<UserProfile>("/profile", { language });
}
