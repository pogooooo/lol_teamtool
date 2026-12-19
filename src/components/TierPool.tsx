import { lazy, Suspense, useEffect, useState } from 'react';
import styled from 'styled-components';
import { useTeamBuilderContext, MIN_TEAMS, MAX_TEAMS } from '../hooks/useTeamBuilderLogic';
import type { Cosmetic } from '../hooks/useTeamBuilderLogic';
import * as pts from '../services/points';
import { useActiveGroupBadge } from '../hooks/useActiveGroupBadge';
import { PlayerCard } from './PlayerCard';
import { AlgorithmModal } from './AlgorithmModal';
import { Spinner } from './ui/Spinner';

const TierSheetModal = lazy(() => import('./TierSheetModal').then(m => ({ default: m.TierSheetModal })));

/*
 * 현재 명단 — 참가자를 카드로 보여준다.
 * 내전 기록 그룹이 선택돼 있으면 등록된 라이엇 계정에서 티어를 자동으로 채우고 점수를 계산한다.
 */
export const TierPool = () => {
    const {
        poolPlayers, dragOverTarget, handlers, teamCount,
        balanceNote, clearBalanceNote, groupRoster, allPlayers,
        syncState, lastSyncAt, rankedCount, sheetLive, demo, activeGroupId: groupId,
    } = useTeamBuilderContext();
    const groupName = useActiveGroupBadge();
    const [showAlgo, setShowAlgo] = useState(false);
    const [showSheet, setShowSheet] = useState(false);

    // 포인트 상점에서 산 칭호·테두리·배경을 팀 빌더 카드에도 반영한다
    const applyCosmetics = handlers.applyCosmetics;
    useEffect(() => {
        if (!groupId) { applyCosmetics({}); return; }
        let stopped = false;
        pts.getGroupPoints(groupId)
            .then(({ ranking, shop }) => {
                if (stopped) return;
                const nameOf = (id: string | null) => shop.find(s => s.id === id)?.name;
                const map: Record<string, Cosmetic> = {};
                for (const r of ranking) {
                    map[r.displayName.trim().toLowerCase()] = {
                        title: r.title, frame: r.frame, bg: r.bg, titleName: nameOf(r.title),
                    };
                }
                applyCosmetics(map);
            })
            .catch(() => { /* 장식은 없어도 팀 빌더는 동작한다 */ });
        return () => { stopped = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [groupId]);


    // 그룹에 등록됐지만 아직 명단에 없는 사람 — 한 번에 불러올 수 있게 개수를 보여 준다
    const notAdded = groupRoster.filter(n => !allPlayers.some(p => p.name === n)).length;

    return (
        <>
            <PoolCard
                onDragOver={(e) => handlers.onDragOver(e, { type: 'pool' })}
                onDragLeave={handlers.onDragLeave}
                onDrop={(e) => handlers.onDrop(e, { type: 'pool' })}
                $isDragOver={dragOverTarget?.type === 'pool'}
            >
                <Head>
                    <span className="title">{demo ? '5대5 연습' : '현재 명단'}</span>
                    <span className="count tabular">{allPlayers.length}명</span>
                    {groupId && (
                        <span className="sync">
                            {syncState === 'loading' ? (
                                <><Spinner $size={11} /> {groupName ?? '그룹'} 전적을 불러오는 중…</>
                            ) : syncState === 'error' ? '전적을 불러오지 못했습니다. 다시 시도해 주세요'
                                : `${groupName ?? '그룹'} · 롤 티어 ${rankedCount}명${lastSyncAt
                                    ? ` · ${new Date(lastSyncAt).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })} 갱신`
                                    : ''}`}
                            <button
                                className="reload"
                                onClick={handlers.refreshTiers}
                                disabled={syncState === 'loading'}
                                title="롤 전적과 티어를 지금 새로 불러옵니다"
                            >{syncState === 'loading' ? <Spinner $size={9} /> : '↻'}</button>
                        </span>
                    )}
                    {demo ? <span className="sync">가상 명단입니다. 변경 내용은 저장되지 않아요.</span>
                        : !groupId && <span className="sync">이름만으로 시작하거나 그룹을 연결해 티어를 불러오세요.</span>}

                    {!demo && <TeamCountBox title="팀 수">
                        <button aria-label="팀 수 줄이기" onClick={() => handlers.setTeamCount(teamCount - 1)} disabled={teamCount <= MIN_TEAMS}>−</button>
                        <span className="v tabular">{teamCount}팀</span>
                        <button aria-label="팀 수 늘리기" onClick={() => handlers.setTeamCount(teamCount + 1)} disabled={teamCount >= MAX_TEAMS}>+</button>
                    </TeamCountBox>}
                    {notAdded > 0 && (
                        <button
                            className="algo pull"
                            onClick={() => handlers.importGroupRoster()}
                            title="이 그룹에 등록된 참가자를 모두 명단에 넣습니다"
                        >
                            그룹 명단 +{notAdded}
                        </button>
                    )}
                    <button className="algo hi" disabled={!allPlayers.length} onClick={handlers.autoBalance} title="점수가 비슷하도록 팀을 자동으로 나눕니다">자동 분배</button>
                    <button className="algo" onClick={() => setShowAlgo(true)}>점수 기준</button>
                    {!demo && <button className="algo" onClick={() => setShowSheet(true)} title="구글 시트·엑셀로 참가자와 기본 티어를 관리합니다">엑셀·시트</button>}
                    {sheetLive !== 'off' && (
                        <span
                            className={sheetLive === 'live' ? 'sheet' : 'sheet err'}
                            title={sheetLive === 'live'
                                ? '구글 시트와 실시간 연동 중 — 시트를 고치면 참가자 티어에 자동 반영됩니다'
                                : '시트를 읽지 못했습니다. 엑셀·시트에서 연결 상태를 확인해 주세요'}
                        >
                            {sheetLive === 'live' ? '● 시트 연동 중' : '시트 연동 오류'}
                        </span>
                    )}
                    {demo ? <a className="algo" href="#/builder">내 명단으로 돌아가기</a> : allPlayers.length > 0 && <button
                        className="algo danger"
                        onClick={() => { if (window.confirm('현재 명단을 모두 지울까요?')) handlers.clearPlayers(); }}
                    >모두 지우기</button>}
                </Head>

                {balanceNote && (
                    <Note $warn={balanceNote.kind === 'warn'} onClick={clearBalanceNote} title="눌러서 닫기">
                        {balanceNote.text}
                    </Note>
                )}

                {demo && <Empty>처음에는 1팀에 높은 티어가 몰려 있어요. <b>자동 분배</b>를 누른 뒤 총점 차이와 지망 결과를 비교해 보세요.</Empty>}
                {!allPlayers.length && !demo && (
                    <Empty>
                        <a href="#/demo">10명 예시로 연습하기 →</a>
                        <span>직접 짜려면 이름을 띄어쓰기로 구분해 입력하고 Enter를 누르세요.</span>
                    </Empty>
                )}
                {poolPlayers.length > 0 && (
                    <Grid>
                        {poolPlayers.map(player => (
                            <PlayerCard
                                key={player.name}
                                player={player}
                                score={handlers.effectiveScore(player.name)}
                                tier={handlers.bestTierOf(player.name)}
                                captain={handlers.isCaptain(player.name)}
                                onDragStart={(e) => handlers.onDragStart(e, { name: player.name, origin: { type: 'pool' } })}
                                onContextMenu={(e) => handlers.handleContextMenu(e, player.name)}
                                onRemove={() => handlers.handleDeletePlayer(player.name)}
                                onToggleCaptain={() => handlers.toggleCaptain(player.name)}
                                onScoreStep={(d) => handlers.adjustScore(player.name, d)}
                                cosmetic={handlers.cosmeticOf(player.name)}
                            />
                        ))}
                    </Grid>
                )}
            </PoolCard>

            {showAlgo && <AlgorithmModal onClose={() => setShowAlgo(false)} />}
            {showSheet && (
                <Suspense fallback={<span role="status">시트 도구를 불러오는 중입니다…</span>}>
                    <TierSheetModal onClose={() => setShowSheet(false)} />
                </Suspense>
            )}
        </>
    );
};

