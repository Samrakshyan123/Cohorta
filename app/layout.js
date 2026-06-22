import './globals.css';
import Providers from '@/components/Providers';

export const metadata = {
  title: 'Cohorta — Find your study people',
  description: 'Match with classmates, form study groups, and actually keep your sessions on track.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
