/** The signed-in user's own profile and profile photo. */

import { ApiError, authedFetch, parseErrorMessage, readJson } from "./client";

export type UserProfile = {
  resident_code: string;
  email: string;
  account_status: string;
  member_since: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  suffix: string | null;
  date_of_birth: string | null;
  place_of_birth: string | null;
  sex: string | null;
  civil_status: string | null;
  nationality: string | null;
  religion: string | null;
  voter_status: string | null;
  house_no: string | null;
  street: string | null;
  purok: string | null;
  years_of_residency: number | null;
  occupation: string | null;
  employer: string | null;
  contact_number: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_relationship: string | null;
  emergency_contact_number: string | null;
  emergency_contact_address: string | null;
};

const fail = async (response: Response, fallback: string): Promise<never> => {
  const body: unknown = await response.json().catch(() => null);
  throw new ApiError(response.status, parseErrorMessage(body, fallback));
};

export const fetchProfile = async (): Promise<UserProfile> =>
  readJson<UserProfile>(
    await authedFetch("/api/profile"),
    "Could not load your profile.",
  );

/** The photo's bytes, or null when none has been added. */
export const fetchProfilePhoto = async (): Promise<Blob | null> => {
  const response = await authedFetch("/api/profile/photo");

  if (response.status === 404) return null;
  if (!response.ok) return fail(response, "Could not load your photo.");

  return response.blob();
};

export const uploadProfilePhoto = async (photo: File): Promise<void> => {
  const formData = new FormData();
  formData.append("photo", photo, photo.name);

  // No Content-Type header: the browser sets the multipart boundary itself.
  const response = await authedFetch("/api/profile/photo", {
    method: "PUT",
    body: formData,
  });

  if (!response.ok) await fail(response, "Could not save your photo.");
};

export const removeProfilePhoto = async (): Promise<void> => {
  const response = await authedFetch("/api/profile/photo", {
    method: "DELETE",
  });

  if (!response.ok) await fail(response, "Could not remove your photo.");
};
