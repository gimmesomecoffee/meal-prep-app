import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";
import { Suspense } from "react";
import AppNavbar from "@/components/AppNavbar";

export const metadata = {
  title: "Meal Planner",
  description: "Planer posiłków: przepisy, plan tygodnia i lista zakupów",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pl">
      <body>
        <Suspense fallback={null}>
          <AppNavbar />
        </Suspense>
        <main className="container py-4">{children}</main>
      </body>
    </html>
  );
}
