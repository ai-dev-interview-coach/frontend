import { apiRequest } from './apiClient';

// 시간 안에 아무것도 입력하지 못한 답변 대신 제출하는 문구 (서버는 빈 답변을 받지 않는다)
export const TIMEOUT_ANSWER = '(제한 시간 안에 답변하지 못했습니다.)';

// 카테고리 트리. 카테고리마다 난이도별 출제 가능한 질문 수(questionCounts)가 들어 있다
export function getCategories() {
    return apiRequest('/api/categories');
}

// 면접 시작. difficulty: BEGINNER | INTERMEDIATE | ADVANCED, questionCount: 1~10 (꼬리 질문 제외)
export function startInterview({ categoryId, difficulty, questionCount }) {
    return apiRequest('/api/interview-sessions', {
        method: 'POST',
        body: { categoryId, difficulty, questionCount },
    });
}

// 재면접. 채점까지 끝난(COMPLETED) 면접과 같은 질문으로 새 면접을 시작한다 (출제가 중단된 질문은 빠진다)
export function retryInterview(sessionId) {
    return apiRequest('/api/interview-sessions/' + sessionId + '/retry', { method: 'POST' });
}

// 내 면접 목록. status: IN_PROGRESS | GRADING | COMPLETED | ABANDONED (생략하면 전체)
export function getMyInterviews({ status, page = 0, size = 10 } = {}) {
    const query = new URLSearchParams({ page, size });
    if (status) query.set('status', status);
    return apiRequest('/api/interview-sessions?' + query);
}

// 면접 진행 상황·결과. 피드백과 총점은 COMPLETED일 때만 들어 있다
export function getInterview(sessionId) {
    return apiRequest('/api/interview-sessions/' + sessionId);
}

// 면접 완료. 남은 채점이 있으면 GRADING, 없으면 COMPLETED 응답
export function completeInterview(sessionId) {
    return apiRequest('/api/interview-sessions/' + sessionId + '/completion', { method: 'POST' });
}

// 면접 중단. 중단한 면접은 이어서 진행할 수 없다
export function abandonInterview(sessionId) {
    return apiRequest('/api/interview-sessions/' + sessionId + '/abandonment', { method: 'POST' });
}

// 답변 제출. 응답의 followUpPossible이 false면 채점을 기다리지 않고 다음 질문으로 넘어가도 된다
export function submitAnswer(answerId, answerText) {
    return apiRequest('/api/answers/' + answerId + '/submission', {
        method: 'POST',
        body: { answerText },
    });
}

// 채점 상태. status가 GRADING이 아니게 되면 followUp으로 꼬리 질문 여부를 알 수 있다
export function getAnswerGrading(answerId) {
    return apiRequest('/api/answers/' + answerId);
}

// 같은 카테고리의 완료된 내 면접 중 비교 가능한 기록만 조회
export function getComparableInterviews(interviewId, { page = 0, size = 100 } = {}) {
    const params = new URLSearchParams({ page, size });
    return apiRequest(`/api/me/interviews/${encodeURIComponent(interviewId)}/comparables?${params}`);
}

// 질문 ID 기준으로 정렬된 비교 결과. 점수 차이는 target - base
export function compareInterviews(baseId, targetId) {
    const params = new URLSearchParams({ baseId, targetId });
    return apiRequest(`/api/me/interviews/compare?${params}`);
}
