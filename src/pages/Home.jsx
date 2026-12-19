import { Link } from 'react-router-dom';
import {
    ArrowRight, BarChart3, Lightbulb, CalendarDays, Code2,
    MessagesSquare, ChartNoAxesCombined, FolderOpen, BriefcaseBusiness, PlayCircle,
} from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';

import Header from '../components/Header';
import heroImage from '../assets/메인화면/메인화면로고.png';
import laptopImage from '../assets/메인화면/메인화면노트북.png';
import '../styles/Home.css';
import heroLightImage from '../assets/메인화면/메인화면로고_light.png';
import laptopLightImage from '../assets/메인화면/메인화면노트북_light.png';

const highlights = [
    { Icon: BarChart3, title: 'AI 면접 평가', description: '답변을 분석하고\n점수를 확인하세요' },
    { Icon: Lightbulb, title: '맞춤형 피드백', description: '약점을 보완하고\n개선할 수 있어요' },
    { Icon: CalendarDays, title: '면접 기록 관리', description: '성장 과정을\n한눈에 확인하세요' },
];

const features = [
    { Icon: Code2, title: '기술면접 연습', description: 'IT 직무별 질문으로\n실전처럼 연습' },
    { Icon: MessagesSquare, title: 'AI 피드백', description: '답변의 강점과 약점을 분석해\n구체적인 개선안 제공' },
    { Icon: ChartNoAxesCombined, title: '면접 결과 분석', description: '점수와 평가 결과로\n실력을 객관적으로 확인' },
    { Icon: FolderOpen, title: '면접 기록 관리', description: '연습한 답변과 피드백을\n저장하고 성장 추적' },
];

const steps = [
    { Icon: BriefcaseBusiness, title: '직무 선택', description: '희망하는 IT 직무를 선택해요' },
    { Icon: PlayCircle, title: '면접 연습', description: '면접 질문에 답변을 진행해요' },
    { Icon: ChartNoAxesCombined, title: '피드백 확인', description: 'AI 평가와 개선 피드백을 받아요' },
];

function Home() {
    const homeRef = useRef(null);

    // 스크롤에 따른 컴포넌트 등장 효과
    useLayoutEffect(() => {
        if (
            !homeRef.current ||
            !('IntersectionObserver' in window) ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) return;

        const elements = homeRef.current.querySelectorAll(`
            .home-highlight,
            .home-section-heading,
            .home-feature-card,
            .home-step-card,
            .home-cta-content,
            .home-cta-image
        `);

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('home-reveal-visible');

                        // 한 번만 실행
                        observer.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.12
            }
        );

        elements.forEach(element => {
            element.classList.add('home-reveal');
            observer.observe(element);
        });

        return () => {
            observer.disconnect();

            elements.forEach(element => {
                element.classList.remove(
                    'home-reveal',
                    'home-reveal-visible'
                );
            });
        };
    }, []);


    return (
        <>
            <Header />

            <main className="home" ref={homeRef}>
                <section className="home-hero">
                    <div className="home-hero-content">
                        <h1 className="home-hero-title">
                            AI와 함께하는<br />
                            <span>더 스마트한</span> 면접 준비
                        </h1>
                        <p className="home-hero-description">
                            실전 같은 기술면접, 지금 바로 시작해보세요.
                        </p>

                        <div className="home-hero-buttons">
                            <Link to="/interview" className="home-start-btn">
                                면접 시작하기 <ArrowRight size={19} />
                            </Link>
                            <a href="#home-features" className="home-more-btn">
                                서비스 더보기
                            </a>
                        </div>
                    </div>

                    <div className="home-hero-image">
                        <img
                            className="home-image-dark"
                            src={heroImage}
                            alt="빛나는 코드 그래픽"
                        />

                        <img
                            className="home-image-light"
                            src={heroLightImage}
                            alt="빛나는 코드 그래픽"
                        />
                    </div>
                </section>

                <div className="home-content">
                    <section className="home-highlights" aria-label="주요 서비스">
                        {highlights.map(({ Icon, title, description }) => (
                            <div className="home-highlight" key={title}>
                                <Icon size={36} strokeWidth={1.8} aria-hidden="true" />
                                <h2>{title}</h2>
                                <p>{description}</p>
                            </div>
                        ))}
                    </section>

                    <section id="home-features" className="home-features">
                        <div className="home-section-heading">
                            <span className="home-section-label">InterMate 주요 기능</span>
                            <h2>면접 준비에 필요한 <span>모든 것</span></h2>
                            <p>질문 연습부터 AI 피드백, 기록 관리까지 한 곳에서</p>
                        </div>
                        <div className="home-feature-grid">
                            {features.map(({ Icon, title, description }) => (
                                <article className="home-feature-card" key={title}>
                                    <div className="home-feature-icon"><Icon size={33} strokeWidth={1.8} aria-hidden="true" /></div>
                                    <h3>{title}</h3>
                                    <p>{description}</p>
                                </article>
                            ))}
                        </div>
                    </section>

                    <section className="home-guide">
                        <div className="home-section-heading">
                            <span className="home-section-label">이용 방법</span>
                            <h2>단 3단계로 시작하는 <span>면접 연습</span></h2>
                        </div>

                        <div className="home-step-grid">
                            {steps.map(({ Icon, title, description }, index) => (
                                <article className="home-step-card" key={title}>
                                    <span className="home-step-number">{index + 1}</span>
                                    <Icon size={33} strokeWidth={1.8} aria-hidden="true" />
                                    <h3>{title}</h3>
                                    <p>{description}</p>
                                    {index < steps.length - 1 && <ArrowRight className="home-step-arrow" size={24} aria-hidden="true" />}
                                </article>
                            ))}
                        </div>
                    </section>

                    <section className="home-cta">
                        <div className="home-cta-content">
                            <h2>지금, <span>InterMate</span>로<br />면접 실력을 키워보세요</h2>
                            <p>AI와 함께 더 체계적이고 효율적으로<br />면접을 준비할 수 있습니다.</p>
                            <Link to="/interview" className="home-start-btn">
                                지금 바로 시작하기 <ArrowRight size={19} />
                            </Link>
                        </div>
                        <div className="home-cta-image">
                            <img
                                className="home-image-dark"
                                src={laptopImage}
                                alt="예시 면접 결과 대시보드가 표시된 노트북"
                            />

                            <img
                                className="home-image-light"
                                src={laptopLightImage}
                                alt="예시 면접 결과 대시보드가 표시된 노트북"
                            />

                            {/* 원본 시안 이미지에 포함된 이전 서비스명을 화면에서 보정 */}
                            <span className="home-image-brand" aria-hidden="true">
                                InterMate
                            </span>
                        </div>
                    </section>
                </div>
            </main>
        </>
    );
}

export default Home;
