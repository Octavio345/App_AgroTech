import { useEffect, useState, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { onAuthStateChanged } from "firebase/auth"
import { auth } from "../services/firebase"
import { db } from "../services/firebase"
import { getWeatherByCity } from "../services/weatherService"
import { doc, getDoc, query, where, getDocs, collection } from "firebase/firestore"
import MenuBar from "../components/MenuBar"
import AppHeader from "../components/AppHeader"
import "../styles/Home.css"

export default function Home() {
  const [userData, setUserData] = useState(null)
  const [farmData, setFarmData] = useState(null)
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const canvasRef = useRef(null)
  
  const navigate = useNavigate()

  // Efeito de partículas no background
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    let animationFrameId
    let particles = []

    const resizeCanvas = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width
        this.y = Math.random() * canvas.height
        this.size = Math.random() * 2 + 0.5
        this.speedX = Math.random() * 0.5 - 0.25
        this.speedY = Math.random() * 0.5 - 0.25
        this.color = `rgba(19, 236, 128, ${Math.random() * 0.3})`
      }

      update() {
        this.x += this.speedX
        this.y += this.speedY

        if (this.x > canvas.width) this.x = 0
        if (this.x < 0) this.x = canvas.width
        if (this.y > canvas.height) this.y = 0
        if (this.y < 0) this.y = canvas.height
      }

      draw() {
        ctx.fillStyle = this.color
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const initParticles = () => {
      particles = []
      for (let i = 0; i < 100; i++) {
        particles.push(new Particle())
      }
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      particles.forEach(particle => {
        particle.update()
        particle.draw()
      })

      // Desenhar linhas entre partículas próximas
      particles.forEach((particle, i) => {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particle.x - particles[j].x
          const dy = particle.y - particles[j].y
          const distance = Math.sqrt(dx * dx + dy * dy)

          if (distance < 100) {
            ctx.beginPath()
            ctx.strokeStyle = `rgba(19, 236, 128, ${0.1 * (1 - distance / 100)})`
            ctx.lineWidth = 0.5
            ctx.moveTo(particle.x, particle.y)
            ctx.lineTo(particles[j].x, particles[j].y)
            ctx.stroke()
          }
        }
      })

      animationFrameId = requestAnimationFrame(animate)
    }

    resizeCanvas()
    initParticles()
    animate()

    window.addEventListener('resize', () => {
      resizeCanvas()
      initParticles()
    })

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resizeCanvas)
    }
  }, [])

  // Rastrear posição do mouse para efeitos de glow
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY })
    }

    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setLoading(false)
        return
      }

      try {
        const docRef = doc(db, "users", user.uid)
        const docSnap = await getDoc(docRef)

        if (docSnap.exists()) {
          setUserData(docSnap.data())
        }

        const q = query(
          collection(db, "farms"),
          where("ownerId", "==", user.uid)
        )

        const snapshot = await getDocs(q)

        if (!snapshot.empty) {
          const farm = snapshot.docs[0].data()
          setFarmData(farm)

          if (farm.municipio && farm.uf) {
            const weatherData = await getWeatherByCity(
              farm.municipio,
              farm.uf
            )
            setWeather(weatherData)
          }
        } else {
          setFarmData(null)
          setWeather(null)
        }
      } catch (error) {
        console.error("Erro ao carregar dados:", error)
      } finally {
        setLoading(false)
      }
    })

    return () => unsubscribe()
  }, [])

  const hasFarm = !!farmData

  const getHumidityStatus = (humidity) => {
    if (humidity < 10) return { label: "Crítico", className: "critical", icon: "warning", color: "#ef4444" }
    if (humidity < 20) return { label: "Muito Seco", className: "very-dry", icon: "water_drop", color: "#f97316" }
    if (humidity < 30) return { label: "Seco", className: "dry", icon: "water_drop", color: "#fbbf24" }
    if (humidity < 40) return { label: "Moderado", className: "moderate", icon: "water_drop", color: "#eab308" }
    if (humidity < 60) return { label: "Ideal", className: "ideal", icon: "check_circle", color: "#10b981" }
    if (humidity < 70) return { label: "Úmido", className: "wet", icon: "water_drop", color: "#3b82f6" }
    if (humidity < 80) return { label: "Muito Úmido", className: "very-wet", icon: "water_drop", color: "#8b5cf6" }
    return { label: "Excesso", className: "excess", icon: "warning", color: "#ec4899" }
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <canvas ref={canvasRef} className="background-canvas" />
        <div className="loading-content">
          <div className="loading-logo">
            <span className="material-symbols-outlined">agriculture</span>
          </div>
          <div className="loading-spinner"></div>
          <p>Inicializando sistema...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <canvas ref={canvasRef} className="background-canvas" />
      <div className="mouse-glow" style={{ 
        left: mousePosition.x - 250, 
        top: mousePosition.y - 250 
      }} />
      
      <AppHeader title="AgriTech" showLogo={true} showNotification={true} />
      
      <div className="home-container">
        {/* WELCOME SECTION */}
        <section className="welcome-section">
          <div className="welcome-content">
            <div className="welcome-badge">
              <span className="material-symbols-outlined">verified</span>
              <span>Agricultura de Precisão</span>
            </div>
            <h1 className="welcome-title">
              Olá, <span className="gradient-text">{userData?.name?.split(' ')[0] || "Agricultor"}</span>
            </h1>
            <p className="welcome-subtitle">
              {hasFarm 
                ? `Sistema online • ${farmData.name}`
                : "Comece cadastrando sua fazenda para iniciar o monitoramento"}
            </p>
          </div>
          
          {!hasFarm && (
            <button
              className="register-farm-btn"
              onClick={() => navigate("/cadastrar-fazenda")}
            >
              <span className="material-symbols-outlined">add</span>
              <span>Cadastrar Fazenda</span>
              <div className="btn-glow"></div>
            </button>
          )}
        </section>

        {/* FARM INFO */}
        {hasFarm && (
          <div className="farm-info-card glass">
            <div className="farm-info-content">
              <div className="farm-icon">
                <span className="material-symbols-outlined">agriculture</span>
                <div className="icon-glow"></div>
              </div>
              <div className="farm-details">
                <h3 className="farm-name">{farmData.name}</h3>
                <div className="farm-location">
                  <span className="material-symbols-outlined">location_on</span>
                  <span>{farmData.municipio}, {farmData.uf}</span>
                  <span className="farm-sector">{farmData.sector || "Setor A12"}</span>
                </div>
              </div>
            </div>
            <div className="farm-stats">
              <div className="stat-item">
                <span className="stat-label">Área Total</span>
                <span className="stat-value">1.250 ha</span>
              </div>
              <div className="stat-divider"></div>
              <div className="stat-item">
                <span className="stat-label">Setores</span>
                <span className="stat-value">4</span>
              </div>
              <div className="stat-divider"></div>
              <div className="stat-item">
                <span className="stat-label">Sensores</span>
                <span className="stat-value">12</span>
              </div>
            </div>
          </div>
        )}

        {/* CARDS GRID */}
        <section className="cards-section">
          <div className="section-header">
            <h2 className="section-title">
              <span className="material-symbols-outlined">dashboard</span>
              Monitoramento em Tempo Real
            </h2>
            <div className="section-badge">
              <span className="live-dot"></span>
              <span>AO VIVO</span>
            </div>
          </div>

          <div className="cards-grid">
            {/* Temperatura */}
            <div className={`metric-card glass ${!hasFarm && 'disabled'}`}>
              <div className="card-corner"></div>
              <div className="card-header">
                <div className="card-icon temperature">
                  <span className="material-symbols-outlined">thermostat</span>
                </div>
                <div className="card-info">
                  <span className="card-label">Temperatura</span>
                  <span className="card-sublabel">Ambiente</span>
                </div>
              </div>
              
              <div className="card-main">
                {hasFarm && weather ? (
                  <>
                    <span className="card-value">{weather.temperature}</span>
                    <span className="card-unit">°C</span>
                  </>
                ) : (
                  <span className="card-placeholder">—</span>
                )}
              </div>
              
              <div className="card-footer">
                {hasFarm && weather ? (
                  <>
                    <div className="trend-indicator positive">
                      <span className="material-symbols-outlined">trending_up</span>
                      <span>+2.3%</span>
                    </div>
                    <div className="card-badge">
                      <span className="badge-dot"></span>
                      <span>Estável</span>
                    </div>
                  </>
                ) : (
                  <div className="card-badge disabled">Offline</div>
                )}
              </div>
            </div>

            {/* Umidade */}
            <div className={`metric-card glass ${!hasFarm && 'disabled'}`}>
              <div className="card-corner"></div>
              <div className="card-header">
                <div className="card-icon humidity">
                  <span className="material-symbols-outlined">humidity_percentage</span>
                </div>
                <div className="card-info">
                  <span className="card-label">Umidade</span>
                  <span className="card-sublabel">Solo</span>
                </div>
              </div>
              
              <div className="card-main">
                {hasFarm && weather?.humidity !== undefined ? (
                  <>
                    <span className="card-value">{weather.humidity}</span>
                    <span className="card-unit">%</span>
                  </>
                ) : (
                  <span className="card-placeholder">—</span>
                )}
              </div>
              
              <div className="card-footer">
                {hasFarm && weather?.humidity !== undefined ? (
                  <>
                    <div className="humidity-bar">
                      <div 
                        className="humidity-fill"
                        style={{ 
                          width: `${weather.humidity}%`,
                          backgroundColor: getHumidityStatus(weather.humidity).color
                        }}
                      ></div>
                    </div>
                    <div 
                      className="card-badge"
                      style={{ 
                        background: `${getHumidityStatus(weather.humidity).color}20`,
                        color: getHumidityStatus(weather.humidity).color,
                        borderColor: `${getHumidityStatus(weather.humidity).color}40`
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                        {getHumidityStatus(weather.humidity).icon}
                      </span>
                      <span>{getHumidityStatus(weather.humidity).label}</span>
                    </div>
                  </>
                ) : (
                  <div className="card-badge disabled">Offline</div>
                )}
              </div>
            </div>

            {/* Drone */}
            <div className={`metric-card glass ${!hasFarm && 'disabled'}`}>
              <div className="card-corner"></div>
              <div className="card-header">
                <div className="card-icon drone">
                  <span className="material-symbols-outlined">flight</span>
                </div>
                <div className="card-info">
                  <span className="card-label">Drone</span>
                  <span className="card-sublabel">DJI Phantom 4</span>
                </div>
              </div>
              
              <div className="card-main drone-status">
                {hasFarm ? (
                  <>
                    <div className="status-indicator online">
                      <div className="pulse-ring"></div>
                      <div className="status-dot"></div>
                    </div>
                    <div className="drone-info">
                      <span className="status-text">Pronto para voo</span>
                      <span className="drone-location">Base: Setor A12</span>
                    </div>
                  </>
                ) : (
                  <span className="card-placeholder">—</span>
                )}
              </div>
              
              <div className="card-footer">
                {hasFarm && (
                  <div className="battery-indicator">
                    <span className="material-symbols-outlined battery-icon">battery_full</span>
                    <div className="battery-level">
                      <div className="battery-fill" style={{ width: '94%' }}></div>
                    </div>
                    <span className="battery-percent">94%</span>
                  </div>
                )}
              </div>
            </div>

            {/* Área */}
            <div className={`metric-card glass ${!hasFarm && 'disabled'}`}>
              <div className="card-corner"></div>
              <div className="card-header">
                <div className="card-icon area">
                  <span className="material-symbols-outlined">agriculture</span>
                </div>
                <div className="card-info">
                  <span className="card-label">Área</span>
                  <span className="card-sublabel">Monitorada</span>
                </div>
              </div>
              
              <div className="card-main">
                {hasFarm ? (
                  <>
                    <span className="card-value">1.250</span>
                    <span className="card-unit">ha</span>
                  </>
                ) : (
                  <span className="card-placeholder">—</span>
                )}
              </div>
              
              <div className="card-footer">
                {hasFarm ? (
                  <>
                    <div className="area-chart">
                      <div className="chart-bar" style={{ height: '60%' }}></div>
                      <div className="chart-bar" style={{ height: '80%' }}></div>
                      <div className="chart-bar" style={{ height: '40%' }}></div>
                      <div className="chart-bar" style={{ height: '90%' }}></div>
                    </div>
                    <div className="card-badge">
                      <span>+12%</span>
                    </div>
                  </>
                ) : (
                  <div className="card-badge disabled">Offline</div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* FLIGHT ACTION */}
        {hasFarm && (
          <section className="action-section">
            <button className="flight-action-btn glass" onClick={() => navigate("/novo-voo")}>
              <div className="btn-content">
                <div className="btn-icon-wrapper">
                  <span className="material-symbols-outlined btn-icon">rocket_launch</span>
                  <div className="btn-icon-glow"></div>
                </div>
                <div className="btn-text">
                  <span className="btn-title">Iniciar Missão</span>
                  <span className="btn-subtitle">Mapeamento aéreo • 45min estimados</span>
                </div>
                <div className="btn-arrow-wrapper">
                  <span className="material-symbols-outlined btn-arrow">arrow_forward</span>
                </div>
              </div>
              <div className="btn-progress">
                <div className="progress-bar" style={{ width: '0%' }}></div>
              </div>
            </button>
          </section>
        )}

        {/* ACTIVITIES */}
        <section className="activities-section">
          <div className="section-header">
            <h2 className="section-title">
              <span className="material-symbols-outlined">history</span>
              Atividades Recentes
            </h2>
            {hasFarm && (
              <button className="view-all-btn" onClick={() => navigate("/atividades")}>
                <span>Ver todas</span>
                <span className="material-symbols-outlined">arrow_forward</span>
                <div className="btn-glow"></div>
              </button>
            )}
          </div>

          {hasFarm ? (
            <div className="activities-list">
              <div className="activity-card glass">
                <div className="activity-icon voo">
                  <span className="material-symbols-outlined">flight_takeoff</span>
                  <div className="icon-pulse"></div>
                </div>
                <div className="activity-content">
                  <div className="activity-header">
                    <h4 className="activity-title">Voo de Mapeamento</h4>
                    <span className="activity-time">2h atrás</span>
                  </div>
                  <p className="activity-description">Setor A12 • Imagens multiespectrais</p>
                  <div className="activity-metrics">
                    <div className="metric">
                      <span className="material-symbols-outlined">straighten</span>
                      <span>45.5 ha</span>
                    </div>
                    <div className="metric">
                      <span className="material-symbols-outlined">photo_camera</span>
                      <span>124 imagens</span>
                    </div>
                    <div className="metric">
                      <span className="material-symbols-outlined">check_circle</span>
                      <span>Concluído</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="activity-card glass">
                <div className="activity-icon relatorio">
                  <span className="material-symbols-outlined">analytics</span>
                  <div className="icon-pulse"></div>
                </div>
                <div className="activity-content">
                  <div className="activity-header">
                    <h4 className="activity-title">Análise de Umidade</h4>
                    <span className="activity-time">1 dia atrás</span>
                  </div>
                  <p className="activity-description">Setor B3 • Estresse hídrico detectado</p>
                  <div className="activity-metrics">
                    <div className="metric">
                      <span className="material-symbols-outlined">water_drop</span>
                      <span>32% umidade</span>
                    </div>
                    <div className="metric warning">
                      <span className="material-symbols-outlined">warning</span>
                      <span>Atenção necessária</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-state glass">
              <div className="empty-icon">
                <span className="material-symbols-outlined">inbox</span>
                <div className="empty-icon-ring"></div>
              </div>
              <h3>Nenhuma atividade registrada</h3>
              <p>Cadastre uma fazenda para começar a monitorar suas atividades em tempo real</p>
              <button 
                className="empty-action-btn" 
                onClick={() => navigate("/cadastrar-fazenda")}
              >
                <span className="material-symbols-outlined">add</span>
                <span>Cadastrar Fazenda</span>
                <div className="btn-glow"></div>
              </button>
            </div>
          )}
        </section>

        {/* EXPLORE */}
        <section className="explore-section">
          <h2 className="section-title">
            <span className="material-symbols-outlined">explore</span>
            Módulos do Sistema
          </h2>

          <div className="explore-grid">
            <button className="explore-card glass" onClick={() => navigate("/diagnostico")}>
              <div className="explore-icon diagnose">
                <span className="material-symbols-outlined">eco</span>
                <div className="icon-glow"></div>
              </div>
              <span className="explore-label">Diagnóstico</span>
              <span className="explore-sublabel">Análise de plantas</span>
            </button>

            <button className="explore-card glass" onClick={() => navigate("/clima")}>
              <div className="explore-icon weather">
                <span className="material-symbols-outlined">cloud</span>
                <div className="icon-glow"></div>
              </div>
              <span className="explore-label">Clima</span>
              <span className="explore-sublabel">Previsão 7 dias</span>
            </button>

            <button className="explore-card glass" onClick={() => navigate("/diario")}>
              <div className="explore-icon diary">
                <span className="material-symbols-outlined">menu_book</span>
                <div className="icon-glow"></div>
              </div>
              <span className="explore-label">Diário</span>
              <span className="explore-sublabel">Registros da plantação</span>
            </button>

            <button className="explore-card glass" onClick={() => navigate("/mapa")}>
              <div className="explore-icon map">
                <span className="material-symbols-outlined">map</span>
                <div className="icon-glow"></div>
              </div>
              <span className="explore-label">Mapa</span>
              <span className="explore-sublabel">Visualização 3D</span>
            </button>

            <button className="explore-card glass" onClick={() => navigate("/estoque")}>
              <div className="explore-icon stock">
                <span className="material-symbols-outlined">inventory</span>
                <div className="icon-glow"></div>
              </div>
              <span className="explore-label">Estoque</span>
              <span className="explore-sublabel">Insumos e materiais</span>
            </button>

            <button className="explore-card glass" onClick={() => navigate("/relatorios")}>
              <div className="explore-icon reports">
                <span className="material-symbols-outlined">assessment</span>
                <div className="icon-glow"></div>
              </div>
              <span className="explore-label">Relatórios</span>
              <span className="explore-sublabel">Dados e métricas</span>
            </button>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="app-footer">
          <div className="footer-glow"></div>
          <div className="footer-content">
            <div className="footer-section">
              <div className="footer-logo">
                <span className="material-symbols-outlined">agriculture</span>
                <span>AgriTech</span>
              </div>
              <p className="footer-description">
                Tecnologia de ponta para agricultura de precisão, monitoramento em tempo real e análise de dados.
              </p>
              <div className="social-links">
                <a href="#" className="social-link">
                  <span className="material-symbols-outlined">nest_eco</span>
                </a>
                <a href="#" className="social-link">
                  <span className="material-symbols-outlined">linkedin</span>
                </a>
                <a href="#" className="social-link">
                  <span className="material-symbols-outlined">facebook</span>
                </a>
                <a href="#" className="social-link">
                  <span className="material-symbols-outlined">instagram</span>
                </a>
              </div>
            </div>
            
            <div className="footer-section">
              <h5>Plataforma</h5>
              <ul>
                <li><a href="/dashboard">Dashboard</a></li>
                <li><a href="/fazendas">Fazendas</a></li>
                <li><a href="/voos">Voos</a></li>
                <li><a href="/relatorios">Relatórios</a></li>
                <li><a href="/api">API</a></li>
              </ul>
            </div>
            
            <div className="footer-section">
              <h5>Suporte</h5>
              <ul>
                <li><a href="/ajuda">Central de Ajuda</a></li>
                <li><a href="/documentacao">Documentação</a></li>
                <li><a href="/tutoriais">Tutoriais</a></li>
                <li><a href="/contato">Contato</a></li>
                <li><a href="/status">Status do Sistema</a></li>
              </ul>
            </div>
            
            <div className="footer-section">
              <h5>Legal</h5>
              <ul>
                <li><a href="/termos">Termos de Uso</a></li>
                <li><a href="/privacidade">Privacidade</a></li>
                <li><a href="/seguranca">Segurança</a></li>
                <li><a href="/licencas">Licenças</a></li>
              </ul>
            </div>
          </div>
          
          <div className="footer-bottom">
            <div className="footer-stats">
              <span>🌱 2,500+ fazendas monitoradas</span>
              <span>🚁 15,000+ voos realizados</span>
              <span>📊 1M+ análises processadas</span>
            </div>
            <div className="footer-copyright">
              <p>© 2026 AgriTech. Todos os direitos reservados.</p>
              <p>Versão 2.0.1 • Desenvolvido com precision agriculture</p>
            </div>
          </div>
        </footer>
      </div>

      <MenuBar />
    </>
  )
}