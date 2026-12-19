import { useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Lightbulb, Send } from 'lucide-react';
import Header from '../components/Header';
import Pagination from '../components/Pagination';
import { useAuth } from '../hooks/useAuth';
import { useAsyncData } from '../hooks/useAsyncData';
import { getCategories } from '../services/interviewApi';
import { cancelSubmission, getMySubmissions, submitQuestion } from '../services/questionSubmissionApi';
import {
    DIFFICULTY_LABELS, SUBMISSION_STATUS_LABELS, formatDateTime, toCategoryGroups,
} from '../utils/labels';
import '../styles/Admin.css';

const PAGE_SIZE = 10;
const CONTENT_MAX = 1000;
const ANSWER_MAX = 3000;
const EMPTY_FORM = { categoryId: '', difficulty: 'BEGINNER', content: '', modelAnswer: '' };

// 사용자 면접 질문 건의: 작성 + 내 건의 목록. 관리자가 검토해 반영하거나 반려한다
function QuestionSubmissions() {
    const { status } = useAuth();
    const location = useLocation();

    if (status === 'loading') {
        return (
            <>
                <Header />
                <main className="admin-page"><p className="admin-status">로그인 상태 확인 중...</p></main>
            </>
        );
    }
    if (status !== 'authenticated') {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }
    return <QuestionSubmissionsContent />;
}

function QuestionSubmissionsContent() {
    const [page, setPage] = useState(0);
    const [form, setForm] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const categoriesState = useAsyncData(getCategories, 'categories');
    const listState = useAsyncData(() => getMySubmissions({ page, size: PAGE_SIZE }), String(page));
    const categoryGroups = useMemo(() => toCategoryGroups(categoriesState.data), [categoriesState.data]);

    const setField = (name) => (event) => setForm((prev) => ({ ...prev, [name]: event.target.value }));

    async function handleSubmit(event) {
        event.preventDefault();
        if (!form.categoryId) {
            setMessage({ type: 'error', text: '카테고리를 선택해주세요.' });
            return;
        }
        if (!form.content.trim()) {
            setMessage({ type: 'error', text: '건의할 질문을 입력해주세요.' });
            return;
        }
        setSubmitting(true);
        try {
            await submitQuestion({
                categoryId: Number(form.categoryId),
                difficulty: form.difficulty,
                content: form.content.trim(),
                modelAnswer: form.modelAnswer.trim() || null,
            });
            setForm((prev) => ({ ...EMPTY_FORM, categoryId: prev.categoryId, difficulty: prev.difficulty }));
            setMessage({ type: 'success', text: '건의했습니다. 관리자가 검토한 뒤 결과를 아래 목록에서 알려드려요.' });
            if (page === 0) listState.reload();
            else setPage(0);
        } catch (error) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSubmitting(false);
        }
    }

    async function handleCancel(submissionId) {
        if (!window.confirm('이 건의를 취소할까요?')) return;
        try {
            await cancelSubmission(submissionId);
            listState.reload();
        } catch (error) {
            setMessage({ type: 'error', text: error.message });
            listState.reload();
        }
    }

    const submissions = listState.data?.content ?? [];

    return (
        <>
            <Header />
            <main className="admin-page">
                <div className="admin-container admin-narrow">
                    <div className="admin-heading">
                        <h1>
                            <span className="admin-heading-icon"><Lightbulb size={24} aria-hidden="true" /></span>
                            면접 질문 건의
                        </h1>
                        <p className="admin-muted">
                            면접에서 나왔으면 하는 질문을 건의해주세요. 관리자가 검토해 채점 기준을 붙여 반영합니다.
                        </p>
                    </div>

                    <section className="admin-card">
                        <div className="admin-card-header"><h2>새 건의</h2></div>
                        {message.text && (
                            <p className={'admin-message ' + (message.type === 'error' ? 'is-error' : 'is-success')}
                                role={message.type === 'error' ? 'alert' : 'status'}>
                                {message.text}
                            </p>
                        )}
                        <form className="admin-form" onSubmit={handleSubmit}>
                            <div className="admin-field-row">
                                <label className="admin-field">
                                    <span>카테고리</span>
                                    <select value={form.categoryId} onChange={setField('categoryId')} required>
                                        <option value="" disabled>
                                            {categoriesState.loading ? '불러오는 중...' : '선택하세요'}
                                        </option>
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
                            {categoriesState.error && (
                                <p className="admin-message is-error">카테고리를 불러오지 못했습니다: {categoriesState.error}</p>
                            )}

                            <label className="admin-field">
                                <span>질문</span>
                                <textarea
                                    rows={3}
                                    maxLength={CONTENT_MAX}
                                    placeholder="예) 트랜잭션 격리 수준별로 발생할 수 있는 문제를 설명해주세요."
                                    value={form.content}
                                    onChange={setField('content')}
                                    required
                                />
                                <small className="admin-counter">{form.content.length} / {CONTENT_MAX}</small>
                            </label>

                            <label className="admin-field">
                                <span>생각하는 모범 답안 <em>(선택)</em></span>
                                <textarea
                                    rows={4}
                                    maxLength={ANSWER_MAX}
                                    placeholder="답변에 꼭 들어가야 할 내용을 적어주시면 검토에 도움이 됩니다."
                                    value={form.modelAnswer}
                                    onChange={setField('modelAnswer')}
                                />
                            </label>

                            <div className="admin-actions">
                                <button type="submit" className="admin-btn admin-btn-primary" disabled={submitting}>
                                    <Send size={16} aria-hidden="true" /> {submitting ? '보내는 중...' : '건의하기'}
                                </button>
                            </div>
                        </form>
                    </section>

                    <section className="admin-card">
                        <div className="admin-card-header">
                            <h2>내 건의</h2>
                            {listState.data && <span className="admin-muted">{listState.data.totalElements}건</span>}
                        </div>
                        {listState.error && <p className="admin-message is-error" role="alert">{listState.error}</p>}
                        {listState.loading && !listState.data && <p className="admin-empty">불러오는 중...</p>}
                        {!listState.loading && listState.data && submissions.length === 0 && (
                            <p className="admin-empty">아직 건의한 질문이 없습니다.</p>
                        )}

                        <ul className="admin-list">
                            {submissions.map((item) => (
                                <li key={item.id} className="admin-list-item is-static">
                                    <div className="admin-list-main">
                                        <span className={'admin-badge is-' + item.status.toLowerCase()}>
                                            {SUBMISSION_STATUS_LABELS[item.status]}
                                        </span>
                                        <p className="admin-list-title">{item.content}</p>
                                        {item.status === 'PENDING' && (
                                            <button
                                                type="button"
                                                className="admin-btn admin-btn-ghost admin-btn-sm"
                                                onClick={() => handleCancel(item.id)}
                                            >
                                                취소
                                            </button>
                                        )}
                                    </div>
                                    <div className="admin-list-meta">
                                        <span>{item.categoryName}</span>
                                        <span>{DIFFICULTY_LABELS[item.difficulty]}</span>
                                        <span>{formatDateTime(item.createdAt)}</span>
                                    </div>
                                    {item.reviewComment && (
                                        <p className={'admin-review-note ' + (item.status === 'REJECTED' ? 'is-rejected' : '')}>
                                            {item.status === 'REJECTED' ? '반려 사유' : '관리자 메모'}: {item.reviewComment}
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>
                        <Pagination page={page} totalPages={listState.data?.totalPages} onChange={setPage} />
                    </section>
                </div>
            </main>
        </>
    );
}

export default QuestionSubmissions;
