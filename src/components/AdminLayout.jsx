import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ShieldCheck, ShieldAlert } from 'lucide-react';
import Header from './Header';
import { useAuth } from '../hooks/useAuth';
import '../styles/Admin.css';

const ADMIN_TABS = [
    { to: '/admin/submissions', label: '질문 건의' },
    { to: '/admin/members', label: '회원' },
];

/**
 * 관리자 화면 공통 레이아웃 + 접근 제어.
 * 화면은 ADMIN 에게만 보여 주지만, 실제 권한 검사는 백엔드(/api/admin/** → 403)가 한다.
 */
function AdminLayout() {
    const { user, status } = useAuth();
    const location = useLocation();

    if (status === 'loading') {
        return (
            <>
                <Header />
                <main className="admin-page"><p className="admin-status">로그인 상태 확인 중...</p></main>
            </>
        );
    }

    if (status !== 'authenticated') {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    if (user?.role !== 'ADMIN') {
        return (
            <>
                <Header />
                <main className="admin-page">
                    <div className="admin-denied" role="alert">
                        <ShieldAlert size={40} aria-hidden="true" />
                        <h1>접근 권한이 없습니다</h1>
                        <p>관리자 계정으로 로그인해야 볼 수 있는 페이지입니다.</p>
                    </div>
                </main>
            </>
        );
    }

    return (
        <>
            <Header />
            <main className="admin-page">
                <div className="admin-container">
                    <div className="admin-heading">
                        <h1>
                            <span className="admin-heading-icon"><ShieldCheck size={24} aria-hidden="true" /></span>
                            관리자
                        </h1>
                        <nav className="admin-tabs" aria-label="관리자 메뉴">
                            {ADMIN_TABS.map(({ to, label }) => (
                                <NavLink
                                    key={to}
                                    to={to}
                                    className={({ isActive }) => (isActive ? 'admin-tab is-active' : 'admin-tab')}
                                >
                                    {label}
                                </NavLink>
                            ))}
                        </nav>
                    </div>
                    <Outlet />
                </div>
            </main>
        </>
    );
}

export default AdminLayout;
