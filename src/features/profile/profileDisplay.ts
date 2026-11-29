import type { UserProfile } from "@/shared/api";

export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** Why a chosen file cannot be used, or "" when it can. Same as the backend. */
export const photoError = (file: File): string => {
  if (!ACCEPTED_PHOTO_TYPES.includes(file.type)) {
    return "Please choose a JPG, PNG or WebP image.";
  }
  return file.size > MAX_PHOTO_BYTES ? "The photo must be 5 MB or smaller." : "";
};

/** "1990-01-15" -> "January 15, 1990" (the calendar date never shifts). */
export const formatProfileDate = (value: string | null): string => {
  const date = value ? new Date(`${value.slice(0, 10)}T00:00:00Z`) : null;
  if (!date || Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

type ProfileItem = { label: string; value: string | null; wide?: boolean };

export const buildProfileSections = (
  profile: UserProfile,
): { title: string; items: ProfileItem[] }[] => [
  {
    title: "Personal information",
    items: [
      { label: "First name", value: profile.first_name },
      { label: "Middle name", value: profile.middle_name },
      { label: "Last name", value: profile.last_name },
      { label: "Suffix", value: profile.suffix },
      {
        label: "Date of birth",
        value: formatProfileDate(profile.date_of_birth),
      },
      { label: "Place of birth", value: profile.place_of_birth },
      { label: "Sex", value: profile.sex },
      { label: "Civil status", value: profile.civil_status },
      { label: "Nationality", value: profile.nationality },
      { label: "Religion", value: profile.religion },
      { label: "Voter status", value: profile.voter_status },
    ],
  },
  {
    title: "Address and contact",
    items: [
      { label: "Address", value: profile.address, wide: true },
      { label: "House / unit no.", value: profile.house_no },
      { label: "Street", value: profile.street },
      { label: "Purok", value: profile.purok },
      {
        label: "Years of residency",
        value: profile.years_of_residency?.toString() ?? null,
      },
      { label: "Contact number", value: profile.contact_number },
      { label: "Email address", value: profile.email },
      { label: "Occupation", value: profile.occupation },
      { label: "Employer", value: profile.employer },
    ],
  },
  {
    title: "Emergency contact",
    items: [
      { label: "Name", value: profile.emergency_contact_name },
      { label: "Relationship", value: profile.emergency_contact_relationship },
      { label: "Contact number", value: profile.emergency_contact_number },
      { label: "Address", value: profile.emergency_contact_address },
    ],
  },
];
