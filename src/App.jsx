// App.js
import { BrowserRouter, Routes, Route } from "react-router-dom"
import { useState, useEffect } from "react"
import { AnimatePresence } from "framer-motion"
import Landing from "./pages/Landing"
import Intro from "./pages/Intro"
import Login from "./pages/Login"
import Register from "./pages/Register"
import Home from "./pages/Home"
import SplashScreen from "./components/SplashScreen"
import ScrollToTop from "./components/ScrollToTop"
import CadastrarFazenda from "./pages/CadastroFazenda"
import Profile from "./pages/Profile"
import ForgotPassword from "./pages/ForgotPassword"
import Explore from "./pages/Explore"
import "./App.css"

function App() {
  // 🔥 Agora começa FALSE (não mostra splash ao abrir app)
  const [loading, setLoading] = useState(false)

  // ✅ REMOVIDO o useEffect que manipulava o body

  return (
    <BrowserRouter>

      <ScrollToTop />
      <AnimatePresence mode="wait">
        {loading ? (
          <SplashScreen
            key="splash"
            onComplete={() => setLoading(false)}
          />
        ) : (
         <Routes key="app">
            <Route path="/" element={<Landing />} />
            <Route path="/app" element={<Intro />} />
            <Route 
              path="/login" 
              element={<Login setAppLoading={setLoading} />} 
            />
            <Route path="/register" element={<Register />} />
            <Route path="/home" element={<Home />} />
            <Route path="/cadastrar-fazenda" element={<CadastrarFazenda />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/explore" element={<Explore />} />
          </Routes>
        )}
      </AnimatePresence>
    </BrowserRouter>
  )
}

export default App