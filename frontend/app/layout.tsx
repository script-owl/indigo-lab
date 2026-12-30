import "./style.css";
export const metadata = { title: "Indigo Lab · Laboratoire ERC-20" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
