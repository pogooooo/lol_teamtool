import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../functions/api/[[path]].js';

// Pages 핸들러와 실제 SQL을 메모리 SQLite로 검사한다. 운영 DB나 로컬 기록 파일은 열지 않는다.
const fixture = (t) => {
    const db = new DatabaseSync(':memory:');
    t.after(() => db.close());
    db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
    db.exec(`
        INSERT INTO groups (id,name,join_code,created_at) VALUES ('g','내전','JOIN',1), ('other','다른 그룹','OTHER',1);
        INSERT INTO memberships VALUES ('member','g',1);
        INSERT INTO players VALUES ('other-player','other','별');
    `);
    const player = db.prepare("INSERT INTO players VALUES (?, 'g', ?)");
    for (let i = 0; i < 10; i++) player.run(String(i), '참가자' + i);
    const DB = {
        prepare: sql => ({
            bind: (...args) => ({
                all: () => ({ results: db.prepare(sql).all(...args) }),
                run: () => ({ meta: db.prepare(sql).run(...args) }),
            }),
        }),
        batch: statements => {
            db.exec('BEGIN');
            try {
                const result = statements.map(s => s.run());
                db.exec('COMMIT');
                return result;
            } catch (error) {
                db.exec('ROLLBACK');
                throw error;
            }
        },
    };
    const post = (body, client = 'member', route = 'manual-matches') =>
        onRequest({
            env: { DB },
            request: new Request('https://example.test/api/groups/g/' + route, {
                method: 'POST', headers: { 'X-Client-Id': client }, body: JSON.stringify(body),
            }),
        });
    return { db, post };
};

const game = {
    blue: ['0','1','2','3','4'], red: ['5','6','7','8','9'],
    winningSide: 'red', gameStart: Date.parse('2025-01-10T21:30:00+09:00'),
};

test('직접 기록은 한 번만 저장되고 포인트나 임의의 원본 필드는 반영되지 않는다', async t => {
    const { db, post } = fixture(t);
    const response = await post({ ...game, source: 'riot', id: 'fake', participants: [] });
    assert.equal(response.status, 201);
    const { id } = await response.json();
    const match = db.prepare('SELECT * FROM matches').get();
    assert.equal(match.id, id);
    assert.notEqual(id, 'fake');
    assert.equal(match.source, 'manual');
    assert.equal(match.winning_side, 'red');
    assert.equal((await post({ ...game, gameStart: game.gameStart + 59999 })).status, 409);
    const players = db.prepare('SELECT * FROM match_participants ORDER BY player_id').all();
    assert.equal(players.length, 10);
    players.forEach((p, i) => {
        assert.equal(p.match_id, id);
        assert.equal(p.riot_id, '참가자' + i);
        assert.equal(p.side, i < 5 ? 'blue' : 'red');
        assert.equal(p.position, ['탑','정글','미드','원딜','서포터'][i % 5]);
        assert.equal(p.champion, '');
        assert.equal(p.kills, 0);
    });
    assert.equal((await post({ ...game, gameStart: game.gameStart + 60000 })).status, 201);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM match_rewards').get().n, 0);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM point_log').get().n, 0);
});

test('비회원, 다른 그룹 참가자, 중복 명단, 잘못된 시각·승리 팀, 데모 저장을 거절한다', async t => {
    const { db, post } = fixture(t);
    for (const client of ['', 'outsider']) assert.equal((await post(game, client)).status, 403);
    for (const fields of [
        { blue: [] }, { red: [...game.red.slice(1), '0'] }, { blue: [...game.blue.slice(1), 'other-player'] },
        { winningSide: 'green' }, { gameStart: 0 }, { gameStart: Date.now() + 60000 }, { gameStart: '123' },
    ]) assert.equal((await post({ ...game, ...fields })).status, 400);
    assert.equal((await post(game, 'member', 'matches')).status, 410);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM matches').get().n, 0);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM match_participants').get().n, 0);
});
