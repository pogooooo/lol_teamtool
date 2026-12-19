import { lazy, Suspense, useEffect, useState } from 'react';
import { ThemeProvider } from 'styled-components';

import {
    GlobalStyle,
    darkTheme,
    AppContainer,
    TabBar,
    TabButton,
    BuilderLayout,
    RecentSidePanel
} from './App.styles';

import ActionButtons from './components/ActionButtons';
import { AppHeader } from './components/AppHeader';
import { AppContextMenu } from './components/AppContextMenu';
import { TierPool } from './components/TierPool';
import { LaneDisplay } from './components/LaneDisplay';
import { PlayerInput } from './components/PlayerInput';
import { AprilFoolsChat } from './components/AprilFoolsChat';
import { TeamBuilderProvider, useTeamBuilderContext } from './hooks/useTeamBuilderLogic';
import { FeedbackModal } from './components/FeedbackModal';
import { RecentNamesList } from './components/RecentNames';
import { BuilderTips } from './components/BuilderTips';

const MatchHistory = lazy(() => import('./components/MatchHistory').then(m => ({ default: m.MatchHistory })));
const AuctionTab = lazy(() => import('./components/AuctionTab').then(m => ({ default: m.AuctionTab })));
const PointsTab = lazy(() => import('./components/PointsTab').then(m => ({ default: m.PointsTab })));
const LadderTab = lazy(() => import('./components/LadderTab').then(m => ({ default: m.LadderTab })));

// URL 분리: #/builder · #/records · #/auction · #/points · #/ladder (해시 라우팅 — 새로고침해도 탭 유지)
type View = 'builder' | 'demo' | 'history' | 'auction' | 'points' | 'ladder';
const viewFromHash = (): View =>
    window.location.hash.startsWith('#/records') ? 'history'
    : window.location.hash.startsWith('#/auction') ? 'auction'
    : window.location.hash.startsWith('#/points') ? 'points'
    : window.location.hash.startsWith('#/ladder') ? 'ladder'
    : window.location.hash === '#/demo' ? 'demo'
    : 'builder';

const HASH: Record<View, string> = {
    builder: '#/builder', demo: '#/demo', history: '#/records', auction: '#/auction',
    points: '#/points', ladder: '#/ladder',
};

const Builder = () => {
    const { allPlayers, recentNames } = useTeamBuilderContext();
    const empty = !allPlayers.length;
    return (
        <BuilderLayout data-empty={empty}>
            <AppContextMenu />
            <div className="main">
                <TierPool />
                <PlayerInput />
                {!empty && <><LaneDisplay /><ActionButtons /></>}
            </div>
            {!empty && <RecentSidePanel>
                <h4>최근 이름</h4>
                <RecentNamesList />
                <BuilderTips />
            </RecentSidePanel>}
            {empty && recentNames.length > 0 && (
                <details>
                    <summary>최근 이름에서 추가하기 ({recentNames.length}명)</summary>
                    <RecentNamesList />
                </details>
            )}
        </BuilderLayout>
    );
};

const App = () => {
    const [view, setView] = useState<View>(viewFromHash);
    const [showFeedback, setShowFeedback] = useState(false);

    useEffect(() => {
        const onHashChange = () => {
            if (window.location.hash === '#teamtool-info') return;
            setView(viewFromHash());
            window.scrollTo(0, 0);
        };
        const link = document.getElementById('feedback');
        const onFeedback = (event: MouseEvent) => {
            event.preventDefault();
            setShowFeedback(true);
        };
        link?.addEventListener('click', onFeedback);
        window.addEventListener('hashchange', onHashChange);
        return () => {
            link?.removeEventListener('click', onFeedback);
            window.removeEventListener('hashchange', onHashChange);
        };
    }, []);

    const go = (next: View) => { window.location.hash = HASH[next]; };

    return (
        <ThemeProvider theme={darkTheme}>
            <GlobalStyle />
            <TeamBuilderProvider paused={view === 'demo'}>
                {view !== 'demo' && <AprilFoolsChat />}
                <AppContainer data-view={view === 'demo' ? 'builder' : view} data-demo={view === 'demo'}>
                    <TabBar aria-label="내전 도구">
                        <TabButton
                            $active={view === 'builder' || view === 'demo'}
                            onClick={() => go('builder')}
                        >
                            팀 빌더
                        </TabButton>
                        <TabButton
                            $active={view === 'history'}
                            onClick={() => go('history')}
                        >
                            내전 기록
                        </TabButton>
                        <TabButton
                            $active={view === 'auction'}
                            onClick={() => go('auction')}
                        >
                            경매
                        </TabButton>
                        <TabButton $active={view === 'points'} onClick={() => go('points')}>포인트</TabButton>
                        <TabButton $active={view === 'ladder'} onClick={() => go('ladder')}>운세·사다리</TabButton>
                        {/* 그룹 배지 + 테마 버튼 — 탭 바 오른쪽 인라인 배치 */}
                        {view !== 'demo' && <AppHeader />}
                    </TabBar>

                    <Suspense fallback={<p role="status">화면을 불러오는 중입니다…</p>}>
                        {view === 'demo' ? (
                            <TeamBuilderProvider demo>
                                <AppContextMenu />
                                <TierPool />
                                <LaneDisplay />
                            </TeamBuilderProvider>
                        ) : view === 'builder' ? (
                            <Builder />
                        ) : view === 'history' ? (
                            <MatchHistory />
                        ) : view === 'auction' ? (
                            <AuctionTab />
                        ) : view === 'points' ? (
                            <PointsTab />
                        ) : (
                            <LadderTab />
                        )}
                    </Suspense>
                </AppContainer>
            </TeamBuilderProvider>

            {showFeedback && <FeedbackModal onClose={() => setShowFeedback(false)} />}
        </ThemeProvider>
    );
};

export default App;
