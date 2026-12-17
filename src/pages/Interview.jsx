import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
    Timer, FileText, Mic, Square, Trash2, ChevronLeft,
    Send, Info, TriangleAlert, X, CheckCircle, ArrowRight,
} from 'lucide-react';
import Header from '../components/Header';
import { useAuth } from '../hooks/useAuth';
import { useRecorder } from '../hooks/useRecorder';
import '../styles/Interview.css';

// 임시 테스트 설정. 실제 제한시간과 질문 수는 서버 명세에 맞춰 적용한다.
const QUESTION_SECONDS = 180;
const MAX_ANSWER_LENGTH = 1000;

// 화면/기능 테스트용 질문. 실제 DB 질문이나 AI 채점 결과가 아니다.
function makePreviewQuestions(settings) {
    const topic = settings.subcategoryName;
    return [
        topic + '의 핵심 개념을 설명해주세요.',
        topic + '의 주요 특징과 동작 방식을 설명해주세요.',
        topic + '을(를) 사용하는 실제 사례를 설명해주세요.',
        topic + '을(를) 활용할 때 발생할 수 있는 문제와 해결 방법은 무엇인가요?',
        topic + '을(를) 사용할 때 주의해야 할 점을 설명해주세요.',
    ].map((text, i) => ({ id: i + 1, text }));
}

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return String(minutes).padStart(2, '0') + ':' + String(remainder).padStart(2, '0');
}

