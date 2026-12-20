// 닉네임 태그는 네 자리 숫자 문자열이다. 응답에서 숫자로 내려와도 같은 값으로 비교한다.
function normalizeTag(tag) {
    if (tag == null || !/^\d{1,4}$/.test(String(tag))) return null;
    return String(tag).padStart(4, '0');
}

// 서버는 수정/삭제 요청마다 실제 회원 ID를 검사한다.
// 화면에는 작성자 정보가 확인된 경우에만 관리 버튼을 보여준다.
export function isBoardOwner(user, board) {
    if (user?.id == null || !board) return false;
    if (typeof board.mine === 'boolean') return board.mine;
    if (board.authorId != null) return String(user.id) === String(board.authorId);

    const userTag = normalizeTag(user.nicknameTag);
    const authorTag = normalizeTag(board.authorTag);
    return typeof user.nickname === 'string' && user.nickname.length > 0
        && user.nickname === board.author
        && userTag !== null && authorTag !== null && userTag === authorTag;
}

export function apiErrorMessage(error, fallback) {
    const message = error?.message || fallback;
    const detail = [error?.status || null, error?.code].filter(Boolean).join(' / ');
    return detail ? message + ' (' + detail + ')' : message;
}
