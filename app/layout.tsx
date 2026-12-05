import type { Metadata } from "next";
import type { ReactNode } from "react";
import { brandName, siteDescription, siteOrigin } from "@/lib/seo";
import { storefrontIcon } from "@/lib/storefront-icon";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: brandName, template: "%s | " + brandName },
  icons: { icon: { url: storefrontIcon, type: "image/png", sizes: "32x32" } },
  description: siteDescription,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="stylesheet" href="/fonts/sim-one-type.css" />
        <link rel="stylesheet" href="/brand/logo.css" />
        <link rel="stylesheet" href="/brand/header-brand.css?v=balanced2" />
        <link rel="stylesheet" href="/brand/mobile-nav-clear.css?v=whatsapp2" />
        <link rel="stylesheet" href="/brand/social-brand.css" />
        <link rel="stylesheet" href="/brand/footer-white.css?v=contact-gold" />
        <link rel="stylesheet" href="/store/store-brand.css?v=shared-cards" />
        <link rel="stylesheet" href="/brand/type-scale.css?v=hero2" />
      </head>
      <body>{children}</body>
    </html>
  );
}
