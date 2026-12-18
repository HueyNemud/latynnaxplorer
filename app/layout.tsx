import "@radix-ui/themes/styles.css";
import { Theme } from "@radix-ui/themes";
import type { Metadata } from "next";
import { Alegreya, Alegreya_Sans } from "next/font/google";
import type { ReactNode } from "react";
// après Radix : nos règles passent devant les siennes à spécificité égale
import "./globals.css";

// Superfamille Alegreya : la serif pour le texte imprimé, la sans-serif pour l'interface ; vraies
// petites capitales (sujets) et chiffres elzéviriens. Hébergées avec le site par next/font,
// exposées en variables CSS (reprises dans globals.css).
const serif = Alegreya({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-serif",
});
const sans = Alegreya_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--font-sans",
});

export const metadata: Metadata = { title: "latynnaxplorer" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <Theme accentColor="iris" grayColor="mauve" hasBackground={false}>
          <main>{children}</main>
        </Theme>
      </body>
    </html>
  );
}
