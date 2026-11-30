import LegalPage from "./LegalPage";

type CookiePolicyPageProps = {
  onBack: () => void;
};

/** Update this whenever the text or the table below changes. */
const LAST_UPDATED = "November 30, 2026";

/**
 * Everything the portal saves in the browser. Add a row here when code starts
 * using a new localStorage or sessionStorage key.
 */
const STORED_ITEMS = [
  {
    key: "barangay_portal_access_token",
    purpose: "Keeps you signed in.",
    duration:
      "Until you sign out or the session ends. A sign-in expires after 7 days.",
  },
  {
    key: "barangay_portal_user",
    purpose:
      "Your account ID, name, email address, role and purok, used to show the correct pages.",
    duration: "Removed together with the sign-in above.",
  },
  {
    key: "barangay.rememberedEmail",
    purpose:
      "Fills in your email address on the sign-in page. Saved only if you tick “Remember me”.",
    duration:
      "Stays after you sign out. Removed when you next sign in with “Remember me” unticked.",
  },
  {
    key: "lagabe-theme",
    purpose: "Remembers whether you use the light or dark appearance.",
    duration: "Until you clear your browser data.",
  },
  {
    key: "resident-sidebar-main-open",
    purpose: "Remembers whether the main menu section is open or closed.",
    duration: "Until you clear your browser data.",
  },
  {
    key: "lagabe-requests-tab",
    purpose: "Remembers which request filter you last selected.",
    duration: "Until you close the browser tab.",
  },
];

const CookiePolicyPage = ({ onBack }: CookiePolicyPageProps) => (
  <LegalPage
    title="Cookies and Cache Policy"
    lastUpdated={LAST_UPDATED}
    onBack={onBack}
  >
    <p>
      This policy explains what the portal saves on your phone or computer,
      why it is saved, and how you can remove it.
    </p>

    <section>
      <h2>1. Cookies</h2>
      <p>
        A cookie is a small file that a website asks your browser to keep.
        The portal does not set its own cookies. It does not use advertising,
        analytics or tracking cookies.
      </p>
      <p>
        Instead, the portal uses your browser&apos;s <em>local storage</em>{" "}
        and <em>session storage</em>. These work like cookies, but the saved
        values stay in your browser and are not attached automatically to
        every request.
      </p>
    </section>

    <section>
      <h2>2. What is saved in your browser</h2>
      <div className="policy-table-wrapper">
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">What it is for</th>
              <th scope="col">How long it is kept</th>
            </tr>
          </thead>
          <tbody>
            {STORED_ITEMS.map((item) => (
              <tr key={item.key}>
                <td data-label="Name">
                  <code>{item.key}</code>
                </td>
                <td data-label="What it is for">{item.purpose}</td>
                <td data-label="How long it is kept">{item.duration}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Your password is never saved by the portal. If you tick “Remember
        me”, your browser may offer to save it in its own password manager,
        which you control in your browser settings.
      </p>
    </section>

    <section>
      <h2>3. Cache</h2>
      <p>
        A cache is a temporary copy of files that lets pages load faster.
      </p>
      <ul>
        <li>
          <strong>Portal files.</strong> Your browser may keep copies of the
          pages, styles, scripts and images that make up the portal.
        </li>
        <li>
          <strong>Photos.</strong> Profile photos and pothole report photos
          may be held in the browser&apos;s memory while the portal is open,
          so they are not downloaded again and again. This memory is cleared
          when you close or reload the page.
        </li>
        <li>
          <strong>Uploaded images.</strong> The server tells browsers and
          shared caches not to store the profile photos, request attachments
          and pothole report photos it sends. Files you choose to download
          stay on your device until you delete them.
        </li>
      </ul>
      <p>The portal does not use a service worker or save pages offline.</p>
    </section>

    <section>
      <h2>4. Services from other organizations</h2>
      <p>
        Some parts of the portal are loaded directly from other
        organizations. They receive technical details such as your IP address
        and browser type, may cache their files in your browser, and follow
        their own privacy policies.
      </p>
      <ul>
        <li>
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noreferrer"
          >
            Google Fonts
          </a>{" "}
          provides the lettering used on the pages.
        </li>
        <li>
          <a
            href="https://osmfoundation.org/wiki/Privacy_Policy"
            target="_blank"
            rel="noreferrer"
          >
            OpenStreetMap
          </a>{" "}
          provides the map images on pothole report pages.
        </li>
      </ul>
    </section>

    <section>
      <h2>5. Your choices</h2>
      <p>
        Everything listed in section 2 is used only to run the portal and
        remember your own settings. You can remove it at any time:
      </p>
      <ul>
        <li>Sign out to remove your sign-in details.</li>
        <li>
          Open your browser settings and clear browsing data, choosing
          “Cookies and other site data” and “Cached images and files”.
        </li>
        <li>
          On a shared or public computer, sign out, leave “Remember me”
          unticked and do not save your password in the browser.
        </li>
      </ul>
      <p>
        If you block site storage, you may not be able to stay signed in.
      </p>
    </section>

    <section>
      <h2>6. Changes and questions</h2>
      <p>
        We will update the date above when this policy changes. Personal
        information is protected under the Data Privacy Act of 2012 (R.A.
        10173). For questions, visit the Barangay Lagab office.
      </p>
    </section>
  </LegalPage>
);

export default CookiePolicyPage;
