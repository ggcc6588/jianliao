import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "简聊",
  description: "简单、轻快的即时聊天",
  manifest: "/manifest.webmanifest",
  themeColor: "#07c160"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
