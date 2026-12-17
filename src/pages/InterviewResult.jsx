import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
    CalendarDays, BriefcaseBusiness, ChartNoAxesColumnIncreasing, RotateCcw,
    Bookmark, MessageSquare, Sprout, ChevronRight, UserRound, Sparkles,
    ThumbsUp, Target,
} from 'lucide-react';
import Header from '../components/Header';
import { useAuth } from '../hooks/useAuth';
import '../styles/InterviewResult.css';

// 디자인 확인 전용. 배포 전 false로 변경한다.
const ALLOW_RESULT_PREVIEW = true;

const previewResult = {
    settings: {
        categoryName: '프론트엔드',
        subcategoryName: 'React',
        difficulty: 'intermediate',
        difficultyLabel: '중급',
        preview: true,
    },
    completedAt: '2026-12-17T10:00:00+09:00',
    records: [
        { questionId: 1, question: 'React의 가상 DOM(Virtual DOM)이 무엇이고, 사용하는 이유는 무엇인가요?', answer: '가상 DOM은 화면의 변경 사항을 비교하여 실제 DOM에 필요한 부분을 반영하는 방식입니다.' },
        { questionId: 2, question: 'React에서 상태 관리란 무엇인가요?', answer: '상태는 컴포넌트가 화면에 표시하는 데이터입니다.' },
        { questionId: 3, question: 'React의 성능 최적화에는 어떤 방법이 있나요?', answer: '' },
    ],
};

const tabs = [
    { id: 'summary', label: '결과 요약', Icon: ChartNoAxesColumnIncreasing },
    { id: 'detail', label: '질문별 상세', Icon: MessageSquare },
    { id: 'growth', label: '성장 포인트', Icon: Sprout },
];

const analysisLabels = ['이해도', '논리성', '구체성', '전달력', '구조화'];

function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    const pad = number => String(number).padStart(2, '0');
    return date.getFullYear() + '.' + pad(date.getMonth() + 1) + '.' +
        pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

// 평가 데이터가 없는 상태에서는 점수나 AI 피드백을 임의로 생성하지 않는다.
function AnswerAnalysis() {
    return (
        <aside className="result-panel result-analysis">
            <h2><ChartNoAxesColumnIncreasing size={23} /> 답변 분석</h2>
            <div className="result-radar" role="img" aria-label="평가 점수 미연동">
                <div className="result-radar-grid" aria-hidden="true">
                    {[100, 75, 50, 25].map(size => (
                        <div key={size} className="result-radar-ring" style={{ width: size + '%', height: size + '%' }} />
                    ))}
                </div>
                {analysisLabels.map((label, i) => (
                    <div key={label} className={'result-radar-label result-radar-label-' + i}>
                        {label}<span>—</span>
                    </div>
                ))}
                <span className="result-radar-empty">평가 미연동</span>
            </div>
            <div className="result-insight result-strength">
                <span><ThumbsUp size={18} /> 강점</span>
                <p>AI 채점 연동 후 확인할 수 있습니다.</p>
            </div>
            <div className="result-insight result-improve">
                <span><Target size={18} /> 보완 포인트</span>
                <p>AI 채점 연동 후 확인할 수 있습니다.</p>
            </div>
        </aside>
    );
}

function QuestionDetail({ records }) {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const record = records[selectedIndex];

    return (
        <div className="result-detail-grid">
            <aside className="result-panel result-questions">
                <div className="result-question-heading">
                    <h2>질문 목록</h2>
                    <span>총 {records.length}문항</span>
                </div>
                <div className="result-question-list">
                    {records.map((item, index) => (
                        <button key={item.questionId} type="button"
                            className={'result-question-button' + (selectedIndex === index ? ' is-active' : '')}
                            aria-pressed={selectedIndex === index}
                            onClick={() => setSelectedIndex(index)}>
                            <span className="result-question-number">Q{index + 1}</span>
                            <span className="result-question-text">{item.question}</span>
                            <span className="result-score-small">—</span>
                            <ChevronRight size={17} />
                        </button>
                    ))}
                </div>
            </aside>

            <section className="result-panel result-answer">
                <div className="result-answer-heading">
                    <span className="result-question-number">Q{selectedIndex + 1}</span>
                    <h2>{record.question}</h2>
                    <span className="result-score-small">—</span>
                </div>
                <div className="result-answer-section">
                    <h3><UserRound size={21} /> 내 답변</h3>
                    <p className="result-answer-box">{record.answer || '제출된 답변이 없습니다.'}</p>
                    {record.reason === 'timeout' && <small>제한시간 종료로 자동 제출되었습니다.</small>}
                </div>
                <div className="result-answer-section">
                    <h3><Sparkles size={21} /> AI 피드백</h3>
                    <div className="result-feedback-box">AI 채점 API 연동 후 피드백을 확인할 수 있습니다.</div>
                </div>
            </section>

            <AnswerAnalysis />
        </div>
    );
}