// 면접 중단 확인 팝업
function AbortModal({ onClose, onConfirm }) {
    const closeRef = useRef(null);

    useEffect(() => {
        closeRef.current?.focus();
        function onKeyDown(e) {
            if (e.key === 'Escape') onClose();
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    return (
        <div className="interview-modal-overlay" onClick={onClose}>
            <section className="interview-modal" role="dialog" aria-modal="true"
                aria-labelledby="interview-abort-title" onClick={e => e.stopPropagation()}>
                <button ref={closeRef} className="interview-modal-close"
                    type="button" aria-label="닫기" onClick={onClose}><X size={24} /></button>
                <span className="interview-modal-icon"><TriangleAlert size={34} /></span>
                <h2 id="interview-abort-title">면접을 중단하시겠어요?</h2>
                <p>지금 나가면 현재까지의 답변은 저장되지 않으며,<br />
                    처음부터 다시 진행해야 합니다.</p>
                <div className="interview-modal-buttons">
                    <button type="button" className="interview-secondary" onClick={onClose}>계속 진행하기</button>
                    <button type="button" className="interview-primary" onClick={onConfirm}>면접 중단</button>
                </div>
            </section>
        </div>
    );
}

function InterviewSession({ settings }) {
    const navigate = useNavigate();
    const [questions] = useState(() => makePreviewQuestions(settings));
    const [questionIndex, setQuestionIndex] = useState(0);
    const [reviewIndex, setReviewIndex] = useState(null);
    const [submittedAnswers, setSubmittedAnswers] = useState([]);
    const [answer, setAnswer] = useState('');
    const [mode, setMode] = useState('voice');
    const [remaining, setRemaining] = useState(QUESTION_SECONDS);
    const [abortOpen, setAbortOpen] = useState(false);
    const [finished, setFinished] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const answerRef = useRef('');
    const deadlineRef = useRef(0);
    const submitLock = useRef(false);
    const abortButtonRef = useRef(null);

    const {
        recording, interimText, voiceError,
        startRecording, stopRecording, cancelRecording,
    } = useRecorder();

    const isReview = reviewIndex !== null;
    const displayIndex = isReview ? reviewIndex : questionIndex;
    const question = questions[displayIndex];
    const displayedAnswer = isReview
        ? submittedAnswers[displayIndex]?.answer ?? ''
        : answer;

    // 답변창과 타이머가 항상 같은 최신 답변을 사용하도록 저장
    const updateAnswer = useCallback(text => {
        const next = text.slice(0, MAX_ANSWER_LENGTH);
        answerRef.current = next;
        setAnswer(next);
    }, []);

    // 인식된 문장을 현재 입력창 뒤에 추가한다.
    const appendTranscript = useCallback(text => {
        if (submitLock.current) return;
        const previous = answerRef.current;
        updateAnswer(previous + (previous ? ' ' : '') + text.trim());
    }, [updateAnswer]);

    // 수동 제출과 시간 초과 자동 제출에서 동일하게 호출
    const submitAnswer = useCallback(reason => {
        if (submitLock.current || finished) return;
        submitLock.current = true;
        setSubmitting(true);
        cancelRecording();

        const record = {
            questionId: questions[questionIndex].id,
            question: questions[questionIndex].text,
            answer: answerRef.current.trim(),
            reason,
        };

        setSubmittedAnswers(previous => [...previous, record]);
        setReviewIndex(null);
        setAbortOpen(false);

        if (questionIndex === questions.length - 1) {
            setFinished(true);
            return;
        }

        updateAnswer('');
        setRemaining(QUESTION_SECONDS);
        setQuestionIndex(previous => previous + 1);
        setSubmitting(false);
    }, [cancelRecording, finished, questionIndex, questions, updateAnswer]);

    // 질문마다 새 제한시간을 시작한다. 실제 시간 기준으로 계산해 지연을 보정한다.
    useEffect(() => {
        if (finished) return;
        submitLock.current = false;
        deadlineRef.current = Date.now() + QUESTION_SECONDS * 1000;

        const interval = window.setInterval(() => {
            const seconds = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
            setRemaining(seconds);

            if (seconds === 0) {
                window.clearInterval(interval);
                submitAnswer('timeout');
            }
        }, 200);

        return () => window.clearInterval(interval);
    }, [questionIndex, finished, submitAnswer]);

    function changeMode(nextMode) {
        if (nextMode === 'text') cancelRecording();
        setMode(nextMode);
    }

    function handleVoice() {
        if (recording) stopRecording();
        else startRecording(appendTranscript);
    }

    function reviewPrevious() {
        cancelRecording();
        const previousIndex = (reviewIndex ?? questionIndex) - 1;
        if (previousIndex >= 0) setReviewIndex(previousIndex);
    }

    const closeAbort = useCallback(() => {
        setAbortOpen(false);
        abortButtonRef.current?.focus();
    }, []);

    function confirmAbort() {
        cancelRecording();
        // 테스트 모드: 저장된 서버 세션 없음. 실제 연동 시 abandonment API 호출 후 이동.
        navigate('/interview', { replace: true });
    }

    if (finished) {
        return (
            <>
                <Header />
                <main className="interview-page">
                    <section className="interview-finished">
                        <CheckCircle size={48} />
                        <h1>면접 답변 제출 완료</h1>
                        <p>테스트 답변 {submittedAnswers.length}개를 제출했습니다.</p>
                        <p className="interview-demo-label">화면 테스트 모드입니다. 실제 AI 채점이나 기록 저장은 수행되지 않았습니다.</p>
                        <button className="interview-primary" type="button"
                            onClick={() => navigate('/interview/result', {
                                replace: true,
                                state: {
                                    result: {
                                        settings,
                                        records: submittedAnswers,
                                        completedAt: new Date().toISOString(),
                                    },
                                },
                            })}>
                            결과 확인 <ArrowRight size={18} />
                        </button>
                    </section>
                </main>
            </>
        );
    }

    return (
        <>
            <Header />

            <main className="interview-page">
                <div className="interview-steps" aria-label="면접 진행 단계">
                    {['면접 설정', '면접 진행', '결과 확인'].map((label, i) => (
                        <div key={label} className={'interview-step' + (i <= 1 ? ' is-active' : '')}
                            aria-current={i === 1 ? 'step' : undefined}>
                            <span>{i === 0 ? <CheckCircle size={23} /> : i + 1}</span>
                            <p>{label}</p>
                        </div>
                    ))}
                </div>

                <section className="interview-card">

                    <div className="interview-top">
                        <span className="interview-category">
                            {settings.categoryName} · {settings.difficultyLabel}
                        </span>
                        <div className={'interview-timer' + (remaining <= 30 ? ' is-urgent' : '')} aria-label="남은 시간">
                            <Timer size={26} />
                            <strong>{formatTime(remaining)}</strong>
                        </div>
                        <div className="interview-progress">
                            <span>질문 {questionIndex + 1} / {questions.length}</span>
                            <div className="interview-progress-track" role="progressbar"
                                aria-valuenow={questionIndex + 1} aria-valuemin={0} aria-valuemax={questions.length}
                                aria-label="현재 질문 진행률">
                                <span style={{ width: ((questionIndex + 1) / questions.length * 100) + '%' }} />
                            </div>
                        </div>
                    </div>

                    <div className="interview-question">
                        <span className="interview-question-icon">Q</span>
                        <h1>{question.text}</h1>
                    </div>

                    <p className="interview-demo-label">화면 테스트용 질문 · 제한시간 예시 3분</p>

                    <div className="interview-tabs" role="group" aria-label="답변 방식">
                        <button type="button" className={mode === 'text' ? 'is-active' : ''}
                            aria-pressed={mode === 'text'} disabled={isReview}
                            onClick={() => changeMode('text')}><FileText size={20} />텍스트 답변</button>
                        <button type="button" className={mode === 'voice' ? 'is-active' : ''}
                            aria-pressed={mode === 'voice'} disabled={isReview}
                            onClick={() => changeMode('voice')}><Mic size={20} />음성 답변</button>
                    </div>

                    <div className="interview-answer">
                        {isReview && <p className="interview-voice-status">이전 답변 확인 중 · 현재 질문 타이머는 계속 진행됩니다.</p>}
                        <div className="interview-text-box">
                            <textarea value={displayedAnswer} readOnly={isReview}
                                maxLength={MAX_ANSWER_LENGTH}
                                aria-label="면접 답변"
                                placeholder={mode === 'voice'
                                    ? '음성 인식 결과가 여기에 표시됩니다. 직접 수정할 수 있습니다.'
                                    : '답변을 입력하세요...'}
                                onChange={e => updateAnswer(e.target.value)} />
                            <span>{displayedAnswer.length.toLocaleString()} / {MAX_ANSWER_LENGTH.toLocaleString()}</span>
                        </div>

                        <div className="interview-answer-bottom">
                            {mode === 'voice' && !isReview && (
                                <>
                                    <button type="button" className={'interview-record' + (recording ? ' is-recording' : '')}
                                        onClick={handleVoice}>
                                        {recording ? <Square size={18} /> : <Mic size={20} />}
                                        {recording ? '녹음 종료' : '녹음 시작'}
                                    </button>
                                    <div className={'interview-wave' + (recording ? ' is-recording' : '')} aria-hidden="true">
                                        {[9, 15, 23, 12, 28, 17, 8, 25, 14, 20, 31, 11, 18, 8].map((height, i) => (
                                            <i key={i} style={{ height, animationDelay: (i * 0.07) + 's' }} />
                                        ))}
                                    </div>
                                </>
                            )}
                            <span className="interview-time-note"><Info size={16} />시간 종료 시 자동 제출됩니다.</span>
                        </div>

                        {mode === 'voice' && interimText && !isReview &&
                            <p className="interview-voice-status" role="status">인식 중: {interimText}</p>}
                        {mode === 'voice' && voiceError && !isReview &&
                            <p className="interview-voice-status is-error" role="alert">{voiceError}</p>}
                    </div>

                    <div className="interview-actions">
                        <div>
                            <button type="button" className="interview-secondary" disabled={isReview}
                                onClick={() => { cancelRecording(); updateAnswer(''); }}><Trash2 size={19} />초기화</button>
                            <button ref={abortButtonRef} type="button" className="interview-secondary"
                                onClick={() => { cancelRecording(); setAbortOpen(true); }}><Square size={18} />면접 중단</button>
                        </div>

                        <div>
                            <button type="button" className="interview-secondary"
                                disabled={displayIndex === 0}
                                onClick={reviewPrevious}><ChevronLeft size={20} />이전 질문</button>

                            {isReview ? (
                                <button type="button" className="interview-primary"
                                    onClick={() => setReviewIndex(null)}>현재 질문</button>
                            ) : (
                                <button type="button" className="interview-primary" disabled={submitting}
                                    onClick={() => submitAnswer('manual')}><Send size={20} />답변 제출</button>
                            )}
                        </div>
                    </div>
                </section>
            </main>

            {abortOpen && <AbortModal onClose={closeAbort} onConfirm={confirmAbort} />}
        </>
    );
}

function Interview() {
    const location = useLocation();
    const { status } = useAuth();
    const settings = location.state?.settings;

    if (!settings) return <Navigate to="/interview" replace />;
    if (status === 'loading') return <><Header /><main className="interview-page">로그인 상태 확인 중...</main></>;
    if (status === 'guest' && !settings.preview) {
        return <Navigate to="/login" state={{ from: { pathname: '/interview' } }} replace />;
    }

    return <InterviewSession settings={settings} />;
}

export default Interview;
