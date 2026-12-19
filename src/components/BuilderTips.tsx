import styled from 'styled-components';

/*
 * 직관적으로 보이지 않는 조작들을 짧게 안내 — 팀 빌더 사이드 패널의 남는 공간에 표시.
 */
export const BuilderTips = () => (
    <Wrap>
        <h4>간단 사용법</h4>
        <ul>
            <li><b>이름 더블클릭</b> → 팀장 지정·해제</li>
            <li><b>오른쪽 버튼 더블클릭</b> → 명단에서 제거</li>
            <li><b>이름 클릭 또는 우클릭</b> → 티어·희망 라인·점수 설정</li>
            <li><b>배치된 이름 클릭</b> → 라인 탭에서 해당 자리만 다른 티어로 지정</li>
            <li><b>참가자 관리</b> → 구글 시트·엑셀로 명단과 기본 티어를 한 번에 관리</li>
            <li><b>가운데 기호 클릭</b> → 전력 비교 <span className="mono">&gt; = &lt;</span> 변경</li>
            <li><b>⇆ 버튼</b> → 두 팀 좌우 교체</li>
            <li><b>희망 라인</b>은 선택한 순서대로 지망합니다. 다시 누르면 해제됩니다. 희망 칸에 카드를 끌어 놓아도 됩니다.</li>
            <li><b>자동 분배</b> 후 총점 차와 격차가 가장 큰 라인을 함께 확인하세요.</li>
        </ul>
    </Wrap>
);

const Wrap = styled.div`
    margin-top: 0.9rem;
    padding-top: 0.7rem;
    border-top: 1px solid ${({ theme }) => theme.cardBorder};

    h4 {
        font-size: 0.85rem;
        color: ${({ theme }) => theme.text};
        margin-bottom: 0.5rem;
        border-bottom: none;
        padding-bottom: 0;
    }

    ul {
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
    }

    li {
        font-size: 0.76rem;
        line-height: 1.45;
        color: ${({ theme }) => theme.placeholder};

        b { color: ${({ theme }) => theme.text}; font-weight: 700; }
        .mono { font-variant-numeric: tabular-nums; letter-spacing: 0.1em; }
    }
`;
