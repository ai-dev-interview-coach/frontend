import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { useAsyncData } from '../../hooks/useAsyncData';
import {
    approveSubmission, getAdminSubmission, getSubmissionSimilarQuestions, rejectSubmission, searchSimilarQuestions,
} from '../../services/adminApi';
import { getCategories } from '../../services/interviewApi';
import {
    DIFFICULTY_LABELS, SUBMISSION_STATUS_LABELS, formatDateTime, toCategoryGroups,
} from '../../utils/labels';
import Nickname from '../../components/Nickname';

const MAX_SCORE = 100;      // 핵심 포인트 weight 합 (백엔드 grading.scoring.max-score)
const MAX_CRITERIA = 9;     // KP1~KP9, MC1~MC9
const SIMILAR_LIMIT = 10;

let rowSeq = 0;
const keyPointRow = (weight = '') => ({ id: ++rowSeq, content: '', weight });
const misconceptionRow = () => ({ id: ++rowSeq, content: '', penalty: 10 });

function AdminSubmissionReview() {
    const { submissionId } = useParams();
    const submissionState = useAsyncData(() => getAdminSubmission(submissionId), submissionId);
    const categoriesState = useAsyncData(getCategories, 'categories');
    const similarState = useAsyncData(
        () => getSubmissionSimilarQuestions(submissionId, SIMILAR_LIMIT),
        submissionId,
    );

    // 관리자가 문장을 고쳐 다시 검색한 결과. null 이면 건의 원문 기준 결과를 보여 준다
    const [customSearch, setCustomSearch] = useState(null);
    const [notice, setNotice] = useState('');

    const submission = submissionState.data;
    const categoryGroups = useMemo(() => toCategoryGroups(categoriesState.data), [categoriesState.data]);

    async function handleSearchSimilar(content) {
        setCustomSearch({ loading: true, data: customSearch?.data ?? null, error: '' });
        try {
            const data = await searchSimilarQuestions(content, SIMILAR_LIMIT);
            setCustomSearch({ loading: false, data, error: '' });
        } catch (error) {
            setCustomSearch({ loading: false, data: null, error: error.message });
        }
    }

    function handleReviewed(message) {
        setNotice(message);
        submissionState.reload();
    }

    const similar = customSearch ?? similarState;

    return (
        <>
            <Link to="/admin/submissions" className="admin-back">
                <ArrowLeft size={16} aria-hidden="true" /> 건의 목록
            </Link>

            {submissionState.error && <p className="admin-message is-error" role="alert">{submissionState.error}</p>}
            {submissionState.loading && !submission && <p className="admin-status">불러오는 중...</p>}
            {notice && <p className="admin-message is-success" role="status">{notice}</p>}

            {submission && (
                <div className="admin-review">
                    <div className="admin-review-main">
                        <SubmissionCard submission={submission} />
                        {submission.status === 'PENDING' ? (
                            <ReviewForm
                                key={submission.id}
                                submission={submission}
                                categoryGroups={categoryGroups}
                                onSearchSimilar={handleSearchSimilar}
                                onReviewed={handleReviewed}
                            />
                        ) : (
                            <ReviewResult submission={submission} />
                        )}
                    </div>

                    <SimilarPanel
                        title={customSearch ? '수정한 문장 기준' : '건의 원문 기준'}
                        state={similar}
                        onReset={customSearch ? () => setCustomSearch(null) : null}
                    />
                </div>
            )}
        </>
    );
}

