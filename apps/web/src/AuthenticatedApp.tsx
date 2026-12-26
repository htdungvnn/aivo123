import App from "./App";
import { AuthGate } from "./auth/AuthGate";
import ProfilePage from "./features/settings/ProfilePage";

export default function AuthenticatedApp() {
  return (
    <AuthGate
      accountContent={
        window.location.pathname.replace(/\/+$/, "") === "/app/settings"
          ? (identity) => (
              <ProfilePage key={identity.user.id} identity={identity} />
            )
          : undefined
      }
    >
      <App />
    </AuthGate>
  );
}
