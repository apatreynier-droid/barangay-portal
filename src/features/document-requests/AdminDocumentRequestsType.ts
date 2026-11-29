export type AdminDocumentRequest = {
  id: number;
  request_number: string;
  resident_name: string;
  document: string;
  purpose: string;
  status: string;
  submitted_at: string;
  fee: number;
};

/** The images attached to a request. */
export type AdminRequestAttachmentKind = "purok_clearance" | "valid_id";

/** Metadata of a resident's image (bytes come from the attachment endpoint). */
export type AdminRequestAttachment = {
  id: number;
  original_filename: string;
  content_type: string;
  file_size: number;
  uploaded_at: string;
};

/** The requesting resident's profile, used to check a request before approval. */
export type AdminRequestResident = {
  resident_code: string;
  full_name: string;
  account_status: string;
  date_of_birth: string | null;
  place_of_birth: string | null;
  sex: string | null;
  civil_status: string | null;
  nationality: string | null;
  voter_status: string | null;
  occupation: string | null;
  address: string | null;
  purok: string | null;
  years_of_residency: number | null;
  contact_number: string | null;
};

export type AdminDocumentRequestDetail = {
  id: number;
  request_number: string;
  resident_name: string;
  email: string;
  document: string;
  purpose: string;
  status: string;
  admin_remarks: string | null;
  submitted_at: string;
  last_updated: string;
  pickup_date: string | null;
  /** Time of day for pickup ("09:30:00"); null when not set. */
  pickup_time: string | null;
  fee: number;
  processed_by: string | null;
  /** The Purok Clearance. Null for requests submitted without an image. */
  attachment?: AdminRequestAttachment | null;
  /** Null for requests submitted before a valid ID was required. */
  valid_id_attachment?: AdminRequestAttachment | null;
  resident?: AdminRequestResident | null;
};

export type AdminDocumentRequestActionPayload = {
  status?: string;
  admin_remarks?: string;
  pickup_date?: string;
  /** "HH:MM"; needs a pickup date (sent together or already saved). */
  pickup_time?: string;
};