function SubmissionCard({ submission }) {
    return (
        <section className="admin-card">
            <div className="admin-card-header">
                <h2>건의 #{submission.id}</h2>
                <span className={'admin-badge is-' + submission.status.toLowerCase()}>
                    {SUBMISSION_STATUS_LABELS[submission.status]}
                </span>
            </div>
            <p className="admin-quote">{submission.content}</p>
            <dl className="admin-dl">
                <dt>제출자</dt>
                <dd>
                    <Link to={'/admin/members/' + submission.submitterId} className="admin-link">
                        <Nickname name={submission.submitterNickname} tag={submission.submitterNicknameTag} />
                    </Link>
                    {submission.submitterEmail && <span className="admin-muted"> ({submission.submitterEmail})</span>}
                </dd>
                <dt>카테고리</dt><dd>{submission.categoryName}</dd>
                <dt>난이도</dt><dd>{DIFFICULTY_LABELS[submission.difficulty]}</dd>
                <dt>제출일</dt><dd>{formatDateTime(submission.createdAt)}</dd>
                <dt>모범 답안</dt><dd className="admin-pre">{submission.modelAnswer || '-'}</dd>
            </dl>
        </section>
    );
}

function ReviewResult({ submission }) {
    if (submission.status === 'CANCELED') {
        return (
            <section className="admin-card">
                <p className="admin-muted">제출자가 검토 전에 취소한 건의입니다.</p>
            </section>
        );
    }
    return (
        <section className="admin-card">
            <div className="admin-card-header"><h2>검토 결과</h2></div>
            <dl className="admin-dl">
                <dt>결과</dt><dd>{SUBMISSION_STATUS_LABELS[submission.status]}</dd>
                <dt>검토자</dt><dd>{submission.reviewerNickname
                    ? <Nickname name={submission.reviewerNickname} tag={submission.reviewerNicknameTag} />
                    : '-'}</dd>
                <dt>검토일</dt><dd>{formatDateTime(submission.reviewedAt)}</dd>
                <dt>{submission.status === 'REJECTED' ? '반려 사유' : '메모'}</dt>
                <dd className="admin-pre">{submission.reviewComment || '-'}</dd>
                {submission.approvedQuestionId && (
                    <>
                        <dt>반영된 질문</dt><dd>#{submission.approvedQuestionId}</dd>
                    </>
                )}
            </dl>
        </section>
    );
}

