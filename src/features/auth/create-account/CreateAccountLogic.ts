import type {
  CreateAccountFormData,
  CreateAccountErrors,
} from "./CreateAccountType";

import {
  ApiError,
  registerUser,
  type RegistrationResult,
} from "@/shared/api";
import { PHILIPPINE_TIMEZONE } from "@/shared/lib/manilaTime";

/** Youngest age that may register. Same rule as the backend (app/schemas.py). */
export const MINIMUM_AGE = 18;

export const UNDERAGE_MESSAGE = `You must be at least ${MINIMUM_AGE} years old to register`;

/**
 * The latest date of birth (`yyyy-mm-dd`) that is old enough today, using the
 * date in Philippine time.
 */
export const latestBirthDate = (now: Date = new Date()): string => {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: PHILIPPINE_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const year = Number(today.slice(0, 4)) - MINIMUM_AGE;
  const monthDay = today.slice(5);
  const isLeapYear = new Date(year, 1, 29).getDate() === 29;

  return `${year}-${monthDay === "02-29" && !isLeapYear ? "02-28" : monthDay}`;
};

/** What is wrong with a date of birth, or undefined when it is valid. */
export const dateOfBirthError = (value: string): string | undefined => {
  if (!value) {
    return "Date of birth is required";
  }
  // ISO dates compare correctly as text.
  return value > latestBirthDate() ? UNDERAGE_MESSAGE : undefined;
};

/**
 * Keeps only the digits of a typed or pasted mobile number. A pasted
 * "+63 917 123 4567" becomes the local form, "09171234567".
 */
export const toMobileNumberInput = (value: string): string => {
  const local = value.trim().replace(/^\+63\s*/, "0");
  return local.replace(/[^0-9]/g, "").slice(0, MOBILE_NUMBER_LENGTH);
};

/** Digits in a mobile number, e.g. 09171234567. Same rule as the backend. */
export const MOBILE_NUMBER_LENGTH = 11;

