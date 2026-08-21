import { AreaHeader } from "@/components/nav/area-header";

export default function OperacionesLayout({
  children,
}: LayoutProps<"/operaciones">) {
  return (
    <>
      <AreaHeader href="/operaciones" />
      {children}
    </>
  );
}
