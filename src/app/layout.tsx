import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Stitchly — Couture sur-mesure, géolocalisée',
  description: 'Trouvez un atelier de couture près de vous, selon votre budget.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="font-body">{children}</body>
    </html>
  );
}