function ResultSummary({ records }) {
    const answered = records.filter(item => item.answer.trim()).length;
    return (
        <section className="result-panel result-summary">
            <h2>결과 요약</h2>
            <div className="result-summary-grid">
                <div><span>전체 질문</span><strong>{records.length}문항</strong></div>
                <div><span>답변한 질문</span><strong>{answered}문항</strong></div>
                <div><span>미응답 질문</span><strong>{records.length - answered}문항</strong></div>
                <div><span>총점</span><strong>—</strong></div>
            </div>
            <p className="result-muted">AI 채점 API 연동 후 총점과 평가 결과가 표시됩니다.</p>
        </section>
    );
}

function ResultGrowth() {
    return (
        <section className="result-panel result-growth">
            <h2><Sprout size={24} /> 성장 포인트</h2>
            <div className="result-insight result-strength">
                <span><ThumbsUp size={19} /> 강점</span><p>AI 채점 연동 후 확인할 수 있습니다.</p>
            </div>
            <div className="result-insight result-improve">
                <span><Target size={19} /> 보완 포인트</span><p>AI 채점 연동 후 확인할 수 있습니다.</p>
            </div>
        </section>
    );
}

function ResultContent({ result, isSample }) {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('detail');
    const { settings, records, completedAt } = result;

    return (
        <>
            <Header />
            <main className="result-page">
                <div className="result-container">
                    <div className="result-heading">
                        <h1>면접 결과</h1>
                        <p>이번 면접 연습의 분석 결과를 확인해보세요.</p>
                    </div>
                    <p className="result-preview-note" role="status">
                        {isSample ? '시안 확인용 예시 데이터입니다.' : '테스트 면접 답변입니다.'}
                        {' '}실제 AI 평가 및 서버 기록 저장은 아직 연결되지 않았습니다.
                    </p>

                    <section className="result-overview">
                        <div className="result-overview-info">
                            <h2>{settings.categoryName} 기술면접 연습</h2>
                            <div className="result-meta">
                                <span><CalendarDays size={21} /> {formatDate(completedAt)}</span>
                                <span><BriefcaseBusiness size={21} /> {settings.categoryName}</span>
                                <span><ChartNoAxesColumnIncreasing size={21} /> {settings.difficultyLabel}</span>
                            </div>
                        </div>
                        <div className="result-total">
                            <span>총점</span>
                            <strong>—</strong>
                        </div>
                        <div className="result-actions">
                            <button type="button" className="result-secondary" disabled={isSample}
                                title={isSample ? "시안 확인용 예시에서는 재면접을 할 수 없습니다." : undefined}
                                onClick={() => navigate('/interview/progress', { state: { settings }, replace: true })}>
                                <RotateCcw size={20} /> 재면접
                            </button>
                            <button type="button" className="result-primary"
                                onClick={() => navigate('/mypage')}>
                                <Bookmark size={20} /> 마이페이지로 이동
                            </button>
                        </div>
                    </section>

                    <nav className="result-tabs" aria-label="면접 결과 보기">
                        {tabs.map(({ id, label, Icon }) => (
                            <button key={id} type="button" aria-pressed={activeTab === id}
                                className={activeTab === id ? 'is-active' : ''}
                                onClick={() => setActiveTab(id)}>
                                <Icon size={23} /> {label}
                            </button>
                        ))}
                    </nav>

                    {activeTab === 'summary' && <ResultSummary records={records} />}
                    {activeTab === 'detail' && <QuestionDetail records={records} />}
                    {activeTab === 'growth' && <ResultGrowth />}
                </div>
            </main>
        </>
    );
}

function InterviewResult() {
    const location = useLocation();
    const { status } = useAuth();
    const isSample = ALLOW_RESULT_PREVIEW && new URLSearchParams(location.search).get('preview') === '1';
    const result = isSample ? previewResult : location.state?.result;

    if (!result?.settings || !Array.isArray(result.records) || !result.records.length) {
        return <Navigate to="/interview" replace />;
    }
    if (status === 'loading') return <><Header /><main className="result-page">로그인 상태 확인 중...</main></>;
    if (status === 'guest' && !(ALLOW_RESULT_PREVIEW && result.settings.preview)) {
        return <Navigate to="/login" state={{ from: { pathname: '/interview' } }} replace />;
    }

    return <ResultContent key={location.key} result={result} isSample={isSample} />;
}

export default InterviewResult;