function ReviewForm({ submission, categoryGroups, onSearchSimilar, onReviewed }) {
    const [mode, setMode] = useState('approve');
    const [form, setForm] = useState({
        content: submission.content,
        categoryId: String(submission.categoryId),
        difficulty: submission.difficulty,
        modelAnswer: submission.modelAnswer ?? '',
        activate: true,
        reviewComment: '',
    });
    const [keyPoints, setKeyPoints] = useState(() => [keyPointRow(MAX_SCORE)]);
    const [misconceptions, setMisconceptions] = useState([]);
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    const totalWeight = keyPoints.reduce((sum, kp) => sum + (Number(kp.weight) || 0), 0);
    const categoryKnown = categoryGroups.some((g) => g.options.some((o) => String(o.id) === form.categoryId));

    const setField = (name) => (event) => {
        const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const updateRow = (setRows, id, name, value) =>
        setRows((rows) => rows.map((row) => (row.id === id ? { ...row, [name]: value } : row)));

    function validateApprove() {
        if (!form.content.trim()) return '질문 문장을 입력해주세요.';
        if (keyPoints.some((kp) => !kp.content.trim())) return '핵심 포인트 내용을 모두 입력해주세요.';
        if (keyPoints.some((kp) => !(Number(kp.weight) > 0) || !Number.isInteger(Number(kp.weight)))) {
            return '핵심 포인트 weight 는 1 이상의 정수여야 합니다.';
        }
        if (totalWeight !== MAX_SCORE) return `핵심 포인트 weight 합이 ${MAX_SCORE} 이어야 합니다. (현재 ${totalWeight})`;
        if (misconceptions.some((mc) => !mc.content.trim())) return '오개념 내용을 모두 입력하거나 빈 줄을 지워주세요.';
        if (misconceptions.some((mc) => !(Number(mc.penalty) > 0) || !Number.isInteger(Number(mc.penalty)))) {
            return '오개념 감점은 1 이상의 정수여야 합니다.';
        }
        return '';
    }

    async function handleApprove(event) {
        event.preventDefault();
        const message = validateApprove();
        if (message) {
            setFormError(message);
            return;
        }
        const confirmText = form.activate
            ? '승인하면 질문이 바로 출제됩니다. 승인할까요?'
            : '승인하면 비활성 질문으로 저장됩니다. 승인할까요?';
        if (!window.confirm(confirmText)) return;

        setSubmitting(true);
        setFormError('');
        try {
            const result = await approveSubmission(submission.id, {
                categoryId: Number(form.categoryId),
                difficulty: form.difficulty,
                content: form.content.trim(),
                modelAnswer: form.modelAnswer.trim() || null,
                keyPoints: keyPoints.map((kp) => ({ content: kp.content.trim(), weight: Number(kp.weight) })),
                misconceptions: misconceptions.map((mc) => ({ content: mc.content.trim(), penalty: Number(mc.penalty) })),
                activate: form.activate,
                reviewComment: form.reviewComment.trim() || null,
            });
            onReviewed(`승인했습니다. 질문 #${result.approvedQuestionId} 로 반영되었습니다.`);
        } catch (error) {
            setFormError(error.message);
            setSubmitting(false);
        }
    }

    async function handleReject(event) {
        event.preventDefault();
        if (!reason.trim()) {
            setFormError('반려 사유를 입력해주세요.');
            return;
        }
        if (!window.confirm('이 건의를 반려할까요? 사유는 제출자에게 보입니다.')) return;

        setSubmitting(true);
        setFormError('');
        try {
            await rejectSubmission(submission.id, reason.trim());
            onReviewed('반려했습니다.');
        } catch (error) {
            setFormError(error.message);
            setSubmitting(false);
        }
    }

    return (
        <section className="admin-card">
            <div className="admin-card-header">
                <h2>검토</h2>
                <div className="admin-segment" role="tablist" aria-label="검토 방식">
                    <button type="button" role="tab" aria-selected={mode === 'approve'}
                        className={mode === 'approve' ? 'is-active' : ''} onClick={() => setMode('approve')}>
                        승인
                    </button>
                    <button type="button" role="tab" aria-selected={mode === 'reject'}
                        className={mode === 'reject' ? 'is-active' : ''} onClick={() => setMode('reject')}>
                        반려
                    </button>
                </div>
            </div>

            {formError && <p className="admin-message is-error" role="alert">{formError}</p>}

            {mode === 'approve' ? (
                <form className="admin-form" onSubmit={handleApprove}>
                    <label className="admin-field">
                        <span>질문 문장</span>
                        <textarea rows={3} maxLength={1000} value={form.content} onChange={setField('content')} />
                    </label>
                    <button
                        type="button"
                        className="admin-btn admin-btn-ghost admin-btn-sm"
                        onClick={() => onSearchSimilar(form.content)}
                        disabled={!form.content.trim()}
                    >
                        <Search size={15} aria-hidden="true" /> 이 문장으로 유사 질문 다시 찾기
                    </button>

                    <div className="admin-field-row">
                        <label className="admin-field">
                            <span>카테고리</span>
                            <select value={form.categoryId} onChange={setField('categoryId')}>
                                {!categoryKnown && <option value={form.categoryId}>{submission.categoryName}</option>}
                                {categoryGroups.map((group) => (
                                    <optgroup key={group.group} label={group.group}>
                                        {group.options.map((option) => (
                                            <option key={option.id} value={option.id}>{option.label}</option>
                                        ))}
                                    </optgroup>
                                ))}
                            </select>
                        </label>
                        <label className="admin-field">
                            <span>난이도</span>
                            <select value={form.difficulty} onChange={setField('difficulty')}>
                                {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </label>
                    </div>

                    <label className="admin-field">
                        <span>모범 답안 <em>(채점 프롬프트에 들어갑니다)</em></span>
                        <textarea rows={4} maxLength={3000} value={form.modelAnswer} onChange={setField('modelAnswer')} />
                    </label>

                    <fieldset className="admin-criteria">
                        <legend>
                            핵심 포인트
                            <span className={'admin-weight ' + (totalWeight === MAX_SCORE ? 'is-ok' : 'is-bad')}>
                                weight 합 {totalWeight} / {MAX_SCORE}
                            </span>
                        </legend>
                        {keyPoints.map((kp, index) => (
                            <div key={kp.id} className="admin-criterion">
                                <span className="admin-code">KP{index + 1}</span>
                                <input
                                    type="text"
                                    placeholder="답변에 들어가야 할 핵심 내용"
                                    value={kp.content}
                                    maxLength={1000}
                                    onChange={(e) => updateRow(setKeyPoints, kp.id, 'content', e.target.value)}
                                    aria-label={`KP${index + 1} 내용`}
                                />
                                <input
                                    type="number"
                                    min={1}
                                    max={MAX_SCORE}
                                    className="admin-number"
                                    value={kp.weight}
                                    onChange={(e) => updateRow(setKeyPoints, kp.id, 'weight', e.target.value)}
                                    aria-label={`KP${index + 1} weight`}
                                />
                                <button
                                    type="button"
                                    className="admin-icon-btn"
                                    onClick={() => setKeyPoints((rows) => rows.filter((row) => row.id !== kp.id))}
                                    disabled={keyPoints.length === 1}
                                    aria-label={`KP${index + 1} 삭제`}
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                        <button
                            type="button"
                            className="admin-btn admin-btn-ghost admin-btn-sm"
                            onClick={() => setKeyPoints((rows) => [...rows, keyPointRow(Math.max(MAX_SCORE - totalWeight, 0) || '')])}
                            disabled={keyPoints.length >= MAX_CRITERIA}
                        >
                            <Plus size={15} aria-hidden="true" /> 핵심 포인트 추가
                        </button>
                    </fieldset>

                    <fieldset className="admin-criteria">
                        <legend>오개념 <em>(답변에 있으면 감점, 선택)</em></legend>
                        {misconceptions.map((mc, index) => (
                            <div key={mc.id} className="admin-criterion">
                                <span className="admin-code">MC{index + 1}</span>
                                <input
                                    type="text"
                                    placeholder="자주 하는 잘못된 설명"
                                    value={mc.content}
                                    maxLength={1000}
                                    onChange={(e) => updateRow(setMisconceptions, mc.id, 'content', e.target.value)}
                                    aria-label={`MC${index + 1} 내용`}
                                />
                                <input
                                    type="number"
                                    min={1}
                                    className="admin-number"
                                    value={mc.penalty}
                                    onChange={(e) => updateRow(setMisconceptions, mc.id, 'penalty', e.target.value)}
                                    aria-label={`MC${index + 1} 감점`}
                                />
                                <button
                                    type="button"
                                    className="admin-icon-btn"
                                    onClick={() => setMisconceptions((rows) => rows.filter((row) => row.id !== mc.id))}
                                    aria-label={`MC${index + 1} 삭제`}
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                        <button
                            type="button"
                            className="admin-btn admin-btn-ghost admin-btn-sm"
                            onClick={() => setMisconceptions((rows) => [...rows, misconceptionRow()])}
                            disabled={misconceptions.length >= MAX_CRITERIA}
                        >
                            <Plus size={15} aria-hidden="true" /> 오개념 추가
                        </button>
                    </fieldset>

                    <label className="admin-check">
                        <input type="checkbox" checked={form.activate} onChange={setField('activate')} />
                        <span>승인하면 바로 출제하기 <em>(끄면 비활성으로 저장)</em></span>
                    </label>

                    <label className="admin-field">
                        <span>제출자에게 남길 메모 <em>(선택)</em></span>
                        <input type="text" maxLength={500} value={form.reviewComment} onChange={setField('reviewComment')} />
                    </label>

                    <div className="admin-actions">
                        <button type="submit" className="admin-btn admin-btn-primary" disabled={submitting}>
                            <Check size={16} aria-hidden="true" /> {submitting ? '처리 중...' : '승인하고 반영'}
                        </button>
                    </div>
                </form>
            ) : (
                <form className="admin-form" onSubmit={handleReject}>
                    <label className="admin-field">
                        <span>반려 사유 <em>(제출자에게 보입니다)</em></span>
                        <textarea
                            rows={4}
                            maxLength={500}
                            placeholder="예) 비슷한 질문이 이미 등록되어 있습니다."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                        />
                    </label>
                    <div className="admin-actions">
                        <button type="submit" className="admin-btn admin-btn-danger" disabled={submitting}>
                            <X size={16} aria-hidden="true" /> {submitting ? '처리 중...' : '반려'}
                        </button>
                    </div>
                </form>
            )}
        </section>
    );
}

function similarityLevel(value) {
    if (value >= 70) return 'is-high';
    if (value >= 40) return 'is-mid';
    return 'is-low';
}

function SimilarPanel({ title, state, onReset }) {
    const { data, loading, error } = state;
    const questions = data?.questions ?? [];

    return (
        <aside className="admin-card admin-similar" aria-busy={loading}>
            <div className="admin-card-header">
                <h2>유사한 기존 질문</h2>
                {onReset && (
                    <button type="button" className="admin-btn admin-btn-ghost admin-btn-sm" onClick={onReset}>
                        <RotateCcw size={14} aria-hidden="true" /> 원문 기준
                    </button>
                )}
            </div>
            <p className="admin-muted">{title} · 유사도 = 문장 유사도와 키워드 일치율의 평균</p>

            {data?.keywords?.length > 0 && (
                <div className="admin-chips" aria-label="검색 키워드">
                    {data.keywords.map((keyword) => <span key={keyword} className="admin-chip">{keyword}</span>)}
                </div>
            )}

            {error && <p className="admin-message is-error" role="alert">{error}</p>}
            {loading && <p className="admin-empty">찾는 중...</p>}
            {!loading && data && data.keywords.length === 0 && (
                <p className="admin-empty">검색할 키워드를 뽑지 못했습니다. 문장을 더 구체적으로 고쳐 다시 찾아보세요.</p>
            )}
            {!loading && data && data.keywords.length > 0 && questions.length === 0 && (
                <p className="admin-empty">비슷한 질문이 없습니다.</p>
            )}

            <ol className="admin-similar-list">
                {questions.map((q) => (
                    <li key={q.questionId} className="admin-similar-item">
                        <div className={'admin-similar-score ' + similarityLevel(q.similarity)}>
                            <strong>{q.similarity}</strong>
                            <span>%</span>
                        </div>
                        <div className="admin-similar-body">
                            <p>{q.content}</p>
                            <div className="admin-list-meta">
                                <span>#{q.questionId}</span>
                                <span>{q.categoryName}</span>
                                <span>{DIFFICULTY_LABELS[q.difficulty]}</span>
                                <span className={'admin-badge ' + (q.active ? 'is-approved' : 'is-canceled')}>
                                    {q.active ? '출제 중' : '비활성'}
                                </span>
                                {q.parentQuestionId && (
                                    <span className="admin-badge">꼬리 질문 (메인 #{q.parentQuestionId})</span>
                                )}
                            </div>
                            {q.matchedKeywords.length > 0 && (
                                <div className="admin-chips">
                                    {q.matchedKeywords.map((k) => <span key={k} className="admin-chip is-match">{k}</span>)}
                                    <span className="admin-muted">문장 유사도 {q.textSimilarity}%</span>
                                </div>
                            )}
                        </div>
                    </li>
                ))}
            </ol>
        </aside>
    );
}

export default AdminSubmissionReview;
