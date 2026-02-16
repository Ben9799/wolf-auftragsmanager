import "./globals.css";
import { AuthProvider } from "@/lib/auth";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu">
  <body>
  <AuthProvider>
    <div className="container">
      <div className="shell">
        <div className="topbar">
          <div className="brand">
            <div className="brand-badge" />
            <div>
              Wolf Auftragsmanager
              <small>wolf-lasermark.de style</small>
            </div>
          </div>
          <div className="row">
            <span className="pill">beta</span>
          </div>
        </div>

        <div className="main">{children}</div>
      </div>
    </div>
  </AuthProvider>
</body>

    </html>
  );
}
