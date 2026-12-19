import { useEffect, useMemo, useRef } from 'react';
import styled from 'styled-components';
import { gsap } from 'gsap';
import { GOLD_LIGHT, GOLD_MID, GOLD_DARK, pacRun, pacChomp, poroLick, eyeGlow, eyeAura, chipSpin } from './frameStyles';

// 개발 콘솔 디버깅용 (숨김 탭에서는 rAF가 멈춰 수동 틱이 필요할 때가 있다)
if (import.meta.env.DEV) (window as unknown as { gsap: typeof gsap }).gsap = gsap;

/* ===================== FrameLayer (GSAP 물리 기반 연출) ===================== */

const reducedMotion = () =>
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/*
 * 안개 — 실제 안개처럼 옆으로 천천히 흘러간다.
 * 각 덩이는 납작하게 눌린 채 저마다의 속도로 지나가고, 가장자리 마스크에서 자연히 옅어진다.
 */
const FogFx = () => {
    const ref = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const host = ref.current;
        if (!host || reducedMotion()) return;
        const ctx = gsap.context(() => {
            Array.from(host.children).forEach((node, i) => {
                const wisp = node as HTMLElement;
                const w = () => (host.clientWidth || 120);
                gsap.timeline({ repeat: -1, repeatRefresh: true, delay: i * 2.3 })
                    .fromTo(wisp,
                        {
                            x: () => -w() * 0.5,
                            y: () => gsap.utils.random(-4, 8),
                            scaleX: () => gsap.utils.random(1.3, 2.1),
                            scaleY: () => gsap.utils.random(0.5, 0.9),
                            opacity: () => gsap.utils.random(0.55, 0.85),
                        },
                        {
                            x: () => w() * 1.2,
                            y: () => gsap.utils.random(-6, 6),
                            duration: () => gsap.utils.random(7, 13),
                            ease: 'none',
                        });
            });
        }, host);
        return () => ctx.revert();
    }, []);
    return (
        <EdgeFadeHost ref={ref} $axis="x" aria-hidden>
            <i className="wisp" /><i className="wisp" /><i className="wisp" />
        </EdgeFadeHost>
    );
};

/*
 * 눈 — 실제 눈송이처럼 좌우로 살랑이며 떨어진다.
 * 낙하(등속)와 흔들림(사인)을 분리해 크기·속도·진폭이 전부 제각각.
 */
const SnowFx = () => {
    const ref = useRef<HTMLSpanElement>(null);
    const flakes = useMemo(() => Array.from({ length: 7 }, () => ({
        left: 5 + Math.random() * 90,
        size: 2.5 + Math.random() * 2.5,
    })), []);
    useEffect(() => {
        const host = ref.current;
        if (!host || reducedMotion()) return;
        const ctx = gsap.context(() => {
            Array.from(host.children).forEach(node => {
                const f = node as HTMLElement;
                const h = () => (host.clientHeight || 40) + 16;
                gsap.fromTo(f, { y: -10 }, {
                    y: () => h(),
                    duration: () => gsap.utils.random(3.2, 6.5),
                    delay: () => gsap.utils.random(0, 3),
                    ease: 'none',
                    repeat: -1,
                    repeatRefresh: true,
                });
                gsap.to(f, {
                    x: () => gsap.utils.random(5, 13),
                    duration: () => gsap.utils.random(0.8, 1.5),
                    ease: 'sine.inOut',
                    yoyo: true,
                    repeat: -1,
                });
            });
        }, host);
        return () => ctx.revert();
    }, []);
    return (
        <EdgeFadeHost ref={ref} $axis="y" aria-hidden>
            {flakes.map((f, i) => (
                <i key={i} className="flake" style={{ left: `${f.left}%`, width: f.size, height: f.size }} />
            ))}
        </EdgeFadeHost>
    );
};

