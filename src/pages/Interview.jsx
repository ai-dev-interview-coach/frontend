import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
    Timer, FileText, Mic, Square, Trash2, ChevronLeft,
    Send, Info, TriangleAlert, X, CheckCircle, LoaderCircle, RotateCcw,
} from 'lucide-react';
import Header from '../components/Header';
import { useAuth } from '../hooks/useAuth';
import { useRecorder } from '../hooks/useRecorder';
import {
    TIMEOUT_ANSWER, abandonInterview, completeInterview, getAnswerGrading, getInterview, submitAnswer,
} from '../services/interviewApi';
import '../styles/Interview.css';

// 질문당 제한시간. 시간이 지나면 입력한 답변을 자동 제출한다
const QUESTION_SECONDS = 180;
const MAX_ANSWER_LENGTH = 1000;
const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 3 * 60 * 1000;

const DIFFICULTY_LABELS = { BEGINNER: '초급', INTERMEDIATE: '중급', ADVANCED: '고급' };

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return String(minutes).padStart(2, '0') + ':' + String(remainder).padStart(2, '0');
}

// 출제 순서대로 아직 끝나지 않은 첫 답변이 지금 차례다.
// 꼬리 질문이 나올 수 없는 답변은 채점 중이어도 기다리지 않고 건너뛴다 (면접을 끝낸 뒤 서버가 마저 채점)
function findCurrentAnswer(session) {
    return session.answers.find(answer =>
        answer.status !== 'COMPLETED' && !(answer.status === 'GRADING' && !answer.followUpPossible));
}

// 면접 중단 확인 팝업
function AbortModal({ onClose, onConfirm, aborting }) {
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
                <p>중단한 면접은 이어서 진행할 수 없고 결과도 만들어지지 않습니다.<br />
                    처음부터 다시 진행해야 합니다.</p>
                <div className="interview-modal-buttons">
                    <button type="button" className="interview-secondary" onClick={onClose}>계속 진행하기</button>
                    <button type="button" className="interview-primary" disabled={aborting}
                        onClick={onConfirm}>면접 중단</button>
                </div>
            </section>
        </div>
    );
}

// 질문 화면이 아닌 상태(불러오는 중, 마무리 중, 리포트 생성 중, 오류) 안내
function StatusPanel({ icon, title, children }) {
    return (
        <>
            <Header />
            <main className="interview-page">
                <section className="interview-finished" role="status">
                    {icon}
                    <h1>{title}</h1>
                    {children}
                </section>
            </main>
        </>
    );
}

