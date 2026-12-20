import { DastakApp } from "@/components/DastakApp";

export function generateStaticParams() {
  return [
    { slug: [] },
    { slug: ["admin"] },
    { slug: ["admin", "dashboard"] },
  ];
}

export default function CatchAllPage() {
  return <DastakApp />;
}
