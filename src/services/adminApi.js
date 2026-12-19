import { apiRequest } from './apiClient';

// 값이 비어 있는 조건은 쿼리 스트링에서 뺀다
function toQuery(params) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') query.set(key, value);
    });
    return query.toString();
}

// ---------- 회원 ----------

// 회원 목록. keyword: 이메일·닉네임 일부, status: ACTIVE | SUSPENDED | WITHDRAWN, role: USER | ADMIN
export function getAdminMembers({ keyword, status, role, page = 0, size = 20 } = {}) {
    return apiRequest('/api/admin/members?' + toQuery({ keyword, status, role, page, size }));
}

// 회원 상세 (면접 이용 현황, 상태별 질문 건의 수 포함)
export function getAdminMember(memberId) {
    return apiRequest('/api/admin/members/' + memberId);
}

// ---------- 질문 건의 ----------

// 건의 목록. status 를 생략하면 전체
export function getAdminSubmissions({ status, page = 0, size = 20 } = {}) {
    return apiRequest('/api/admin/question-submissions?' + toQuery({ status, page, size }));
}

export function getAdminSubmission(submissionId) {
    return apiRequest('/api/admin/question-submissions/' + submissionId);
}

// 건의 문장과 비슷한 기존 질문 { keywords, questions[] }
export function getSubmissionSimilarQuestions(submissionId, limit = 10) {
    return apiRequest('/api/admin/question-submissions/' + submissionId + '/similar-questions?' + toQuery({ limit }));
}

// 임의 문장과 비슷한 기존 질문 (승인 전에 문장을 고쳤을 때)
export function searchSimilarQuestions(content, limit = 10) {
    return apiRequest('/api/admin/questions/similar-search', {
        method: 'POST',
        body: { content, limit },
    });
}

/**
 * 승인 → 질문 반영.
 * body: { categoryId, difficulty, content, modelAnswer, keyPoints: [{ content, weight }],
 *         misconceptions: [{ content, penalty }], activate, reviewComment }
 * 핵심 포인트 weight 합은 100 이어야 한다
 */
export function approveSubmission(submissionId, body) {
    return apiRequest('/api/admin/question-submissions/' + submissionId + '/approve', {
        method: 'POST',
        body,
    });
}

export function rejectSubmission(submissionId, reason) {
    return apiRequest('/api/admin/question-submissions/' + submissionId + '/reject', {
        method: 'POST',
        body: { reason },
    });
}
