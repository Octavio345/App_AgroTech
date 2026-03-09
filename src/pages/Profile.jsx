// Profile.jsx - Versão corrigida com os campos exatos do Firestore
import { useState, useEffect } from "react"
import { auth, db } from "../services/firebase"
import { doc, getDoc, updateDoc, collection, query, where, getDocs } from "firebase/firestore"
import { useNavigate } from "react-router-dom"
import "../styles/Profile.css"
import MenuBar from "../components/MenuBar"
import AppHeader from "../components/AppHeader"

export default function Profile() {
  const [user, setUser] = useState(null)
  const [userData, setUserData] = useState(null)
  const [farmData, setFarmData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState("pessoal")
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    type: "",
    document: "",
    hectares: "",
    email: "",
    profileIcon: "👨‍🌾",
    phone: "",
    city: "",
    state: ""
  })
  const [alertMessage, setAlertMessage] = useState({ type: "", text: "" })
  const navigate = useNavigate()

  const profileIcons = ["👨‍🌾", "🚜", "🌱", "🌽", "🌻", "🐄", "🐓", "🍎", "🌾", "🧑‍🌾", "🌿", "🍊", "🐝", "🚛", "🏡"]

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      if (currentUser) {
        setUser(currentUser)
        await loadUserData(currentUser.uid)
        await loadFarmData(currentUser.uid)
      } else {
        navigate("/login")
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [navigate])

  const loadUserData = async (uid) => {
    try {
      const userDoc = await getDoc(doc(db, "users", uid))
      if (userDoc.exists()) {
        const data = userDoc.data()
        setUserData(data)
        setFormData({
          name: data.name || "",
          age: data.age || "",
          type: data.type || "",
          document: data.document || "",
          hectares: data.hectares || "",
          email: data.email || "",
          profileIcon: data.profileIcon || "👨‍🌾",
          phone: data.phone || "",
          city: data.city || "",
          state: data.state || ""
        })
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error)
      showAlert("error", "Erro ao carregar perfil")
    }
  }

  // 🔥 FUNÇÃO CORRIGIDA com os campos exatos do seu Firestore
  const loadFarmData = async (uid) => {
    try {
      const farmsRef = collection(db, "farms")
      const q = query(farmsRef, where("ownerId", "==", uid))
      const querySnapshot = await getDocs(q)

      if (!querySnapshot.empty) {
        const farmDoc = querySnapshot.docs[0]
        const data = farmDoc.data()
        
        setFarmData({
          id: farmDoc.id,
          name: data.name || "",
          area_total: data.area_total || "0", // Manter como string ou converter?
          bairro: data.bairro || "",
          cep: data.cep || "",
          createdAt: data.createdAt || null,
          data_aquisicao: data.data_aquisicao || "",
          municipio: data.municipio || "",
          plantacao: data.plantacao || "",
          telefone: data.telefone || "",
          tipo_proprietario: data.tipo_proprietario || "",
          uf: data.uf || ""
        })
      } else {
        setFarmData(null)
      }
    } catch (error) {
      console.error("Erro ao carregar fazenda:", error)
      showAlert("error", "Erro ao carregar dados da fazenda")
    }
  }

  const showAlert = (type, text) => {
    setAlertMessage({ type, text })
    setTimeout(() => setAlertMessage({ type: "", text: "" }), 3000)
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleIconSelect = (icon) => {
    setFormData({ ...formData, profileIcon: icon })
  }

  const handleSave = async () => {
    if (!user) return

    setSaving(true)
    try {
      const userRef = doc(db, "users", user.uid)
      await updateDoc(userRef, {
        name: formData.name,
        age: parseInt(formData.age) || null,
        type: formData.type,
        document: formData.document,
        hectares: parseFloat(formData.hectares) || null,
        profileIcon: formData.profileIcon,
        phone: formData.phone,
        city: formData.city,
        state: formData.state,
        updatedAt: new Date().toISOString()
      })

      showAlert("success", "Perfil atualizado com sucesso! 🌱")
      setEditing(false)
      await loadUserData(user.uid)
    } catch (error) {
      console.error("Erro ao atualizar:", error)
      showAlert("error", "Erro ao atualizar perfil")
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    try {
      await auth.signOut()
      navigate("/login")
    } catch (error) {
      console.error("Erro ao sair:", error)
    }
  }

  const handleAddFarm = () => {
    navigate("/cadastrar-fazenda")
  }

  const formatDocument = (doc) => {
    if (!doc) return "Não informado"
    if (formData.type === "CPF" && doc.length === 11) {
      return doc.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
    } else if (formData.type === "PJ" && doc.length === 14) {
      return doc.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5")
    }
    return doc
  }

  const calculateMemberTime = () => {
    if (!userData?.createdAt) return "Hoje"
    const created = new Date(userData.createdAt)
    const now = new Date()
    const diffTime = Math.abs(now - created)
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays < 30) return `${diffDays} dias`
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} meses`
    return `${Math.floor(diffDays / 365)} anos`
  }

  // 🔥 FUNÇÃO CORRIGIDA - Converte string para número com segurança
  const getTotalHectares = () => {
    if (farmData?.area_total) {
      // Converte a string para número
      const area = parseFloat(farmData.area_total)
      if (!isNaN(area)) {
        return area.toFixed(1)
      }
    }
    if (userData?.hectares) {
      const userArea = parseFloat(userData.hectares)
      if (!isNaN(userArea)) {
        return userArea.toFixed(1)
      }
    }
    return "0"
  }

  // Formatar telefone (opcional)
  const formatPhone = (phone) => {
    if (!phone) return "Não informado"
    // Assume formato: 19998435678 -> (19) 99843-5678
    if (phone.length === 11) {
      return phone.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3")
    } else if (phone.length === 10) {
      return phone.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3")
    }
    return phone
  }

  if (loading) {
    return (
      <div className="profile-loading">
        <div className="loading-spinner"></div>
        <p>Carregando seu perfil...</p>
      </div>
    )
  }

  return (
    <div className="profile-container">
      {/* Top Navigation */}
      <AppHeader title="Início" showLogo={true} showNotification={true} />

      {/* Profile Header */}
      <div className="profile-header">
        <div 
          className={`profile-avatar-large ${editing ? 'editing' : ''}`}
          onClick={() => editing && setActiveTab("editar")}
        >
          <span>{formData.profileIcon}</span>
          {editing && (
            <div className="profile-avatar-edit">
              <span className="material-symbols-outlined">edit</span>
            </div>
          )}
        </div>
        <div className="profile-title-section">
          <h1>{userData?.name || "Agricultor"}</h1>
          <div className="profile-badge">
            <span className="material-symbols-outlined">eco</span>
            <span>Membro há {calculateMemberTime()}</span>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="profile-stats-row">
        <div className="stat-card">
          <div className="stat-value">{getTotalHectares()}</div>
          <div className="stat-label">Hectares</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{userData?.age || "-"}</div>
          <div className="stat-label">Idade</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{farmData ? 1 : 0}</div>
          <div className="stat-label">Fazendas</div>
        </div>
      </div>

       {/* Actions */}
      <div className="profile-actions">
        {!editing ? (
          <>
            <button 
              className="profile-btn btn-primary"
              onClick={() => setEditing(true)}
            >
              <span className="material-symbols-outlined">edit</span>
              Editar Perfil
            </button>
            <button 
              className="profile-btn btn-danger"
              onClick={handleLogout}
            >
              <span className="material-symbols-outlined">logout</span>
              Sair
            </button>
          </>
        ) : (
          <>
            <button 
              className="profile-btn btn-primary"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="loading-spinner" style={{ width: 22, height: 22 }}></span>
                  Salvando...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined">save</span>
                  Salvar Alterações
                </>
              )}
            </button>
            <button 
              className="profile-btn btn-secondary"
              onClick={() => {
                setEditing(false)
                setFormData({
                  name: userData?.name || "",
                  age: userData?.age || "",
                  type: userData?.type || "",
                  document: userData?.document || "",
                  hectares: userData?.hectares || "",
                  email: user?.email || "",
                  profileIcon: userData?.profileIcon || "👨‍🌾",
                  phone: userData?.phone || "",
                  city: userData?.city || "",
                  state: userData?.state || ""
                })
              }}
            >
              <span className="material-symbols-outlined">close</span>
              Cancelar
            </button>
          </>
        )}
      </div>

      {/* Tabs */}
      <div className="profile-tabs">
        <button 
          className={`tab-btn ${activeTab === "pessoal" ? 'active' : ''}`}
          onClick={() => setActiveTab("pessoal")}
        >
          <span className="material-symbols-outlined">person</span>
          Pessoal
        </button>
        <button 
          className={`tab-btn ${activeTab === "fazenda" ? 'active' : ''}`}
          onClick={() => setActiveTab("fazenda")}
        >
          <span className="material-symbols-outlined">agriculture</span>
          Fazenda
        </button>
        <button 
          className={`tab-btn ${activeTab === "editar" ? 'active' : ''}`}
          onClick={() => setEditing(true)}
        >
          <span className="material-symbols-outlined">edit</span>
          Editar
        </button>
      </div>

      {/* Alert */}
      {alertMessage.text && (
        <div className={`alert-message ${alertMessage.type}`}>
          {alertMessage.text}
        </div>
      )}

      {/* Content */}
      <div className="profile-content">
        {!editing ? (
          /* MODO VISUALIZAÇÃO */
          <>
            {activeTab === "pessoal" && (
              <div className="info-card">
                <div className="info-card-header">
                  <span className="material-symbols-outlined">person</span>
                  <h3>Informações Pessoais</h3>
                </div>
                
                <div className="info-item">
                  <span className="info-label">
                    <span className="material-symbols-outlined">badge</span>
                    Nome
                  </span>
                  <span className="info-value">{userData?.name || "Não informado"}</span>
                </div>

                <div className="info-item">
                  <span className="info-label">
                    <span className="material-symbols-outlined">cake</span>
                    Idade
                  </span>
                  <span className="info-value">{userData?.age ? `${userData.age} anos` : "Não informado"}</span>
                </div>

                <div className="info-item">
                  <span className="info-label">
                    <span className="material-symbols-outlined">call</span>
                    Telefone
                  </span>
                  <span className="info-value">{userData?.phone || "Não informado"}</span>
                </div>

                <div className="info-item">
                  <span className="info-label">
                    <span className="material-symbols-outlined">mail</span>
                    Email
                  </span>
                  <span className="info-value badge">{user?.email}</span>
                </div>

                {userData?.document && (
                  <div className="info-item">
                    <span className="info-label">
                      <span className="material-symbols-outlined">assignment_ind</span>
                      {userData?.type === "CPF" ? "CPF" : "CNPJ"}
                    </span>
                    <span className="info-value">{formatDocument(userData.document)}</span>
                  </div>
                )}
              </div>
            )}

            {activeTab === "fazenda" && (
              <div className="info-card">
                <div className="info-card-header">
                  <span className="material-symbols-outlined">agriculture</span>
                  <h3>Minha Fazenda</h3>
                </div>

                {!farmData ? (
                  /* Estado vazio */
                  <div className="empty-state" style={{ padding: '32px 16px' }}>
                    <div className="empty-state-icon">
                      <span className="material-symbols-outlined">agriculture</span>
                    </div>
                    <h4>Nenhuma fazenda cadastrada</h4>
                    <p style={{ marginBottom: '20px' }}>
                      Comece cadastrando sua primeira fazenda
                    </p>
                    <button 
                      className="profile-btn btn-primary" 
                      onClick={handleAddFarm}
                      style={{ width: 'auto', padding: '12px 24px' }}
                    >
                      <span className="material-symbols-outlined">add</span>
                      Cadastrar Fazenda
                    </button>
                  </div>
                ) : (
                  /* Dados da fazenda com campos CORRETOS */
                  <div>
                    {/* Nome da Fazenda */}
                    <div className="info-item">
                      <span className="info-label">
                        <span className="material-symbols-outlined">badge</span>
                        Nome da Fazenda
                      </span>
                      <span className="info-value">{farmData.name || "Não informado"}</span>
                    </div>

                    {/* Área Total (convertendo string para número) */}
                    <div className="info-item">
                      <span className="info-label">
                        <span className="material-symbols-outlined">square_foot</span>
                        Área Total
                      </span>
                      <span className="info-value">
                        {farmData.area_total 
                          ? `${parseFloat(farmData.area_total).toFixed(1)} ha` 
                          : "Não informado"}
                      </span>
                    </div>

                    {/* Localização (Cidade/UF) */}
                    <div className="info-item">
                      <span className="info-label">
                        <span className="material-symbols-outlined">location_on</span>
                        Localização
                      </span>
                      <span className="info-value">
                        {farmData.municipio && farmData.uf 
                          ? `${farmData.municipio}/${farmData.uf}` 
                          : "Não informado"}
                      </span>
                    </div>

                    {/* Bairro */}
                    {farmData.bairro && (
                      <div className="info-item">
                        <span className="info-label">
                          <span className="material-symbols-outlined">pin_drop</span>
                          Bairro
                        </span>
                        <span className="info-value">{farmData.bairro}</span>
                      </div>
                    )}

                    {/* CEP */}
                    {farmData.cep && (
                      <div className="info-item">
                        <span className="info-label">
                          <span className="material-symbols-outlined">mail</span>
                          CEP
                        </span>
                        <span className="info-value">{farmData.cep}</span>
                      </div>
                    )}

                    {/* Cultura/Plantação */}
                    <div className="info-item">
                      <span className="info-label">
                        <span className="material-symbols-outlined">grass</span>
                        Cultura
                      </span>
                      <span className="info-value">{farmData.plantacao || "Não informado"}</span>
                    </div>

                    {/* Telefone da Fazenda */}
                    {farmData.telefone && (
                      <div className="info-item">
                        <span className="info-label">
                          <span className="material-symbols-outlined">call</span>
                          Telefone
                        </span>
                        <span className="info-value">{formatPhone(farmData.telefone)}</span>
                      </div>
                    )}

                    {/* Tipo de Proprietário */}
                    {farmData.tipo_proprietario && (
                      <div className="info-item">
                        <span className="info-label">
                          <span className="material-symbols-outlined">badge</span>
                          Tipo
                        </span>
                        <span className="info-value">
                          {farmData.tipo_proprietario === "PF" ? "Pessoa Física" : "Pessoa Jurídica"}
                        </span>
                      </div>
                    )}

                    {/* Data de Aquisição */}
                    {farmData.data_aquisicao && (
                      <div className="info-item">
                        <span className="info-label">
                          <span className="material-symbols-outlined">calendar_today</span>
                          Data de Aquisição
                        </span>
                        <span className="info-value">
                          {new Date(farmData.data_aquisicao).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    )}

                    {/* Botão para editar fazenda */}
                    <button 
                      className="profile-btn btn-secondary" 
                      onClick={() => navigate("/editar-fazenda", { state: { farmData } })}
                      style={{ marginTop: '20px', width: '100%' }}
                    >
                      <span className="material-symbols-outlined">edit</span>
                      Editar Fazenda
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          /* MODO EDIÇÃO (igual ao anterior) */
          <div className="info-card">
            <div className="info-card-header">
              <span className="material-symbols-outlined">edit</span>
              <h3>Editar Perfil</h3>
            </div>

            {/* Icon Selector */}
            <div className="icon-selector">
              <label>Escolha seu ícone</label>
              <div className="icon-grid">
                {profileIcons.map((icon, index) => (
                  <button
                    key={index}
                    className={`icon-option ${formData.profileIcon === icon ? 'selected' : ''}`}
                    onClick={() => handleIconSelect(icon)}
                    type="button"
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            {/* Formulário */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <input
                className="edit-input"
                name="name"
                value={formData.name}
                placeholder="Nome completo"
                onChange={handleChange}
              />

              <input
                className="edit-input"
                type="number"
                name="age"
                value={formData.age}
                placeholder="Idade"
                min="0"
                max="120"
                onChange={handleChange}
              />

              <input
                className="edit-input"
                name="phone"
                value={formData.phone}
                placeholder="Telefone"
                onChange={handleChange}
              />

              <select
                className="edit-select"
                name="type"
                value={formData.type}
                onChange={handleChange}
              >
                <option value="">Tipo de proprietário</option>
                <option value="CPF">Pessoa Física (CPF)</option>
                <option value="PJ">Pessoa Jurídica (CNPJ)</option>
              </select>

              {formData.type && (
                <input
                  className="edit-input"
                  name="document"
                  value={formData.document}
                  placeholder={formData.type === "CPF" ? "CPF" : "CNPJ"}
                  maxLength={formData.type === "CPF" ? 11 : 14}
                  onChange={handleChange}
                />
              )}

              <input
                className="edit-input"
                type="number"
                name="hectares"
                value={formData.hectares}
                placeholder="Hectares totais"
                min="0"
                step="0.1"
                onChange={handleChange}
              />

              <div className="input-row">
                <input
                  className="edit-input"
                  name="city"
                  value={formData.city}
                  placeholder="Cidade"
                  onChange={handleChange}
                />
                <input
                  className="edit-input"
                  name="state"
                  value={formData.state}
                  placeholder="UF"
                  maxLength="2"
                  onChange={handleChange}
                />
              </div>

              <p style={{ 
                fontSize: '12px', 
                color: 'var(--text-secondary)', 
                marginTop: '8px',
                padding: '8px',
                background: 'var(--glass-bg)',
                borderRadius: '12px',
                textAlign: 'center'
              }}>
                ℹ️ Estas informações serão usadas como padrão para novas propriedades
              </p>
            </div>
          </div>
        )}
      </div>

      <MenuBar />
    </div>
  )
}