import '../styles/Header.css';
import logo from '../assets/icons/logo.png';

import { useState } from 'react';
import { useNavigate, Link, NavLink } from 'react-router-dom';
import { Menu, X, Sun, Moon, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../contexts/ThemeContext';

// 상단 내비게이션 메뉴 (end: 하위 경로에서는 활성화하지 않음)
const NAV_ITEMS = [
    { to: '/', label: '홈', end: true },
    { to: '/interview', label: '면접보기' },
    { to: '/board', label: '게시판' },
    { to: '/notice', label: '공지사항' },
];

// 로그인한 회원에게만 보이는 메뉴. adminOnly 는 ADMIN 에게만 (실제 권한 검사는 백엔드가 한다)
const MEMBER_NAV_ITEMS = [
    { to: '/question-submissions', label: '질문 건의' },
    { to: '/admin', label: '관리자', adminOnly: true },
];

function Header() {
    const navigate = useNavigate();
    const { user, status, logout } = useAuth();

    // 모바일에서 메뉴 펼침 여부
    const [menuOpen, setMenuOpen] = useState(false);
    const { theme, toggleTheme } = useTheme();

    function closeMenu() {
        setMenuOpen(false);
    }

    async function handleLogout() {
        closeMenu();
        await logout();
        navigate('/');
    }

    const nickname = user?.nickname ?? '';
    const navItems = status === 'authenticated'
        ? [...NAV_ITEMS, ...MEMBER_NAV_ITEMS.filter((item) => !item.adminOnly || user?.role === 'ADMIN')]
        : NAV_ITEMS;

    return (
        <header className={menuOpen ? 'header is-open' : 'header'}>
            <div className="header-inner">

                {/* 로고와 서비스명 클릭 시 홈 이동 */}
                <Link to="/" className="header-logo" onClick={closeMenu}>
                    <img src={logo} alt="" />
                    <span>InterMate</span>
                </Link>

                {/* 모바일 메뉴 열기·닫기 버튼 */}
                <button
                    className="header-toggle"
                    type="button"
                    aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'}
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((open) => !open)}
                >
                    {menuOpen ? <X size={22} /> : <Menu size={22} />}
                </button>

                <nav className="header-menu" aria-label="주요 메뉴">
                    {navItems.map(({ to, label, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            className={({ isActive }) => (isActive ? 'header-menu-link is-active' : 'header-menu-link')}
                            onClick={closeMenu}
                        >
                            {label}
                        </NavLink>
                    ))}
                </nav>

                <div className="header-actions">

                    {/* 다크·라이트 모드 전환 버튼 */}
                    <button
                        className="header-theme-btn"
                        type="button"
                        onClick={toggleTheme}
                        aria-label={theme === 'dark'
                            ? '라이트모드 전환'
                            : '다크모드 전환'}
                        title={theme === 'dark'
                            ? '라이트모드 전환'
                            : '다크모드 전환'}
                    >
                        {theme === 'dark'
                            ? <Sun size={20} />
                            : <Moon size={20} />
                        }
                    </button>

                    {status === 'authenticated' ? (
                        <>
                            <Link to="/mypage" className="header-user" onClick={closeMenu}>
                                <span className="header-user-avatar" aria-hidden="true">
                                    {nickname.charAt(0) || '?'}
                                </span>
                                <span className="header-user-name">{nickname}님</span>
                            </Link>

                            <button className="header-btn header-btn-ghost" type="button" onClick={handleLogout}>
                                <LogOut size={16} aria-hidden="true" />
                                로그아웃
                            </button>
                        </>
                    ) : status === 'guest' ? (
                        <>
                            <Link to="/login" className="header-btn header-btn-ghost" onClick={closeMenu}>
                                로그인
                            </Link>
                            <Link to="/signup" className="header-btn header-btn-primary" onClick={closeMenu}>
                                회원가입
                            </Link>
                        </>
                    ) : null}

                </div>
            </div>
        </header>
    );
}

export default Header;
