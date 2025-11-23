export const metadata = {
  title: 'isstripe',
  description: 'isstripe Next.js app'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