/*
 * 불티 — 실제 불티처럼 뜨겁게 솟았다가 흔들리며 사그라든다.
 * 초반에 빠르게 떠오르고(감속), 좌우로 요동치며, 밝기가 가늘게 떨린다.
 */
const EmberFx = () => {
    const ref = useRef<HTMLSpanElement>(null);
    const embers = useMemo(() => Array.from({ length: 6 }, () => ({
        left: 8 + Math.random() * 84,
        size: 3 + Math.random() * 2.5,
    })), []);
    useEffect(() => {
        const host = ref.current;
        if (!host || reducedMotion()) return;
        const ctx = gsap.context(() => {
            Array.from(host.children).forEach(node => {
                const e = node as HTMLElement;
                const h = () => (host.clientHeight || 40) + 14;
                gsap.fromTo(e, { y: 6, scale: 1 }, {
                    y: () => -h(),
                    scale: 0.25,
                    duration: () => gsap.utils.random(1.3, 2.4),
                    delay: () => gsap.utils.random(0, 1.6),
                    ease: 'power1.out',
                    repeat: -1,
                    repeatRefresh: true,
                });
                gsap.to(e, {
                    x: () => gsap.utils.random(-7, 7),
                    duration: () => gsap.utils.random(0.25, 0.5),
                    ease: 'sine.inOut',
                    yoyo: true,
                    repeat: -1,
                    repeatRefresh: true,
                });
                gsap.to(e, {
                    opacity: () => gsap.utils.random(0.5, 1),
                    duration: 0.12,
                    ease: 'none',
                    yoyo: true,
                    repeat: -1,
                });
            });
        }, host);
        return () => ctx.revert();
    }, []);
    return (
        <EdgeFadeHost ref={ref} $axis="y" aria-hidden>
            {embers.map((e, i) => (
                <i key={i} className="ember" style={{ left: `${e.left}%`, width: e.size, height: e.size }} />
            ))}
        </EdgeFadeHost>
    );
};

/*
 * 꽃잎 — 실제 벚꽃잎처럼 팔랑인다.
 * 넓게 흔들리는 진자 운동 + 지면과 나란히 뒤집히는 플러터 + 느린 낙하.
 */
const PetalFx = () => {
    const ref = useRef<HTMLSpanElement>(null);
    const petals = useMemo(() => Array.from({ length: 6 }, () => ({
        left: 4 + Math.random() * 88,
    })), []);
    useEffect(() => {
        const host = ref.current;
        if (!host || reducedMotion()) return;
        const ctx = gsap.context(() => {
            Array.from(host.children).forEach(node => {
                const pt = node as HTMLElement;
                const h = () => (host.clientHeight || 40) + 16;
                gsap.fromTo(pt, { y: -10, rotation: () => gsap.utils.random(0, 360) }, {
                    y: () => h(),
                    rotation: () => `+=${gsap.utils.random(120, 300)}`,
                    duration: () => gsap.utils.random(4, 7.5),
                    delay: () => gsap.utils.random(0, 3.5),
                    ease: 'none',
                    repeat: -1,
                    repeatRefresh: true,
                });
                gsap.to(pt, {
                    x: () => gsap.utils.random(10, 20),
                    duration: () => gsap.utils.random(0.9, 1.5),
                    ease: 'sine.inOut',
                    yoyo: true,
                    repeat: -1,
                });
                gsap.to(pt, {
                    scaleY: 0.35,
                    duration: () => gsap.utils.random(0.35, 0.6),
                    ease: 'sine.inOut',
                    yoyo: true,
                    repeat: -1,
                });
            });
        }, host);
        return () => ctx.revert();
    }, []);
    return (
        <EdgeFadeHost ref={ref} $axis="y" aria-hidden>
            {petals.map((f, i) => <i key={i} className="petal" style={{ left: `${f.left}%` }} />)}
        </EdgeFadeHost>
    );
};

