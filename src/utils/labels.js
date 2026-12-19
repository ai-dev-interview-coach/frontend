// 서버 enum 값을 화면 문구로 바꾼다

export const DIFFICULTY_LABELS = {
    BEGINNER: '초급',
    INTERMEDIATE: '중급',
    ADVANCED: '고급',
};

export const SUBMISSION_STATUS_LABELS = {
    PENDING: '검토 중',
    APPROVED: '반영됨',
    REJECTED: '반려됨',
    CANCELED: '취소됨',
};

export const MEMBER_STATUS_LABELS = {
    ACTIVE: '정상',
    SUSPENDED: '정지',
    WITHDRAWN: '탈퇴',
};

export const ROLE_LABELS = {
    USER: '일반',
    ADMIN: '관리자',
};

export const PROVIDER_LABELS = {
    GOOGLE: '구글',
    KAKAO: '카카오',
    NAVER: '네이버',
};

export const SESSION_STATUS_LABELS = {
    IN_PROGRESS: '진행 중',
    GRADING: '채점 중',
    COMPLETED: '완료',
    ABANDONED: '중단',
};

/** ISO 시각 → 'YYYY-MM-DD HH:mm'. 값이 없으면 '-' */
export function formatDateTime(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
        + `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * 카테고리 트리(GET /api/categories)를 질문을 넣을 수 있는 말단 카테고리 목록으로 펼친다.
 * [{ group: '백엔드', options: [{ id, label: 'Spring Boot' }] }]
 */
export function toCategoryGroups(tree) {
    return (tree ?? []).map((top) => {
        const options = [];
        const walk = (node, path) => {
            const children = node.children ?? [];
            if (children.length === 0) {
                options.push({ id: node.id, label: path.join(' > ') || node.name });
                return;
            }
            children.forEach((child) => walk(child, [...path, child.name]));
        };
        walk(top, []);
        return { group: top.name, options };
    });
}
