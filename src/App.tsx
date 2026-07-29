import './App.css'
import { Link } from 'react-router-dom'
import { PATHS } from './router/paths'

function App() {
    return (
        <main>
            <header>
                <div>
                    Mqs Test Logo
                </div>
                <nav>
                    <ul>
                        <li>Test nav</li>
                        <li>Test nav</li>
                        <li>Test nav</li>
                        <li>Test nav</li>
                    </ul>
                </nav>
                <Link to={`${PATHS.AUTH}/login`}>
                    Login
                </Link>
            </header>
        </main>
    )
}

export default App
