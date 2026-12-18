import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
    CalendarDays, BriefcaseBusiness, ChartNoAxesColumnIncreasing, RotateCcw,
    Bookmark, MessageSquare, Sprout, ChevronRight, UserRound, Sparkles,
    ThumbsUp, Target, TriangleAlert,
} from 'lucide-react';
import Header from '../components/Header';
import { useAuth } from '../hooks/useAuth';
import { TIMEOUT_ANSWER, getInterview, retryInterview } from '../services/interviewApi';
import '../styles/InterviewResult.css';

const DIFFICULTY_LABELS = { BEGINNER: '초급', INTERMEDIATE: '중급', ADVANCED: '고급' };

const tabs = [
    { id: 'summary', label: '결과 요약', Icon: ChartNoAxesColumnIncreasing },
    { id: 'detail', label: '질문별 상세', Icon: MessageSquare },
    { id: 'growth', label: '성장 포인트', Icon: Sprout },
];

// 성장 포인트에 보여줄 항목 수
const GROWTH_LIMIT = 5;

function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    const pad = number => String(number).padStart(2, '0');
    return date.getFullYear() + '.' + pad(date.getMonth() + 1) + '.' +
        pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

// 서버 답변 목록에 화면용 번호를 붙인다. 꼬리 질문은 앞선 메인 질문 번호를 따른다 (Q2 → Q2-1)
function toRecords(answers) {
    let mainNumber = 0;
    let followUpNumber = 0;
    return answers.map(answer => {
        if (answer.followUp) {
            followUpNumber += 1;
        } else {
            mainNumber += 1;
            followUpNumber = 0;
        }
        return {
            ...answer,
            label: answer.followUp ? 'Q' + mainNumber + '-' + followUpNumber : 'Q' + mainNumber,
            timedOut: answer.answerText === TIMEOUT_ANSWER,
        };
    });
}

