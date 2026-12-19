// 직접 기록은 명단·포지션·승패만 저장한다. Riot 전적 수집과 포인트 지급 경로는 거치지 않는다.
const positions = ['탑', '정글', '미드', '원딜', '서포터'];
const earliestStart = Date.parse('2009-01-01T00:00:00+09:00');

export const saveManualMatch = async (store, clientId, groupId, body) => {
    const fail = (status, error) => ({ status, data: { error } });
    if (!clientId || !(await store.listGroupsFor(clientId)).some(g => g.id === groupId)) {
        return fail(403, '이 그룹에 참여한 뒤 경기를 기록해 주세요.');
    }
    const { blue, red, winningSide, gameStart } = body ?? {};
    if (![blue, red].every(team => Array.isArray(team) && team.length === 5)) {
        return fail(400, '블루팀과 레드팀에 각각 5명을 배치해 주세요.');
    }
    if (winningSide !== 'blue' && winningSide !== 'red') {
        return fail(400, '승리 팀을 선택해 주세요.');
    }
    if (!Number.isSafeInteger(gameStart) || gameStart < earliestStart || gameStart > Date.now()) {
        return fail(400, '경기 시작 시각은 2009년부터 현재까지 입력할 수 있습니다.');
    }
    const ids = [...blue, ...red];
    if (new Set(ids).size !== 10 || ids.some(id => typeof id !== 'string' || !id.trim())) {
        return fail(400, '서로 다른 참가자 10명을 선택해 주세요.');
    }

    const id = crypto.randomUUID();
    const inserted = await store.insertManualMatch({ id, groupId, clientId, ids, winningSide, gameStart });
    if (inserted) return { status: 201, data: { ok: true, id } };

    const roster = new Set((await store.listPlayers(groupId)).map(player => player.id));
    if (ids.some(playerId => !roster.has(playerId))) {
        return fail(400, '현재 그룹에 등록된 참가자만 기록할 수 있습니다.');
    }
    return fail(409, '같은 시각에 시작한 경기가 이미 있습니다. 내전 목록을 확인해 주세요.');
};

// D1 배치와 로컬 SQLite 트랜잭션에서 같은 쿼리를 실행한다. 검증과 삽입을 한 문장으로
// 처리해 동시 요청이 오더라도 한 경기만 생긴다. 두 번째 문장은 새 경기 ID가 있어야만 쓴다.
export const manualMatchStatements = ({ id, groupId, clientId, ids, winningSide, gameStart }) => {
    const minute = Math.floor(gameStart / 60000) * 60000;
    return [
        {
            sql: `
                INSERT INTO matches (id, group_id, riot_match_id, source, game_start, duration_sec, winning_side)
                SELECT ?, ?, ?, 'manual', ?, 0, ?
                WHERE EXISTS (SELECT 1 FROM memberships WHERE client_id = ? AND group_id = ?)
                  AND (SELECT count(*) FROM players WHERE group_id = ? AND id IN (?,?,?,?,?,?,?,?,?,?)) = 10
                  AND NOT EXISTS (
                      SELECT 1 FROM matches WHERE group_id = ? AND source != 'demo'
                        AND game_start >= ? AND game_start < ?
                  )
            `,
            args: [id, groupId, 'manual:' + minute, gameStart, winningSide,
                clientId, groupId, groupId, ...ids, groupId, minute, minute + 60000],
        },
        {
            sql: `
                WITH roster(player_id, side, position) AS (VALUES ${ids.map(() => '(?,?,?)').join(',')})
                INSERT INTO match_participants (match_id, player_id, puuid, riot_id, side, position, champion)
                SELECT m.id, p.id, 'manual:' || p.id, p.display_name, r.side, r.position, ''
                FROM roster r JOIN players p ON p.id = r.player_id
                JOIN matches m ON m.group_id = p.group_id AND m.id = ?
            `,
            args: [...ids.flatMap((playerId, i) => [playerId, i < 5 ? 'blue' : 'red', positions[i % 5]]), id],
        },
    ];
};
