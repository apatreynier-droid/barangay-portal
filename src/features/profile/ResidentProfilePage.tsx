import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Trash2 } from "lucide-react";
import Sidebar from "@/shared/layout/resident/Sidebar";
import Topbar from "@/shared/layout/resident/Topbar";
import { RESIDENT_ROLE_LABEL } from "@/shared/layout/resident/ResidentDisplay";
import {
  ApiError,
  fetchProfile,
  removeProfilePhoto,
  uploadProfilePhoto,
  type AuthUser,
  type UserProfile,
} from "@/shared/api";
import useProfilePhoto, {
  reloadProfilePhoto,
} from "@/shared/hooks/useProfilePhoto";
import useResponsiveSidebar from "@/shared/hooks/useResponsiveSidebar";
import {
  NOTIFICATIONS_PATH,
  POTHOLE_DETECTION_PATH,
} from "@/shared/lib/routePaths";
import {
  ACCEPTED_PHOTO_TYPES,
  buildProfileSections,
  formatProfileDate,
  photoError,
} from "./profileDisplay";
import "@/shared/styles/resident/Dashboard.css";
// The page shell (sidebar offset and phone layout) is shared with this page.
import "@/features/document-requests/request-document/RequestDocumentPage.css";
import "./ResidentProfilePage.css";
import PhotoViewer from "./PhotoViewer";

type ResidentProfilePageProps = {
  user: AuthUser;
  unreadCount: number;
  onBackToDashboard: () => void;
  onMyRequests: () => void;
  onSessionExpired: () => void;
  onLogout: () => void;
};

function ResidentProfilePage({
  user,
  unreadCount,
  onBackToDashboard,
  onMyRequests,
  onSessionExpired,
  onLogout,
}: ResidentProfilePageProps) {
  const navigate = useNavigate();
  const { isDrawerOpen, closeDrawer, toggleDrawer } = useResponsiveSidebar();
  const photoUrl = useProfilePhoto();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [isSavingPhoto, setIsSavingPhoto] = useState(false);
  const [photoMessage, setPhotoMessage] = useState({ text: "", isError: false });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isViewingPhoto, setIsViewingPhoto] = useState(false);
  const closePhoto = useCallback(() => setIsViewingPhoto(false), []);

  useEffect(() => {
    let cancelled = false;
    setLoadError("");

    fetchProfile()
      .then((loaded) => {
        if (!cancelled) setProfile(loaded);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          onSessionExpired();
          return;
        }
        setLoadError(
          error instanceof ApiError
            ? error.message
            : "Could not load your profile.",
        );
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  /** Runs a photo change, then shows the saved result everywhere. */
  const changePhoto = async (change: () => Promise<void>, done: string) => {
    setIsSavingPhoto(true);
    setPhotoMessage({ text: "", isError: false });

    try {
      await change();
      await reloadProfilePhoto();
      setPhotoMessage({ text: done, isError: false });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }
      setPhotoMessage({
        text:
          error instanceof ApiError
            ? error.message
            : "Could not update your photo. Please try again.",
        isError: true,
      });
    } finally {
      setIsSavingPhoto(false);
    }
  };

  const handlePhotoSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Lets the same file be chosen again.
    event.target.value = "";
    if (!file) return;

    const problem = photoError(file);
    if (problem) {
      setPhotoMessage({ text: problem, isError: true });
      return;
    }

    void changePhoto(() => uploadProfilePhoto(file), "Profile photo updated.");
  };

  const fullName = profile
    ? [
        profile.first_name,
        profile.middle_name,
        profile.last_name,
        profile.suffix,
      ]
        .filter(Boolean)
        .join(" ")
    : `${user.first_name} ${user.last_name}`;
  const initials = `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`
    .toUpperCase();

  return (
    <div className="request-document-layout profile-layout">
      <Sidebar
        activePage="profile"
        onDashboard={onBackToDashboard}
        onMyRequests={onMyRequests}
        onNotifications={() => navigate(NOTIFICATIONS_PATH)}
        onPotholeDetection={() => navigate(POTHOLE_DETECTION_PATH)}
        onLogout={onLogout}
        firstName={user.first_name}
        lastName={user.last_name}
        role={RESIDENT_ROLE_LABEL}
        isOpen={isDrawerOpen}
        onNavigate={closeDrawer}
        unreadCount={unreadCount}
      />

      {isDrawerOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={closeDrawer}
        />
      )}

      <main className="request-document-page profile-page">
        <Topbar
          title="My Profile"
          description="Your account details and profile photo."
          unreadCount={unreadCount}
          onNotifications={() => navigate(NOTIFICATIONS_PATH)}
          onMenuToggle={toggleDrawer}
          onLogout={onLogout}
        />

        <div className="profile-content">
          <section className="profile-card profile-summary">
            {photoUrl ? (
              <button
                type="button"
                className="profile-photo is-clickable"
                onClick={() => setIsViewingPhoto(true)}
                aria-label="View your profile photo in full size"
                title="View photo"
              >
                <img src={photoUrl} alt="" />
              </button>
            ) : (
              <div className="profile-photo">
                <span aria-hidden="true">{initials}</span>
              </div>
            )}

            <div className="profile-summary-text">
              <h2>{fullName}</h2>
              <p>{profile?.email ?? user.email}</p>

              {profile && (
                <ul className="profile-tags">
                  <li>{profile.resident_code}</li>
                  <li className="is-status">{profile.account_status}</li>
                  <li>
                    Member since {formatProfileDate(profile.member_since)}
                  </li>
                </ul>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_PHOTO_TYPES.join(",")}
                onChange={handlePhotoSelected}
                hidden
              />

              <div className="profile-photo-actions">
                <button
                  type="button"
                  className="profile-button is-primary"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSavingPhoto}
                >
                  <Camera size={16} strokeWidth={2} aria-hidden="true" />
                  {isSavingPhoto
                    ? "Saving…"
                    : photoUrl
                      ? "Change photo"
                      : "Add photo"}
                </button>

                {photoUrl && (
                  <button
                    type="button"
                    className="profile-button"
                    onClick={() =>
                      void changePhoto(
                        removeProfilePhoto,
                        "Profile photo removed.",
                      )
                    }
                    disabled={isSavingPhoto}
                  >
                    <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                    Remove
                  </button>
                )}
              </div>

              <p
                className={`profile-photo-note${
                  photoMessage.isError ? " is-error" : ""
                }`}
                role={photoMessage.isError ? "alert" : "status"}
              >
                {photoMessage.text || "JPG, PNG or WebP, up to 5 MB."}
              </p>
            </div>
          </section>

          {loadError ? (
            <div className="dashboard-error-banner" role="alert">
              <span>{loadError}</span>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                Retry
              </button>
            </div>
          ) : !profile ? (
            <p className="profile-loading" aria-busy="true">
              Loading your information…
            </p>
          ) : (
            <>
              {buildProfileSections(profile).map((section) => (
                <section className="profile-card" key={section.title}>
                  <h3>{section.title}</h3>
                  <dl className="profile-details">
                    {section.items.map((item) => (
                      <div
                        key={item.label}
                        className={item.wide ? "is-wide" : undefined}
                      >
                        <dt>{item.label}</dt>
                        <dd>{item.value || "Not provided"}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}

              <p className="profile-help">
                To correct any of this information, please visit or contact the
                Barangay Hall.
              </p>
            </>
          )}
        </div>
      </main>

      {isViewingPhoto && photoUrl && (
        <PhotoViewer
          photoUrl={photoUrl}
          alt="Your profile photo"
          onClose={closePhoto}
        />
      )}
    </div>
  );
}

export default ResidentProfilePage;
