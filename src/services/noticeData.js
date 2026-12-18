// 백엔드 API 연동 전 화면 및 기능 테스트용 데이터
let notices = [
    {
        id: 1,
        title: 'InterMate 서비스 이용 안내',
        content: '안녕하세요, InterMate입니다.\n\nInterMate는 IT 기술면접 연습을 위한 AI 기반 서비스입니다.\n서비스 이용에 관한 새로운 소식과 안내는 공지사항을 통해 확인하실 수 있습니다.\n\n감사합니다.',
        date: '2026.12.11',
        views: 128,
        isPinned: true
    },
    {
        id: 2,
        title: 'InterMate 업데이트 안내 101.80.01',
        content: '서비스 업데이트 관련 안내입니다.',
        date: '2026.12.10',
        views: 96,
        isPinned: true
    },
    {
        id: 3,
        title: '서비스 업데이트 안내',
        content: '서비스 업데이트 내용을 확인해주세요.',
        date: '2026.12.09',
        views: 52,
        isPinned: false
    },
    {
        id: 4,
        title: '커뮤니티 이용 수칙 안내',
        content: '커뮤니티 이용 수칙을 준수해주세요.',
        date: '2026.12.08',
        views: 43,
        isPinned: false
    },
    {
        id: 5,
        title: 'InterMate 서비스 오픈 안내',
        content: 'InterMate 서비스가 오픈되었습니다.',
        date: '2026.12.07',
        views: 31,
        isPinned: false
    },
    {
        id: 6,
        title: 'AI 면접 기능 이용 방법',
        content: '면접보기 메뉴에서 면접 연습을 시작할 수 있습니다.',
        date: '2026.12.06',
        views: 78,
        isPinned: false
    },
    {
        id: 7,
        title: '회원가입 및 로그인 안내',
        content: '회원가입 후 InterMate의 서비스를 이용할 수 있습니다.',
        date: '2026.12.05',
        views: 62,
        isPinned: false
    }
];

let nextId = 8;

// 전체 공지사항 조회
export function getNotices() {
    return [...notices];
}

// 공지사항 상세 조회
export function getNotice(id) {
    return notices.find(notice => notice.id === Number(id));
}

// 공지사항 등록
export function createNotice(data) {
    const notice = {
        ...data,
        id: nextId++,
        date: new Intl.DateTimeFormat('sv-SE', {
            timeZone: 'Asia/Seoul'
        }).format(new Date()).replaceAll('-', '.'),
        views: 0
    };

    notices = [notice, ...notices];

    return notice;
}

// 공지사항 수정
export function updateNotice(id, data) {
    notices = notices.map(notice =>
        notice.id === Number(id)
            ? {
                ...notice,
                title: data.title,
                content: data.content,
                isPinned: data.isPinned
            }
            : notice
    );
}

// 공지사항 삭제
export function deleteNotice(id) {
    notices = notices.filter(
        notice => notice.id !== Number(id)
    );
}