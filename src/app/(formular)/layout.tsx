import { WebAnalytics } from "@/components/web-analytics";

/** Schmale Spalte für das Formular und die Textseiten. */
export default function FormLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-width py-8">
      {children}
      <WebAnalytics />
    </div>
  );
}