const PoolCard = styled.div<{ $isDragOver?: boolean }>`
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 0.75rem;
    border-radius: var(--radius-lg);
    background: ${({ theme, $isDragOver }) => ($isDragOver ? theme.dragOver : theme.card)};
    border: 1px solid ${({ theme }) => theme.cardBorder};
    transition: background-color 0.2s ease;
    max-height: max(15rem, 32vh);
    flex-shrink: 0;
    overflow-y: auto;
`;

const Head = styled.div`
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;

    .title { font-size: 0.95rem; font-weight: 800; color: ${({ theme }) => theme.text}; }
    .count {
        padding: 0.08rem 0.5rem;
        border-radius: 999px;
        font-size: 0.75rem;
        font-weight: 800;
        background: ${({ theme }) => theme.accent};
        color: ${({ theme }) => theme.accentText};
    }
    .sync {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        font-size: 0.72rem;
        color: ${({ theme }) => theme.placeholder};
        margin-right: auto;
    }
    .sync .reload {
        width: 20px;
        height: 20px;
        line-height: 1;
        padding: 0;
        border: 1px solid ${({ theme }) => theme.cardBorder};
        border-radius: 50%;
        background: transparent;
        color: ${({ theme }) => theme.text};
        font-size: 0.78rem;
        cursor: pointer;
        &:hover:not(:disabled) { background: ${({ theme }) => theme.dragOver}; }
        &:disabled { opacity: 0.4; cursor: default; }
    }
    .algo {
        text-decoration: none;
        &:disabled { opacity: 0.55; cursor: default; }
        border: 1px solid ${({ theme }) => theme.cardBorder};
        background: transparent;
        color: ${({ theme }) => theme.text};
        font-size: 0.72rem;
        font-weight: 700;
        padding: 0.25rem 0.6rem;
        border-radius: 999px;
        cursor: pointer;
        &:hover { background: ${({ theme }) => theme.dragOver}; }
    }
    /* 구글 시트 상시 연동 상태 */
    .sheet {
        font-size: 0.68rem;
        font-weight: 700;
        padding: 0.12rem 0.45rem;
        border-radius: 999px;
        border: 1px solid ${({ theme }) => theme.accent};
        color: ${({ theme }) => theme.accent};
    }
    .sheet.err {
        border-color: ${({ theme }) => theme.teamRed};
        color: ${({ theme }) => theme.teamRed};
    }
    .algo.danger {
        border-color: ${({ theme }) => theme.teamRed};
        color: ${({ theme }) => theme.teamRed};
        &:disabled { opacity: 0.35; cursor: default; }
    }
    .algo.hi {
        border-color: ${({ theme }) => theme.accent};
        background: ${({ theme }) => theme.accentGradient};
        color: ${({ theme }) => theme.accentText};
    }
`;