/*
 * 번개 — 실제 낙뢰처럼 친다.
 * 매번 다른 위치에서 다른 지그재그 경로가 생성되고, 본줄기 + 가지가
 * 몇 번 되받아치듯(리턴 스트로크) 번쩍인 뒤 잔광을 남기고 사라진다.
 */
const BoltFx = () => {
    const ref = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const host = ref.current;
        if (!host || reducedMotion()) return;
        const svg = host.querySelector('svg') as SVGSVGElement | null;
        const main = host.querySelector('.bolt-main') as SVGPolylineElement | null;
        const branch = host.querySelector('.bolt-branch') as SVGPolylineElement | null;
        const glow = host.querySelector('.bolt-glow') as HTMLElement | null;
        if (!svg || !main || !branch || !glow) return;

        let call: gsap.core.Tween | null = null;
        const strike = () => {
            const w = host.clientWidth || 120;
            const h = host.clientHeight || 34;
            svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

            // 본줄기 — 위에서 아래로, 계단식 지그재그
            let x = gsap.utils.random(w * 0.15, w * 0.85);
            let y = -3;
            const pts: string[] = [`${x},${y}`];
            const steps = 4 + Math.floor(Math.random() * 3);
            for (let i = 0; i < steps; i += 1) {
                x = gsap.utils.clamp(4, w - 4, x + gsap.utils.random(-w * 0.16, w * 0.16));
                y += (h + 6) / steps;
                pts.push(`${x},${y}`);
            }
            main.setAttribute('points', pts.join(' '));

            // 가지 — 본줄기 중간에서 짧게 갈라진다
            const [bx, by] = pts[Math.floor(pts.length / 2)].split(',').map(Number);
            const dir = Math.random() < 0.5 ? -1 : 1;
            branch.setAttribute('points', [
                `${bx},${by}`,
                `${bx + dir * gsap.utils.random(6, 14)},${by + gsap.utils.random(3, 7)}`,
                `${bx + dir * gsap.utils.random(12, 22)},${by + gsap.utils.random(8, 14)}`,
            ].join(' '));
            glow.style.left = `${(bx / w) * 100}%`;

            // 리턴 스트로크: 확 밝아졌다 → 살짝 죽었다 → 다시 번쩍 → 잔광
            gsap.timeline()
                .set([main, branch], { opacity: 0 })
                .to([main, branch], { opacity: 1, duration: 0.02 })
                .to([main, branch], { opacity: 0.25, duration: 0.05 })
                .to([main, branch], { opacity: 1, duration: 0.02 })
                .to([main, branch], { opacity: 0.15, duration: 0.06 })
                .to([main, branch], { opacity: 0.8, duration: 0.03 })
                .to([main, branch], { opacity: 0, duration: 0.22, ease: 'power2.out' });
            gsap.timeline()
                .set(glow, { opacity: 0 })
                .to(glow, { opacity: 0.85, duration: 0.04 })
                .to(glow, { opacity: 0, duration: 0.4, ease: 'power2.out' });

            call = gsap.delayedCall(gsap.utils.random(1.2, 3.6), strike);
        };
        call = gsap.delayedCall(gsap.utils.random(0.3, 1.2), strike);
        return () => { call?.kill(); gsap.killTweensOf([main, branch, glow]); };
    }, []);
    return (
        <BoltHost ref={ref} aria-hidden>
            <i className="bolt-glow" />
            <svg preserveAspectRatio="none">
                <polyline className="bolt-branch" fill="none" stroke="#C9A4FF" strokeWidth="1.1" strokeLinejoin="round" opacity="0" />
                <polyline className="bolt-main" fill="none" stroke="#E9DBFF" strokeWidth="1.7" strokeLinejoin="round" opacity="0" />
            </svg>
        </BoltHost>
    );
};

/*
 * 공허의 눈 — 실제 눈처럼 움직인다.
 * 동공이 이따금 빠르게 다른 곳을 향하고(단속 운동), 가끔 깜빡인다.
 */
