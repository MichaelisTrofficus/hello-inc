import type { ReactNode } from "react";

export const metadata = {
  title: "Hello, Inc. — 12 AI agents try to say hi",
  description: "An over-engineered AI company that takes 4 days to say hello. Built on Inngest durable workflows.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Pixelify+Sans:wght@400;700&family=JetBrains+Mono:wght@400;700&display=swap"
        />
      </head>
      <body style={{ margin: 0, background: "#12141c" }}>{children}</body>
    </html>
  );
}
