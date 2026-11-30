import { Link } from "react-router-dom";
import { COOKIE_POLICY_PATH } from "@/shared/lib/routePaths";
import LegalPage, { ToConfirm } from "./LegalPage";

type PrivacyPolicyPageProps = {
  onBack: () => void;
};

/** Update this whenever the text below, or the data the portal keeps, changes. */
const LAST_UPDATED = "November 30, 2026";

const PrivacyPolicyPage = ({ onBack }: PrivacyPolicyPageProps) => (
  <LegalPage
    title="Privacy Policy"
    lastUpdated={LAST_UPDATED}
    isDraft
    onBack={onBack}
  >
    <p>
      This policy explains what personal information the Barangay Lagab Document
      Portal collects, why, who can see it and what your rights are under the
      Data Privacy Act of 2012 (R.A. 10173). Barangay Lagab, Compostela, Davao
      de Oro, is responsible for this information.
    </p>

    <section>
      <h2>1. Information we collect</h2>
      <ul>
        <li>
          <strong>Registration and profile:</strong> your name, date and place of
          birth, sex, civil status, nationality, religion, voter status, address
          and purok, years of residency, occupation, employer, contact number and
          email address. Some of these fields are optional.
        </li>
        <li>
          <strong>Emergency contact:</strong> that person&apos;s name,
          relationship to you, contact number and address.
        </li>
        <li>
          <strong>Account:</strong> your password, stored only in a scrambled
          (hashed) form, and your profile photo if you add one.
        </li>
        <li>
          <strong>Document requests:</strong> the document and purpose, images of
          your Purok Clearance and valid ID, status history, remarks and pickup
          schedule.
        </li>
        <li>
          <strong>Pothole reports:</strong> the photo, road and location details,
          notes, and map coordinates from your device, a map pin or the photo.
          If you do not give a location, the portal may use the place and time
          recorded inside the photo for the report.
        </li>
        <li>
          <strong>Records of use:</strong> actions such as sign-ins and changes,
          with the name and role of the person, the date and time, and the IP
          address; notifications; and a record of emails sent to you.
        </li>
        <li>
          <strong>Browser storage:</strong> see the{" "}
          <Link to={COOKIE_POLICY_PATH}>Cookies and Cache Policy</Link>.
        </li>
      </ul>
      <p>
        Your location is read from your device only for a pothole report, and
        your browser asks for your permission first. Hidden details in uploaded
        images, such as the place and time they were taken and the camera used,
        are removed before the images are stored. Anything visible in the picture
        and the file name are kept.
      </p>
    </section>

    <section>
      <h2>2. Why we use it</h2>
      <ul>
        <li>To check your identity and residency and manage your account.</li>
        <li>To process, issue and track barangay documents.</li>
        <li>To receive, locate and prioritize road reports.</li>
        <li>
          To send you notifications and emails about your registration, requests
          and password.
        </li>
        <li>To keep resident records and prepare barangay reports.</li>
        <li>To protect the portal, investigate misuse and keep an audit trail.</li>
        <li>To meet legal duties.</li>
      </ul>
      <p>
        We process this information with your consent and as needed to carry out
        the barangay&apos;s official functions and legal duties.{" "}
        <ToConfirm>
          the legal basis for each purpose, including for sensitive information
          such as civil status, religion and ID images
        </ToConfirm>
      </p>
    </section>

    <section>
      <h2>3. Automated checks</h2>
      <p>
        A computer model examines pothole photos to detect potholes, and the
        portal helps order reports by priority. Barangay personnel make the
        decisions about reports. Registrations are reviewed by an administrator.
      </p>
    </section>

    <section>
      <h2>4. Who can see it</h2>
      <ul>
        <li>
          <strong>You</strong> can see your own profile, requests, notifications
          and reports.
        </li>
        <li>
          <strong>Barangay staff</strong> can see resident records, document
          requests with their attachments, and pothole reports.
        </li>
        <li>
          <strong>Administrators</strong> can also review registrations, edit
          resident records, manage staff accounts, and view activity logs and
          reports.
        </li>
        <li>
          Government agencies or courts, only when the law requires or allows it.
        </li>
      </ul>
      <p>We do not sell your personal information.</p>
    </section>

    <section>
      <h2>5. Service providers</h2>
      <p>
        Other organizations help run the portal and may process information for
        us, possibly on servers outside the Philippines.{" "}
        <ToConfirm>
          which of these are in use, any others, and the agreements with them
        </ToConfirm>
      </p>
      <ul>
        <li>Vercel (website hosting) and Render (application server).</li>
        <li>TiDB Cloud (database).</li>
        <li>Cloudinary (private storage of uploaded images).</li>
        <li>Brevo or another email service (sending emails).</li>
        <li>
          OpenStreetMap, which receives the coordinates of a pothole report to
          find the place name, and supplies map images to your browser.
        </li>
        <li>Google Fonts, which supplies lettering to your browser.</li>
      </ul>
    </section>

    <section>
      <h2>6. How long we keep it</h2>
      <p>
        Deleting a pending document request also deletes its attachments. You can
        remove your profile photo at any time. Other records, including rejected
        registrations and activity logs, are not deleted automatically.{" "}
        <ToConfirm>
          how long each type of record is kept and how it is disposed of
        </ToConfirm>
      </p>
    </section>

    <section>
      <h2>7. How we protect it</h2>
      <p>
        Passwords are hashed, access depends on a person&apos;s role, uploaded
        images are shown only to signed-in people who are allowed to see them,
        and repeated sign-in attempts are limited. No system is completely
        secure. If a data breach puts you at risk, we will notify you and the
        National Privacy Commission as the law requires.
      </p>
    </section>

    <section>
      <h2>8. Your rights</h2>
      <p>Subject to the limits set by law, you may ask to:</p>
      <ul>
        <li>be informed about how your information is used;</li>
        <li>see it and get a copy of it;</li>
        <li>correct information that is wrong or out of date;</li>
        <li>object to its use, or withdraw your consent;</li>
        <li>have it blocked or erased;</li>
        <li>receive it in a commonly used electronic format; and</li>
        <li>be compensated for damage caused by its misuse.</li>
      </ul>
      <p>
        There is no button in the portal to delete your account. Send your
        request to the barangay office. You may also file a complaint with the{" "}
        <a href="https://privacy.gov.ph" target="_blank" rel="noreferrer">
          National Privacy Commission
        </a>
        .
      </p>
    </section>

    <section>
      <h2>9. Changes and contact</h2>
      <p>
        We will change the date above when this policy changes. For questions or
        privacy requests, visit the Barangay Lagab office.{" "}
        <ToConfirm>
          name and contact details of the Data Protection Officer, and how soon
          requests are answered
        </ToConfirm>
      </p>
    </section>
  </LegalPage>
);

export default PrivacyPolicyPage;
