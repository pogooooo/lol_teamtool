import { useState } from 'react';
import styled from 'styled-components';
import { Card, CompactButton, PrimaryButton, TextField } from '../../App.styles';
import { POSITIONS } from '../../constants';
import type { Archive } from '../../hooks/useArchive';
import { useTeamBuilderContext } from '../../hooks/useTeamBuilderLogic';
import { errorMessage, postManualMatch } from '../../services/api';
import type { Group } from '../../types';

const localMinute = () => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export const ManualResult = ({ group, archive }: { group: Group; archive: Archive }) => {
    const { lanes, teamCount, activeGroupId, handlers } = useTeamBuilderContext();
    const [open, setOpen] = useState(false);
    const [time, setTime] = useState('');
    const [blue, setBlue] = useState(0);
    const [winner, setWinner] = useState<number | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState('');
    const teams = [0, 1].map(index => POSITIONS.map(pos => lanes[pos].slots[index]));
    const roster = new Map(archive.players.map(p => [p.displayName, p.id]));
    const names = teams.flat();
    const missing = names.filter(name => name && !roster.has(name));
    const reason = activeGroupId !== group.id ? '그룹을 다시 선택해 주세요.'
        : teamCount !== 2 || names.some(name => !name) || new Set(names).size !== 10
            ? '팀 빌더에서 2팀을 선택하고 열 자리를 모두 채워 주세요.'
        : missing.length ? '참가자 관리에서 다음 이름을 이 그룹에 등록하거나 명단의 이름을 맞춰 주세요. ' + missing.join(', ')
        : '';

    const save = async () => {
        if (busy || reason || winner === null || !time) return;
        const gameStart = new Date(time).getTime();
        if (!Number.isFinite(gameStart) || gameStart > Date.now()) {
            setError('경기가 시작된 날짜와 시각을 확인하세요.');
            return;
        }
        const ids = (team: number) => teams[team].map(name => roster.get(name!)!);
        const winningSide = winner === blue ? 'blue' : 'red';
        setBusy(true);
        setError('');
        try {
            await postManualMatch(group.id, { blue: ids(blue), red: ids(1 - blue), winningSide, gameStart });
            setSaved(`${new Date(gameStart).toLocaleString('ko-KR')} · ${winner + 1}팀(${winningSide === 'blue' ? '블루' : '레드'}) 승리를 기록했습니다.`);
            setOpen(false);
            handlers.refreshTiers();
            await archive.refresh();
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Panel>
            <h3>5대5 경기 결과 기록</h3>
            {reason ? <p>{reason} <a href="#/builder">팀 빌더 열기 →</a></p> : !open ? (
                <>
                    <p>팀 빌더의 현재 배치로 승패와 라인을 기록합니다. 재분배하기 전에 실제로 뛴 팀을 확인하세요.</p>
                    <CompactButton onClick={() => {
                        setWinner(null);
                        setTime(localMinute());
                        setBlue(0);
                        setError('');
                        setSaved('');
                        setOpen(true);
                    }}>팀 배치 확인하고 승패 입력</CompactButton>
                </>
            ) : (
                <>
                    <p>실제 진영에 맞게 1팀과 2팀의 색을 정하세요. <a href="#/builder">팀 배치 수정</a></p>
                    <table>
                        <thead>
                            <tr><th>라인</th>{[0, 1].map(n => (
                                <th key={n} className={blue === n ? 'blue' : 'red'}>{n + 1}팀 · {blue === n ? '블루' : '레드'}</th>
                            ))}</tr>
                        </thead>
                        <tbody>{POSITIONS.map((pos, i) => (
                            <tr key={pos}><th scope="row">{pos}</th><td>{teams[0][i]}</td><td>{teams[1][i]}</td></tr>
                        ))}</tbody>
                    </table>
                    <CompactButton disabled={busy} onClick={() => { setBlue(1 - blue); setWinner(null); }}>블루·레드 맞바꾸기</CompactButton>
                    <label>경기 시작 시각
                        <TextField type="datetime-local" value={time} disabled={busy} onChange={e => setTime(e.target.value)} />
                    </label>
                    <fieldset disabled={busy}>
                        <legend>승리한 팀</legend>
                        {[0, 1].map(n => <label key={n}>
                            <input type="radio" name="winningTeam" checked={winner === n} onChange={() => setWinner(n)} />
                            {n + 1}팀 · {blue === n ? '블루' : '레드'}
                        </label>)}
                    </fieldset>
                    <p>‘{group.name}’ 그룹의 전적·듀오 순위에 반영됩니다. 직접 기록한 경기는 포인트를 지급하지 않으며 킬 수와 챔피언 정보는 집계하지 않습니다.</p>
                    {error && <p role="alert">{error}</p>}
                    <div className="actions">
                        <CompactButton disabled={busy} onClick={() => setOpen(false)}>취소</CompactButton>
                        <PrimaryButton disabled={busy || !time || winner === null} onClick={save}>{busy ? '저장 중…' : '그룹에 결과 저장'}</PrimaryButton>
                    </div>
                </>
            )}
            {saved && <p role="status">{saved}</p>}
        </Panel>
    );
};

const Panel = styled(Card)`
    display: grid;
    gap: 0.75rem;
    grid-template-columns: minmax(0, 1fr);
    font-size: 0.9rem;
    line-height: 1.6;
    h3 { font-size: 1.1rem; }
    a, [role="status"] { color: ${({ theme }) => theme.accent}; }
    table { table-layout: fixed; border-collapse: collapse; text-align: center; }
    th, td { padding: 0.35rem; border: 1px solid ${({ theme }) => theme.cardBorder}; overflow-wrap: anywhere; }
    th:first-child { width: 4.5rem; }
    .blue { color: ${({ theme }) => theme.teamBlue}; }
    .red, [role="alert"] { color: ${({ theme }) => theme.teamRed}; }
    fieldset { border: 0; min-width: 0; }
    label, .actions { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
    fieldset label { display: inline-flex; margin-right: 1rem; padding-block: 0.5rem; }
    .actions { justify-content: flex-end; }
    input { min-width: 0; max-width: 100%; }
`;
