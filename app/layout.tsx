import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "AI 業務總管", description: "客戶、保單、續保、理賠、行程與 AI 助理" };
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="zh-Hant"><body>{children}</body></html>;
}
