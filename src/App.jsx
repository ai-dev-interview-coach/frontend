import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Login from './pages/Login';

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* 메인 화면 */}
                <Route path="/" element={<Header />} />

                {/* 로그인 화면 */}
                <Route path="/login" element={<Login />} />

            </Routes>
        </BrowserRouter>
    );
}

export default App;