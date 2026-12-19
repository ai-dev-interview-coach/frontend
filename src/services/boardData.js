const initialPosts = [
    {
        id: 1,
        category: '정보용',
        title: '신입 개발자가 알아야 할 Java 핵심 개념',
        content: '신입 개발자가 반드시 알아야 할 Java의 기본 개념을 정리했습니다.',
        tags: ['Java', '개발 입문'],
        authorId: 'demo-1',
        author: 'user01',
        date: '2026-11-30',
        likes: 86,
        comments: 12
    },
    {
        id: 2,
        category: '정보용',
        title: 'SQLD 공부 자료 공유합니다',
        content: 'SQLD 시험 준비하면서 정리한 핵심 개념과 기출 문제 자료를 공유합니다.',
        tags: ['SQL', '자격증'],
        authorId: 'demo-2',
        author: 'user02',
        date: '2026-11-30',
        likes: 54,
        comments: 8
    },
    {
        id: 3,
        category: '정보용',
        title: '프론트엔드 기술면접 질문 정리',
        content: '프론트엔드 기술면접에서 자주 나오는 질문들을 정리했습니다.',
        tags: ['프론트엔드', '면접'],
        authorId: 'demo-3',
        author: 'user03',
        date: '2026-11-30',
        likes: 31,
        comments: 5
    },
    {
        id: 4,
        category: '소통용',
        title: '개발 공부 어떻게 하고 계신가요?',
        content: '다른 분들의 공부 방법이 궁금합니다.',
        tags: ['공부', '소통'],
        authorId: 'demo-1',
        author: 'user01',
        date: '2026-12-01',
        likes: 15,
        comments: 7
    },
    {
        id: 5,
        category: '건의용',
        title: '면접 질문을 추가해 주세요',
        content: '다양한 직무의 면접 질문이 추가되면 좋겠습니다.',
        tags: ['서비스', '건의'],
        authorId: 'demo-2',
        author: 'user02',
        date: '2026-12-02',
        likes: 8,
        comments: 2
    }
];

// 브라우저 테스트용 데이터 저장소. API 연동 시 교체합니다.
const POST_KEY = 'intermate-demo-posts';
const META_KEY = 'intermate-demo-post-meta';
function read(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
    }
    catch {
        return fallback;
    }
}
function savedPosts() {
    const rows = read(POST_KEY, []);
    return Array.isArray(rows) ? rows.filter(p => p && p.id != null && typeof p.title === 'string' && typeof p.content === 'string' && typeof p.date === 'string' && Array.isArray(p.tags)) : [];
}
function metadata() {
    const value = read(META_KEY, {});
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}
export function getPosts() {
    const meta = metadata();
    return [...savedPosts(), ...initialPosts].map(post => {
        const extra = meta[String(post.id)] || {};
        const likedBy = Array.isArray(extra.likedBy) ? extra.likedBy : [];
        const replies = Array.isArray(extra.replies) ? extra.replies : [];
        return { ...post, likedBy, replies, likes: Number(post.likes || 0) + likedBy.length, comments: Number(post.comments || 0) + replies.length };
    });
}
export function updatePostMeta(id, update) {
    const meta = metadata();
    meta[String(id)] = update(meta[String(id)] || {});
    localStorage.setItem(META_KEY, JSON.stringify(meta));
}
export function changeOwnPost(id, userId, changes) {
    const rows = savedPosts();
    const post = rows.find(p => String(p.id) === String(id));
    if (userId == null || !post || String(post.authorId) !== String(userId)) throw new Error('수정·삭제 권한이 없습니다.');
    localStorage.setItem(POST_KEY, JSON.stringify(changes === null ? rows.filter(p => p !== post) : rows.map(p => p === post ? {...p, title: changes.title, content: changes.content} : p)));
}
