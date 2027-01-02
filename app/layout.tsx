import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "简聊",
  description: "简洁、克制的即时通讯",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/jianliao-icon.svg", type: "image/svg+xml" }, { url: "/favicon.ico" }], apple: [{ url: "/jianliao-icon.svg", type: "image/svg+xml" }] },
  themeColor: "#090a0c"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
