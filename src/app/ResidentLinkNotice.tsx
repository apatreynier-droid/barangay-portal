import type { AuthUser } from "@/shared/api";
import "./ResidentLinkNotice.css";

type ResidentLinkNoticeProps = {
  user: AuthUser;
  onSwitchAccount: () => void;
  onStay: () => void;
};

/**
 * Shown when a resident's link (the "View My Requests" button in an email) is
 * opened in a browser signed in to the Admin Portal. It explains why the
 * requests are not shown, instead of silently jumping to the Admin Dashboard.
 */
const ResidentLinkNotice = ({
  user,
  onSwitchAccount,
  onStay,
}: ResidentLinkNoticeProps) => (
  <main className="resident-link-page">
    <section className="resident-link-card">
      <h1>This page is for residents</h1>
      <p>
        You are signed in as{" "}
        <strong>
          {user.first_name} {user.last_name}
        </strong>{" "}
        ({user.email}), an Admin Portal account.
      </p>
      <p>
        To view the request in your email, sign in with the resident account that
        received it. This signs the admin account out of this browser.
      </p>
      <button
        type="button"
        className="resident-link-primary"
        onClick={onSwitchAccount}
      >
        Sign out and sign in as resident
      </button>
      <button type="button" onClick={onStay}>
        Go to Admin Dashboard
      </button>
    </section>
  </main>
);

export default ResidentLinkNotice;
