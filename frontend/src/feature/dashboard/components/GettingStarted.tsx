"use client";
export default function GettingStarted() {
  return (<section className="panel next-panel">
    <div className="panel-heading">
      <div>
        <h2>자산 관리 시작하기</h2>
        <p>세 단계로 기록하는 나의 자금 흐름</p>
      </div>
    </div>
    <ol className="getting-started">
      <li>
        <strong>계좌를 추가하세요</strong>
        <p>입출금·저축·현금 계좌와 초기 잔액을 등록합니다.</p>
      </li>
      <li>
        <strong>수입과 지출을 기록하세요</strong>
        <p>금액과 발생 일시를 기록하면 잔액에 반영됩니다.</p>
      </li>
      <li>
        <strong>월별 수입과 지출을 비교하세요</strong>
        <p>6개월 또는 12개월 그래프에서 한 달을 선택해 전월과 비교하세요. 계좌 간 이체는 제외합니다.</p>
      </li>
    </ol>
  </section>);
}
