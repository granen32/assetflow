"use client";
import { LoaderCircle, RefreshCw } from "lucide-react";

export default function QueryFeedback({ pending, error, onRetry, label = "데이터를 불러오는 중입니다." }: {
  pending?: boolean; error?: Error | null; onRetry?: () => void; label?: string;
}) {
  if (error) return <div className="query-feedback query-error" role="alert"><span>{error.message}</span>{onRetry && <button className="outline-button" onClick={onRetry}><RefreshCw size={14}/> 다시 시도</button>}</div>;
  if (pending) return <p className="query-feedback" role="status"><LoaderCircle size={16} className="spin"/>{label}</p>;
  return null;
}
