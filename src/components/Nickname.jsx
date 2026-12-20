// 닉네임과 4자리 태그를 함께 보여준다 (예: 개발자#0427). 태그가 없으면 닉네임만
export default function Nickname({ name, tag }) {
    return (
        <span className="nickname">
            {name}
            {tag && <span className="nickname-tag">#{tag}</span>}
        </span>
    );
}