/** What is wrong with a mobile number, or undefined when it is valid. */
export const mobileNumberError = (value: string): string | undefined => {
  if (!value) {
    return "Contact number is required";
  }
  if (/[^0-9]/.test(value)) {
    return "Invalid number: use digits only (no letters or symbols)";
  }
  if (value.length !== MOBILE_NUMBER_LENGTH) {
    return `Contact number must be ${MOBILE_NUMBER_LENGTH} digits`;
  }
  return undefined;
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Registration password rule: at least 8 characters, one uppercase letter
 * (A–Z) and one number (0–9). Must match `PASSWORD_PATTERN` in the backend's
 * `RegisterInput` (backend/app/schemas.py).
 */
export const PASSWORD_PATTERN = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

export type PasswordRequirement = {
  id: "length" | "uppercase" | "number";
  /** Shown in the checklist under the password field. */
  label: string;
  /** Completes "Password must …" in the validation message. */
  phrase: string;
  test: (password: string) => boolean;
};

export const PASSWORD_REQUIREMENTS: PasswordRequirement[] = [
  {
    id: "length",
    label: "At least 8 characters",
    phrase: "be at least 8 characters",
    test: (password) => password.length >= 8,
  },
  {
    id: "uppercase",
    label: "One uppercase letter (A–Z)",
    phrase: "include an uppercase letter",
    test: (password) => /[A-Z]/.test(password),
  },
  {
    id: "number",
    label: "One number (0–9)",
    phrase: "include a number",
    test: (password) => /\d/.test(password),
  },
];

/** "Password must be at least 8 characters and include a number", etc. */
const passwordRequirementError = (password: string): string => {
  const missing = PASSWORD_REQUIREMENTS.filter(
    (requirement) => !requirement.test(password),
  ).map((requirement) => requirement.phrase);

  const joined =
    missing.length > 1
      ? `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}`
      : missing[0];

  return `Password must ${joined}`;
};

export const validateStep = (
  step: number,
  formData: CreateAccountFormData,
): CreateAccountErrors => {
  const errors: CreateAccountErrors = {};

  if (step === 1) {
    if (!formData.lastName.trim()) {
      errors.lastName = "Last name is required";
    }

    if (!formData.firstName.trim()) {
      errors.firstName = "First name is required";
    }

    const birthDateError = dateOfBirthError(formData.dateOfBirth);
    if (birthDateError) {
      errors.dateOfBirth = birthDateError;
    }

    if (!formData.placeOfBirth.trim()) {
      errors.placeOfBirth = "Place of birth is required";
    }

    if (!formData.sex) {
      errors.sex = "Please select a sex";
    }

    if (!formData.civilStatus) {
      errors.civilStatus = "Please select a civil status";
    }
  }

  if (step === 2) {
    if (!formData.houseNo.trim()) {
      errors.houseNo = "House / unit no. is required";
    }

    if (!formData.street.trim()) {
      errors.street = "Street is required";
    }

    if (!formData.purok) {
      errors.purok = "Please select a purok / zone";
    }

    if (!formData.yearsOfResidency.trim()) {
      errors.yearsOfResidency = "Years of residency is required";
    } else if (!/^\d{1,3}$/.test(formData.yearsOfResidency.trim())) {
      errors.yearsOfResidency = "Enter a valid number of years";
    }

    const contactError = mobileNumberError(formData.contactNumber);
    if (contactError) {
      errors.contactNumber = contactError;
    }

    if (!formData.email.trim()) {
      errors.email = "Email address is required";
    } else if (!EMAIL_PATTERN.test(formData.email.trim())) {
      errors.email = "Please enter a valid email";
    }
  }

  if (step === 3) {
    if (!formData.emergencyName.trim()) {
      errors.emergencyName = "Emergency contact name is required";
    }

    if (!formData.emergencyRelationship) {
      errors.emergencyRelationship = "Please select a relationship";
    }

    const emergencyError = mobileNumberError(formData.emergencyContactNumber);
    if (emergencyError) {
      errors.emergencyContactNumber = emergencyError;
    }

    if (!formData.password) {
      errors.password = "Password is required";
    } else if (!PASSWORD_PATTERN.test(formData.password)) {
      errors.password = passwordRequirementError(formData.password);
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    if (!formData.agreeToTerms) {
      errors.agreeToTerms = "You must agree before submitting your registration";
    }
  }

  return errors;
};

const composeAddress = (formData: CreateAccountFormData): string => {
  const segments = [
    `${formData.houseNo.trim()} ${formData.street.trim()}`.trim(),
    formData.purok,
    "Barangay San Jose, Caloocan City",
  ];

  return segments.filter(Boolean).join(", ").slice(0, 255);
};

const optional = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

const optionalYear = (value: string): number | null => {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = Number.parseInt(trimmed, 10);
  return Number.isNaN(parsed) ? null : parsed;
};

export const submitRegistration = async (
  formData: CreateAccountFormData,
): Promise<RegistrationResult> =>
  registerUser({
    first_name: formData.firstName.trim(),
    middle_name: optional(formData.middleName),
    last_name: formData.lastName.trim(),
    suffix: optional(formData.suffix),
    email: formData.email.trim(),
    password: formData.password,
    phone: formData.contactNumber.trim(),
    address: composeAddress(formData),
    date_of_birth: formData.dateOfBirth || null,
    place_of_birth: optional(formData.placeOfBirth),
    sex: optional(formData.sex),
    civil_status: optional(formData.civilStatus),
    nationality: optional(formData.nationality),
    religion: optional(formData.religion),
    voter_status: optional(formData.voterStatus),
    house_no: optional(formData.houseNo),
    street: optional(formData.street),
    purok: optional(formData.purok),
    years_of_residency: optionalYear(formData.yearsOfResidency),
    occupation: optional(formData.occupation),
    employer: optional(formData.employer),
    emergency_contact_name: optional(formData.emergencyName),
    emergency_contact_relationship: optional(
      formData.emergencyRelationship,
    ),
    emergency_contact_number: optional(formData.emergencyContactNumber),
    emergency_contact_address: optional(formData.emergencyAddress),
  });

export const getCreateAccountError = (error: unknown): string => {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
};

export const getCreateAccountErrorField = (error: unknown): string => {
  if (error instanceof ApiError) {
    return error.field;
  }

  return "";
};
