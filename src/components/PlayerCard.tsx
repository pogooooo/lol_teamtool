import { useEffect, useRef } from 'react';
import styled, { css, keyframes } from 'styled-components';
import type { Player } from '../types';
import { TIER_META } from '../constants';
import { TierEmblem } from './ui/TierEmblem';
import { fmtScore } from '../services/ratings';
import type { Cosmetic } from '../hooks/useTeamBuilderLogic';
import { FrameLayer } from './ui/NameFrame';
import { decorate, hasBgStyle } from './ui/frameStyles';
import { mixHex } from '../services/color';

// 마우스만 더블클릭을 기다린다. 터치와 키보드는 한 번에 편집창을 연다.
export const PlayerNameButton = ({ name, className, onOpen }: {
    name: string;
    className: string;
    onOpen: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) => {
    const timer = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);

    return (
        <NameButton
            type="button"
            className={className + ' fx-text'}
            data-text={name}
            aria-haspopup="dialog"
            aria-label={name + ' 티어와 희망 라인 설정'}
            title="이름을 눌러 티어와 희망 라인을 설정하세요"
            onBlur={() => window.clearTimeout(timer.current)}
            onClick={event => {
                event.stopPropagation();
                window.clearTimeout(timer.current);
                if (event.detail > 1) return;
                const button = event.currentTarget;
                const open = () => {
                    button.focus({ preventScroll: true });
                    onOpen(event);
                };
                if (!event.detail || (event.nativeEvent as PointerEvent).pointerType === 'touch'
                    || window.matchMedia('(pointer: coarse)').matches) open();
                else timer.current = window.setTimeout(open, 280);
            }}
        >{name}</NameButton>
    );
};

const NameButton = styled.button`
    font: inherit;
    color: inherit;
    background: transparent;
    border: 0;
    padding: 0 2px;
    min-width: 0;
    min-height: 24px;
    cursor: pointer;
    touch-action: manipulation;
    &:hover, &:focus-visible { text-decoration: underline; text-underline-offset: 3px; }
    &:focus-visible { outline: 2px solid currentColor; border-radius: 3px; }
    @media (pointer: coarse) {
        min-height: 32px;
        text-decoration: underline dotted;
        text-underline-offset: 3px;
    }
`;

/*
 * 대기 명단 칩 — 티어 휘장 · 이름 · 점수만 담은 한 줄짜리.
 * 10명 이상이 스크롤 없이 한눈에 들어오도록 최소 정보만 보여 준다.
 */
export const PlayerCard = ({ player, score, tier, captain, onDragStart, onContextMenu, onRemove, onToggleCaptain, onScoreStep, cosmetic }: {
    player: Player;
    /** 대표 점수 (지정된 라인 티어 중 최고 기준) */
    score: number;
    /** 대표 티어 */
    tier: Player['tier'];
    captain: boolean;
    onDragStart: (e: React.DragEvent) => void;
    onContextMenu: (e: React.MouseEvent) => void;
    /** 오른쪽 더블클릭 — 명단에서 제거 */
    onRemove: () => void;
    /** 왼쪽 더블클릭 — 팀장 토글 */
    onToggleCaptain: () => void;
    onScoreStep: (delta: number) => void;
    cosmetic?: Cosmetic;
}) => {
    // 직접 조절한 사람은 점수를 다른 색으로 — 자동값과 구분되게
    const tuned = Boolean(player.scoreAdjust);

    return (
        <Chip
            draggable
            onDragStart={onDragStart}
            /* 오른쪽 버튼을 두 번 빠르게 누르면 제거 — 메뉴는 뜨지 않는다 */
            onMouseDown={(e) => { if (e.button === 2 && e.detail >= 2) { e.preventDefault(); onRemove(); } }}
            onContextMenu={(e) => { if (e.detail >= 2) { e.preventDefault(); return; } onContextMenu(e); }}
            onDoubleClick={onToggleCaptain}
            $color={tier ? TIER_META[tier].color : '#5A6472'}
            $captain={captain}
            $frame={cosmetic?.frame}
            $bg={cosmetic?.bg}
            title={`${player.name}${cosmetic?.titleName ? ` · ${cosmetic.titleName}` : ''}${player.scoreAdjust ? ` · 직접 조절 ${player.scoreAdjust > 0 ? '+' : '−'}${Math.abs(player.scoreAdjust)}` : ''} — 더블클릭: 팀장 지정 · 오른쪽 더블클릭: 제거 · 우클릭: 점수 내역`}
        >
            <FrameLayer frame={cosmetic?.frame} />
            {tier ? <TierEmblem tier={tier} size={16} /> : <span className="noemblem">—</span>}
            <PlayerNameButton className="name" name={player.name} onOpen={onContextMenu} />
            <span className={tuned ? 'score fixed' : 'score'} onDoubleClick={event => event.stopPropagation()}>
                <button className="step" aria-label={player.name + ' 점수 1점 빼기'} onClick={(e) => { e.stopPropagation(); onScoreStep(-1); }} title="점수 −1">−</button>
                <b className="tabular">{fmtScore(score)}</b>
                <button className="step" aria-label={player.name + ' 점수 1점 더하기'} onClick={(e) => { e.stopPropagation(); onScoreStep(1); }} title="점수 +1">+</button>
            </span>
        </Chip>
    );
};

const captainGlow = keyframes`
    0%, 100% { box-shadow: 0 0 3px 0 rgba(255,214,102,0.55); }
    50% { box-shadow: 0 0 6px 1px rgba(255,214,102,0.75); }
`;

const Chip = styled.div<{ $color: string; $captain: boolean; $frame?: string | null; $bg?: string | null }>`
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.28rem 0.5rem;
    border-radius: var(--radius-md);
    cursor: grab;
    user-select: none;
    background: ${({ $color, theme }) => mixHex($color, theme.body, 0.16)};
    border: 2px solid ${({ $color }) => $color};
    ${({ $frame, $bg }) => decorate($frame, $bg)}

    &:active { cursor: grabbing; }
    &:hover { filter: brightness(1.12); }

    ${({ $captain }) => $captain && css`animation: ${captainGlow} 1.8s ease-in-out infinite;`}

    .noemblem { width: 16px; text-align: center; color: ${({ theme }) => theme.placeholder}; font-size: 0.7rem; }

    .name {
        font-size: 0.86rem;
        font-weight: 700;
        color: ${({ theme, $bg }) => (hasBgStyle($bg) ? 'inherit' : theme.text)};
        max-width: 6.5em;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .score {
        display: inline-flex;
        align-items: center;
        gap: 1px;
        margin-left: auto;
        font-size: 0.78rem;

        b {
            font-weight: 800;
            color: ${({ theme, $bg }) => (hasBgStyle($bg) ? 'inherit' : theme.accent)};
            min-width: 2.2em;
            text-align: right;
        }

        .step {
            width: 15px;
            height: 15px;
            line-height: 1;
            padding: 0;
            border: none;
            border-radius: 3px;
            background: ${({ theme }) => theme.dragOver};
            color: ${({ theme }) => theme.text};
            font-size: 0.75rem;
            font-weight: 800;
            cursor: pointer;
            visibility: hidden;
            &:hover { filter: brightness(1.3); }
        }
    }
    &:hover .step { visibility: visible; }
    .score.fixed b { color: #FFC46B; }
`;
