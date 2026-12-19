import { useRef, useState } from 'react';
import styled from 'styled-components';
import { useTeamBuilderContext } from '../hooks/useTeamBuilderLogic';
import { InputContainer, NameInput } from '../App.styles';
import { RecentNamesList } from './RecentNames';
import { matchesQuery } from '../services/hangul';

/*
 * 명단 추가 칸.
 * 그룹이 연결돼 있으면 등록된 참가자를 초성만으로 찾아 Enter로 바로 넣을 수 있고,
 * 그룹에 없는 사람은 예전처럼 이름을 그대로 쳐서 추가한다.
 */
export const PlayerInput = () => {
    const { inputValue, handlers, groupRoster, allPlayers, recentNames } = useTeamBuilderContext();
    const [cursor, setCursor] = useState(0);
    const [focused, setFocused] = useState(false);
    const input = useRef<HTMLInputElement>(null);

    const query = inputValue.trim();
    const inPool = new Set(allPlayers.map(p => p.name));
    const notAdded = groupRoster.filter(n => !inPool.has(n));
    // 검색어가 없으면 그룹 명단을 그대로 보여 준다 (누가 있는지 몰라도 고를 수 있게)
    const suggestions = focused
        ? notAdded.filter(n => matchesQuery(n, query)).slice(0, 8)
        : [];
    const remaining = notAdded.length;

    const add = (names: string[]) => {
        handlers.importPlayers(names);
        handlers.setInputValue('');
        setCursor(0);
        input.current?.focus();
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Escape') { setFocused(false); setCursor(0); return; }
        if (!focused && e.key === 'ArrowDown') { setFocused(true); return; }
        if (suggestions.length > 0) {
            if (e.key === 'ArrowDown') { e.preventDefault(); setCursor(c => (c + 1) % suggestions.length); return; }
            if (e.key === 'ArrowUp') { e.preventDefault(); setCursor(c => (c - 1 + suggestions.length) % suggestions.length); return; }
            if (!query && e.key === 'Enter') { e.preventDefault(); add([suggestions[Math.min(cursor, suggestions.length - 1)]]); }
        }
    };

    return (
        <InputContainer>
            <Row onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
            }} onSubmit={event => {
                event.preventDefault();
                if (!query) return;
                const match = suggestions[Math.min(cursor, suggestions.length - 1)];
                add(match ? [match] : query.split(/\s+/));
            }}>
                <Box>
                    <NameInput
                        ref={input}
                        enterKeyHint="done"
                        aria-label="참가자 이름"
                        type="text"
                        placeholder={groupRoster.length
                            ? '이름 검색 (초성도 가능) 후 Enter · 그룹에 없으면 그대로 추가'
                            : '참가자 이름 입력 후 Enter'}
                        value={inputValue}
                        onChange={(e) => { handlers.handleInputChange(e); setFocused(true); setCursor(0); }}
                        onKeyDown={onKeyDown}
                        onFocus={() => setFocused(true)}
                    />
                    {suggestions.length > 0 && (
                        <Suggest>
                            {suggestions.map((name, i) => (
                                <button
                                    type="button"
                                    key={name}
                                    className={i === Math.min(cursor, suggestions.length - 1) ? 'on' : ''}
                                    onMouseEnter={() => setCursor(i)}
                                    onMouseDown={event => event.preventDefault()}
                                    onClick={() => add([name])}
                                >
                                    {name}
                                </button>
                            ))}
                        </Suggest>
                    )}
                </Box>
                <AllButton type="submit" onMouseDown={event => event.preventDefault()} disabled={!query}>추가</AllButton>
                {remaining > 0 && (
                    <AllButton
                        type="button"
                        onClick={() => handlers.importGroupRoster()}
                        title="이 그룹에 등록된 참가자를 모두 명단에 넣습니다"
                    >
                        그룹 전체 {remaining}명
                    </AllButton>
                )}
            </Row>

            {/* 좁은 화면 전용 — 넓은 화면에서는 오른쪽 사이드 패널에 표시된다 */}
            {!!allPlayers.length && !!recentNames.length && <InlineRecent>
                <details>
                    <summary>최근 이름에서 추가하기 ({recentNames.length}명)</summary>
                    <RecentNamesList />
                </details>
            </InlineRecent>}
        </InputContainer>
    );
};

const Row = styled.form`
    display: flex;
    gap: 0.4rem;
    /* 버튼이 입력칸과 같은 높이로 늘어나도록 stretch */
    align-items: stretch;
`;

const Box = styled.div`
    position: relative;
    flex: 1;
    min-width: 0;
`;

const Suggest = styled.div`
    position: absolute;
    z-index: 30;
    left: 0;
    right: 0;
    top: calc(100% + 4px);
    display: flex;
    flex-direction: column;
    max-height: 220px;
    overflow-y: auto;
    border-radius: var(--radius-md);
    border: 1px solid ${({ theme }) => theme.cardBorder};
    background: ${({ theme }) => theme.card};
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);

    button {
        text-align: left;
        padding: 0.4rem 0.6rem;
        border: none;
        background: transparent;
        color: ${({ theme }) => theme.text};
        font-size: 0.85rem;
        font-weight: 600;
        cursor: pointer;
        &.on { background: ${({ theme }) => theme.dragOver}; }
    }
`;

const AllButton = styled.button`
    flex-shrink: 0;
    /* 높이는 Row의 stretch가 입력칸에 맞춰 준다 — 여기서는 좌우 여백만 */
    padding: 0 1rem;
    border-radius: var(--radius-lg);
    border: 1px solid ${({ theme }) => theme.accent};
    background: transparent;
    color: ${({ theme }) => theme.accent};
    font-size: 0.82rem;
    font-weight: 700;
    cursor: pointer;
    &:hover:not(:disabled) { background: ${({ theme }) => theme.dragOver}; }
    &:disabled { opacity: 0.6; cursor: default; }
    &[type="submit"] {
        background: ${({ theme }) => theme.accent};
        color: ${({ theme }) => theme.accentText};
    }
    @media (max-width: 480px) { padding-inline: 0.6rem; }
`;

const InlineRecent = styled.div`
    margin-top: 0.4rem;

    /* 목록 안쪽이 이미 스크롤되므로 여기서 또 자르지 않는다 */
    @media (min-width: 1100px) {
        display: none;
    }
`;
