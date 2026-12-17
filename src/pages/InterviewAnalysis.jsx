import { useEffect } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Brain, CheckCircle, LoaderCircle, ChartNoAxesColumnIncreasing } from 'lucide-react';
import Header from '../components/Header';
import { useAuth } from '../hooks/useAuth';
import '../styles/InterviewAnalysis.css';

// 화면 테스트 전용 설정. 실제 API 연동 후 제거한다.
const ALLOW_ANALYSIS_PREVIEW = true;
const PREVIEW_WAIT_MS = 3000;

function AnalysisContent({ result, isPreview }) {
    const navigate = useNavigate();

    // 테스트 답변만 잠시 대기 후 결과화면으로 전달한다.
    // 실제 연동 시 서버의 채점 완료 상태를 확인한 후 이동하도록 교체한다.
    useEffect(() => {
        if (isPreview) return;

        const timeout = window.setTimeout(() => {
            navigate('/interview/result', {
                replace: true,
                state: { result },
            });
        }, PREVIEW_WAIT_MS);

        return () => window.clearTimeout(timeout);
    }, [isPreview, navigate, result]);

    return (
        <>
            <Header />
            <main className="analysis-page">
                <div className="analysis-steps" aria-label="면접 진행 단계">
                    <div className="analysis-step is-complete">
                        <span><CheckCircle size={22} /></span>
                        <p>면접 설정</p>
                    </div>
                    <div className="analysis-step is-complete">
                        <span><CheckCircle size={22} /></span>
                        <p>면접 진행</p>
                    </div>
                    <div className="analysis-step is-current" aria-current="step">
                        <span>3</span>
                        <p>결과 확인</p>
                    </div>
                </div>

                <section className="analysis-card" aria-labelledby="analysis-title">
                    <div className="analysis-symbol" aria-hidden="true">
                        <div className="analysis-spinner" />
                        <Brain size={45} strokeWidth={1.7} />
                    </div>

                    <h1 id="analysis-title">AI 답변 분석 중</h1>
                    <p className="analysis-description">
                        면접 답변을 분석하고 피드백을 준비하는 단계입니다.
                    </p>

                    <div className="analysis-progress" role="progressbar" aria-label="분석 대기">
                        <span />
                    </div>

                    <div className="analysis-status" role="status">
                        <div>
                            <CheckCircle className="analysis-complete-icon" size={21} />
                            <span>면접 답변 제출</span>
                            <strong>완료</strong>
                        </div>
                        <div className="is-current">
                            <LoaderCircle className="analysis-rotate" size={21} />
                            <span>답변 분석 및 피드백</span>
                            <strong>대기 중</strong>
                        </div>
                        <div>
                            <ChartNoAxesColumnIncreasing size={21} />
                            <span>면접 결과 확인</span>
                            <strong>대기</strong>
                        </div>
                    </div>

                    <p className="analysis-test-note">
                        {isPreview
                            ? '화면 확인용 미리보기입니다. 실제 AI 분석을 수행하지 않습니다.'
                            : '개발용 테스트입니다. 실제 채점 없이 잠시 후 결과화면으로 이동합니다.'}
                    </p>

                    {isPreview && (
                        <Link className="analysis-preview-link" to="/interview/result?preview=1">
                            결과화면 확인
                        </Link>
                    )}
                </section>
            </main>
        </>
    );
}

function InterviewAnalysis() {
    const location = useLocation();
    const { status } = useAuth();
    const result = location.state?.result;
    const isPreview = ALLOW_ANALYSIS_PREVIEW &&
        new URLSearchParams(location.search).get('preview') === '1';

    if (!isPreview && (!result?.settings || !Array.isArray(result.records) || !result.records.length)) {
        return <Navigate to="/interview" replace />;
    }

    if (status === 'loading') {
        return <><Header /><main className="analysis-page">로그인 상태 확인 중...</main></>;
    }

    if (status === 'guest' && !(ALLOW_ANALYSIS_PREVIEW && (isPreview || result?.settings.preview))) {
        return <Navigate to="/login" state={{ from: { pathname: '/interview' } }} replace />;
    }

    return <AnalysisContent result={result} isPreview={isPreview} />;
}

export default InterviewAnalysis;
