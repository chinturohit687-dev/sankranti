import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./reference.css";

export const metadata: Metadata = {
  title: "Sankranti on the Godavari",
  description:
    "Scroll to walk one kilometre through a 3D village celebrating Sankranti, from the dawn bonfire to fireworks over the river.",
  applicationName: "Sankranti on the Godavari",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#060304",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