function FeedbackList({ items, empty }) {
    if (!items?.length) return <p className="result-muted">{empty}</p>;
    return (
        <ul className="result-feedback-list">
            {items.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
    );
}

function QuestionDetail({ records }) {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const record = records[selectedIndex];

    return (
        <div className="result-detail-grid is-two-column">
            <aside className="result-panel result-questions">
                <div className="result-question-heading">
                    <h2>질문 목록</h2>
                    <span>총 {records.length}문항</span>
                </div>
                <div className="result-question-list">
                    {records.map((item, index) => (
                        <button key={item.answerId} type="button"
                            className={'result-question-button' + (item.followUp ? ' is-follow-up' : '')
                                + (selectedIndex === index ? ' is-active' : '')}
                            aria-pressed={selectedIndex === index}
                            onClick={() => setSelectedIndex(index)}>
                            <span className="result-question-number">{item.label}</span>
                            <span className="result-question-text">{item.question}</span>
                            <ChevronRight size={17} />
                        </button>
                    ))}
                </div>
            </aside>

            <section className="result-panel result-answer">
                <div className="result-answer-heading">
                    <span className="result-question-number">{record.label}</span>
                    <h2>
                        {record.followUp && <span className="result-follow-up-badge">꼬리 질문</span>}
                        {record.question}
                    </h2>
                </div>
                <div className="result-answer-section">
                    <h3><UserRound size={21} /> 내 답변</h3>
                    <p className="result-answer-box">
                        {record.timedOut ? '제한 시간 안에 답변하지 못했습니다.' : record.answerText || '제출된 답변이 없습니다.'}
                    </p>
                </div>
                <div className="result-answer-section">
                    <h3><Sparkles size={21} /> AI 피드백</h3>
                    <div className="result-insight result-strength is-stacked">
                        <span><ThumbsUp size={18} /> 잘한 점</span>
                        <FeedbackList items={record.strengths} empty="이 답변에서 잘한 점으로 꼽힌 내용이 없습니다." />
                    </div>
                    <div className="result-insight result-improve is-stacked">
                        <span><Target size={18} /> 보완할 점</span>
                        <FeedbackList items={record.improvements} empty="보완할 점이 없습니다." />
                    </div>
                </div>
            </section>
        </div>
    );
}

function ResultSummary({ records, totalScore }) {
    const mains = records.filter(item => !item.followUp).length;
    const followUps = records.length - mains;
    const timedOut = records.filter(item => item.timedOut).length;
    return (
        <section className="result-panel result-summary">
            <h2>결과 요약</h2>
            <div className="result-summary-grid">
                <div><span>메인 질문</span><strong>{mains}문항</strong></div>
                <div><span>꼬리 질문</span><strong>{followUps}문항</strong></div>
                <div><span>시간 초과 답변</span><strong>{timedOut}문항</strong></div>
                <div><span>총점</span><strong>{totalScore ?? '—'}점</strong></div>
            </div>
            <p className="result-muted">
                총점은 질문별 핵심 포인트를 얼마나 설명했는지로 계산합니다. 꼬리 질문에 잘 답하면 메인 질문에서 놓친 점수 일부를 되찾습니다.
            </p>
        </section>
    );
}

// 같은 문장은 한 번만 모아 보여준다
function collect(records, key) {
    return [...new Set(records.flatMap(item => item[key] ?? []))].slice(0, GROWTH_LIMIT);
}

function ResultGrowth({ records }) {
    return (
        <section className="result-panel result-growth">
            <h2><Sprout size={24} /> 성장 포인트</h2>
            <div className="result-insight result-strength is-stacked">
                <span><ThumbsUp size={19} /> 강점</span>
                <FeedbackList items={collect(records, 'strengths')} empty="아직 강점으로 꼽힌 내용이 없습니다." />
            </div>
            <div className="result-insight result-improve is-stacked">
                <span><Target size={19} /> 보완 포인트</span>
                <FeedbackList items={collect(records, 'improvements')} empty="보완할 점이 없습니다." />
            </div>
        </section>
    );
}

function ResultContent({ session }) {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('detail');
    const [retrying, setRetrying] = useState(false);
    const [retryError, setRetryError] = useState('');
    const records = toRecords(session.answers);
    const difficultyLabel = DIFFICULTY_LABELS[session.difficulty] ?? session.difficulty;

    // 같은 질문으로 새 면접을 만들어 바로 진행 화면으로 간다
    async function handleRetry() {
        setRetrying(true);
        setRetryError('');
        try {
            const retried = await retryInterview(session.sessionId);
            navigate('/interview/progress?session=' + retried.sessionId);
        } catch (err) {
            setRetrying(false);
            // 진행 중인 면접은 하나만 둘 수 있다. 설정 화면에서 이어하거나 중단할 수 있다
            if (err.code === 'ACTIVE_SESSION_EXISTS'
                && window.confirm('이미 진행 중인 면접이 있습니다. 면접 설정 화면에서 이어서 진행하거나 중단할 수 있어요. 이동할까요?')) {
                navigate('/interview');
                return;
            }
            setRetryError(err.message || '재면접을 시작하지 못했습니다.');
        }
    }

    return (
        <>
            <Header />
            <main className="result-page">
                <div className="result-container">
                    <div className="result-heading">
                        <h1>면접 결과</h1>
                        <p>이번 면접 연습의 분석 결과를 확인해보세요.</p>
                    </div>

                    <section className="result-overview">
                        <div className="result-overview-info">
                            <h2>{session.category.name} 기술면접 연습</h2>
                            <div className="result-meta">
                                <span><CalendarDays size={21} /> {formatDate(session.completedAt)}</span>
                                <span><BriefcaseBusiness size={21} /> {session.category.name}</span>
                                <span><ChartNoAxesColumnIncreasing size={21} /> {difficultyLabel}</span>
                            </div>
                        </div>
                        <div className="result-total">
                            <span>총점</span>
                            <strong>{session.totalScore ?? '—'}</strong>
                        </div>
                        <div className="result-actions">
                            <button type="button" className="result-secondary"
                                disabled={retrying} onClick={handleRetry}>
                                <RotateCcw size={20} /> {retrying ? '준비 중...' : '재면접'}
                            </button>
                            <button type="button" className="result-primary"
                                onClick={() => navigate('/mypage')}>
                                <Bookmark size={20} /> 마이페이지로 이동
                            </button>
                        </div>
                        {retryError && <p className="result-action-error" role="alert">{retryError}</p>}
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

                    {activeTab === 'summary' && <ResultSummary records={records} totalScore={session.totalScore} />}
                    {activeTab === 'detail' && records.length > 0 && <QuestionDetail records={records} />}
                    {activeTab === 'growth' && <ResultGrowth records={records} />}
                </div>
            </main>
        </>
    );
}

function ResultMessage({ title, message }) {
    const navigate = useNavigate();
    return (
        <>
            <Header />
            <main className="result-page">
                <section className="result-panel result-message" role="status">
                    <TriangleAlert size={40} />
                    <h2>{title}</h2>
                    {message && <p className="result-muted">{message}</p>}
                    <div className="result-actions">
                        <button type="button" className="result-primary" onClick={() => navigate('/interview')}>
                            면접 설정으로
                        </button>
                    </div>
                </section>
            </main>
        </>
    );
}

function InterviewResultLoader({ sessionId }) {
    const [session, setSession] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        getInterview(sessionId)
            .then(data => {
                if (active) setSession(data);
            })
            .catch(err => {
                if (active) setError(err.message || '면접 결과를 불러오지 못했습니다.');
            });
        return () => {
            active = false;
        };
    }, [sessionId]);

    if (error) return <ResultMessage title="면접 결과를 불러오지 못했습니다" message={error} />;
    if (!session) return <><Header /><main className="result-page">면접 결과를 불러오는 중...</main></>;

    // 진행 중이거나 결과를 만드는 중이면 진행 화면에서 이어서 기다린다
    if (session.status === 'IN_PROGRESS' || session.status === 'GRADING') {
        return <Navigate to={'/interview/progress?session=' + sessionId} replace />;
    }
    if (session.status !== 'COMPLETED') {
        return <ResultMessage title="중단된 면접입니다" message="중단한 면접은 결과가 만들어지지 않습니다." />;
    }
    return <ResultContent session={session} />;
}

function InterviewResult() {
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { status } = useAuth();
    const sessionId = searchParams.get('session');

    if (!sessionId) return <Navigate to="/interview" replace />;
    if (status === 'loading') return <><Header /><main className="result-page">로그인 상태 확인 중...</main></>;
    if (status === 'guest') return <Navigate to="/login" state={{ from: location }} replace />;

    return <InterviewResultLoader key={sessionId} sessionId={sessionId} />;
}

export default InterviewResult;
