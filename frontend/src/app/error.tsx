"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="route-state" role="alert">
    <h1>화면을 표시하지 못했습니다</h1>
    <p>잠시 후 다시 시도해 주세요. 입력 중이던 내용은 다시 확인해 주세요.</p>
    <button className="primary-button" onClick={reset}>다시 시도</button>
  </main>;
}
