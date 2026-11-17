import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft, ArrowRight, Bell, BookOpen, Building2, CheckCircle2,
  ChevronRight, CircleUserRound, Download, Eye, FileText, Home,
  LockKeyhole, LogOut, Menu, MessageCircle, PlayCircle, Plus,
  Search, Settings, ShieldCheck, Users, Video, X
} from "lucide-react";
import "./styles.css";

const mockCourses = [
  { id: 1, title: "Espiritualidade Cristã", category: "Espiritualidade", desc: "Fortaleça sua vida espiritual e aprofunde seu relacionamento com Deus.", type: "Vídeo", meta: "12 min", color: "blue", image: "https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=700&q=80" },
  { id: 2, title: "Manual do TLC", category: "Manual do TLC", desc: "Conheça o manual oficial do Movimento TLC e sua missão.", type: "PDF", meta: "12 MB", color: "green", image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=80" },
  { id: 3, title: "Capela", category: "Capela", desc: "Orientações e materiais para a vivência da fé na prática.", type: "PDF", meta: "8 MB", color: "purple", image: "https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=700&q=80" },
  { id: 4, title: "Cozinha", category: "Cozinha", desc: "Dicas e orientações para a organização da cozinha do TLC.", type: "Vídeo", meta: "15 min", color: "orange", image: "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=700&q=80" }
];

const mockTopics = [
  ["AM", "Qual a melhor forma de aplicar o conteúdo da Espiritualidade na rotina do TLC?", "Ana Martins", "2h atrás", "5 respostas"],
  ["RC", "Dúvidas sobre o material da Capela", "Rafael Costa", "4h atrás", "3 respostas"],
  ["LS", "Compartilhando uma experiência", "Larissa Silva", "6h atrás", "7 respostas"],
  ["ET", "Sugestão de tema para os próximos cursos", "Eduardo Teles", "8h atrás", "2 respostas"]
];


const API_BASE = "http://127.0.0.1:8000/api";

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("tlc_token");

  const headers = {
    ...options.headers,
    Authorization: `Token ${token}`,
  };

  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      data.error ||
      data.detail ||
      Object.values(data).flat().join(" ") ||
      "Ocorreu um erro na comunicação com o servidor.";

    throw new Error(message);
  }

  return data;
}

function mapMaterial(item) {
const mediaUrl = (url) => {
  if (!url) return "";

  if (url.startsWith("http://127.0.0.1:8000")) {
    return url.replace("http://127.0.0.1:8000", "");
  }

  return url;
};

  return {
    id: item.id,
    title: item.title,
    category: item.category_name,
    categoryId: item.category,
    desc: item.description,
    type:
     item.material_type === "pdf"
     ? "PDF"
     : item.material_type === "video"
      ? "Vídeo"
      : "Imagem",
    kind: item.kind,
    meta: item.additional_info,
    image: mediaUrl(item.cover_image),
    fileName: item.file ? item.file.split("/").pop() : "",
    fileUrl:
     item.material_type === "video"
       ? `/api/materiais/${item.id}/video/`
       : mediaUrl(item.file),
    published: item.is_published,
  };
}


