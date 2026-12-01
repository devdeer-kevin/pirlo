/** Schmale Spalte für das Formular und die Textseiten. */
export default function FormLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-xl px-4 py-8">{children}</div>;
}
