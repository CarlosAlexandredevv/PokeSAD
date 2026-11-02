import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { RetroToastProvider } from "@/components/ui/retro-toast";
import { ThemeProvider } from "@/components/theme-provider";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { AccessibilityProvider } from "@/components/accessibility-provider";
import { AccessibilityToolbar } from "@/components/accessibility-toolbar";
import { ACCESSIBILITY_INIT_SCRIPT } from "@/lib/accessibility";
import { VLibrasWidget } from "@/components/vlibras-widget";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PokeSAD",
  description: "Sistema de apoio à decisão para montar o time Pokémon.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} dark h-dvh overflow-hidden antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: ACCESSIBILITY_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex h-full flex-col overflow-hidden">
        <AccessibilityProvider>
          <ThemeProvider>
            <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:bg-background focus:p-3 focus:text-foreground">Pular para o conteúdo principal</a>
            <AccessibilityToolbar />
            <RetroToastProvider>{children}</RetroToastProvider>
            <VLibrasWidget />
          </ThemeProvider>
        </AccessibilityProvider>
      </body>
    </html>
  );
}