const VoidEyeFx = () => {
    const ref = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const host = ref.current;
        if (!host || reducedMotion()) return;
        const pupil = host.querySelector('.fx-pupil') as HTMLElement | null;
        if (!pupil) return;
        let call: gsap.core.Tween | null = null;
        const look = () => {
            gsap.to(pupil, {
                x: gsap.utils.random(-5, 5),
                y: gsap.utils.random(-1, 1.5),
                duration: 0.09,
                ease: 'power3.out',
            });
            call = gsap.delayedCall(gsap.utils.random(0.5, 2.4), look);
        };
        call = gsap.delayedCall(0.8, look);
        return () => { call?.kill(); gsap.killTweensOf(pupil); };
    }, []);
    return (
        <FxHost ref={ref} aria-hidden>
            <i className="fx-eye-glow" />
            <i className="fx-eye"><i className="fx-pupil" /></i>
        </FxHost>
    );
};

/*
 * 바론 오라 — 보랏빛 김이 바닥에서 피어올라 위에서 흩어진다.
 * 컨테이너 안(overflow hidden)에서만 일어나 이름 밖으로 새지 않는다.
 */
const AuraFx = () => {
    const ref = useRef<HTMLSpanElement>(null);
    const puffs = useMemo(() => Array.from({ length: 5 }, () => ({
        left: 8 + Math.random() * 80,
        size: 12 + Math.random() * 12,
    })), []);
    useEffect(() => {
        const host = ref.current;
        if (!host || reducedMotion()) return;
        const ctx = gsap.context(() => {
            host.querySelectorAll('.aura-puff').forEach(node => {
                const puff = node as HTMLElement;
                const h = () => (host.clientHeight || 40) + 24;
                gsap.fromTo(puff, { y: 10, scale: 0.6 }, {
                    y: () => -h(),
                    scale: () => gsap.utils.random(1.05, 1.4),
                    duration: () => gsap.utils.random(2.2, 4),
                    delay: () => gsap.utils.random(0, 2.4),
                    ease: 'sine.out',
                    repeat: -1,
                    repeatRefresh: true,
                });
                gsap.to(puff, {
                    x: () => gsap.utils.random(-6, 6),
                    duration: () => gsap.utils.random(0.9, 1.6),
                    ease: 'sine.inOut',
                    yoyo: true,
                    repeat: -1,
                });
            });
        }, host);
        return () => ctx.revert();
    }, []);
    return (
        <EdgeFadeHost ref={ref} $axis="y" aria-hidden>
            <i className="aura-base" />
            {puffs.map((f, i) => (
                <i key={i} className="aura-puff" style={{ left: `${f.left}%`, width: f.size, height: f.size }} />
            ))}
        </EdgeFadeHost>
    );
};

/*
 * 포로의 숨결 — 롤 포로처럼 귀엽게.
 * 흰 털뭉치가 테두리를 복슬복슬 감싸고, 위에는 작은 뿔 두 개,
 * 아래 가운데에서 분홍 혓바닥이 이따금 낼름거린다.
 */
const PoroFx = () => (
    <FxHost aria-hidden>
        <i className="poro-horn l" />
        <i className="poro-horn r" />
        <i className="poro-tongue" />
    </FxHost>
);

/**
 * 프레임별 추가 레이어.
 * 상점 미리보기에서는 렌더하지 않아 "간략한 테두리"만 보인다.
 */
