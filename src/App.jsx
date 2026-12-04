import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';

// 수정: mypage → MyPage
import MyPage from './pages/MyPage';
import Home from './pages/Home';

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* 메인 화면 */}
                <Route path="/" element={<Home />} />

                {/* 로그인 화면 */}
                <Route path="/login" element={<Login />} />

                {/* 마이페이지 */}
                <Route path="/mypage" element={<MyPage />} />

            </Routes>
        </BrowserRouter>
    );
}

export default App;