function InterviewSession({ sessionId }) {
    const navigate = useNavigate();
    const [session, setSession] = useState(null);
    // loading | answering | waiting(꼬리 질문 여부 채점 대기) | completing | report(면접 종료 후 남은 채점) | error
    const [phase, setPhase] = useState('loading');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [answer, setAnswer] = useState('');
    const [mode, setMode] = useState('voice');
    const [deadline, setDeadline] = useState(0);
    const [waitingSince, setWaitingSince] = useState(0);
    const [now, setNow] = useState(() => Date.now());
    const [reviewIndex, setReviewIndex] = useState(null);
    const [abortOpen, setAbortOpen] = useState(false);
    const [aborting, setAborting] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [regrading, setRegrading] = useState(false);
    const answerRef = useRef('');
    const preparedAnswerId = useRef(null);
    const timedOutAnswerId = useRef(null);
    const submitLock = useRef(false);
    const submitRef = useRef(null);
    const abortButtonRef = useRef(null);

    const {
        recording, interimText, voiceError,
        startRecording, stopRecording, cancelRecording,
    } = useRecorder();

    const current = session && (phase === 'answering' || phase === 'waiting')
        ? findCurrentAnswer(session)
        : null;

    const updateAnswer = useCallback(text => {
        const next = text.slice(0, MAX_ANSWER_LENGTH);
        answerRef.current = next;
        setAnswer(next);
    }, []);

    // 인식된 문장을 현재 입력창 뒤에 추가한다
    const appendTranscript = useCallback(text => {
        if (submitLock.current) return;
        const previous = answerRef.current;
        updateAnswer(previous + (previous ? ' ' : '') + text.trim());
    }, [updateAnswer]);

    const finish = useCallback(async apply => {
        setPhase('completing');
        try {
            apply(await completeInterview(sessionId));
        } catch (err) {
            // 그사이 꼬리 질문이 생겼거나 채점이 남았으면 최신 상태로 다시 진행한다
            if (err.code === 'GRADING_NOT_FINISHED') {
                apply(await getInterview(sessionId));
                return;
            }
            setError(err.message);
            setPhase('error');
        }
    }, [sessionId]);

    // 서버 상태로 다음 화면을 정한다
    const apply = useCallback(function applySession(next) {
        setSession(next);

        if (next.status === 'COMPLETED') {
            navigate('/interview/result?session=' + next.sessionId, { replace: true });
            return;
        }
        if (next.status === 'GRADING') {
            setPhase('report');
            return;
        }
        if (next.status !== 'IN_PROGRESS') {
            setError('중단된 면접이라 이어서 진행할 수 없습니다.');
            setPhase('error');
            return;
        }

        const target = findCurrentAnswer(next);
        if (!target) {
            finish(applySession).catch(err => {
                setError(err.message);
                setPhase('error');
            });
            return;
        }

        // 새 질문으로 넘어갈 때만 입력창과 제한시간을 새로 시작한다 (채점 실패한 답변은 이전 답변을 채워 둔다)
        if (preparedAnswerId.current !== target.answerId) {
            preparedAnswerId.current = target.answerId;
            updateAnswer(target.status === 'FAILED' ? target.answerText ?? '' : '');
            setDeadline(Date.now() + QUESTION_SECONDS * 1000);
            setReviewIndex(null);
        }
        if (target.status === 'GRADING') {
            setWaitingSince(Date.now());
            setPhase('waiting');
        } else {
            setPhase('answering');
        }
    }, [finish, navigate, updateAnswer]);

    const reload = useCallback(async () => {
        try {
            apply(await getInterview(sessionId));
        } catch (err) {
            setError(err.message);
            setPhase('error');
        }
    }, [apply, sessionId]);

    // 처음 열 때 (새로고침해도 서버 상태로 이어서 진행)
    useEffect(() => {
        let active = true;
        getInterview(sessionId)
            .then(data => {
                if (active) apply(data);
            })
            .catch(err => {
                if (!active) return;
                setError(err.message);
                setPhase('error');
            });
        return () => {
            active = false;
        };
    }, [sessionId, apply]);

    // 제한시간·대기 시간 표시용 시계
    useEffect(() => {
        const interval = window.setInterval(() => setNow(Date.now()), 250);
        return () => window.clearInterval(interval);
    }, []);

    // 꼬리 질문이 나올 수 있는 답변은 채점이 끝날 때까지 기다린 뒤 다음 질문을 정한다
    const waitingAnswerId = phase === 'waiting' ? current?.answerId : null;
    useEffect(() => {
        if (!waitingAnswerId) return;
        let active = true;
        const startedAt = Date.now();

        (async () => {
            while (active) {
                await sleep(POLL_INTERVAL_MS);
                if (!active) return;
                if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
                    setError('채점이 오래 걸리고 있어요. 잠시 후 다시 시도해주세요.');
                    setPhase('error');
                    return;
                }
                try {
                    const grading = await getAnswerGrading(waitingAnswerId);
                    if (!active) return;
                    if (grading.status === 'GRADING') continue;

                    if (grading.status === 'FAILED') setNotice('답변 채점에 실패했어요. 답변을 확인하고 다시 제출해주세요.');
                    else setNotice(grading.followUp ? '답변을 바탕으로 꼬리 질문이 이어집니다.' : '');
                    const next = await getInterview(sessionId);
                    if (active) apply(next);
                    return;
                } catch (err) {
                    if (!active) return;
                    setError(err.message);
                    setPhase('error');
                    return;
                }
            }
        })();

        return () => {
            active = false;
        };
    }, [waitingAnswerId, sessionId, apply]);

    // 면접을 끝낸 뒤 남은 채점이 끝나 결과가 나올 때까지 기다린다. 채점에 실패한 답변이 있으면 다시 채점을 안내한다
    const hasFailedInReport = phase === 'report' && session?.answers.some(a => a.status === 'FAILED');
    useEffect(() => {
        if (phase !== 'report' || hasFailedInReport) return;
        let active = true;
        const startedAt = Date.now();

        (async () => {
            while (active) {
                await sleep(POLL_INTERVAL_MS);
                if (!active) return;
                if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
                    setError('결과를 만드는 데 시간이 오래 걸리고 있어요. 잠시 후 다시 확인해주세요.');
                    setPhase('error');
                    return;
                }
                try {
                    const next = await getInterview(sessionId);
                    if (!active) return;
                    if (next.status !== 'GRADING' || next.answers.some(a => a.status === 'FAILED')) {
                        apply(next);
                        return;
                    }
                    setSession(next);
                } catch (err) {
                    if (!active) return;
                    setError(err.message);
                    setPhase('error');
                    return;
                }
            }
        })();

        return () => {
            active = false;
        };
    }, [phase, hasFailedInReport, sessionId, apply]);

    const submit = useCallback(async reason => {
        if (submitLock.current || phase !== 'answering' || !current) return;
        const text = answerRef.current.trim() || (reason === 'timeout' ? TIMEOUT_ANSWER : '');
        if (!text) return;

        submitLock.current = true;
        setSubmitting(true);
        setError('');
        setNotice('');
        cancelRecording();
        setReviewIndex(null);
        setAbortOpen(false);

        try {
            const result = await submitAnswer(current.answerId, text);
            if (result.followUpPossible) {
                // 꼬리 질문 여부는 채점 결과로 정해지므로 채점이 끝날 때까지 기다린다
                setSession(previous => ({
                    ...previous,
                    answers: previous.answers.map(item => item.answerId === current.answerId
                        ? { ...item, answerText: text, status: result.status }
                        : item),
                }));
                setWaitingSince(Date.now());
                setPhase('waiting');
            } else {
                await reload();
            }
        } catch (err) {
            if (err.code === 'ANSWER_ALREADY_SUBMITTED') {
                await reload();
            } else {
                setError(err.message);
            }
        } finally {
            submitLock.current = false;
            setSubmitting(false);
        }
    }, [phase, current, cancelRecording, reload]);

    useEffect(() => {
        submitRef.current = submit;
    }, [submit]);

    const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));

    // 시간이 다 되면 한 번만 자동 제출한다 (제출이 실패하면 직접 다시 제출)
    useEffect(() => {
        if (phase !== 'answering' || !current || remaining > 0) return;
        if (timedOutAnswerId.current === current.answerId) return;
        timedOutAnswerId.current = current.answerId;
        submitRef.current?.('timeout');
    }, [phase, current, remaining]);

    async function regradeFailedAnswers() {
        setRegrading(true);
        setError('');
        try {
            for (const item of session.answers.filter(a => a.status === 'FAILED')) {
                await submitAnswer(item.answerId, item.answerText);
            }
            await reload();
        } catch (err) {
            setError(err.message);
        } finally {
            setRegrading(false);
        }
    }

    function changeMode(nextMode) {
        if (nextMode === 'text') cancelRecording();
        setMode(nextMode);
    }

    function handleVoice() {
        if (recording) stopRecording();
        else startRecording(appendTranscript);
    }

    const closeAbort = useCallback(() => {
        setAbortOpen(false);
        abortButtonRef.current?.focus();
    }, []);

    async function confirmAbort() {
        cancelRecording();
        setAborting(true);
        try {
            await abandonInterview(sessionId);
        } catch (err) {
            // 이미 끝난 면접이면 그대로 나가면 된다
            if (err.code !== 'SESSION_NOT_IN_PROGRESS') {
                setError(err.message);
                setAborting(false);
                setAbortOpen(false);
                return;
            }
        }
        navigate('/interview', { replace: true });
    }

    if (phase === 'loading') {
        return <StatusPanel icon={<LoaderCircle size={48} className="interview-spin" />} title="면접을 불러오는 중입니다" />;
    }

    if (phase === 'completing') {
        return (
            <StatusPanel icon={<LoaderCircle size={48} className="interview-spin" />} title="면접을 마무리하는 중입니다">
                <p>잠시만 기다려주세요.</p>
            </StatusPanel>
        );
    }

    if (phase === 'report') {
        const failed = session.answers.filter(a => a.status === 'FAILED');
        const left = session.answers.filter(a => a.status !== 'COMPLETED').length;
        return (
            <StatusPanel
                icon={failed.length ? <TriangleAlert size={48} /> : <LoaderCircle size={48} className="interview-spin" />}
                title={failed.length ? '채점에 실패한 답변이 있어요' : '면접 결과를 만들고 있어요'}>
                {failed.length ? (
                    <>
                        <p>답변 {failed.length}개를 다시 채점해야 결과를 확인할 수 있습니다.</p>
                        {error && <p className="interview-voice-status is-error" role="alert">{error}</p>}
                        <button type="button" className="interview-primary" disabled={regrading}
                            onClick={regradeFailedAnswers}>
                            <RotateCcw size={18} /> 다시 채점하기
                        </button>
                    </>
                ) : (
                    <p>남은 답변 {left}개를 채점하고 있어요. 끝나면 결과 화면으로 이동합니다.</p>
                )}
            </StatusPanel>
        );
    }

    if (phase === 'error' || !current) {
        return (
            <StatusPanel icon={<TriangleAlert size={48} />} title="면접을 진행할 수 없습니다">
                <p>{error || '면접 상태를 확인하지 못했습니다.'}</p>
                <div className="interview-modal-buttons">
                    <button type="button" className="interview-secondary"
                        onClick={() => navigate('/interview', { replace: true })}>면접 설정으로</button>
                    <button type="button" className="interview-primary"
                        onClick={() => {
                            setError('');
                            setPhase('loading');
                            reload();
                        }}>
                        <RotateCcw size={18} /> 다시 시도
                    </button>
                </div>
            </StatusPanel>
        );
    }

    const waiting = phase === 'waiting';
    const mains = session.answers.filter(item => !item.followUp);
    const mainNumber = mains.filter(item => item.questionOrder <= current.questionOrder).length;
    // 이전 질문 다시 보기: 지금 질문보다 앞에서 제출한 답변
    const reviewable = session.answers.filter(item =>
        item.questionOrder < current.questionOrder && item.answerText != null);
    const reviewing = reviewIndex !== null ? reviewable[reviewIndex] : null;
    const shown = reviewing ?? current;
    const displayedAnswer = reviewing ? reviewing.answerText : answer;
    const locked = Boolean(reviewing) || waiting || submitting;

    function reviewPrevious() {
        cancelRecording();
        const previousIndex = (reviewIndex ?? reviewable.length) - 1;
        if (previousIndex >= 0) setReviewIndex(previousIndex);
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
                            {session.category.name} · {DIFFICULTY_LABELS[session.difficulty] ?? session.difficulty}
                        </span>
                        <div className={'interview-timer' + (!waiting && remaining <= 30 ? ' is-urgent' : '')}
                            aria-label="남은 시간">
                            <Timer size={26} />
                            <strong>{waiting ? '--:--' : formatTime(remaining)}</strong>
                        </div>
                        <div className="interview-progress">
                            <span>질문 {mainNumber} / {mains.length}</span>
                            <div className="interview-progress-track" role="progressbar"
                                aria-valuenow={mainNumber} aria-valuemin={0} aria-valuemax={mains.length}
                                aria-label="현재 질문 진행률">
                                <span style={{ width: (mainNumber / mains.length * 100) + '%' }} />
                            </div>
                        </div>
                    </div>

                    <div className="interview-question">
                        <span className="interview-question-icon">Q</span>
                        <div>
                            {shown.followUp && <span className="interview-follow-up-badge">꼬리 질문</span>}
                            <h1>{shown.question}</h1>
                        </div>
                    </div>

                    {notice && !reviewing && <p className="interview-notice" role="status"><Info size={16} />{notice}</p>}

                    <div className="interview-tabs" role="group" aria-label="답변 방식">
                        <button type="button" className={mode === 'text' ? 'is-active' : ''}
                            aria-pressed={mode === 'text'} disabled={locked}
                            onClick={() => changeMode('text')}><FileText size={20} />텍스트 답변</button>
                        <button type="button" className={mode === 'voice' ? 'is-active' : ''}
                            aria-pressed={mode === 'voice'} disabled={locked}
                            onClick={() => changeMode('voice')}><Mic size={20} />음성 답변</button>
                    </div>

                    <div className="interview-answer">
                        {reviewing && <p className="interview-voice-status">이전 답변 확인 중 · 현재 질문 타이머는 계속 진행됩니다.</p>}
                        <div className="interview-text-box">
                            <textarea value={displayedAnswer} readOnly={locked}
                                maxLength={MAX_ANSWER_LENGTH}
                                aria-label="면접 답변"
                                placeholder={mode === 'voice'
                                    ? '음성 인식 결과가 여기에 표시됩니다. 직접 수정할 수 있습니다.'
                                    : '답변을 입력하세요...'}
                                onChange={e => updateAnswer(e.target.value)} />
                            <span>{displayedAnswer.length.toLocaleString()} / {MAX_ANSWER_LENGTH.toLocaleString()}</span>
                        </div>

                        {waiting ? (
                            <p className="interview-waiting" role="status">
                                <LoaderCircle size={18} className="interview-spin" />
                                답변을 확인하고 다음 질문을 준비하고 있어요… ({Math.max(0, Math.round((now - waitingSince) / 1000))}초)
                            </p>
                        ) : (
                            <div className="interview-answer-bottom">
                                {mode === 'voice' && !locked && (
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
                        )}

                        {mode === 'voice' && interimText && !locked &&
                            <p className="interview-voice-status" role="status">인식 중: {interimText}</p>}
                        {mode === 'voice' && voiceError && !locked &&
                            <p className="interview-voice-status is-error" role="alert">{voiceError}</p>}
                        {error && <p className="interview-voice-status is-error" role="alert">{error}</p>}
                    </div>

                    <div className="interview-actions">
                        <div>
                            <button type="button" className="interview-secondary" disabled={locked}
                                onClick={() => {
                                    cancelRecording();
                                    updateAnswer('');
                                }}><Trash2 size={19} />초기화</button>
                            <button ref={abortButtonRef} type="button" className="interview-secondary"
                                onClick={() => {
                                    cancelRecording();
                                    setAbortOpen(true);
                                }}><Square size={18} />면접 중단</button>
                        </div>

                        <div>
                            <button type="button" className="interview-secondary"
                                disabled={waiting || reviewIndex === 0 || reviewable.length === 0}
                                onClick={reviewPrevious}><ChevronLeft size={20} />이전 질문</button>

                            {reviewing ? (
                                <button type="button" className="interview-primary"
                                    onClick={() => setReviewIndex(null)}>현재 질문</button>
                            ) : (
                                <button type="button" className="interview-primary"
                                    disabled={waiting || submitting || !answer.trim()}
                                    onClick={() => submit('manual')}>
                                    <Send size={20} />{current.status === 'FAILED' ? '다시 제출' : '답변 제출'}
                                </button>
                            )}
                        </div>
                    </div>
                </section>
            </main>

            {abortOpen && <AbortModal onClose={closeAbort} onConfirm={confirmAbort} aborting={aborting} />}
        </>
    );
}

function Interview() {
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { status } = useAuth();
    const sessionId = searchParams.get('session');

    if (!sessionId) return <Navigate to="/interview" replace />;
    if (status === 'loading') return <><Header /><main className="interview-page">로그인 상태 확인 중...</main></>;
    if (status === 'guest') return <Navigate to="/login" state={{ from: location }} replace />;

    return <InterviewSession key={sessionId} sessionId={sessionId} />;
}

export default Interview;