export const FrameLayer = ({ frame }: { frame?: string | null }) => {
    if (!frame) return null;

    switch (frame) {
        case 'frame_shadow': return <FogFx />;
        case 'frame_pixel': return <FxHost aria-hidden><span className="fx-pac" /></FxHost>;
        case 'frame_fire': return <EmberFx />;
        case 'frame_ice': return <SnowFx />;
        case 'frame_poro': return <PoroFx />;
        case 'frame_baron': return <AuraFx />;
        case 'frame_money':
            return (
                <FxHost aria-hidden>
                    {[0, 1, 2].map(i => (
                        <i key={i} className="fx-chip" style={{
                            left: i === 0 ? '-6px' : i === 1 ? '50%' : 'auto',
                            right: i === 2 ? '-6px' : 'auto',
                            top: i === 1 ? '-8px' : '50%',
                            transform: i === 1 ? 'translateX(-50%)' : 'translateY(-50%)',
                            animationDelay: `${i * 0.4}s`,
                        }} />
                    ))}
                </FxHost>
            );
        case 'frame_sakura': return <PetalFx />;
        case 'frame_lightning': return <BoltFx />;
        case 'frame_void': return <VoidEyeFx />;
        default: return null;
    }
};

/* ===================== 레이어 스타일 ===================== */

/** 파티클이 가장자리에서 자연히 옅어지는 마스크 호스트 */
const EdgeFadeHost = styled.span.attrs({ 'data-fx': '' } as Record<string, string>)<{ $axis: 'x' | 'y' }>`
    position: absolute;
    inset: 0;
    overflow: hidden;
    border-radius: inherit;
    pointer-events: none;
    -webkit-mask-image: ${({ $axis }) => ($axis === 'x'
        ? 'linear-gradient(90deg, transparent, #000 16%, #000 84%, transparent)'
        : 'linear-gradient(180deg, transparent, #000 20%, #000 80%, transparent)')};
    mask-image: ${({ $axis }) => ($axis === 'x'
        ? 'linear-gradient(90deg, transparent, #000 16%, #000 84%, transparent)'
        : 'linear-gradient(180deg, transparent, #000 20%, #000 80%, transparent)')};

    .wisp {
        position: absolute;
        left: 0;
        top: 8%;
        width: 72%;
        height: 84%;
        border-radius: 50%;
        background: radial-gradient(50% 60% at 50% 50%, rgba(0, 0, 0, 0.92), rgba(0, 0, 0, 0) 70%);
        filter: blur(6px);
    }
    .flake {
        position: absolute;
        top: -8px;
        border-radius: 50%;
        background: #FFFFFF;
        box-shadow: 0 0 4px rgba(220, 245, 255, 0.9);
    }
    .ember {
        position: absolute;
        bottom: -4px;
        border-radius: 50%;
        background: radial-gradient(circle, #FFD9A0, #E25822 70%);
        box-shadow: 0 0 5px rgba(255, 140, 60, 0.9);
    }
    /* 바론 — 피어오르는 보라 김 + 바닥 발광 */
    .aura-puff {
        position: absolute;
        bottom: -8px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(164, 107, 255, 0.7), rgba(142, 91, 255, 0) 72%);
        filter: blur(4px);
    }
    .aura-base {
        position: absolute;
        left: 4%;
        right: 4%;
        bottom: -4px;
        height: 10px;
        border-radius: 50%;
        background: radial-gradient(50% 100% at 50% 100%, rgba(142, 91, 255, 0.55), transparent 75%);
        filter: blur(5px);
        opacity: 0.8;
        transition: opacity 0.25s ease;
    }

    .petal {
        position: absolute;
        top: -8px;
        width: 7px;
        height: 5px;
        border-radius: 62% 8% 62% 8%;
        background: linear-gradient(140deg, #FFD9E4, #FF9BB8);
        box-shadow: 0 0 3px rgba(255, 155, 184, 0.5);
    }
`;

/** 번개 호스트 — 살짝 위아래로 튀어나와 하늘에서 꽂히는 느낌 */
const BoltHost = styled.span.attrs({ 'data-fx': '' } as Record<string, string>)`
    position: absolute;
    inset: -5px -2px;
    pointer-events: none;
    overflow: visible;

    svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .bolt-main { filter: drop-shadow(0 0 4px #B07BFF) drop-shadow(0 0 10px #8E5BFF); }
    .bolt-branch { filter: drop-shadow(0 0 3px #8E5BFF); }
    .bolt-glow {
        position: absolute;
        top: -8px;
        width: 46px;
        height: 30px;
        margin-left: -23px;
        border-radius: 50%;
        background: radial-gradient(closest-side, rgba(176, 123, 255, 0.8), transparent 75%);
        filter: blur(6px);
        opacity: 0;
    }
`;

