import { Link } from "react-router-dom";
import { PRIVACY_POLICY_PATH } from "@/shared/lib/routePaths";
import LegalPage, { ToConfirm } from "./LegalPage";

type TermsPageProps = {
  onBack: () => void;
};

/** Update this whenever the text below changes. */
const LAST_UPDATED = "November 30, 2026";

const TermsPage = ({ onBack }: TermsPageProps) => (
  <LegalPage
    title="Terms and Conditions"
    lastUpdated={LAST_UPDATED}
    isDraft
    onBack={onBack}
  >
    <p>
      These terms apply when you register for or use the Barangay Lagab Document
      Portal. By submitting a registration or using the portal, you agree to
      them. If you do not agree, please visit the Barangay Lagab office for
      assistance instead.
    </p>

    <section>
      <h2>1. What the portal does</h2>
      <p>
        Residents can register, request barangay documents, follow the status of
        their requests, receive notifications and report potholes. Barangay staff
        and administrators use it to review and act on these.
      </p>
    </section>

    <section>
      <h2>2. Who may register</h2>
      <ul>
        <li>You must be at least 18 years old.</li>
        <li>
          You must be a resident of Barangay Lagab.{" "}
          <ToConfirm>whether anyone else may register</ToConfirm>
        </li>
        <li>You may only register for yourself, using your own details.</li>
        <li>
          An administrator reviews each registration. You can sign in only after
          it is approved, and the barangay may reject it.
        </li>
      </ul>
    </section>

    <section>
      <h2>3. Your account</h2>
      <ul>
        <li>Give true, complete and up-to-date information.</li>
        <li>
          If you name an emergency contact, tell that person that you are giving
          us their details.
        </li>
        <li>Keep your password secret and do not share your account.</li>
        <li>Sign out after using a shared or public device.</li>
        <li>
          Tell the barangay office right away if you think someone else has used
          your account.
        </li>
      </ul>
    </section>

    <section>
      <h2>4. Document requests</h2>
      <ul>
        <li>
          State the real purpose of the request and attach clear, genuine copies
          of your Purok Clearance and valid ID.
        </li>
        <li>
          Submitting a request does not guarantee approval. The barangay may ask
          for more information or reject a request.
        </li>
        <li>You can delete a request only while it is still pending.</li>
        <li>
          When a document is ready, claim it according to the pickup details
          shown in the portal.{" "}
          <ToConfirm>who may claim it and what to bring</ToConfirm>
        </li>
        <li>
          Document fees may apply.{" "}
          <ToConfirm>amounts, payment method, exemptions and refunds</ToConfirm>
        </li>
        <li>
          <ToConfirm>processing time and how long a document is held</ToConfirm>
        </li>
      </ul>
    </section>

    <section>
      <h2>5. Pothole reports</h2>
      <ul>
        <li>
          The portal is not an emergency service. In an emergency, contact the
          proper authorities directly.{" "}
          <ToConfirm>emergency contact numbers</ToConfirm>
        </li>
        <li>
          Take photos only when it is safe and lawful. Do not take them while
          driving.
        </li>
        <li>
          Photograph the road, and avoid showing faces, vehicle plates or private
          property.
        </li>
        <li>Give the location as accurately as you can.</li>
        <li>
          A computer model checks photos for potholes. It can be wrong, and
          barangay personnel decide what happens to a report.
        </li>
        <li>
          Filing a report does not promise that the road will be repaired, or by
          a certain date.
        </li>
      </ul>
    </section>

    <section>
      <h2>6. What is not allowed</h2>
      <ul>
        <li>Using another person&apos;s identity, account or documents.</li>
        <li>Submitting false, altered, offensive or unlawful content.</li>
        <li>
          Trying to access data or pages you are not allowed to see, or to bypass
          security limits.
        </li>
        <li>
          Uploading harmful files, sending automated or repeated requests, or
          otherwise disrupting the portal.
        </li>
      </ul>
      <p>
        Submitting false information or falsified documents may be an offense
        under Philippine law.
      </p>
    </section>

    <section>
      <h2>7. Suspension of accounts</h2>
      <p>
        The barangay may limit, deactivate or suspend an account that breaks
        these terms, creates a security risk or is no longer eligible. You may
        ask the barangay office about the decision.
      </p>
    </section>

    <section>
      <h2>8. Availability and responsibility</h2>
      <p>
        We try to keep the portal working and its information correct, but it may
        sometimes be unavailable, delayed or contain errors. Emails and
        notifications may not arrive, so check the status of your request in the
        portal. You can always transact at the barangay office.
      </p>
      <p>
        To the extent the law allows, the barangay is not responsible for loss
        caused by outages, by events outside its reasonable control, or by your
        failure to keep your account secure. Nothing in these terms removes a
        right or responsibility that the law does not allow to be removed.{" "}
        <ToConfirm>legal review of this section</ToConfirm>
      </p>
    </section>

    <section>
      <h2>9. Privacy</h2>
      <p>
        Our <Link to={PRIVACY_POLICY_PATH}>Privacy Policy</Link> explains how
        your personal information is handled.
      </p>
    </section>

    <section>
      <h2>10. Changes and governing law</h2>
      <p>
        We may update these terms and will change the date above when we do.{" "}
        <ToConfirm>how users are told about important changes</ToConfirm> These
        terms are governed by the laws of the Republic of the Philippines.
      </p>
    </section>

    <section>
      <h2>11. Contact</h2>
      <p>
        Visit the Barangay Lagab office.{" "}
        <ToConfirm>office address, hours, phone number and email</ToConfirm>
      </p>
    </section>
  </LegalPage>
);

export default TermsPage;