const TeamCountBox = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 0.15rem;
    border: 1px solid ${({ theme }) => theme.cardBorder};
    border-radius: 999px;
    padding: 0.1rem 0.2rem;

    button {
        width: 20px;
        height: 20px;
        border: none;
        border-radius: 50%;
        background: transparent;
        color: ${({ theme }) => theme.text};
        font-size: 0.85rem;
        font-weight: 800;
        cursor: pointer;
        &:hover:not(:disabled) { background: ${({ theme }) => theme.dragOver}; }
        &:disabled { opacity: 0.3; cursor: default; }
    }
    .v { font-size: 0.72rem; font-weight: 700; color: ${({ theme }) => theme.text}; min-width: 26px; text-align: center; }
`;

/* 자동 분배가 합격선을 못 맞췄을 때의 안내 */
const Note = styled.div<{ $warn: boolean }>`
    padding: 0.35rem 0.55rem;
    border-radius: var(--radius-sm);
    border: 1px solid ${({ theme, $warn }) => ($warn ? theme.teamRed : theme.cardBorder)};
    background: ${({ theme }) => theme.body};
    color: ${({ theme }) => theme.text};
    font-size: 0.72rem;
    line-height: 1.5;
    cursor: pointer;
`;

const Grid = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(158px, 1fr));
    gap: 0.35rem;
`;

const Empty = styled.span`
    a { display: inline-block; color: ${({ theme }) => theme.accent}; font-weight: 700; margin-right: 1rem; }
    font-size: 0.875rem;
    color: ${({ theme }) => theme.placeholder};
    line-height: 1.5;
`;
