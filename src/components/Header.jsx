import '../styles/Header.css';
import logo from '../assets/icons/logo.png';

// 변경: Link 추가
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

function Header() {
    const navigate = useNavigate();
    const { user, status, logout } = useAuth();

    async function handleLogout() {
        await logout();
        navigate('/');
    }

    return (
        <header className="header">

            {/* 변경: 로고와 서비스명 전체 클릭 시 홈 이동 */}
            <Link to="/" className="header-logo">
                <img src={logo} alt="InterMate 로고" />
                <span>InterMate</span>
            </Link>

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

                {status === 'authenticated' ? (
                    <>
                        <Link to="/mypage" className="header-user-name">
                            {user?.nickname}님
                        </Link>

                        <button
                            className="header-login-btn"
                            type="button"
                            onClick={handleLogout}
                        >
                            로그아웃
                        </button>
                    </>
                ) : status === 'guest' ? (
                    <>
                        <button
                            className="header-login-btn"
                            type="button"
                            onClick={() => navigate('/login')}
                        >
                            로그인
                        </button>

                        <button
                            className="header-signup-btn"
                            type="button"
                            onClick={() => navigate('/signup')}
                        >
                            회원가입
                        </button>

                        <button 
                        className="header-Notice-btn"
                        type="button"
                        onClick={() => navigate('/Notice')}
                        >
                        공지사항
                        </button>
                    </>
                ) : null}

            </div>
        </header>
    );
}

export default Header;