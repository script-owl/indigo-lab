import "./style.css";
import "./inspector.css";
import { Shell } from "./language";
export const metadata = { title: "Indigo Lab · Laboratoire ERC-20" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
