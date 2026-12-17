import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "INDUS IWMS",
  description: "INDUS Warehouse Management System",
};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}


