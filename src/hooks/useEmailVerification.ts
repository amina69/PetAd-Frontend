import { useSyncExternalStore } from "react";
import {
  getStoredVerificationEmail,
  readIsEmailVerified,
  subscribeEmailVerification,
} from "../lib/emailVerification";

export function useEmailVerification() {
  const isEmailVerified = useSyncExternalStore(
    subscribeEmailVerification,
    readIsEmailVerified,
    () => true,
  );
  const email = useSyncExternalStore(
    subscribeEmailVerification,
    getStoredVerificationEmail,
    () => "",
  );

  return {
    isEmailVerified,
    isVerified: isEmailVerified,
    isUnverified: !isEmailVerified,
    requiresVerification: !isEmailVerified,
    email,
  };
}
