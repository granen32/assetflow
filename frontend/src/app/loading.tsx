import { LoaderCircle } from "lucide-react";

export default function Loading() {
  return <main className="route-state" role="status"><LoaderCircle className="spin" size={24}/><p>워크스페이스를 준비하고 있습니다.</p></main>;
}