const FxHost = styled.span.attrs({ 'data-fx': '' } as Record<string, string>)`
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: visible;
    border-radius: inherit;

    /* 픽셀 — 팩맨 */
    .fx-pac {
        position: absolute;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: #FFE066;
        box-shadow: 0 0 6px rgba(255, 224, 102, 0.8);
        animation: ${pacRun} 5s linear infinite, ${pacChomp} 0.3s steps(2) infinite;
        z-index: 2;
    }

    /* 포로 — 털뭉치·뿔·혓바닥 */
    .poro-horn {
        position: absolute;
        top: -10px;
        width: 7px;
        height: 11px;
        background: linear-gradient(180deg, #B9906B, #7E5A3C);
        border: 1px solid #5E4128;
        z-index: 2;
    }
    .poro-horn.l { left: 22%; border-radius: 90% 30% 40% 40%; transform: rotate(-14deg); }
    .poro-horn.r { right: 22%; border-radius: 30% 90% 40% 40%; transform: rotate(14deg); }
    .poro-tongue {
        position: absolute;
        bottom: -9px;
        left: 50%;
        width: 9px;
        height: 12px;
        transform-origin: top center;
        background: linear-gradient(180deg, #FF9FB4, #F06A8A);
        border: 1px solid #D94F72;
        border-radius: 3px 3px 60% 60%;
        animation: ${poroLick} 5.5s ease-in-out infinite;
        z-index: 2;

        &::after {
            content: '';
            position: absolute;
            left: 50%;
            top: 2px;
            bottom: 2px;
            width: 1px;
            background: rgba(217, 79, 114, 0.65);
        }
    }

    /* 부 — 카지노 칩 */
    .fx-chip {
        position: absolute;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: repeating-conic-gradient(${GOLD_LIGHT} 0deg 22deg, ${GOLD_DARK} 22deg 44deg);
        border: 2px solid ${GOLD_MID};
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5), inset 0 0 0 2px rgba(255, 255, 255, 0.35);
        animation: ${chipSpin} 2.4s linear infinite;
        z-index: 2;
    }

    /* 공허 — 눈동자 */
    .fx-eye {
        position: absolute;
        top: -5px;
        left: 50%;
        transform: translateX(-50%);
        width: 24px;
        height: 12px;
        border-radius: 50%;
        overflow: hidden;
        background: radial-gradient(circle at 50% 50%, #1A0B2E 0 100%);
        border: 1px solid rgba(164, 107, 255, 0.6);
        box-shadow: 0 0 10px rgba(164, 107, 255, 0.85);
        animation: ${eyeGlow} 5s ease-in-out infinite;
        transition: transform 0.25s ease;
        z-index: 2;
    }
    .fx-pupil {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 9px;
        height: 9px;
        margin: -4.5px 0 0 -4.5px;
        border-radius: 50%;
        background: radial-gradient(circle at 42% 38%, #F0E4FF 0 22%, #A46BFF 24% 55%, #4A1F80 60% 100%);
        box-shadow: 0 0 5px rgba(164, 107, 255, 1);
    }
    .fx-eye-glow {
        position: absolute;
        top: -14px;
        left: 50%;
        transform: translateX(-50%);
        width: 54px;
        height: 26px;
        border-radius: 50%;
        background: radial-gradient(closest-side, rgba(164, 107, 255, 0.7), transparent 75%);
        filter: blur(5px);
        animation: ${eyeAura} 3s ease-in-out infinite;
        opacity: 0.6;
        transition: opacity 0.25s ease;
    }

    @media (prefers-reduced-motion: reduce) {
        * { animation: none !important; }
    }
`;
