import '../styles/Header.css';
import logo from '../assets/icons/logo.png';
import { useNavigate } from 'react-router-dom';

function Header() {

    // 페이지 이동을 위한 함수
    const navigate = useNavigate();

    return (
        <header className="header">
            <div className="header-logo">
                <img src={logo} alt="InterMate 로고" />
                <span>InterMate</span>
            </div>

            <nav className="header-menu">
                <a href="/">홈</a>
                <a href="/interview">면접보기</a>
                <a href="/board">게시판</a>
            </nav>

            <div className="header-login">

                {/* 다크·라이트 모드 전환 버튼 */}
                <button className="header-theme-btn" type="button">
                    ☀
                </button>

                {/* 추가: 클릭하면 로그인 페이지로 이동 */}
                <button
                    className="header-login-btn"
                    type="button"
                    onClick={() => navigate('/login')}
                >
                    로그인
                </button>

                <button className="header-signup-btn" type="button">
                    회원가입
                </button>
            </div>
        </header>
    );
}

export default Header;