import { Outlet } from 'react-router-dom';
import Footer from './Footer';

// 모든 페이지 공통 레이아웃: 페이지 내용 + 하단 푸터
function Layout() {
    return (
        <div className="app-layout">
            <div className="app-content">
                <Outlet />
            </div>
            <Footer />
        </div>
    );
}

export default Layout;