function App() {
  const [screen, setScreen] = useState("loading");
  const [role, setRole] = useState("member");
  const [selected, setSelected] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  
  
  // Verifica se existe uma sessão válida ao abrir ou atualizar a página.
  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem("tlc_token");

      if (!token) {
        window.history.replaceState(
          { screen: "login", selected: null },
          "",
          window.location.href
        );

        setScreen("login");
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE}/verificar-sessao/`,
          {
            method: "GET",
            headers: {
              Authorization: `Token ${token}`,
            },
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !["admin", "member"].includes(data.role)) {
          throw new Error("Sessão inválida.");
        }

        const nextScreen = data.role === "admin" ? "church" : "home";

        setRole(data.role);
        setScreen(nextScreen);
        setSelected(null);

        window.history.replaceState(
          { screen: nextScreen, selected: null },
          "",
          window.location.href
        );
      } catch (error) {
        localStorage.removeItem("tlc_token");

        window.history.replaceState(
          { screen: "login", selected: null },
          "",
          window.location.href
        );

        setScreen("login");
        setSelected(null);
      }
    };

    restoreSession();

    const handlePopState = (event) => {
      if (!localStorage.getItem("tlc_token")) {
        window.history.replaceState(
          { screen: "login", selected: null },
          "",
          window.location.href
        );

        setScreen("login");
        setSelected(null);
        return;
      }

      const previousState = event.state;

      if (previousState?.screen) {
        setScreen(previousState.screen);
        setSelected(previousState.selected ?? null);
      } else {
        setScreen("login");
        setSelected(null);
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);



  // Troca de tela e registra a navegação no histórico.
  const go = (next, nextSelected = selected) => {
    window.history.pushState(
      { screen: next, selected: nextSelected },
      "",
      window.location.href
    );

    setScreen(next);
    setSelected(nextSelected);
  };
  
    const handleRegister = async ({ full_name, email, phone, password }) => {
      const response = await fetch("http://127.0.0.1:8000/api/cadastro/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name, email, phone, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        const details = data.error || data.detail || Object.values(data).flat().join(" ");
        throw new Error(details || "Não foi possível criar a conta.");
      }

      setSuccessMessage("Cadastro realizado com sucesso! Agora entre com seu e-mail e senha.");
      go("login");
    };
    
    const handleLogin = async (identifier, password) => {
      const response = await fetch("http://127.0.0.1:8000/api/login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
    
      const data = await response.json();
    
      if (!response.ok) {
        throw new Error(data.error || "Não foi possível realizar o login.");
      }
    
      if (data.role !== "admin" && data.role !== "member") {
        throw new Error("Não foi possível identificar o tipo da conta.");
      }
    
      if (data.token) {
        localStorage.setItem("tlc_token", data.token);
      }
    
      go(data.role === "admin" ? "church" : "home");
    };
    
    const handleLogout = async () => {
      try {
        await apiRequest("/logout/", {
          method: "POST",
        });
      } catch (error) {
        console.error("Erro ao encerrar a sessão:", error);
      } finally {
        localStorage.removeItem("tlc_token");
    
        setRole("member");
        setSelected(null);
    
        window.history.pushState(
          { screen: "login", selected: null },
          "",
          window.location.href
        );
    
        setScreen("login");
      }
    };
    
    if (screen === "loading") {
      return <p>Verificando sua sessão...</p>;
    }

   if (screen === "register") { return <Register onBack={() => go("login")} onRegister={handleRegister} />; }

   if (screen === "login") {
    return (
      <Login
        role={role}
        setRole={setRole}
        onLogin={handleLogin}
        go={go}
        successMessage={successMessage}
      />
    );
  }


  if (screen === "church") {
    return (
      <ChurchDashboard
        onLogout={handleLogout}
        onOpenCourse={(course) => go("content", course)}
        onOpenMembers={() => go("home")}
      />
    );
  }

  return (
    <Shell screen={screen} go={go} onLogout={handleLogout}>
      {screen === "home" && <HomePage go={go} />}
      {screen === "courses" && <CoursesPage onOpen={(c) => go("content", c)} />}
      {screen === "materials" && <CoursesPage onOpen={(c) => go("content", c)} materialsOnly />}
      {screen === "content" && <ContentPage course={selected || mockCourses[1]} go={go} />}
      {screen === "forum" && <ForumPage />}
      {screen === "profile" && <ProfilePage />}
    </Shell>
  );
}



function Login({ role, setRole, onLogin, go, successMessage }) {
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");

    try {
      await onLogin(identifier, password);
    } catch (error) {
      setError(error.message || "Não foi possível realizar o login.");
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-mark large">✚<span>TLC</span></div>
          <div className="brand-caption">MOVIMENTO TLC</div>
          <div className="brand-slogan">
            Juntos na formação<br />
            de líderes para um<br />
            mundo melhor.
          </div>
        </div>

        <form
          className="login-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <div className="login-heading">
            <div className="brand-mark compact">✚ <span>TLC</span></div>
            <h1>Bem-vindo(a)!</h1>
            <p>Faça login para acessar seus cursos e materiais.</p>
          </div>

          <div className="role-switch">
            <button
              type="button"
              className={role === "member" ? "active" : ""}
              onClick={() => setRole("member")}
            >
              <CircleUserRound size={16} /> Membro
            </button>

            <button
              type="button"
              className={role === "church" ? "active" : ""}
              onClick={() => setRole("church")}
            >
              <Building2 size={16} /> Igreja
            </button>
          </div>

          <label>
            {role === "church"
              ? "E-mail institucional ou CNPJ"
              : "E-mail ou celular"}
          </label>

          <div className="input-wrap">
            <CircleUserRound size={17} />
            <input
              type="text"
              placeholder={
                role === "church"
                  ? "igreja@exemplo.com.br"
                  : "seu@email.com"
              }
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          </div>

          <label>Senha</label>

          <div className="input-wrap">
            <LockKeyhole size={17} />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button
              className="icon-button"
              type="button"
              onClick={() => setShowPassword(!showPassword)}
            >
              <Eye size={16} />
            </button>
          </div>

          <button className="primary full" type="submit">
            Entrar
          </button>

          {error && <p className="login-error">{error}</p>}
          {successMessage && (
            <p className="login-success">{successMessage}</p>
          )}

          <button className="link-button" type="button">
            Esqueceu sua senha?
          </button>

          {role === "member" && (
            <div className="or">
              <span>ou</span>
            </div>
          )}

          {role === "member" && (
            <button
              className="secondary full"
              type="button"
              onClick={() => go("register")}
           >
             Criar uma conta
           </button>
         )}     

          
        </form>
      </div>
    </div>
  );
}




function Register({ onBack, onRegister }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setSubmitting(true);
    try {
      await onRegister({ full_name: fullName, email, phone, password });
    } catch (err) {
      const detail = err?.message || "Não foi possível criar a conta.";
      setError(detail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="register-page">
      <section className="register-card">
        <header className="register-header">
          <div className="register-book"><BookOpen size={34} color="#ffffff" strokeWidth={1.8} /></div>
          <h1>Faça parte da TLC</h1>
          <p>Crie sua conta e comece sua jornada de aprendizado.</p>
        </header>

        <form className="register-form" onSubmit={handleSubmit}>
          <label htmlFor="register-name">Nome completo</label>
          <input id="register-name" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Digite seu nome completo" autoComplete="name" required />

          <label htmlFor="register-email">E-mail</label>
          <input id="register-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="seu@email.com" autoComplete="email" required />

          <label htmlFor="register-phone">Telefone</label>
          <input id="register-phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(DDD) 00000-0000" autoComplete="tel" required />

          <label htmlFor="register-password">Senha</label>
          <input id="register-password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Crie uma senha (mín. 8 caracteres)" autoComplete="new-password" minLength={8} required />

          <label htmlFor="register-confirm">Confirmar senha</label>
          <input id="register-confirm" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Digite a senha novamente" autoComplete="new-password" required />

          {error && <p className="register-error">{error}</p>}
          <button className="register-submit" type="submit" disabled={submitting}>{submitting ? "Criando conta..." : "Criar minha conta"}</button>
          <p className="register-login">Já tem uma conta? <button type="button" onClick={onBack}>Entrar</button></p>
        </form>

        <footer className="register-footer">Aprender · Crescer · Compartilhar</footer>
      </section>
    </main>
  );
}

function Shell({ screen, go, onLogout, children }) {
  return (
    <div className="app">
      <header className="topbar">
        <button className="mobile-menu"><Menu size={20}/></button>
        <button className="logo-button" onClick={() => go("home")}><span className="logo-plus">✚</span> TLC</button>
        <nav>
          <button className={screen === "home" ? "active" : ""} onClick={() => go("home")}>Início</button>
          <button className={screen === "courses" ? "active" : ""} onClick={() => go("courses")}>Cursos</button>
          <button className={screen === "materials" ? "active" : ""} onClick={() => go("materials")}>Materiais</button>
          <button className={screen === "forum" ? "active" : ""} onClick={() => go("forum")}>Fórum</button>
        </nav>
        <div className="top-actions">
          <Search size={19}/><Bell size={19}/><button className="avatar" onClick={() => go("profile")}>JS</button>
          <button className="logout-mini" onClick={onLogout}><LogOut size={16}/></button>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

function HomePage({ go }) {
  return (
    <div className="container">
      <section className="hero">
        <div>
          <h1>Formação que<br /><strong>fortalece a missão.</strong></h1>
          <p>Acesse cursos e materiais oficiais do Movimento TLC<br />e caminhe com a gente nessa jornada.</p>
          <button className="white-button" onClick={() => go("courses")}>Explorar conteúdos <ArrowRight size={16}/></button>
        </div>
        <div className="hero-art">✦</div>
      </section>

      <SearchBox placeholder="Buscar cursos, materiais ou temas..." />

      <section>
        <div className="section-title"><h2>Conteúdos em destaque</h2><button onClick={() => go("courses")}>Ver todos <ChevronRight size={15}/></button></div>
        <div className="feature-grid">
          {mockCourses.map(c => <FeatureCard key={c.id} course={c} onClick={() => go("courses")} />)}
          <FeatureCard course={{title:"Outros temas", category:"Outros temas", color:"gray"}} onClick={() => go("courses")} />
        </div>
      </section>
    </div>
  );
}

function SearchBox({ placeholder }) {
  return <div className="search-box"><Search size={18}/><input placeholder={placeholder}/></div>;
}

function FeatureCard({ course, onClick }) {
  return (
    <button className={`feature-card ${course.color || "blue"}`} onClick={onClick}>
      <BookOpen size={30}/><strong>{course.title}</strong><span>Acessar <ArrowRight size={14}/></span>
    </button>
  );
}

function CoursesPage({ onOpen, materialsOnly = false }) {
  const [category, setCategory] = useState("Todos");
  const categories = ["Todos", "Espiritualidade", "Manual do TLC", "Capela", "Cozinha", "Outros temas"];
  const filtered = useMemo(() => category === "Todos" ? mockCourses : mockCourses.filter(c => c.category === category), [category]);

  return (
    <div className="container page-layout">
      <aside className="sidebar">
        <h4>{materialsOnly ? "Materiais" : "Cursos"}</h4>
        {categories.map(x => <button key={x} className={category === x ? "active" : ""} onClick={() => setCategory(x)}>{x}</button>)}
      </aside>
      <section className="content-area">
        <div className="page-heading"><div><h1>{materialsOnly ? "Materiais" : "Cursos"}</h1><p>Explore os conteúdos disponíveis e escolha o que mais faz sentido para você.</p></div></div>
        <div className="course-list">
          {filtered.map(c => <CourseRow key={c.id} course={c} onOpen={() => onOpen(c)} />)}
        </div>
      </section>
    </div>
  );
}

function CourseRow({ course, onOpen }) {
  return (
    <button className="course-row" onClick={onOpen}>
      <img src={course.image} alt="" />
      <div className="course-info"><h3>{course.title}</h3><p>{course.desc}</p><div className="meta"><span>{course.type === "PDF" ? <FileText size={14}/> : <Video size={14}/>} {course.type}</span><span>{course.meta}</span></div></div>
      <ArrowRight size={18}/>
    </button>
  );
}

function ContentPage({ course, go }) {
  return (
    <div className="container">
      <button className="back-button" onClick={() => go("courses")}><ArrowLeft size={16}/> Voltar</button>
      <section className="content-card">
        <div className="content-cover"><img src={course.image} alt="" /><div className="cover-title">{course.title}</div></div>
        <div className="content-detail"><h1>{course.title}</h1><p>{course.desc}</p><div className="badges"><span><FileText size={14}/> {course.type}</span><span>{course.meta}</span></div><button className="primary">{course.type === "PDF" ? <><Download size={17}/> Baixar PDF</> : <><PlayCircle size={17}/> Assistir vídeo</>}</button></div>
      </section>
      <h2 className="subheading">Conteúdos relacionados</h2>
      <div className="related">
        <button><PlayCircle size={25}/><span><b>Vídeo: Introdução ao {course.title}</b><small>12 min</small></span><ArrowRight size={16}/></button>
        <button><PlayCircle size={25}/><span><b>Quiz: O que você aprendeu?</b><small>10 perguntas</small></span><ArrowRight size={16}/></button>
      </div>
    </div>
  );
}

function ForumPage() {
  const [showNew, setShowNew] = useState(false);
  return (
    <div className="container">
      <div className="forum-head"><div><h1>Fórum</h1><p>Troque ideias, tire dúvidas e compartilhe experiências com outros participantes.</p></div><button className="primary" onClick={() => setShowNew(true)}><Plus size={17}/> Novo tópico</button></div>
      <div className="tabs"><button className="active">Todos</button><button>Dúvidas</button><button>Compartilhamentos</button><button>Discussões</button></div>
      <div className="topic-list">{mockTopics.map(([initials, title, name, time, replies]) => <button className="topic" key={title}><span className="topic-avatar">{initials}</span><span><b>{title}</b><small>{name} · {time} · {replies}</small></span><ArrowRight size={17}/></button>)}</div>
      {showNew && <Modal title="Novo tópico" onClose={() => setShowNew(false)}><input className="plain-input" placeholder="Título do tópico"/><textarea className="plain-input" placeholder="Escreva sua mensagem..." rows="5"/><button className="primary full" onClick={() => setShowNew(false)}>Publicar tópico</button></Modal>}
    </div>
  );
}

function ProfilePage() {
  return <div className="container narrow"><div className="profile-card"><div className="profile-avatar">JS</div><h1>João Silva</h1><p>Participante · Movimento TLC</p><div className="profile-actions"><button><Settings size={17}/> Configurações</button><button><ShieldCheck size={17}/> Privacidade e segurança</button></div></div></div>;
}

function Stat({ icon, label, value }) {
  return (
    <div className="stat">
      <div className="stat-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}


function Members() {
  const members = [
    ["AM", "Ana Martins", "ana@email.com", "82%"],
    ["RC", "Rafael Costa", "rafael@email.com", "67%"],
    ["LS", "Larissa Silva", "larissa@email.com", "54%"],
    ["ET", "Eduardo Teles", "eduardo@email.com", "91%"],
  ];

  return (
    <div className="panel">
      <div className="panel-title">
        <div>
          <h2>Participantes</h2>
          <p>Membros vinculados à igreja</p>
        </div>
        <button className="primary">
          <Plus size={16} />
          Adicionar
        </button>
      </div>

      <div className="members">
        {members.map((m) => (
          <div className="member" key={m[1]}>
            <span className="topic-avatar">{m[0]}</span>
            <span>
              <b>{m[1]}</b>
              <small>{m[2]}</small>
            </span>
            <strong>{m[3]}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}


function ChurchSiteManager({ siteInfo, onSave }) {
  const [form, setForm] = useState(siteInfo);
  const [saved, setSaved] = useState(false);

  const save = (e) => {
    e.preventDefault();
    onSave(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const readImage = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () =>
      setForm((prev) => ({ ...prev, image: reader.result }));
    reader.readAsDataURL(file);
  };

  return (
    <form className="church-site" onSubmit={save}>
      <div className="church-section-head">
        <div>
          <h2>Administrar igreja</h2>
          <p>
            Atualize as informações que identificam a igreja dentro da plataforma.
          </p>
        </div>
      </div>

      <div className="site-grid">
        <div className="panel">
          <label>
            Nome da igreja
            <input
              className="plain-input"
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />
          </label>

          <label>
            Descrição
            <textarea
              className="plain-input"
              rows="5"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </label>

          <label>
            Imagem/logo da igreja
            <input
              className="plain-input"
              type="file"
              accept="image/*"
              onChange={(e) => readImage(e.target.files?.[0])}
            />
          </label>

          <button className="primary" type="submit">
            <CheckCircle2 size={16} /> Salvar informações
          </button>

          {saved && (
            <span className="save-message">Informações salvas.</span>
          )}
        </div>

        <div className="panel site-preview">
          <span className="eyebrow">PRÉ-VISUALIZAÇÃO</span>
          <img
            src={
              form.image ||
              "https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=700&q=80"
            }
            alt=""
          />
          <h2>{form.name || "Nome da igreja"}</h2>
          <p>{form.description || "Descrição da igreja."}</p>
        </div>
      </div>
    </form>
  );
}



function ChurchDashboard({ onLogout, onOpenCourse, onOpenMembers }) {
  const [tab, setTab] = useState("overview");
  const [contents, setContents] = useState([]);
  const [previewing, setPreviewing] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [loadingContents, setLoadingContents] = useState(true);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoadError("");

        const [materialsData, categoriesData] = await Promise.all([
          apiRequest("/materiais/"),
          apiRequest("/categorias/"),
        ]);

        console.log(
          "Detalhes dos materiais:",
          materialsData.map(item => ({
            id: item.id,
            title: item.title,
            file: item.file,
            material_type: item.material_type,
            cover_image: item.cover_image,
          }))
        );
        setContents(materialsData.map(mapMaterial));
        setCategories(categoriesData);
      } catch (error) {
        setLoadError(error.message);
      } finally {
        setLoadingContents(false);
      }
    };

    loadDashboardData();
  }, []);

  const [siteInfo, setSiteInfo] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tlc_church_site") || "null") || {
        name: "Paróquia São José",
        description: "Conteúdos oficiais e formações do TLC.",
        image: ""
      };
    } catch {
      return {
        name: "Paróquia São José",
        description: "Conteúdos oficiais e formações do TLC.",
        image: ""
      };
    }
  });

  const saveSite = (newInfo) => {
    setSiteInfo(newInfo);
    localStorage.setItem("tlc_church_site", JSON.stringify(newInfo));
  };

  const buildMaterialFormData = (item) => {
    const formData = new FormData();

    formData.append("title", item.title);
    formData.append("description", item.desc || "");
    formData.append("additional_info", item.meta || "");
    formData.append("category", item.category);
    formData.append(
      "material_type",
      item.type === "PDF"
        ? "pdf"
        : item.type === "Vídeo"
          ? "video"
          : "image"
    );
    formData.append("kind", item.kind);
    formData.append("is_published", String(item.published));

    if (item.file instanceof File) {
      formData.append("file", item.file);
    }

    if (item.coverFile instanceof File) {
      formData.append("cover_image", item.coverFile);
    }

    return formData;
  };

  const addContent = async (item) => {
    try {
      const formData = buildMaterialFormData(item);

      const savedMaterial = await apiRequest("/materiais/", {
        method: "POST",
        body: formData,
      });

      setContents(prev => [mapMaterial(savedMaterial), ...prev]);
      setEditing(null);
      setLoadError("");
    } catch (error) {
      setLoadError(error.message);
    }
  };

  const updateContent = async (item) => {
    try {
      const formData = buildMaterialFormData(item);

      const savedMaterial = await apiRequest(`/materiais/${item.id}/`, {
        method: "PATCH",
        body: formData,
      });

      setContents(prev =>
        prev.map(c => c.id === item.id ? mapMaterial(savedMaterial) : c)
      );

      setEditing(null);
      setLoadError("");
    } catch (error) {
      setLoadError(error.message);
    }
  };

  const removeContent = async (id) => {
    if (!window.confirm("Deseja realmente excluir este conteúdo?")) {
      return;
    }

    try {
      await apiRequest(`/materiais/${id}/`, {
        method: "DELETE",
      });

      setContents(prev => prev.filter(c => c.id !== id));
      setLoadError("");
    } catch (error) {
      setLoadError(error.message);
    }
  };

  // Criar categoria
  const createCategory = async (name) => {
    const newCategory = await apiRequest("/categorias/", {
      method: "POST",
      body: JSON.stringify({ name }),
    });

    setCategories(prev =>
      [...prev, newCategory].sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    );

    return newCategory;
  };

  // Editar categoria
  const updateCategory = async (id, name) => {
    try {
      const updatedCategory = await apiRequest("/categorias/", {
        method: "PATCH",
        body: JSON.stringify({ id, name }),
      });

      setCategories(prev =>
        prev
          .map(c => c.id === id ? updatedCategory : c)
          .sort((a, b) => a.name.localeCompare(b.name))
      );

      setLoadError("");
    } catch (error) {
      setLoadError(error.message);
      throw error;
    }
  };

  // Excluir categoria
  const removeCategory = async (id, targetCategoryId = null) => {
    try {
      await apiRequest("/categorias/", {
        method: "DELETE",
        body: JSON.stringify({
          id,
          target_category_id: targetCategoryId,
        }),
      });

      setCategories(prev => prev.filter(c => c.id !== id));
      setLoadError("");
    } catch (error) {
      setLoadError(error.message);
      throw error;
    }
  };

  const totalPublished = contents.filter(c => c.published).length;

  const churchImage = siteInfo.image ||
    "https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=700&q=80";

  return (
    <div className="app">
      <header className="topbar">
        <button className="logo-button">
          <span className="logo-plus">✚</span> TLC <small>· IGREJA</small>
        </button>

        <nav>
          <button className={tab === "overview" ? "active" : ""} onClick={() => setTab("overview")}>Dashboard</button>
          <button className={tab === "members" ? "active" : ""} onClick={() => setTab("members")}>Membros</button>
          <button className={tab === "courses" ? "active" : ""} onClick={() => setTab("courses")}>Conteúdos</button>
          <button className={tab === "site" ? "active" : ""} onClick={() => setTab("site")}>Igreja</button>
          <button onClick={onOpenMembers}>Área dos membros</button>
        </nav>

        <div className="top-actions">
          <Bell size={19}/>
          <button className="avatar">IG</button>
          <button className="logout-mini" onClick={onLogout}>
            <LogOut size={16}/>
          </button>
        </div>
      </header>

      <main>
        <div className="container">
          <div className="church-welcome">
            <div className="church-title-wrap">
              <img className="church-logo-preview" src={churchImage} alt="" />
              <div>
                <span className="eyebrow">PAINEL DA IGREJA</span>
                <h1>{siteInfo.name}</h1>
                <p>{siteInfo.description}</p>
              </div>
            </div>

            <div className="church-badge">
              <Building2 size={20}/> Igreja verificada
            </div>
          </div>

          {loadError && (
            <p className="login-error">{loadError}</p>
          )}

          {loadingContents && (
            <p>Carregando conteúdos e categorias...</p>
          )}

          {tab === "overview" && (
            <>
              <div className="stats">
                <Stat icon={<Users/>} label="Participantes ativos" value="128"/>
                <Stat icon={<BookOpen/>} label="Conteúdos publicados" value={totalPublished}/>
                <Stat icon={<FileText/>} label="Materiais" value={contents.filter(c => c.kind !== "curso").length}/>
                <Stat icon={<Video/>} label="Cursos" value={contents.filter(c => c.kind === "curso" || c.type === "Vídeo").length}/>
              </div>

              <div className="two-cols">
                <div className="panel">
                  <h2>Conteúdos recentes</h2>

                  {contents.length === 0 ? (
                    <div className="empty-state">
                      <BookOpen size={28}/>
                      <b>Nenhum conteúdo cadastrado ainda</b>
                      <span>Adicione cursos, vídeos, PDFs ou imagens para disponibilizá-los aos usuários.</span>
                      <button className="primary" onClick={() => setTab("courses")}>
                        <Plus size={16}/> Adicionar conteúdo
                      </button>
                    </div>
                  ) : (
                    <div className="church-content-mini">
                      {contents.slice(0, 4).map(c => (
                        <div className="church-content-item" key={c.id}>
                          <img src={c.image || churchImage} alt="" />
                          <div>
                            <b>{c.title}</b>
                            <small>{c.category} · {c.type}</small>
                          </div>
                          <button onClick={() => {
                            setEditing(c);
                            setTab("courses");
                          }}>
                            <Settings size={15}/>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="panel">
                  <h2>Ações rápidas</h2>
                  <button className="quick" onClick={() => {
                    setEditing({});
                    setTab("courses");
                  }}>
                    <Plus/> Adicionar conteúdo <ArrowRight/>
                  </button>
                  <button className="quick" onClick={() => setTab("site")}>
                    <Building2/> Administrar igreja <ArrowRight/>
                  </button>
                  <button className="quick" onClick={() => setTab("members")}>
                    <Users/> Ver participantes <ArrowRight/>
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === "members" && <Members />}

          {tab === "courses" && (
            previewing ? (
              <ChurchContentPreview
                content={previewing}
                onBack={() => setPreviewing(null)}
              />
            ) : (
              <ChurchContentManager
                contents={contents}
                categories={categories}
                onPreview={setPreviewing}
                onAdd={() => setEditing({})}
                onEdit={setEditing}
                onRemove={removeContent}
                onOpenCourse={onOpenCourse}
                onCreateCategory={createCategory}
                onUpdateCategory={updateCategory}
                onRemoveCategory={removeCategory}
              />
            )
          )}

          {tab === "site" && (
            <ChurchSiteManager
              siteInfo={siteInfo}
              onSave={saveSite}
            />
          )}
        </div>
      </main>

      {editing !== null && (
        <ChurchContentForm
          initial={editing}
          defaultImage={churchImage}
          categories={categories}
          onCreateCategory={createCategory}
          onClose={() => setEditing(null)}
          onSave={editing.id ? updateContent : addContent}
        />
      )}
    </div>
  );
}


function ChurchContentPreview({ content, onBack }) {
  return (
    <div className="panel">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 20,
        }}
      >
        <div>
          <h2>{content.title}</h2>
          <p>
            {content.category || "Outros temas"} · {content.type}
          </p>
        </div>

        <button className="secondary" onClick={onBack}>
          ← Voltar para conteúdos
        </button>
      </div>

      <div style={{ marginBottom: 20 }}>
        <p>{content.desc || "Sem descrição cadastrada."}</p>

        {content.meta && (
          <p>{content.meta}</p>
        )}
      </div>

      {!content.fileUrl ? (
        <div className="empty-state">
          <b>Arquivo não encontrado</b>
          <span>Este conteúdo não possui um arquivo disponível para visualização.</span>
        </div>
      ) : content.type === "PDF" ? (
        <iframe
          src={content.fileUrl}
          title={content.title}
          style={{
            width: "100%",
            height: "75vh",
            border: "1px solid #ddd",
            borderRadius: 8,
          }}
        />
      ) : content.type === "Vídeo" ? (
        <video
          src={content.fileUrl}
          controls
          style={{
            width: "100%",
            maxHeight: "75vh",
            borderRadius: 8,
            background: "#000",
          }}
        >
          Seu navegador não consegue reproduzir este vídeo.
        </video>
      ) : (
        <img
          src={content.fileUrl}
          alt={content.title}
          style={{
            display: "block",
            maxWidth: "100%",
            maxHeight: "75vh",
            objectFit: "contain",
            margin: "0 auto",
            borderRadius: 8,
          }}
        />
      )}
    </div>
  );
}


function ChurchContentManager({
  contents,
  categories,
  onPreview,
  onAdd,
  onEdit,
  onRemove,
  onOpenCourse,
  onCreateCategory,
  onUpdateCategory,
  onRemoveCategory,
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");

  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);
  const [targetCategoryId, setTargetCategoryId] = useState("");

  const categoryNames = [
    "Todos",
    ...categories.map(c => c.name)
  ];

  const filtered = contents.filter(c => {
    const text = `${c.title} ${c.desc || ""} ${c.category || ""}`.toLowerCase();

    return (
      text.includes(search.toLowerCase()) &&
      (category === "Todos" || c.category === category)
    );
  });

  const startEditingCategory = (cat) => {
    setEditingCategoryId(cat.id);
    setEditingCategoryName(cat.name);
  };

  const handleCreateCategory = async () => {
    const name = window.prompt("Digite o nome da nova categoria:");
  
    if (!name || !name.trim()) return;
  
    try {
      await onCreateCategory(name.trim());
      alert("Categoria criada com sucesso!");
    } catch (error) {
      alert(error.message);
    }
  };

  const saveCategory = async (id) => {
    const name = editingCategoryName.trim();

    if (!name) {
      alert("Digite um nome para a categoria.");
      return;
    }

    try {
      await onUpdateCategory(id, name);
      setEditingCategoryId(null);
      setEditingCategoryName("");
      setCategory("Todos");
    } catch (error) {
      // O erro já é exibido pelo Dashboard.
    }
  };

  const startDeletingCategory = (cat) => {
    const linkedCount = contents.filter(
      c => c.categoryId === cat.id
    ).length;

    if (linkedCount === 0) {
      if (!window.confirm(`Deseja excluir a categoria "${cat.name}"?`)) {
        return;
      }

      onRemoveCategory(cat.id).then(() => {
        setCategory("Todos");
      }).catch(() => {});

      return;
    }

    setDeletingCategoryId(cat.id);
    setTargetCategoryId("");
  };

  const confirmDeleteCategory = async () => {
    if (!targetCategoryId) {
      alert("Escolha uma categoria para receber os conteúdos.");
      return;
    }

    const cat = categories.find(c => c.id === deletingCategoryId);

    if (!window.confirm(
      `Os conteúdos de "${cat?.name}" serão transferidos para a categoria escolhida. Deseja continuar?`
    )) {
      return;
    }

    try {
      await onRemoveCategory(
        deletingCategoryId,
        Number(targetCategoryId)
      );

      setDeletingCategoryId(null);
      setTargetCategoryId("");
      setCategory("Todos");
    } catch (error) {
      // O erro já é exibido pelo Dashboard.
    }
  };

  return (
    <div>
      <div className="church-section-head">
        <div>
          <h2>Gerenciar conteúdos</h2>
          <p>Cadastre e administre os conteúdos que a igreja disponibilizará no site.</p>
        </div>

        <button className="primary" onClick={onAdd}>
          <Plus size={17}/> Novo conteúdo
        </button>
      </div>

      <div className="panel" style={{ marginBottom: 24 }}>
       <div className="panel-title">
         <div>
           <h2>Categorias cadastradas</h2>
           <p>Edite os nomes ou organize as categorias existentes.</p>
         </div>

         <button
           className="secondary"
           onClick={handleCreateCategory}
         >
           <Plus size={17} /> Nova categoria
         </button>
       </div>

        {categories.length === 0 ? (
          <p>Nenhuma categoria cadastrada.</p>
        ) : (
          <div>
            {categories.map(cat => {
              const linkedCount = contents.filter(
                c => c.categoryId === cat.id
              ).length;

              return (
                <div
                  key={cat.id}
                  style={{
                    padding: "14px 0",
                    borderBottom: "1px solid #eee",
                  }}
                >
                  {editingCategoryId === cat.id ? (
                    <div style={{
                      display: "flex",
                      gap: 8,
                      flexWrap: "wrap",
                      alignItems: "center",
                    }}>
                      <input
                        className="plain-input"
                        value={editingCategoryName}
                        onChange={e => setEditingCategoryName(e.target.value)}
                        placeholder="Nome da categoria"
                      />

                      <button
                        className="primary"
                        onClick={() => saveCategory(cat.id)}
                      >
                        <CheckCircle2 size={16}/> Salvar
                      </button>

                      <button
                        onClick={() => {
                          setEditingCategoryId(null);
                          setEditingCategoryName("");
                        }}
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      flexWrap: "wrap",
                    }}>
                      <div>
                        <strong>{cat.name}</strong>
                        <div>
                          <small>
                            {linkedCount} conteúdo(s) vinculado(s)
                          </small>
                        </div>
                      </div>

                      <div className="admin-actions">
                        <button
                          onClick={() => startEditingCategory(cat)}
                          title="Editar categoria"
                        >
                          <Settings size={17}/>
                        </button>

                        <button
                          className="danger-button"
                          onClick={() => startDeletingCategory(cat)}
                          title="Excluir categoria"
                        >
                          <X size={17}/>
                        </button>
                      </div>
                    </div>
                  )}

                  {deletingCategoryId === cat.id && (
                    <div style={{
                      marginTop: 14,
                      padding: 14,
                      background: "#f8f8f8",
                      borderRadius: 8,
                    }}>
                      <p>
                        Esta categoria possui {linkedCount} conteúdo(s).
                        Escolha para onde deseja transferi-los:
                      </p>

                      <select
                        className="plain-input"
                        value={targetCategoryId}
                        onChange={e => setTargetCategoryId(e.target.value)}
                      >
                        <option value="">Selecione uma categoria</option>

                        {categories
                          .filter(other => other.id !== cat.id)
                          .map(other => (
                            <option key={other.id} value={other.id}>
                              {other.name}
                            </option>
                          ))}
                      </select>

                      <div style={{
                        display: "flex",
                        gap: 8,
                        marginTop: 12,
                      }}>
                        <button
                          className="danger-button"
                          onClick={confirmDeleteCategory}
                        >
                          Transferir e excluir
                        </button>

                        <button
                          onClick={() => {
                            setDeletingCategoryId(null);
                            setTargetCategoryId("");
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="content-tools">
        <div className="search-box">
          <Search size={17}/>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar conteúdo..."
          />
        </div>

        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          {categoryNames.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="church-content-table">
        {filtered.map(c => (
          <div
            className="church-admin-card"
            key={c.id}
            onClick={() => onPreview(c)}
            style={{ cursor: "pointer" }}
          >
            <img src={c.image} alt="" />

            <div className="church-admin-info">
              <div className="admin-tags">
                <span>{c.category || "Outros temas"}</span>
                <span>{c.type || "PDF"}</span>
                <span>{c.kind === "curso" ? "Curso" : "Material"}</span>
                <span>{c.published ? "Publicado" : "Não publicado"}</span>
              </div>

              <h3>{c.title}</h3>
              <p>{c.desc || "Conteúdo disponibilizado pela igreja."}</p>
            </div>

            <div className="admin-actions">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(c);
               }}
              title="Editar"
            >
                <Settings size={17}/>
              </button>

              <button
                className="danger-button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(c.id);
                }}
                title="Excluir"
              >
                <X size={17}/>
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="empty-state">
            <Search size={28}/>
            <b>Nenhum conteúdo encontrado</b>
            <span>Tente outra busca ou cadastre um novo conteúdo.</span>
          </div>
        )}
      </div>
    </div>
  );
}


function ChurchContentForm({
  initial,
  defaultImage,
  categories,
  onCreateCategory,
  onClose,
  onSave
}) {
  const [form, setForm] = useState({
    title: initial.title || "",
    category: String(initial.categoryId || categories[0]?.id || ""),
    type: initial.type || "PDF",
    kind: initial.kind || "material",
    desc: initial.desc || "",
    meta: initial.meta || "",
    image: initial.image || defaultImage,
    fileName: initial.fileName || "",
    file: null,
    coverFile: null,
    published: initial.published !== false
  });

  const update = (key, value) =>
    setForm(prev => ({ ...prev, [key]: value }));

  const readImage = (file) => {
    if (!file) return;

    update("coverFile", file);

    const reader = new FileReader();
    reader.onload = () => update("image", reader.result);
    reader.readAsDataURL(file);
  };

  const handleCreateCategory = async () => {
    const name = window.prompt("Digite o nome da nova categoria:");

    if (!name || !name.trim()) return;

    try {
      const newCategory = await onCreateCategory(name.trim());
      update("category", String(newCategory.id));
    } catch (error) {
      window.alert(error.message);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.title.trim()) return;

    if (!form.category) {
      window.alert("Selecione uma categoria.");
      return;
    }

    if (initial.id && form.type !== initial.type && !form.file) {
      window.alert("Selecione um novo arquivo para alterar o tipo do conteúdo.");
      return;
    }

    if (!initial.id && !form.file) {
      window.alert("Selecione um arquivo para cadastrar o conteúdo.");
      return;
    }

    onSave({
      ...form,
      id: initial.id,
      title: form.title.trim(),
      desc: form.desc.trim()
    });
  };

  return (
    <div className="modal-backdrop">
      <form className="modal church-content-modal" onSubmit={handleSubmit}>
        <div className="modal-head">
          <h2>{initial.id ? "Editar conteúdo" : "Adicionar conteúdo"}</h2>
          <button type="button" onClick={onClose}>
            <X/>
          </button>
        </div>

        <div className="form-grid">
          <label>
            Título
            <input
              className="plain-input"
              value={form.title}
              onChange={e => update("title", e.target.value)}
              placeholder="Ex.: Formação de líderes"
              required
            />
          </label>

          <label>
            Categoria
            <div style={{ display: "flex", gap: "8px" }}>
              <select
                className="plain-input"
                style={{ flex: 1, minWidth: 0 }}
                value={form.category}
                onChange={e => update("category", e.target.value)}
                required
              >
                <option value="">Selecione uma categoria</option>
                {categories.map(c => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="secondary"
                onClick={handleCreateCategory}
                title="Criar categoria"
              >
                <Plus size={17}/>
              </button>
            </div>
          </label>

          <label>
            Tipo
            <select
              className="plain-input"
              value={form.type}
              onChange={e => update("type", e.target.value)}
            >
              <option value="PDF">PDF</option>
              <option value="Vídeo">Vídeo</option>
              <option value="Imagem">Imagem</option>
            </select>
          </label>

          <label>
            Tipo de conteúdo
            <select
              className="plain-input"
              value={form.kind}
              onChange={e => update("kind", e.target.value)}
            >
              <option value="material">Material</option>
              <option value="curso">Curso</option>
            </select>
          </label>
        </div>

        <label>
          Descrição
          <textarea
            className="plain-input"
            rows="4"
            value={form.desc}
            onChange={e => update("desc", e.target.value)}
            placeholder="Descreva o conteúdo..."
          />
        </label>

        <div className="form-grid">
          <label>
            Informação adicional
            <input
              className="plain-input"
              value={form.meta}
              onChange={e => update("meta", e.target.value)}
              placeholder="Ex.: 20 min ou 8 MB"
            />
          </label>

          <label>
            Arquivo {initial.id && "(opcional para edição)"}
            <input
              className="plain-input"
              type="file"
              accept={
                form.type === "PDF"
                  ? ".pdf,application/pdf"
                  : form.type === "Vídeo"
                    ? "video/*"
                    : "image/*"
              }
              required={!initial.id}
              onChange={e => {
                const file = e.target.files?.[0] || null;
                update("file", file);
                update("fileName", file?.name || "");
              }}
            />
            {form.fileName && (
              <small>Arquivo atual: {form.fileName}</small>
            )}
          </label>
        </div>

        <label>
          Imagem/capa
          <input
            className="plain-input"
            type="file"
            accept="image/*"
            onChange={e => readImage(e.target.files?.[0])}
          />
        </label>

        {form.image && (
          <img
            className="form-image-preview"
            src={form.image}
            alt="Pré-visualização da capa"
          />
        )}

        <label className="check-line">
          <input
            type="checkbox"
            checked={form.published}
            onChange={e => update("published", e.target.checked)}
          />
          Publicar conteúdo para os usuários
        </label>

        <div className="modal-actions">
          <button
            type="button"
            className="secondary"
            onClick={onClose}
          >
            Cancelar
          </button>

          <button type="submit" className="primary">
            <CheckCircle2 size={16}/>
            Salvar conteúdo
          </button>
        </div>
      </form>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <App />
);





