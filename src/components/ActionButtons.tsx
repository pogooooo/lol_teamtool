import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { ActionButtonsContainer, ActionButtonStyled } from '../App.styles';
import { useTeamBuilderContext } from '../hooks/useTeamBuilderLogic';
import { POSITIONS } from '../constants';

const Actions = styled(ActionButtonsContainer)`
    button:disabled {
        opacity: 0.55;
        cursor: not-allowed;
        transform: none;
        box-shadow: none;
    }
    p {
        grid-column: 1 / -1;
        text-align: center;
        font-size: 0.84rem;
        line-height: 1.5;
        overflow-wrap: anywhere;
    }
    p:empty { display: none; }
    a { color: ${({ theme }) => theme.accent}; }
`;

const ActionButtons = () => {
    const { handlers, lanesRef, allPlayers, poolPlayers, teamCount, canDrawSides } = useTeamBuilderContext();
    const { handleRandomizeSides, handleReset, handleRandomAssign } = handlers;

    const capacity = teamCount * POSITIONS.length;
    const assigned = allPlayers.length - poolPlayers.length;
    const canAssign = poolPlayers.length > 0 && assigned < capacity;
    const missing = capacity - allPlayers.length;
    const [copying, setCopying] = useState(false);
    const [notice, setNotice] = useState('');
    const [download, setDownload] = useState('');

    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => setNotice(''), 4000);
        return () => clearTimeout(timer);
    }, [notice]);
    useEffect(() => () => {
        if (download) URL.revokeObjectURL(download);
    }, [download]);

    const captureAndCopy = () => {
        if (!lanesRef.current || copying || !assigned) return;
        const el = lanesRef.current;
        setDownload('');
        setNotice('');
        setCopying(true);

        /*
         * 캡처 대상은 팀 구성판 자체다.
         * 바깥 컨테이너는 남는 세로 공간을 차지하도록 늘어나 있어서, 그걸 찍으면
         * 위아래에 빈 공간이 잔뜩 붙은 이상한 비율로 나온다.
         */
        const board = el.querySelector<HTMLElement>('[data-capture-board]') ?? el;

        /*
         * 희망 라인 열은 공유용 이미지에서 제외한다.
         * 맨 오른쪽 "열"이므로 그 열 너비(+간격)만큼 캡처 폭을 줄이고,
         * clone에서는 그리드 열 자체를 없앤다.
         */
        const style = getComputedStyle(board);
        const cols = style.gridTemplateColumns.split(' ').filter(Boolean);
        const gap = parseFloat(style.columnGap) || 0;
        const lastColWidth = cols.length > 1 ? parseFloat(cols[cols.length - 1]) || 0 : 0;
        const trimmedCols = cols.slice(0, -1).join(' ');

        const rect = board.getBoundingClientRect();
        const targetWidth = Math.ceil(rect.width - lastColWidth - gap);
        const targetHeight = Math.ceil(rect.height);

        import('html2canvas').then(({ default: html2canvas }) => html2canvas(board, {
            /*
             * 배경을 투명하게 두면 붙여넣는 곳(카톡 흰 배경 등)에 따라 화면과 전혀 다르게 보인다.
             * 앱 배경색을 그대로 깔아 화면과 같은 그림이 나오게 한다.
             */
            backgroundColor: '#222831',
            useCORS: true,
            scale: 2,
            width: targetWidth,
            height: targetHeight,
            onclone: (doc) => {
                // 바깥 컨테이너가 늘어나 캡처 영역을 밀지 않도록 붙여 둔다
                const root = doc.querySelector('[data-capture-root]') as HTMLElement | null;
                if (root) {
                    root.style.justifyContent = 'flex-start';
                    root.style.flexGrow = '0';
                    root.style.height = 'auto';
                }
                // 희망 열을 그리드에서 통째로 걷어낸다 (빈 열이 남지 않도록)
                const clonedBoard = doc.querySelector('[data-capture-board]') as HTMLElement | null;
                if (clonedBoard) {
                    if (trimmedCols) clonedBoard.style.setProperty('grid-template-columns', trimmedCols, 'important');
                    clonedBoard.style.minWidth = '0';
                    clonedBoard.style.width = `${targetWidth}px`;
                }
                doc.querySelectorAll('[data-capture-exclude]').forEach(node => node.remove());
                /*
                 * 테두리 장식의 파티클 레이어(안개·눈·꽃잎·번개·팩맨)는 html2canvas가
                 * 마스크·블러를 재현하지 못해 화면과 다른 얼룩으로 찍힌다. 캡처에서는 걷어낸다.
                 */
                doc.querySelectorAll('[data-fx]').forEach(node => node.remove());
                doc.querySelectorAll('[data-capture-root] *').forEach(node => {
                    const n = node as HTMLElement;
                    // 애니메이션 정지 + GSAP이 남긴 인라인 트랜스폼 초기화 (중간 프레임이 찍히지 않도록)
                    n.style.animation = 'none';
                    n.style.transition = 'none';
                    if (n.style.transform) n.style.transform = '';
                });
                /*
                 * 팀장 표시는 화면에서 box-shadow 글로우 + 가상요소 왕관인데,
                 * html2canvas는 둘 다 그리지 못한다. 캡처본에서는 금색 테두리와
                 * 진짜 글자 왕관으로 바꿔 그린다.
                 */
                doc.querySelectorAll('[data-captain]').forEach(node => {
                    const card = node as HTMLElement;
                    card.style.border = '2px solid #FFD060';
                    card.style.boxShadow = 'none';
                    const crown = doc.createElement('span');
                    crown.textContent = '♛';
                    crown.style.cssText =
                        'position:absolute;top:0;right:3px;font-size:11px;line-height:1.2;color:#B8860B;';
                    card.appendChild(crown);
                });
            },
        })).then(async canvas => {
            const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
            if (!blob) throw new Error('이미지를 만들지 못했습니다.');
            try {
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                setNotice('팀 이미지를 복사했습니다. 채팅창에 붙여 넣으세요.');
            } catch {
                setDownload(URL.createObjectURL(blob));
            }
        }).catch(() => {
            setNotice('이미지를 만들 수 없습니다. 화면을 직접 캡처해 주세요.');
        }).finally(() => setCopying(false));
    };

    const handleRandomizeClick = () => {
        const order = handleRandomizeSides();
        if (!order) return;
        setNotice(order.every((t, i) => t === i)
            ? '추첨 결과, 기존 팀 순서가 유지됐습니다.'
            : `추첨 결과 왼쪽부터 기존 ${order.map(t => `${t + 1}팀`).join(' · ')} 순서입니다.`);
    };

    const handleResetClick = () => {
        handleReset();
        setDownload('');
        setNotice('배치를 비웠습니다. 명단과 희망 라인은 유지됩니다.');
    };

    const handleRandomAssignClick = () => {
        const pick = handleRandomAssign();
        if (pick) setNotice(`${pick.name} 님을 ${pick.slot + 1}팀 ${pick.position}에 배치했습니다.`);
    };

    return (
        <Actions>
            {missing > 0 && <p>{teamCount}팀을 채우려면 {missing}명이 더 필요합니다. 지금도 빈자리를 남기고 나눌 수 있어요.</p>}
            {missing < 0 && <p>
                {assigned === capacity
                    ? `대기 ${poolPlayers.length}명 · ${poolPlayers.map(p => p.name).join(', ')}`
                    : `${teamCount}팀 정원은 ${capacity}명입니다. 자동 분배하면 ${-missing}명이 대기합니다.`}
            </p>}
            <ActionButtonStyled onClick={handleRandomAssignClick} disabled={!canAssign}
                title="대기 중인 한 명을 빈자리에 무작위로 배치합니다">
                1명 랜덤 배치
            </ActionButtonStyled>
            <ActionButtonStyled onClick={handleResetClick} disabled={!assigned} title="명단을 유지하고 배치만 비웁니다">
                초기화
            </ActionButtonStyled>
            <ActionButtonStyled onClick={captureAndCopy} disabled={!assigned || copying}>
                {copying ? '이미지 만드는 중…' : '팀 화면 복사'}
            </ActionButtonStyled>
            <ActionButtonStyled onClick={handleRandomizeClick} disabled={!canDrawSides}
                title="모든 팀에 한 명 이상 배치하면 팀원과 라인을 유지한 채 팀 순서를 추첨합니다">
                팀 위치 추첨
            </ActionButtonStyled>
            <p role="status">{notice}</p>
            {download && <p role="status">
                클립보드에 복사할 수 없습니다. <a href={download} download="팀툴-배치.png">방금 만든 팀 이미지 저장</a>
            </p>}
        </Actions>
    );
};

export default ActionButtons;
