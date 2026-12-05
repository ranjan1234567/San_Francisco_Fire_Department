import Script from "next/script";
import "./globals.css";
export const metadata = {
  title: "SFFD Command Center",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
  <html lang="en">
    <body>
      {/* HACKATHON DUCT TAPE: Force Tailwind to load instantly via CDN */}
      <Script src="https://cdn.tailwindcss.com" strategy="beforeInteractive" />
      {children}
    </body>
  </html>
);
}