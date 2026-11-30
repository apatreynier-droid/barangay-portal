import {
  COOKIE_POLICY_PATH,
  PRIVACY_POLICY_PATH,
  TERMS_PATH,
} from "@/shared/lib/routePaths";

/** The public legal pages, in the order their links are listed. */
export const LEGAL_LINKS = [
  { path: TERMS_PATH, label: "Terms and Conditions" },
  { path: PRIVACY_POLICY_PATH, label: "Privacy Policy" },
  { path: COOKIE_POLICY_PATH, label: "Cookies and Cache Policy" },
];
