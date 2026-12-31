import "./globals.css";
import Providers from "./providers";
export const metadata = {
  title: "InstituteOS | Institute management",
  description:
    "Manage courses, people, enrollments, attendance and fees with InstituteOS.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
