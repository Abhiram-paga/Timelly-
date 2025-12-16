import "./globals.css";

export const metadata = {
  title: "Timelly",
  description: "School management SaaS"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}



