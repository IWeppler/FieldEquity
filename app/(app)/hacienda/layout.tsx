import { AreaHeader } from "@/components/nav/area-header";

export default function HaciendaLayout({ children }: LayoutProps<"/hacienda">) {
  return (
    <>
      <AreaHeader href="/hacienda" />
      {children}
    </>
  );
}
