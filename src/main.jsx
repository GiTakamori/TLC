import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft, ArrowRight, BookOpen, Building2, CheckCircle2,
  ChevronRight, CircleUserRound, Download, Eye, FileText, Home,
  Image, LockKeyhole, LogOut, Menu, MessageCircle, PlayCircle, Plus,
  Search, Settings, ShieldCheck, Users, Video, X, Heart, Pencil, Trash2,
} from "lucide-react";
import "./styles.css";
import simboloTlc from "./assets/simbolo-tlc.webp";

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
    views: item.views || 0,
    created_at: item.created_at,
    likes_count: item.likes_count || 0,
    liked_by_user: item.liked_by_user || false,
    comments_count: item.comments_count || 0,
  };
}



function SuperAdminDashboard({ onLogout, onOpenChurch }) {
  const [activeTab, setActiveTab] = useState("overview");

  const [membersCount, setMembersCount] = useState(null);
  const [churchesCount, setChurchesCount] = useState(null);
  const [materialsCount, setMaterialsCount] = useState(null);
  const [coursesCount, setCoursesCount] = useState(null);
  // Cadastro de novo SuperADM
  const [showSuperAdminForm, setShowSuperAdminForm] = useState(false);
  const [savingSuperAdmin, setSavingSuperAdmin] = useState(false);
  const [superAdminError, setSuperAdminError] = useState("");
  const [superAdminSuccess, setSuperAdminSuccess] = useState("");
  // Controle de alteração de status das contas SuperADM
  const [adminStatusTarget, setAdminStatusTarget] = useState(null);
  const [changingAdminStatus, setChangingAdminStatus] = useState(false);

  // Mensagens de confirmação e resultado
  const [superAdminActionMessage, setSuperAdminActionMessage] = useState("");
  const [showSuperAdminActionMessage, setShowSuperAdminActionMessage] = useState(false);

  const [newSuperAdminForm, setNewSuperAdminForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [confirmSuperAdminPassword, setConfirmSuperAdminPassword] = useState("");
  const [showSuperAdminPassword, setShowSuperAdminPassword] = useState(false);
  const [showConfirmSuperAdminPassword, setShowConfirmSuperAdminPassword] = useState(false);
  // Gerenciamento de contas SuperADM
  const [superAdmins, setSuperAdmins] = useState([]);
  const [loadingSuperAdmins, setLoadingSuperAdmins] = useState(false);
  const [searchSuperAdmins, setSearchSuperAdmins] = useState("");
  const [superAdminsError, setSuperAdminsError] = useState("");
  // Edição de conta SuperADM
  const [showEditSuperAdmin, setShowEditSuperAdmin] = useState(false);
  const [editingSuperAdmin, setEditingSuperAdmin] = useState(null);
  const [savingEditSuperAdmin, setSavingEditSuperAdmin] = useState(false);
  const [editSuperAdminError, setEditSuperAdminError] = useState("");
  // Exclusão de conta SuperADM
  const [showDeleteSuperAdminConfirm, setShowDeleteSuperAdminConfirm] = useState(false);
  const [deleteSuperAdminConfirmation, setDeleteSuperAdminConfirmation] = useState("");
  const [deletingSuperAdmin, setDeletingSuperAdmin] = useState(false);

  const [editSuperAdminForm, setEditSuperAdminForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [regionais, setRegionais] = useState([]);
  const [subregioes, setSubregioes] = useState([]);
  const [dioceses, setDioceses] = useState([]);

  // Dados das Igrejas
  const [igrejas, setIgrejas] = useState([]);
  const [selectedChurch, setSelectedChurch] = useState(null);
  const [loadingChurches, setLoadingChurches] = useState(false);
  const [churchError, setChurchError] = useState("");
  const [churchSuccess, setChurchSuccess] = useState("");

  // Exclusão de Igreja
  const [showDeleteChurchConfirm, setShowDeleteChurchConfirm] = useState(false);
  const [deleteChurchConfirmation, setDeleteChurchConfirmation] = useState("");
  const [deletingChurch, setDeletingChurch] = useState(false);

  // Cadastro de nova Igreja
  const [showChurchForm, setShowChurchForm] = useState(false);
  const [savingNewChurch, setSavingNewChurch] = useState(false);
  const [searchNewChurchDiocese, setSearchNewChurchDiocese] = useState("");
  const [showNewChurchDioceseList, setShowNewChurchDioceseList] = useState(false);

  const [newChurchForm, setNewChurchForm] = useState({
    name: "",
    admin_email: "",
    admin_password: "",
    diocese: "",
  });

  // Edição de Igreja
  const [editingChurch, setEditingChurch] = useState(false);
  const [savingChurch, setSavingChurch] = useState(false);
  const [showChurchEditModal, setShowChurchEditModal] = useState(false);
  const [churchForm, setChurchForm] = useState({
    name: "",
    diocese: "",
    admin_email: "",
    admin_password: "",
  });

  // Busca e filtros das Igrejas
  const [searchChurch, setSearchChurch] = useState("");
  const [filterChurchRegionalId, setFilterChurchRegionalId] = useState("");
  const [filterChurchSubregionId, setFilterChurchSubregionId] = useState("");
  const [filterChurchDioceseId, setFilterChurchDioceseId] = useState("");

  // Buscas
  const [searchRegional, setSearchRegional] = useState("");
  const [searchSubregion, setSearchSubregion] = useState("");
  const [searchDiocese, setSearchDiocese] = useState("");

  // Filtros das Sub-regiões
  const [filterSubregionRegionalId, setFilterSubregionRegionalId] = useState("");

  // Filtros das Dioceses
  const [filterDioceseRegionalId, setFilterDioceseRegionalId] = useState("");
  const [filterDioceseSubregionId, setFilterDioceseSubregionId] = useState("");

  const [loadingHierarchy, setLoadingHierarchy] = useState(false);
  const [hierarchyError, setHierarchyError] = useState("");
  const [hierarchySuccess, setHierarchySuccess] = useState("");

  // Campos de Regional
  const [regionalName, setRegionalName] = useState("");
  const [editingRegional, setEditingRegional] = useState(null);
  const [showRegionalModal, setShowRegionalModal] = useState(false);
  const [regionalToDelete, setRegionalToDelete] = useState(null);

  // Campos de Sub-região
  const [subregionName, setSubregionName] = useState("");
  const [subregionRegionalId, setSubregionRegionalId] = useState("");
  const [editingSubregion, setEditingSubregion] = useState(null);
  const [showSubregionModal, setShowSubregionModal] = useState(false);
  const [subregionToDelete, setSubregionToDelete] = useState(null);

  // Campos de Diocese
  const [dioceseName, setDioceseName] = useState("");
  const [dioceseRegionalId, setDioceseRegionalId] = useState("");
  const [dioceseSubregionId, setDioceseSubregionId] = useState("");
  const [editingDiocese, setEditingDiocese] = useState(null);
  const [showDioceseModal, setShowDioceseModal] = useState(false);
  const [dioceseToDelete, setDioceseToDelete] = useState(null);

  // Sub-regiões disponíveis para a Diocese selecionada
  const availableSubregions = useMemo(() => {
    if (!dioceseRegionalId) return [];

    return subregioes.filter(
      (item) => String(item.regional) === String(dioceseRegionalId)
    );
  }, [subregioes, dioceseRegionalId]);

  // Sub-regiões disponíveis nos filtros das Igrejas
  const availableChurchSubregions = useMemo(() => {
    return subregioes.filter(
      (item) =>
        !filterChurchRegionalId ||
        String(item.regional) === String(filterChurchRegionalId)
    );
  }, [subregioes, filterChurchRegionalId]);

  // Dioceses disponíveis nos filtros das Igrejas
  const availableChurchDioceses = useMemo(() => {
    return dioceses.filter((item) => {
      const subregion = subregioes.find(
        (s) => String(s.id) === String(item.subregion)
      );

      const matchesRegional =
        !filterChurchRegionalId ||
        (subregion &&
          String(subregion.regional) === String(filterChurchRegionalId));

      const matchesSubregion =
        !filterChurchSubregionId ||
        String(item.subregion) === String(filterChurchSubregionId);

      return matchesRegional && matchesSubregion;
    });
  }, [
    dioceses,
    subregioes,
    filterChurchRegionalId,
    filterChurchSubregionId,
  ]);

  // Igrejas filtradas
  const filteredChurches = useMemo(() => {
    return igrejas.filter((igreja) => {
      const diocese = dioceses.find(
        (item) => String(item.id) === String(igreja.diocese)
      );

      const subregion = subregioes.find(
        (item) => String(item.id) === String(diocese?.subregion)
      );

      const search = searchChurch.toLowerCase();

      const matchesSearch = [
        igreja.name,
        igreja.admin_email,
        igreja.diocese_name,
        igreja.subregion_name,
        igreja.regional_name,
      ].some((value) =>
        (value || "").toLowerCase().includes(search)
      );

      const matchesRegional =
        !filterChurchRegionalId ||
        String(subregion?.regional) === String(filterChurchRegionalId);

      const matchesSubregion =
        !filterChurchSubregionId ||
        String(diocese?.subregion) === String(filterChurchSubregionId);

      const matchesDiocese =
        !filterChurchDioceseId ||
        String(igreja.diocese) === String(filterChurchDioceseId);

      return (
        matchesSearch &&
        matchesRegional &&
        matchesSubregion &&
        matchesDiocese
      );
    });
  }, [
    igrejas,
    dioceses,
    subregioes,
    searchChurch,
    filterChurchRegionalId,
    filterChurchSubregionId,
    filterChurchDioceseId,
  ]);

  // SuperADMs filtrados pela pesquisa
  const filteredSuperAdmins = useMemo(() => {
    const search = searchSuperAdmins.toLowerCase().trim();

    return superAdmins.filter((admin) => {
      const matchesSearch = [
        admin.name,
        admin.email,
      ].some((value) =>
        (value || "").toLowerCase().includes(search)
      );

      return matchesSearch;
    });
  }, [superAdmins, searchSuperAdmins]);

  // Dioceses disponíveis no cadastro de Igrejas
  const filteredNewChurchDioceses = useMemo(() => {
    const search = searchNewChurchDiocese.toLowerCase();

    return dioceses.filter((item) =>
      item.name.toLowerCase().includes(search)
    );
  }, [dioceses, searchNewChurchDiocese]);

  // Hierarquia da Diocese selecionada no cadastro
  const selectedNewChurchDiocese = dioceses.find(
    (item) => String(item.id) === String(newChurchForm.diocese)
  );

  const selectedNewChurchSubregion = subregioes.find(
    (item) =>
      String(item.id) === String(selectedNewChurchDiocese?.subregion)
  );

  const selectedNewChurchRegional = regionais.find(
    (item) =>
      String(item.id) === String(selectedNewChurchSubregion?.regional)
  );

  const filteredRegionais = useMemo(() => {
    return regionais.filter((item) =>
      item.name.toLowerCase().includes(searchRegional.toLowerCase())
    );
  }, [regionais, searchRegional]);

  const filteredSubregioes = useMemo(() => {
    return subregioes.filter((item) => {
      const matchesName = item.name
        .toLowerCase()
        .includes(searchSubregion.toLowerCase());

      const matchesRegional =
        !filterSubregionRegionalId ||
        String(item.regional) === String(filterSubregionRegionalId);

      return matchesName && matchesRegional;
    });
  }, [subregioes, searchSubregion, filterSubregionRegionalId]);

  const availableDioceseFilterSubregions = useMemo(() => {
    return subregioes.filter(
      (item) =>
        String(item.regional) === String(filterDioceseRegionalId)
    );
  }, [subregioes, filterDioceseRegionalId]);

  const filteredDioceses = useMemo(() => {
    return dioceses.filter((item) => {
      const subregion = subregioes.find(
        (s) => String(s.id) === String(item.subregion)
      );

      const matchesName = item.name
        .toLowerCase()
        .includes(searchDiocese.toLowerCase());

      const matchesRegional =
        !filterDioceseRegionalId ||
        (subregion &&
          String(subregion.regional) === String(filterDioceseRegionalId));

      const matchesSubregion =
        !filterDioceseSubregionId ||
        String(item.subregion) === String(filterDioceseSubregionId);

      return matchesName && matchesRegional && matchesSubregion;
    });
  }, [
    dioceses,
    subregioes,
    searchDiocese,
    filterDioceseRegionalId,
    filterDioceseSubregionId,
  ]);

  // Carrega os três níveis da hierarquia
  async function carregarHierarquia() {
    setLoadingHierarchy(true);
    setHierarchyError("");

    try {
      const [regionaisData, subregioesData, diocesesData] =
        await Promise.all([
          apiRequest("/hierarquia/regionais/"),
          apiRequest("/hierarquia/subregioes/"),
          apiRequest("/hierarquia/dioceses/"),
        ]);

      setRegionais(regionaisData);
      setSubregioes(subregioesData);
      setDioceses(diocesesData);
    } catch (error) {
      setHierarchyError(error.message);
    } finally {
      setLoadingHierarchy(false);
    }
  }

  // Carrega as Igrejas cadastradas
  async function carregarIgrejas() {
    setLoadingChurches(true);
    setChurchError("");

    try {
      const igrejasData = await apiRequest("/igrejas/");
      setIgrejas(igrejasData);
    } catch (error) {
      setChurchError(error.message);
    } finally {
      setLoadingChurches(false);
    }
  }

  // Carrega as estatísticas do painel SuperADM
  async function carregarEstatisticas() {
    try {
      const data = await apiRequest("/superadmin/estatisticas/");

      setMembersCount(data.members_count);
      setChurchesCount(data.churches_count);
      setMaterialsCount(data.materials_count);
      setCoursesCount(data.courses_count);
    } catch (error) {
      console.error("Erro ao carregar estatísticas:", error);
    }
  }

  // Carrega as contas de SuperADM cadastradas
  async function carregarSuperAdmins() {
    setLoadingSuperAdmins(true);
    setSuperAdminsError("");

    try {
      const data = await apiRequest("/superadmin/contas/listar/");
      setSuperAdmins(data);
    } catch (error) {
      setSuperAdminsError(error.message);
    } finally {
      setLoadingSuperAdmins(false);
    }
  }

  // Prepara uma conta SuperADM para edição
  function iniciarEdicaoSuperAdmin(admin) {
    setEditingSuperAdmin(admin);

    setEditSuperAdminForm({
      name: admin.name || "",
      email: admin.email || "",
      password: "",
      confirmPassword: "",
    });

    setEditSuperAdminError("");
    setShowEditSuperAdmin(true);
  }

  // Salva as alterações de uma conta SuperADM
  async function salvarEdicaoSuperAdmin(event) {
    event.preventDefault();

    setEditSuperAdminError("");

    const name = editSuperAdminForm.name.trim();
    const email = editSuperAdminForm.email.trim().toLowerCase();
    const password = editSuperAdminForm.password;
    const confirmPassword = editSuperAdminForm.confirmPassword;

    if (!name || !email) {
      setEditSuperAdminError("Nome e e-mail são obrigatórios.");
      return;
    }

    if (password && password !== confirmPassword) {
      setEditSuperAdminError("As senhas não coincidem.");
      return;
    }

    const payload = {
      name,
      email,
    };

    if (password) {
      payload.password = password;
    }

    setSavingEditSuperAdmin(true);

    try {
      const updatedAdmin = await apiRequest(
        `/superadmin/contas/${editingSuperAdmin.id}/`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );

      setSuperAdmins((previous) =>
        previous.map((admin) =>
          admin.id === updatedAdmin.id ? updatedAdmin : admin
        )
      );

      setShowEditSuperAdmin(false);
      setEditingSuperAdmin(null);

      setEditSuperAdminForm({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
      });

      setSuperAdminsError("");
    } catch (error) {
      setEditSuperAdminError(error.message);
    } finally {
      setSavingEditSuperAdmin(false);
    }
  }

  // Exclui uma conta SuperADM após confirmação pelo nome
  async function excluirSuperAdmin() {
    if (!editingSuperAdmin) return;

    if (deleteSuperAdminConfirmation !== editingSuperAdmin.name) {
      setEditSuperAdminError(
        "O nome digitado não corresponde ao nome desta conta."
      );
      return;
    }

    setDeletingSuperAdmin(true);
    setEditSuperAdminError("");

    try {
      await apiRequest(
        `/superadmin/contas/${editingSuperAdmin.id}/excluir/`,
        {
          method: "DELETE",
          body: JSON.stringify({
            confirmation_name: deleteSuperAdminConfirmation,
          }),
        }
      );

      setSuperAdmins((previous) =>
        previous.filter((admin) => admin.id !== editingSuperAdmin.id)
      );

      setShowDeleteSuperAdminConfirm(false);
      setDeleteSuperAdminConfirmation("");
      setShowEditSuperAdmin(false);
      setEditingSuperAdmin(null);
      setEditSuperAdminError("");
      setSuperAdminsError("");
    } catch (error) {
      setEditSuperAdminError(error.message);
    } finally {
      setDeletingSuperAdmin(false);
    }
  }

  // Solicita confirmação para alterar o status de uma conta SuperADM
  function confirmarAlteracaoStatusSuperAdmin(admin) {
    setAdminStatusTarget(admin);
  }

  // Altera o status de uma conta SuperADM
  async function alternarStatusSuperAdmin() {
    if (!adminStatusTarget) return;

    setChangingAdminStatus(true);

    try {
      const updatedAdmin = await apiRequest(
        `/superadmin/contas/${adminStatusTarget.id}/status/`,
        {
          method: "PATCH",
        }
      );

      setSuperAdmins((previous) =>
        previous.map((admin) =>
          admin.id === updatedAdmin.id ? updatedAdmin : admin
        )
      );

      setAdminStatusTarget(null);
      setSuperAdminActionMessage(updatedAdmin.message);
      setShowSuperAdminActionMessage(true);
    } catch (error) {
      setAdminStatusTarget(null);
      setSuperAdminActionMessage(error.message);
      setShowSuperAdminActionMessage(true);
    } finally {
      setChangingAdminStatus(false);
    }
  }

  // Cadastra um novo SuperADM
  async function salvarNovoSuperAdmin(event) {
    event.preventDefault();

    setSuperAdminError("");
    setSuperAdminSuccess("");

    const payload = {
      name: newSuperAdminForm.name.trim(),
      email: newSuperAdminForm.email.trim().toLowerCase(),
      password: newSuperAdminForm.password,
    };

    if (newSuperAdminForm.password !== confirmSuperAdminPassword) {
      setSuperAdminError("As senhas não coincidem.");
      return;
    }

    setSavingSuperAdmin(true);

    try {
      await apiRequest("/superadmin/contas/", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setNewSuperAdminForm({
        name: "",
        email: "",
        password: "",
      });
      setConfirmSuperAdminPassword("");
      setShowSuperAdminPassword(false);
      setShowConfirmSuperAdminPassword(false);

      setShowSuperAdminForm(false);
      setSuperAdminSuccess("Conta de SuperADM cadastrada com sucesso!");
    } catch (error) {
      setSuperAdminError(error.message);
    } finally {
      setSavingSuperAdmin(false);
    }
  }

  // Cadastra uma nova Igreja
  async function salvarNovaIgreja(event) {
    event.preventDefault();

    setChurchError("");
    setChurchSuccess("");

    if (!newChurchForm.diocese) {
      setChurchError("Selecione uma Diocese.");
      return;
    }

    const payload = {
      name: newChurchForm.name.trim(),
      admin_email: newChurchForm.admin_email.trim().toLowerCase(),
      admin_password: newChurchForm.admin_password,
      diocese: Number(newChurchForm.diocese),
    };

    setSavingNewChurch(true);

    try {
      await apiRequest("/igrejas/", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      await carregarIgrejas();

      setNewChurchForm({
        name: "",
        admin_email: "",
        admin_password: "",
        diocese: "",
      });

      setSearchNewChurchDiocese("");
      setShowNewChurchDioceseList(false);
      setShowChurchForm(false);

      setChurchSuccess("Igreja cadastrada com sucesso!");
    } catch (error) {
      setChurchError(error.message);
    } finally {
      setSavingNewChurch(false);
    }
  }

  // Prepara os dados para edição de uma Igreja
  function iniciarEdicaoIgreja() {
    setChurchForm({
      name: selectedChurch.name || "",
      diocese: String(selectedChurch.diocese || ""),
      admin_email: selectedChurch.admin_email || "",
      admin_password: "",
    });

    setChurchError("");
    setChurchSuccess("");
    setEditingChurch(true);
    setShowChurchEditModal(true);
  }

  // Salva as alterações da Igreja
  async function salvarEdicaoIgreja(event) {
    event.preventDefault();

    setChurchError("");
    setChurchSuccess("");

    const payload = {};

    const novoNome = churchForm.name.trim();
    const novoEmail = churchForm.admin_email.trim().toLowerCase();

    if (novoNome !== selectedChurch.name) {
      payload.name = novoNome;
    }

    if (String(churchForm.diocese) !== String(selectedChurch.diocese)) {
      payload.diocese = Number(churchForm.diocese);
    }

    if (
      novoEmail !==
      (selectedChurch.admin_email || "").toLowerCase()
    ) {
      payload.admin_email = novoEmail;
    }

    if (churchForm.admin_password.trim() !== "") {
      payload.admin_password = churchForm.admin_password;
    }

    // Não envia uma requisição se nada mudou
    if (Object.keys(payload).length === 0) {
      setEditingChurch(false);
      setShowChurchEditModal(false)
      setChurchSuccess("Nenhuma alteração foi realizada.");
      return;
    }

    setSavingChurch(true);

    try {
      const updatedChurch = await apiRequest(
        `/igrejas/${selectedChurch.id}/`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );

      setIgrejas((previous) =>
        previous.map((igreja) =>
          igreja.id === updatedChurch.id ? updatedChurch : igreja
        )
      );

      setSelectedChurch(updatedChurch);
      setEditingChurch(false);
      setShowChurchEditModal(false);

      setChurchSuccess("Igreja atualizada com sucesso!");
    } catch (error) {
      setChurchError(error.message);
    } finally {
      setSavingChurch(false);
    }
  }

  // Exclui uma Igreja após confirmação pelo nome
  async function excluirIgreja() {
    if (!selectedChurch) return;

    if (deleteChurchConfirmation !== selectedChurch.name) {
      setChurchError(
        "O nome digitado não corresponde ao nome desta Igreja."
      );
      return;
    }

    setDeletingChurch(true);
    setChurchError("");
    setChurchSuccess("");

    try {
      await apiRequest(`/igrejas/${selectedChurch.id}/`, {
        method: "DELETE",
        body: JSON.stringify({
          confirmation_name: deleteChurchConfirmation,
        }),
      });

      setIgrejas((previous) =>
        previous.filter((igreja) => igreja.id !== selectedChurch.id)
      );

      setSelectedChurch(null);
      setShowDeleteChurchConfirm(false);
      setDeleteChurchConfirmation("");
      setEditingChurch(false);
      setShowChurchEditModal(false);
      setChurchError("");
      setChurchSuccess("");
    } catch (error) {
      setChurchError(error.message);
    } finally {
      setDeletingChurch(false);
    }
  }

  // Carrega os dados quando a aba correspondente é aberta
  useEffect(() => {
    if (activeTab === "hierarchy" || activeTab === "churches") {
      carregarHierarquia();
    }

    if (activeTab === "overview" || activeTab === "churches") {
      carregarIgrejas();
    }

    if (activeTab === "overview") {
      carregarEstatisticas();
    }

    if (activeTab === "superadmins") {
      carregarSuperAdmins();
    }
  }, [activeTab]);

  // Limpa mensagens anteriores
  function limparMensagens() {
    setHierarchyError("");
    setHierarchySuccess("");
  }

  // Cadastra ou edita uma Regional
  async function salvarRegional(event) {
    event.preventDefault();
    limparMensagens();

    try {
      const editing = editingRegional !== null;

      await apiRequest(
        editing
          ? `/hierarquia/regionais/${editingRegional}/`
          : "/hierarquia/regionais/",
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify({ name: regionalName }),
        }
      );

      setRegionalName("");
      setEditingRegional(null);
      setShowRegionalModal(false);

      await carregarHierarquia();

      setHierarchySuccess(
        editing
          ? "Regional atualizada com sucesso!"
          : "Regional cadastrada com sucesso!"
      );
    } catch (error) {
      setHierarchyError(error.message);
    }
  }

  // Inicia a edição de uma Regional
  function editarRegional(item) {
    setRegionalName(item.name);
    setEditingRegional(item.id);
    limparMensagens();
    setShowRegionalModal(true);
  }

  // Exclui uma Regional
  function excluirRegional(id) {
    const regional = regionais.find((item) => item.id === id);

    if (!regional) return;

    setRegionalToDelete(regional);
  }

  async function confirmarExclusaoRegional() {
    if (!regionalToDelete) return;

    limparMensagens();

    try {
      await apiRequest(`/hierarquia/regionais/${regionalToDelete.id}/`, {
        method: "DELETE",
      });

      setRegionalToDelete(null);
      await carregarHierarquia();

      setHierarchySuccess("Regional excluída com sucesso!");
    } catch (error) {
      setHierarchyError(error.message);
    }
  }

  // Cadastra ou edita uma Sub-região
  async function salvarSubregiao(event) {
    event.preventDefault();
    limparMensagens();

    try {
      const editing = editingSubregion !== null;

      await apiRequest(
        editing
          ? `/hierarquia/subregioes/${editingSubregion}/`
          : "/hierarquia/subregioes/",
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify({
            name: subregionName,
            regional: Number(subregionRegionalId),
          }),
        }
      );

      setSubregionName("");
      setSubregionRegionalId("");
      setEditingSubregion(null);
      setShowSubregionModal(false);

      await carregarHierarquia();

      setHierarchySuccess(
        editing
          ? "Sub-região atualizada com sucesso!"
          : "Sub-região cadastrada com sucesso!"
      );
    } catch (error) {
      setHierarchyError(error.message);
    }
  }

  // Inicia a edição de uma Sub-região
  function editarSubregiao(item) {
    setSubregionName(item.name);
    setSubregionRegionalId(String(item.regional));
    setEditingSubregion(item.id);
    limparMensagens();
    setShowSubregionModal(true);
  }

  // Seleciona uma Sub-região para exclusão
  function excluirSubregiao(id) {
    const subregiao = subregioes.find((item) => item.id === id);

    if (!subregiao) return;

    setSubregionToDelete(subregiao);
  }

  // Confirma a exclusão de uma Sub-região
  async function confirmarExclusaoSubregiao() {
    if (!subregionToDelete) return;

    limparMensagens();

    try {
      await apiRequest(`/hierarquia/subregioes/${subregionToDelete.id}/`, {
        method: "DELETE",
      });

      setSubregionToDelete(null);
      await carregarHierarquia();

      setHierarchySuccess("Sub-região excluída com sucesso!");
    } catch (error) {
      setHierarchyError(error.message);
    }
  }

  // Cadastra ou edita uma Diocese
  async function salvarDiocese(event) {
    event.preventDefault();
    limparMensagens();

    try {
      const editing = editingDiocese !== null;

      await apiRequest(
        editing
          ? `/hierarquia/dioceses/${editingDiocese}/`
          : "/hierarquia/dioceses/",
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify({
            name: dioceseName,
            subregion: Number(dioceseSubregionId),
          }),
        }
      );

      setDioceseName("");
      setDioceseRegionalId("");
      setDioceseSubregionId("");
      setEditingDiocese(null);
      setShowDioceseModal(false);

      await carregarHierarquia();

      setHierarchySuccess(
        editing
          ? "Diocese atualizada com sucesso!"
          : "Diocese cadastrada com sucesso!"
      );
    } catch (error) {
      setHierarchyError(error.message);
    }
  }

  // Inicia a edição de uma Diocese
  function editarDiocese(item) {
    const subregion = subregioes.find(
      (sub) => sub.id === item.subregion
    );

    setDioceseName(item.name);
    setDioceseRegionalId(
      subregion ? String(subregion.regional) : ""
    );
    setDioceseSubregionId(String(item.subregion));
    setEditingDiocese(item.id);
    limparMensagens();
    setShowDioceseModal(true);
  }

  // Abre a confirmação de exclusão de uma Diocese
  function excluirDiocese(id) {
    const diocese = dioceses.find((item) => item.id === id);
    if (!diocese) return;

    setDioceseToDelete(diocese);
  }

  // Confirma a exclusão de uma Diocese
  async function confirmarExclusaoDiocese() {
    if (!dioceseToDelete) return;

    limparMensagens();

    try {
      await apiRequest(`/hierarquia/dioceses/${dioceseToDelete.id}/`, {
        method: "DELETE",
      });

      setDioceseToDelete(null);
      await carregarHierarquia();
      setHierarchySuccess("Diocese excluída com sucesso!");
    } catch (error) {
      setHierarchyError(error.message);
    }
  }

  const tabs = [
    { id: "overview", label: "Visão geral" },
    { id: "churches", label: "Igrejas" },
    { id: "hierarchy", label: "Hierarquia" },
    { id: "superadmins", label: "SuperADMs" },
  ];

  const stats = [
    {
      label: "Igrejas cadastradas",
      description: "Total de unidades no sistema",
      value: churchesCount ?? "—",
    },
    {
      label: "Membros cadastrados",
      description: "Total de membros registrados",
      value: membersCount ?? "—",
    },
    {
      label: "Materiais publicados",
      description: "Materiais disponíveis",
      value: materialsCount ?? "—",
    },
    {
      label: "Cursos cadastrados",
      description: "Cursos registrados",
      value: coursesCount ?? "—",
    },
  ];

  const cardStyle = {
    background: "#fff",
    border: "1px solid #e1eaf2",
    borderRadius: "10px",
    padding: "20px",
  };

  const sectionTitleStyle = {
    margin: "0 0 8px",
    color: "#10243e",
    fontSize: "20px",
  };

  const churchTableCellStyle = {
    padding: "13px 12px",
    borderBottom: "1px solid #e5edf5",
    color: "#475569",
    fontSize: "13px",
  };

  const mutedTextStyle = {
    color: "#64748b",
    fontSize: "14px",
    margin: 0,
    lineHeight: 1.6,
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f4f8fc" }}>
      <header
        style={{
          background: "#fff",
          borderBottom: "1px solid #e5edf5",
          padding: "0 24px",
          minHeight: "72px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "9px",
              background: "#07509a",
              color: "#fff",
              display: "grid",
              placeItems: "center",
              fontWeight: "bold",
              fontSize: "18px",
            }}
          >
            TLC
          </div>

          <div>
            <strong style={{ color: "#10243e", display: "block" }}>
              Movimento TLC
            </strong>
            <span style={{ color: "#64748b", fontSize: "13px" }}>
              Administração geral
            </span>
          </div>
        </div>

        <button className="secondary" onClick={onLogout}>
          Sair
        </button>
      </header>

      <main className="container">
        <div style={{ marginBottom: "26px" }}>
          <p
            style={{
              color: "#07509a",
              fontWeight: "600",
              fontSize: "13px",
              marginBottom: "8px",
            }}
          >
            ÁREA DO SUPERADMINISTRADOR
          </p>

          <h1
            style={{
              color: "#10243e",
              fontSize: "28px",
              margin: "0 0 8px",
            }}
          >
            Painel Administrativo
          </h1>

          <p style={mutedTextStyle}>
            Gerencie as igrejas, acompanhe os dados e organize a estrutura
            hierárquica do Movimento TLC.
          </p>
        </div>

        <nav
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginBottom: "24px",
          }}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={activeTab === tab.id ? "primary" : "secondary"}
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? "page" : undefined}
            >
              {tab.label}
            </button>
          ))}

          {activeTab === "overview" && (
            <button
              type="button"
              className="primary"
              style={{ marginLeft: "auto" }}
              onClick={() => {
                setShowSuperAdminForm(true);
                setSuperAdminError("");
                setSuperAdminSuccess("");
              }}
            >
              Cadastrar SuperADM
            </button>
          )}

        </nav>

        {/* VISÃO GERAL */}
        {activeTab === "overview" && (
          <>
            <section
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: "14px",
                marginBottom: "24px",
              }}
            >
              {stats.map((stat) => (
                <div key={stat.label} style={cardStyle}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      flexWrap: "wrap",
                      marginBottom: "12px",
                    }}
                  >
                    <p
                      style={{
                        color: "#64748b",
                        fontSize: "14px",
                        margin: 0,
                      }}
                    >
                      {stat.label}
                    </p>

                  </div>

                  <strong
                    style={{
                      display: "block",
                      color: "#07509a",
                      fontSize: "30px",
                      marginBottom: "8px",
                    }}
                  >
                    {stat.value ?? "—"}
                  </strong>

                  <p style={mutedTextStyle}>{stat.description}</p>
                </div>
              ))}
            </section>


            {showSuperAdminForm && (
              <div className="church-modal-backdrop">
                <div className="church-modal">
                  <div className="church-modal-head">
                    <h2>Cadastrar novo SuperADM</h2>

                    <button
                      type="button"
                      onClick={() => {
                        setShowSuperAdminForm(false);
                        setSuperAdminError("");
                      }}
                    >
                      <X />
                    </button>
                  </div>

                  <p style={mutedTextStyle}>
                    Preencha os dados para criar uma nova conta com acesso de
                    SuperADM.
                  </p>

                  <form onSubmit={salvarNovoSuperAdmin}>
                    <div className="form-grid">
                      <label>
                        Nome completo
                        <input
                          className="plain-input"
                          type="text"
                          value={newSuperAdminForm.name}
                          onChange={(event) =>
                            setNewSuperAdminForm({
                              ...newSuperAdminForm,
                              name: event.target.value,
                            })
                          }
                          placeholder="Nome do SuperADM"
                          required
                        />
                      </label>

                      <label>
                        E-mail
                        <input
                          className="plain-input"
                          type="email"
                          value={newSuperAdminForm.email}
                          onChange={(event) =>
                            setNewSuperAdminForm({
                              ...newSuperAdminForm,
                              email: event.target.value,
                            })
                          }
                          placeholder="email@exemplo.com"
                          required
                        />
                      </label>


                      <label>
                        Senha
                        <div style={{ position: "relative" }}>
                          <input
                            className="plain-input"
                            type={showSuperAdminPassword ? "text" : "password"}
                            value={newSuperAdminForm.password}
                            onChange={(event) =>
                              setNewSuperAdminForm({
                                ...newSuperAdminForm,
                                password: event.target.value,
                              })
                            }
                            placeholder="Digite uma senha"
                            required
                            style={{ paddingRight: "44px" }}
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setShowSuperAdminPassword(!showSuperAdminPassword)
                            }
                            style={{
                              position: "absolute",
                              right: "10px",
                              top: "50%",
                              transform: "translateY(-50%)",
                              background: "transparent",
                              border: "none",
                              padding: "4px",
                              cursor: "pointer",
                              color: "#64748b",
                            }}
                            aria-label={showSuperAdminPassword ? "Ocultar senha" : "Mostrar senha"}
                          >
                            <Eye size={19} />
                          </button>
                        </div>
                      </label>

                      <label>
                        Confirmar senha
                        <div style={{ position: "relative" }}>
                          <input
                            className="plain-input"
                            type={showConfirmSuperAdminPassword ? "text" : "password"}
                            value={confirmSuperAdminPassword}
                            onChange={(event) =>
                              setConfirmSuperAdminPassword(event.target.value)
                            }
                            placeholder="Digite a senha novamente"
                            required
                            style={{ paddingRight: "44px" }}
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setShowConfirmSuperAdminPassword(
                                !showConfirmSuperAdminPassword
                              )
                            }
                            style={{
                              position: "absolute",
                              right: "10px",
                              top: "50%",
                              transform: "translateY(-50%)",
                              background: "transparent",
                              border: "none",
                              padding: "4px",
                              cursor: "pointer",
                              color: "#64748b",
                            }}
                            aria-label={
                              showConfirmSuperAdminPassword
                                ? "Ocultar confirmação de senha"
                                : "Mostrar confirmação de senha"
                            }
                          >
                            <Eye size={19} />
                          </button>
                        </div>
                      </label>

                    </div>

                    {superAdminError && (
                      <p className="login-error">{superAdminError}</p>
                    )}

                    <div className="forum-comment-form-actions">
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => {
                          setShowSuperAdminForm(false);
                          setSuperAdminError("");
                        }}
                      >
                        Cancelar
                      </button>

                      <button
                        type="submit"
                        className="primary"
                        disabled={savingSuperAdmin}
                      >
                        {savingSuperAdmin
                          ? "Cadastrando..."
                          : "Cadastrar SuperADM"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {superAdminSuccess && (
              <div className="modal-backdrop">
                <div className="modal church-content-modal">
                  <div className="modal-head">
                    <h2>Cadastro concluído</h2>

                    <button
                      type="button"
                      onClick={() => setSuperAdminSuccess("")}
                    >
                      <X />
                    </button>
                  </div>

                  <p>{superAdminSuccess}</p>

                  <button
                    type="button"
                    className="primary full"
                    onClick={() => setSuperAdminSuccess("")}
                  >
                    Entendi
                  </button>
                </div>
              </div>
            )}

            <section style={{ ...cardStyle, marginTop: "20px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <h2 style={sectionTitleStyle}>Igrejas cadastradas</h2>
                  <p style={mutedTextStyle}>
                    Unidades do Movimento TLC registradas no sistema.
                  </p>
                </div>

                <button
                  className="secondary"
                  onClick={() => setActiveTab("churches")}
                >
                  Ver todas
                </button>
              </div>

              <input
                type="text"
                placeholder="Buscar igreja pelo nome..."
                value={searchChurch}
                onChange={(e) => setSearchChurch(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 14px",
                  marginBottom: "16px",
                  border: "1px solid #dbe4ee",
                  borderRadius: "8px",
                  fontSize: "14px",
                  boxSizing: "border-box",
                  outlineColor: "#07509a",
                }}
              />

              {loadingChurches ? (
                <p style={mutedTextStyle}>Carregando igrejas...</p>
              ) : churchError ? (
                <p style={{ color: "#dc2626", fontSize: "14px" }}>
                  {churchError}
                </p>
              ) : igrejas.length === 0 ? (
                <p style={mutedTextStyle}>
                  Nenhuma igreja cadastrada no sistema.
                </p>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {filteredChurches.map((igreja) => (
                    <button
                      key={igreja.id}
                      type="button"
                      onClick={() => onOpenChurch(igreja)}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        cursor: "pointer",
                        padding: "14px",
                        border: "1px solid #e5edf5",
                        borderRadius: "8px",
                        background: "#f8fafc",
                      }}
                    >
                      <strong
                        style={{
                          display: "block",
                          color: "#10243e",
                          fontSize: "15px",
                          marginBottom: "5px",
                        }}
                      >
                        {igreja.name}
                      </strong>

                      <p style={{ ...mutedTextStyle, fontSize: "13px" }}>
                        {igreja.diocese_name || "Diocese não informada"}
                        {igreja.regional_name
                          ? ` • ${igreja.regional_name}`
                          : ""}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </>
        )
        }

        {/* IGREJAS */}
        {
          activeTab === "churches" && (
            <section style={cardStyle}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                  marginBottom: "20px",
                }}
              >
                <div>
                  <h2 style={sectionTitleStyle}>
                    Gerenciamento de Igrejas
                  </h2>
                  <p style={mutedTextStyle}>
                    Cadastre e consulte as Igrejas.
                  </p>
                </div>

                <button
                  className="primary"
                  type="button"
                  onClick={() => {
                    setShowChurchForm(true);
                    setSelectedChurch(null);
                    setEditingChurch(false);
                    setChurchError("");
                    setChurchSuccess("");
                  }}
                >
                  Cadastrar Igreja
                </button>
              </div>

              {showChurchForm && (
                <div
                  style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(0, 0, 0, 0.55)",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    padding: "20px",
                    zIndex: 1000,
                    overflowY: "auto",
                  }}
                >
                  <form
                    onSubmit={salvarNovaIgreja}
                    style={{
                      width: "100%",
                      maxWidth: "600px",
                      maxHeight: "90vh",
                      overflowY: "auto",
                      padding: "24px",
                      borderRadius: "12px",
                      background: "#fff",
                      boxShadow: "0 10px 35px rgba(0,0,0,0.25)",
                      boxSizing: "border-box",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "20px",
                      }}
                    >
                      <h3 style={{ color: "#10243e", margin: 0 }}>
                        Cadastrar nova Igreja
                      </h3>

                      <button
                        type="button"
                        disabled={savingNewChurch}
                        onClick={() => {
                          setShowChurchForm(false);
                          setChurchError("");
                          setNewChurchForm({
                            name: "",
                            admin_email: "",
                            admin_password: "",
                            diocese: "",
                          });
                          setSearchNewChurchDiocese("");
                        }}
                        style={{
                          border: "none",
                          background: "transparent",
                          fontSize: "24px",
                          cursor: "pointer",
                          color: "#64748b",
                        }}
                      >
                        ×
                      </button>
                    </div>

                    {churchError && (
                      <div
                        style={{
                          padding: "12px",
                          marginBottom: "16px",
                          borderRadius: "8px",
                          background: "#fdecec",
                          color: "#b42318",
                        }}
                      >
                        {churchError}
                      </div>
                    )}

                    <label>Nome da Igreja</label>
                    <input
                      type="text"
                      value={newChurchForm.name}
                      onChange={(event) =>
                        setNewChurchForm({
                          ...newChurchForm,
                          name: event.target.value,
                        })
                      }
                      placeholder="Nome da Igreja"
                      required
                      style={{
                        display: "block",
                        width: "100%",
                        padding: "10px",
                        margin: "6px 0 14px",
                        boxSizing: "border-box",
                      }}
                    />

                    <label>E-mail do administrador</label>
                    <input
                      type="email"
                      value={newChurchForm.admin_email}
                      onChange={(event) =>
                        setNewChurchForm({
                          ...newChurchForm,
                          admin_email: event.target.value,
                        })
                      }
                      placeholder="E-mail para acessar a área de ADM"
                      required
                      style={{
                        display: "block",
                        width: "100%",
                        padding: "10px",
                        margin: "6px 0 14px",
                        boxSizing: "border-box",
                      }}
                    />

                    <label>Senha inicial do administrador</label>
                    <input
                      type="password"
                      value={newChurchForm.admin_password}
                      onChange={(event) =>
                        setNewChurchForm({
                          ...newChurchForm,
                          admin_password: event.target.value,
                        })
                      }
                      placeholder="Mínimo de 8 caracteres"
                      minLength={8}
                      required
                      style={{
                        display: "block",
                        width: "100%",
                        padding: "10px",
                        margin: "6px 0 14px",
                        boxSizing: "border-box",
                      }}
                    />

                    <label>Buscar Diocese</label>
                    <input
                      type="text"
                      value={searchNewChurchDiocese}
                      onClick={() => setShowNewChurchDioceseList(true)}
                      onChange={(event) => {
                        setSearchNewChurchDiocese(event.target.value);
                        setShowNewChurchDioceseList(true);
                        setNewChurchForm({
                          ...newChurchForm,
                          diocese: "",
                        });
                      }}
                      placeholder="Comece a digitar o nome da Diocese..."
                      autoComplete="off"
                      style={{
                        display: "block",
                        width: "100%",
                        padding: "10px",
                        margin: "6px 0 10px",
                        boxSizing: "border-box",
                      }}
                    />

                    {showNewChurchDioceseList && !newChurchForm.diocese && (
                      <div
                        style={{
                          marginTop: "10px",
                          marginBottom: "14px",
                        }}
                      >
                        {filteredNewChurchDioceses.length > 0 ? (
                          filteredNewChurchDioceses.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setNewChurchForm({
                                  ...newChurchForm,
                                  diocese: String(item.id),
                                });
                                setSearchNewChurchDiocese(item.name);
                                setShowNewChurchDioceseList(false);
                              }}
                              style={{
                                display: "block",
                                width: "100%",
                                padding: "12px",
                                marginTop: "8px",
                                textAlign: "left",
                                border: "1px solid #e1eaf2",
                                borderRadius: "7px",
                                background: "#fff",
                                cursor: "pointer",
                                color: "#10243e",
                              }}
                            >
                              {item.name}
                            </button>
                          ))
                        ) : (
                          <p style={{ padding: "12px", margin: 0, color: "#777" }}>
                            Nenhuma Diocese encontrada.
                          </p>
                        )}
                      </div>
                    )}

                    <label>Diocese selecionada</label>
                    <div
                      style={{
                        padding: "10px",
                        border: "1px solid #cbd8e6",
                        borderRadius: "8px",
                        background: "#f8fbfe",
                        margin: "6px 0 14px",
                        color: "#10243e",
                      }}
                    >
                      {selectedNewChurchDiocese?.name || "Nenhuma Diocese selecionada"}
                    </div>

                    {selectedNewChurchDiocese && (
                      <div
                        style={{
                          padding: "12px",
                          background: "#edf4fa",
                          borderRadius: "8px",
                          marginBottom: "18px",
                        }}
                      >
                        <p style={mutedTextStyle}>
                          <strong>Sub-região:</strong>{" "}
                          {selectedNewChurchSubregion?.name || "Não identificada"}
                        </p>

                        <p style={{ ...mutedTextStyle, marginTop: "6px" }}>
                          <strong>Regional:</strong>{" "}
                          {selectedNewChurchRegional?.name || "Não identificada"}
                        </p>
                      </div>
                    )}

                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                      <button
                        className="primary"
                        type="submit"
                        disabled={savingNewChurch || dioceses.length === 0}
                      >
                        {savingNewChurch ? "Cadastrando..." : "Cadastrar Igreja"}
                      </button>

                      <button
                        className="secondary"
                        type="button"
                        disabled={savingNewChurch}
                        onClick={() => {
                          setShowChurchForm(false);
                          setShowNewChurchDioceseList(false);
                          setChurchError("");
                          setNewChurchForm({
                            name: "",
                            admin_email: "",
                            admin_password: "",
                            diocese: "",
                          });
                          setSearchNewChurchDiocese("");
                        }}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                </div>
              )}
              {churchError && (
                <div
                  style={{
                    padding: "12px 16px",
                    background: "#fff1f1",
                    border: "1px solid #f1bcbc",
                    color: "#a12626",
                    borderRadius: "8px",
                    marginBottom: "16px",
                  }}
                >
                  {churchError}
                </div>
              )}

              {churchSuccess && !selectedChurch && (
                <p style={{ color: "#236b35" }}>{churchSuccess}</p>
              )}

              <div
                className="content-tools"
                style={{
                  marginBottom: "14px",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                }}
              >
                <div className="search-box">
                  <Search size={17} />
                  <input
                    value={searchChurch}
                    onChange={(event) => setSearchChurch(event.target.value)}
                    placeholder="Buscar Igreja ou e-mail do ADM..."
                  />
                </div>

                <select
                  value={filterChurchRegionalId}
                  onChange={(event) => {
                    setFilterChurchRegionalId(event.target.value);
                    setFilterChurchSubregionId("");
                    setFilterChurchDioceseId("");
                  }}
                >
                  <option value="">Todas as Regionais</option>
                  {regionais.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterChurchSubregionId}
                  onChange={(event) => {
                    setFilterChurchSubregionId(event.target.value);
                    setFilterChurchDioceseId("");
                  }}
                >
                  <option value="">Todas as Sub-regiões</option>
                  {availableChurchSubregions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterChurchDioceseId}
                  onChange={(event) =>
                    setFilterChurchDioceseId(event.target.value)
                  }
                >
                  <option value="">Todas as Dioceses</option>
                  {availableChurchDioceses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <p style={{ ...mutedTextStyle, marginBottom: "14px" }}>
                Exibindo {filteredChurches.length} de {igrejas.length} Igrejas
              </p>

              {loadingChurches ? (
                <p style={{ color: "#07509a" }}>Carregando Igrejas...</p>
              ) : igrejas.length === 0 ? (
                <p style={mutedTextStyle}>
                  Nenhuma Igreja cadastrada no sistema.
                </p>
              ) : filteredChurches.length === 0 ? (
                <p style={mutedTextStyle}>
                  Nenhuma Igreja encontrada com os filtros selecionados.
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      minWidth: "850px",
                      textAlign: "left",
                    }}
                  >
                    <thead>
                      <tr style={{ background: "#f4f8fc" }}>
                        {[
                          "Igreja",
                          "Diocese",
                          "Sub-região",
                          "Regional",
                          "E-mail do ADM",
                          "Ações",
                        ].map((heading) => (
                          <th
                            key={heading}
                            style={{
                              padding: "13px 12px",
                              color: "#334155",
                              fontSize: "13px",
                              borderBottom: "1px solid #dce6ef",
                            }}
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {filteredChurches.map((igreja) => (
                        <tr key={igreja.id}>
                          <td style={churchTableCellStyle}>
                            <strong style={{ color: "#10243e" }}>
                              {igreja.name}
                            </strong>
                          </td>

                          <td style={churchTableCellStyle}>
                            {igreja.diocese_name}
                          </td>

                          <td style={churchTableCellStyle}>
                            {igreja.subregion_name}
                          </td>

                          <td style={churchTableCellStyle}>
                            {igreja.regional_name}
                          </td>

                          <td style={churchTableCellStyle}>
                            {igreja.admin_email}
                          </td>

                          <td style={churchTableCellStyle}>
                            <button
                              className="secondary"
                              type="button"
                              onClick={() => {
                                setSelectedChurch(igreja);
                                setEditingChurch(false);
                                setChurchError("");
                                setChurchSuccess("");
                              }}
                            >
                              Ver detalhes
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* MODAL DE DETALHES DA IGREJA */}
              {selectedChurch && !showChurchEditModal && (
                <div className="modal-backdrop">
                  <div className="modal">
                    <div className="modal-head">
                      <h2>Detalhes da Igreja</h2>
                      <button
                        className="secondary"
                        type="button"
                        onClick={() => {
                          setSelectedChurch(null);
                          setEditingChurch(false);
                          setShowChurchEditModal(false);
                          setChurchSuccess("");
                          setChurchError("");
                          setShowDeleteChurchConfirm(false);
                          setDeleteChurchConfirmation("");
                        }}
                      >
                        Fechar
                      </button>
                    </div>

                    {churchSuccess && (
                      <p style={{ color: "#236b35" }}>{churchSuccess}</p>
                    )}

                    {churchError && (
                      <p style={{ color: "#b42318" }}>{churchError}</p>
                    )}

                    {showDeleteChurchConfirm && (
                      <div
                        style={{
                          marginTop: "18px",
                          padding: "16px",
                          border: "1px solid #dc2626",
                          borderRadius: "8px",
                        }}
                      >
                        <h3>Confirmar exclusão</h3>

                        <p>
                          Esta ação é permanente. A Igreja {selectedChurch.name}, suas
                          contas de membros e administradores, conteúdos e publicações
                          relacionadas serão excluídos.
                        </p>

                        <p>
                          Para continuar, digite exatamente o nome da Igreja:
                          <strong> {selectedChurch.name}</strong>
                        </p>

                        <input
                          type="text"
                          value={deleteChurchConfirmation}
                          onChange={(event) =>
                            setDeleteChurchConfirmation(event.target.value)
                          }
                          placeholder="Digite o nome para confirmar"
                          autoComplete="off"
                        />

                        <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => {
                              setShowDeleteChurchConfirm(false);
                              setDeleteChurchConfirmation("");
                              setChurchError("");
                            }}
                            disabled={deletingChurch}
                          >
                            Voltar
                          </button>

                          <button
                            type="button"
                            className="primary"
                            onClick={excluirIgreja}
                            disabled={
                              deletingChurch ||
                              deleteChurchConfirmation !== selectedChurch.name
                            }
                          >
                            {deletingChurch ? "Excluindo..." : "Confirmar exclusão"}
                          </button>
                        </div>
                      </div>
                    )}

                    <p style={mutedTextStyle}>
                      <strong>Nome:</strong> {selectedChurch.name}
                    </p>

                    <p style={{ ...mutedTextStyle, marginTop: "8px" }}>
                      <strong>Diocese:</strong> {selectedChurch.diocese_name}
                    </p>

                    <p style={{ ...mutedTextStyle, marginTop: "8px" }}>
                      <strong>Sub-região:</strong> {selectedChurch.subregion_name}
                    </p>

                    <p style={{ ...mutedTextStyle, marginTop: "8px" }}>
                      <strong>Regional:</strong> {selectedChurch.regional_name}
                    </p>

                    <p style={{ ...mutedTextStyle, marginTop: "8px" }}>
                      <strong>E-mail do ADM:</strong> {selectedChurch.admin_email}
                    </p>

                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        flexWrap: "wrap",
                        marginTop: "14px",
                      }}
                    >
                      <button
                        className="primary"
                        type="button"
                        onClick={iniciarEdicaoIgreja}
                      >
                        Editar Igreja
                      </button>

                      <button
                        className="secondary"
                        type="button"
                        style={{
                          color: "#dc2626",
                          borderColor: "#dc2626",
                        }}
                        onClick={() => {
                          setShowDeleteChurchConfirm(true);
                          setDeleteChurchConfirmation("");
                          setChurchError("");
                        }}
                        disabled={deletingChurch}
                      >
                        Excluir Igreja
                      </button>

                      <button
                        className="secondary"
                        type="button"
                        onClick={() => {
                          setSelectedChurch(null);
                          setEditingChurch(false);
                          setChurchSuccess("");
                          setChurchError("");
                          setShowDeleteChurchConfirm(false);
                          setDeleteChurchConfirmation("");
                        }}
                      >
                        Fechar detalhes
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* MODAL DE EDIÇÃO DA IGREJA */}
              {showChurchEditModal && selectedChurch && (
                <div className="modal-backdrop">
                  <div className="modal">
                    <div className="modal-head">
                      <h2>Editar Igreja</h2>
                      <button
                        className="secondary"
                        type="button"
                        onClick={() => {
                          setShowChurchEditModal(false);
                          setEditingChurch(false);
                          setChurchError("");
                          setChurchSuccess("");
                        }}
                        disabled={savingChurch}
                      >
                        Fechar
                      </button>
                    </div>

                    {churchError && (
                      <p style={{ color: "#b42318" }}>{churchError}</p>
                    )}

                    <form onSubmit={salvarEdicaoIgreja}>
                      <label>Nome da Igreja</label>
                      <input
                        type="text"
                        value={churchForm.name}
                        onChange={(event) =>
                          setChurchForm({
                            ...churchForm,
                            name: event.target.value,
                          })
                        }
                        required
                        style={{
                          display: "block",
                          width: "100%",
                          padding: "10px",
                          margin: "6px 0 14px",
                          boxSizing: "border-box",
                        }}
                      />

                      <label>Diocese</label>
                      <select
                        value={churchForm.diocese}
                        onChange={(event) =>
                          setChurchForm({
                            ...churchForm,
                            diocese: event.target.value,
                          })
                        }
                        required
                        style={{
                          display: "block",
                          width: "100%",
                          padding: "10px",
                          margin: "6px 0 14px",
                          boxSizing: "border-box",
                        }}
                      >
                        {dioceses.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>

                      <label>E-mail do ADM</label>
                      <input
                        type="email"
                        value={churchForm.admin_email}
                        onChange={(event) =>
                          setChurchForm({
                            ...churchForm,
                            admin_email: event.target.value,
                          })
                        }
                        required
                        style={{
                          display: "block",
                          width: "100%",
                          padding: "10px",
                          margin: "6px 0 14px",
                          boxSizing: "border-box",
                        }}
                      />

                      <label>Nova senha do ADM (opcional)</label>
                      <input
                        type="password"
                        value={churchForm.admin_password}
                        onChange={(event) =>
                          setChurchForm({
                            ...churchForm,
                            admin_password: event.target.value,
                          })
                        }
                        minLength={8}
                        placeholder="Deixe vazio para manter a senha atual"
                        style={{
                          display: "block",
                          width: "100%",
                          padding: "10px",
                          margin: "6px 0 18px",
                          boxSizing: "border-box",
                        }}
                      />

                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          className="primary"
                          type="submit"
                          disabled={savingChurch}
                        >
                          {savingChurch ? "Salvando..." : "Salvar alterações"}
                        </button>

                        <button
                          className="secondary"
                          type="button"
                          onClick={() => {
                            setShowChurchEditModal(false);
                            setEditingChurch(false);
                            setChurchError("");
                            setChurchSuccess("");
                          }}
                          disabled={savingChurch}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </section>
          )
        }

        {/* HIERARQUIA */}
        {
          activeTab === "hierarchy" && (
            <section style={cardStyle}>
              <h2 style={sectionTitleStyle}>Estrutura hierárquica</h2>

              <p style={{ ...mutedTextStyle, marginBottom: "22px" }}>
                Cadastre e organize as Regionais, Sub-regiões e Dioceses.
              </p>

              {loadingHierarchy && (
                <p style={{ color: "#07509a", marginBottom: "16px" }}>
                  Carregando dados da hierarquia...
                </p>
              )}

              {hierarchyError && (
                <div
                  style={{
                    padding: "12px 16px",
                    background: "#fff1f1",
                    border: "1px solid #f1bcbc",
                    color: "#a12626",
                    borderRadius: "8px",
                    marginBottom: "16px",
                  }}
                >
                  {hierarchyError}
                </div>
              )}

              {hierarchySuccess && (
                <div
                  style={{
                    padding: "12px 16px",
                    background: "#edf9f0",
                    border: "1px solid #b9e3c2",
                    color: "#236b35",
                    borderRadius: "8px",
                    marginBottom: "16px",
                  }}
                >
                  {hierarchySuccess}
                </div>
              )}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                  gap: "18px",
                  alignItems: "start",
                }}
              >
                {/* REGIONAIS */}
                <div
                  style={{
                    padding: "18px",
                    border: "1px solid #e1eaf2",
                    borderRadius: "10px",
                    background: "#f8fbfe",
                  }}
                >
                  <h3 style={{ color: "#10243e", marginTop: 0 }}>
                    01. Regionais
                  </h3>

                  <p style={mutedTextStyle}>
                    Cadastre as Regionais.
                  </p>

                  <button
                    className="primary"
                    type="button"
                    style={{ marginTop: "18px" }}
                    onClick={() => {
                      setRegionalName("");
                      setEditingRegional(null);
                      limparMensagens();
                      setShowRegionalModal(true);
                    }}
                  >
                    + Adicionar Regional
                  </button>

                  <div style={{ marginTop: "22px" }}>
                    <strong style={{ color: "#10243e" }}>
                      Regionais cadastradas ({regionais.length})
                    </strong>

                    <div
                      className="content-tools"
                      style={{
                        marginTop: "12px",
                        gridTemplateColumns: "1fr",
                      }}
                    >
                      <div className="search-box">
                        <Search size={17} />
                        <input
                          value={searchRegional}
                          onChange={(e) => setSearchRegional(e.target.value)}
                          placeholder="Buscar Regional..."
                        />
                      </div>
                    </div>

                    <p style={mutedTextStyle}>
                      Exibindo {filteredRegionais.length} de {regionais.length} regionais
                    </p>

                    {regionais.length === 0 ? (
                      <p style={{ ...mutedTextStyle, marginTop: "10px" }}>
                        Nenhuma Regional cadastrada.
                      </p>
                    ) : (
                      filteredRegionais.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            padding: "12px",
                            background: "#fff",
                            border: "1px solid #e1eaf2",
                            borderRadius: "7px",
                            marginTop: "10px",
                          }}
                        >
                          <strong style={{ color: "#10243e" }}>{item.name}</strong>

                          <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                            <button
                              className="secondary"
                              type="button"
                              onClick={() => editarRegional(item)}
                            >
                              Editar
                            </button>

                            <button
                              className="secondary"
                              type="button"
                              onClick={() => excluirRegional(item.id)}
                            >
                              Excluir
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* SUB-REGIÕES */}
                <div
                  style={{
                    padding: "18px",
                    border: "1px solid #e1eaf2",
                    borderRadius: "10px",
                    background: "#f8fbfe",
                  }}
                >
                  <h3 style={{ color: "#10243e", marginTop: 0 }}>
                    02. Sub-regiões
                  </h3>

                  <p style={mutedTextStyle}>
                    Vincule cada Sub-região a uma Regional existente.
                  </p>

                  <button
                    className="primary"
                    type="button"
                    style={{ marginTop: "18px" }}
                    onClick={() => {
                      setSubregionName("");
                      setSubregionRegionalId("");
                      setEditingSubregion(null);
                      limparMensagens();
                      setShowSubregionModal(true);
                    }}
                    disabled={regionais.length === 0}
                  >
                    + Adicionar Sub-região
                  </button>

                  <div style={{ marginTop: "22px" }}>
                    <strong style={{ color: "#10243e" }}>
                      Sub-regiões cadastradas ({subregioes.length})
                    </strong>

                    <div
                      className="content-tools"
                      style={{
                        marginTop: "12px",
                        gridTemplateColumns: "1fr",
                      }}
                    >
                      <div className="search-box">
                        <Search size={17} />
                        <input
                          value={searchSubregion}
                          onChange={(e) => setSearchSubregion(e.target.value)}
                          placeholder="Buscar Sub-região..."
                        />
                      </div>
                    </div>

                    <p style={mutedTextStyle}>
                      Exibindo {filteredSubregioes.length} de {subregioes.length} Sub-regiões
                    </p>

                    {subregioes.length === 0 ? (
                      <p style={{ ...mutedTextStyle, marginTop: "10px" }}>
                        Nenhuma Sub-região cadastrada.
                      </p>
                    ) : (
                      filteredSubregioes.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            padding: "12px",
                            background: "#fff",
                            border: "1px solid #e1eaf2",
                            borderRadius: "7px",
                            marginTop: "10px",
                          }}
                        >
                          <strong style={{ color: "#10243e" }}>{item.name}</strong>

                          <p style={{ ...mutedTextStyle, marginTop: "5px" }}>
                            Regional: {item.regional_name}
                          </p>

                          <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                            <button
                              className="secondary"
                              type="button"
                              onClick={() => editarSubregiao(item)}
                            >
                              Editar
                            </button>

                            <button
                              className="secondary"
                              type="button"
                              onClick={() => excluirSubregiao(item.id)}
                            >
                              Excluir
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* MODAL DE CADASTRO/EDIÇÃO DE SUB-REGIÃO */}
                {showSubregionModal && (
                  <div className="modal-backdrop">
                    <div className="modal">
                      <div className="modal-head">
                        <h2>
                          {editingSubregion !== null
                            ? "Editar Sub-região"
                            : "Adicionar Sub-região"}
                        </h2>

                        <button
                          type="button"
                          className="secondary"
                          onClick={() => setShowSubregionModal(false)}
                        >
                          Fechar
                        </button>
                      </div>

                      {hierarchyError && (
                        <div
                          style={{
                            padding: "12px",
                            background: "#fff1f1",
                            border: "1px solid #f1bcbc",
                            color: "#a12626",
                            borderRadius: "8px",
                            marginBottom: "16px",
                          }}
                        >
                          {hierarchyError}
                        </div>
                      )}

                      <form onSubmit={salvarSubregiao}>
                        <label
                          style={{
                            display: "block",
                            marginBottom: "6px",
                            color: "#334155",
                          }}
                        >
                          Nome da Sub-região
                        </label>

                        <input
                          type="text"
                          value={subregionName}
                          onChange={(event) => setSubregionName(event.target.value)}
                          placeholder="Ex.: Sub-região Norte"
                          required
                          style={{
                            width: "100%",
                            padding: "11px",
                            border: "1px solid #cbd8e6",
                            borderRadius: "7px",
                            marginBottom: "12px",
                            boxSizing: "border-box",
                          }}
                        />

                        <label
                          style={{
                            display: "block",
                            marginBottom: "6px",
                            color: "#334155",
                          }}
                        >
                          Regional vinculada
                        </label>

                        <select
                          value={subregionRegionalId}
                          onChange={(event) => setSubregionRegionalId(event.target.value)}
                          required
                          style={{
                            width: "100%",
                            padding: "11px",
                            border: "1px solid #cbd8e6",
                            borderRadius: "7px",
                            marginBottom: "12px",
                            boxSizing: "border-box",
                            background: "#fff",
                          }}
                        >
                          <option value="">Selecione uma Regional</option>
                          {regionais.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>

                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            className="primary"
                            type="submit"
                            disabled={loadingHierarchy || regionais.length === 0}
                          >
                            {editingSubregion !== null
                              ? "Salvar alterações"
                              : "Cadastrar Sub-região"}
                          </button>

                          <button
                            className="secondary"
                            type="button"
                            onClick={() => setShowSubregionModal(false)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO DE SUB-REGIÃO */}
                {subregionToDelete && (
                  <div className="modal-backdrop">
                    <div className="modal">
                      <div className="modal-head">
                        <h2>Excluir Sub-região</h2>
                      </div>

                      <p>
                        Tem certeza de que deseja excluir a Sub-região{" "}
                        <strong>{subregionToDelete.name}</strong>?
                      </p>

                      {hierarchyError && (
                        <div
                          style={{
                            padding: "12px",
                            background: "#fff1f1",
                            border: "1px solid #f1bcbc",
                            color: "#a12626",
                            borderRadius: "8px",
                            marginBottom: "16px",
                          }}
                        >
                          {hierarchyError}
                        </div>
                      )}

                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          className="primary"
                          type="button"
                          onClick={confirmarExclusaoSubregiao}
                          disabled={loadingHierarchy}
                        >
                          Confirmar exclusão
                        </button>

                        <button
                          className="secondary"
                          type="button"
                          onClick={() => {
                            setSubregionToDelete(null);
                            limparMensagens();
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* MODAL DE CADASTRO/EDIÇÃO DE DIOCESE */}
                {showDioceseModal && (
                  <div className="modal-backdrop">
                    <div className="modal">
                      <div className="modal-head">
                        <h2>
                          {editingDiocese !== null
                            ? "Editar Diocese"
                            : "Adicionar Diocese"}
                        </h2>

                        <button
                          type="button"
                          className="secondary"
                          onClick={() => setShowDioceseModal(false)}
                        >
                          Fechar
                        </button>
                      </div>

                      {hierarchyError && (
                        <div
                          style={{
                            padding: "12px",
                            background: "#fff1f1",
                            border: "1px solid #f1bcbc",
                            color: "#a12626",
                            borderRadius: "8px",
                            marginBottom: "16px",
                          }}
                        >
                          {hierarchyError}
                        </div>
                      )}

                      <form onSubmit={salvarDiocese}>
                        <label
                          style={{
                            display: "block",
                            marginBottom: "6px",
                            color: "#334155",
                          }}
                        >
                          Nome da Diocese
                        </label>

                        <input
                          type="text"
                          value={dioceseName}
                          onChange={(event) => setDioceseName(event.target.value)}
                          placeholder="Ex.: Diocese de São José"
                          required
                          style={{
                            width: "100%",
                            padding: "11px",
                            border: "1px solid #cbd8e6",
                            borderRadius: "7px",
                            marginBottom: "12px",
                            boxSizing: "border-box",
                          }}
                        />

                        <label
                          style={{
                            display: "block",
                            marginBottom: "6px",
                            color: "#334155",
                          }}
                        >
                          Regional vinculada
                        </label>

                        <select
                          value={dioceseRegionalId}
                          onChange={(event) => {
                            setDioceseRegionalId(event.target.value);
                            setDioceseSubregionId("");
                          }}
                          required
                          style={{
                            width: "100%",
                            padding: "11px",
                            border: "1px solid #cbd8e6",
                            borderRadius: "7px",
                            marginBottom: "12px",
                            boxSizing: "border-box",
                            background: "#fff",
                          }}
                        >
                          <option value="">Selecione uma Regional</option>
                          {regionais.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>

                        <label
                          style={{
                            display: "block",
                            marginBottom: "6px",
                            color: "#334155",
                          }}
                        >
                          Sub-região vinculada
                        </label>

                        <select
                          value={dioceseSubregionId}
                          onChange={(event) => setDioceseSubregionId(event.target.value)}
                          required
                          disabled={!dioceseRegionalId}
                          style={{
                            width: "100%",
                            padding: "11px",
                            border: "1px solid #cbd8e6",
                            borderRadius: "7px",
                            marginBottom: "12px",
                            boxSizing: "border-box",
                            background: "#fff",
                          }}
                        >
                          <option value="">Selecione uma Sub-região</option>
                          {availableSubregions.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>

                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            className="primary"
                            type="submit"
                            disabled={
                              loadingHierarchy ||
                              !dioceseRegionalId ||
                              !dioceseSubregionId
                            }
                          >
                            {editingDiocese !== null
                              ? "Salvar alterações"
                              : "Cadastrar Diocese"}
                          </button>

                          <button
                            className="secondary"
                            type="button"
                            onClick={() => setShowDioceseModal(false)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO DE DIOCESE */}
                {dioceseToDelete && (
                  <div className="modal-backdrop">
                    <div className="modal">
                      <div className="modal-head">
                        <h2>Excluir Diocese</h2>
                      </div>

                      <p>
                        Tem certeza de que deseja excluir a Diocese{" "}
                        <strong>{dioceseToDelete.name}</strong>?
                      </p>

                      {hierarchyError && (
                        <div
                          style={{
                            padding: "12px",
                            background: "#fff1f1",
                            border: "1px solid #f1bcbc",
                            color: "#a12626",
                            borderRadius: "8px",
                            marginBottom: "16px",
                          }}
                        >
                          {hierarchyError}
                        </div>
                      )}

                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          className="primary"
                          type="button"
                          onClick={confirmarExclusaoDiocese}
                          disabled={loadingHierarchy}
                        >
                          Confirmar exclusão
                        </button>

                        <button
                          className="secondary"
                          type="button"
                          onClick={() => {
                            setDioceseToDelete(null);
                            limparMensagens();
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* DIOCESES */}
                <div
                  style={{
                    padding: "18px",
                    border: "1px solid #e1eaf2",
                    borderRadius: "10px",
                    background: "#f8fbfe",
                  }}
                >
                  <h3 style={{ color: "#10243e", marginTop: 0 }}>
                    03. Dioceses
                  </h3>

                  <p style={mutedTextStyle}>
                    Vincule cada Diocese a uma Sub-região existente.
                  </p>

                  <button
                    className="primary"
                    type="button"
                    style={{ marginTop: "18px" }}
                    onClick={() => {
                      setDioceseName("");
                      setDioceseRegionalId("");
                      setDioceseSubregionId("");
                      setEditingDiocese(null);
                      limparMensagens();
                      setShowDioceseModal(true);
                    }}
                  >
                    + Adicionar Diocese
                  </button>

                  <div style={{ marginTop: "22px" }}>
                    <strong style={{ color: "#10243e" }}>
                      Dioceses cadastradas ({dioceses.length})
                    </strong>

                    <div
                      className="content-tools"
                      style={{
                        marginTop: "12px",
                        gridTemplateColumns: "1fr",
                      }}
                    >
                      <div className="search-box">
                        <Search size={17} />
                        <input
                          value={searchDiocese}
                          onChange={(e) => setSearchDiocese(e.target.value)}
                          placeholder="Buscar Diocese..."
                        />
                      </div>
                    </div>

                    <p style={mutedTextStyle}>
                      Exibindo {filteredDioceses.length} de {dioceses.length} Dioceses
                    </p>

                    {dioceses.length === 0 ? (
                      <p style={{ ...mutedTextStyle, marginTop: "10px" }}>
                        Nenhuma Diocese cadastrada.
                      </p>
                    ) : (
                      filteredDioceses.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            padding: "12px",
                            background: "#fff",
                            border: "1px solid #e1eaf2",
                            borderRadius: "7px",
                            marginTop: "10px",
                          }}
                        >
                          <strong style={{ color: "#10243e" }}>{item.name}</strong>

                          <p style={{ ...mutedTextStyle, marginTop: "5px" }}>
                            Sub-região: {item.subregion_name}
                          </p>

                          <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                            <button
                              className="secondary"
                              type="button"
                              onClick={() => editarDiocese(item)}
                            >
                              Editar
                            </button>

                            <button
                              className="secondary"
                              type="button"
                              onClick={() => excluirDiocese(item.id)}
                            >
                              Excluir
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {showRegionalModal && (
                <div className="modal-backdrop">
                  <div className="modal">
                    <div className="modal-head">
                      <h2>
                        {editingRegional !== null
                          ? "Editar Regional"
                          : "Adicionar Regional"}
                      </h2>

                      <button
                        type="button"
                        className="secondary"
                        onClick={() => setShowRegionalModal(false)}
                      >
                        Fechar
                      </button>
                    </div>

                    {hierarchyError && (
                      <div
                        style={{
                          padding: "12px",
                          background: "#fff1f1",
                          border: "1px solid #f1bcbc",
                          color: "#a12626",
                          borderRadius: "8px",
                          marginBottom: "16px",
                        }}
                      >
                        {hierarchyError}
                      </div>
                    )}

                    <form onSubmit={salvarRegional}>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "6px",
                          color: "#334155",
                        }}
                      >
                        Nome da Regional
                      </label>

                      <input
                        type="text"
                        value={regionalName}
                        onChange={(event) => setRegionalName(event.target.value)}
                        placeholder="Ex.: Regional Centro"
                        required
                        style={{
                          width: "100%",
                          padding: "11px",
                          border: "1px solid #cbd8e6",
                          borderRadius: "7px",
                          marginBottom: "12px",
                          boxSizing: "border-box",
                        }}
                      />

                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          className="primary"
                          type="submit"
                          disabled={loadingHierarchy}
                        >
                          {editingRegional !== null
                            ? "Salvar alterações"
                            : "Cadastrar Regional"}
                        </button>

                        <button
                          className="secondary"
                          type="button"
                          onClick={() => setShowRegionalModal(false)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {regionalToDelete && (
                <div className="modal-backdrop">
                  <div className="modal">
                    <div className="modal-head">
                      <h2>Excluir Regional</h2>
                    </div>

                    <p>
                      Tem certeza de que deseja excluir a Regional{" "}
                      <strong>{regionalToDelete.name}</strong>?
                    </p>

                    {hierarchyError && (
                      <div
                        style={{
                          padding: "12px",
                          background: "#fff1f1",
                          border: "1px solid #f1bcbc",
                          color: "#a12626",
                          borderRadius: "8px",
                          marginBottom: "16px",
                        }}
                      >
                        {hierarchyError}
                      </div>
                    )}

                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        className="primary"
                        type="button"
                        onClick={confirmarExclusaoRegional}
                        disabled={loadingHierarchy}
                      >
                        Confirmar exclusão
                      </button>

                      <button
                        className="secondary"
                        type="button"
                        onClick={() => {
                          setRegionalToDelete(null);
                          limparMensagens();
                        }}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

        {/* SUPERADMS */}
        {activeTab === "superadmins" && (
          <section style={cardStyle}>
            <h2 style={sectionTitleStyle}>
              Gerenciamento de SuperADMs
            </h2>

            <p style={mutedTextStyle}>
              Consulte, pesquise e gerencie as contas de SuperADM cadastradas
              no sistema.
            </p>

            {/* Pesquisa e quantidade */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
                marginTop: "22px",
              }}
            >
              <input
                type="text"
                placeholder="Pesquisar por nome ou e-mail..."
                value={searchSuperAdmins}
                onChange={(event) => setSearchSuperAdmins(event.target.value)}
                style={{
                  flex: "1",
                  minWidth: "220px",
                  padding: "11px 13px",
                  border: "1px solid #d7e2ed",
                  borderRadius: "7px",
                  fontSize: "14px",
                }}
              />

              <span style={mutedTextStyle}>
                Exibindo {filteredSuperAdmins.length} de {superAdmins.length} contas
              </span>
            </div>
            {/* Lista de contas */}
            <div style={{ marginTop: "18px" }}>
              {loadingSuperAdmins ? (
                <p style={mutedTextStyle}>
                  Carregando contas de SuperADM...
                </p>
              ) : superAdminsError ? (
                <p style={{ ...mutedTextStyle, color: "#dc2626" }}>
                  {superAdminsError}
                </p>
              ) : filteredSuperAdmins.length === 0 ? (
                <p
                  style={{
                    ...mutedTextStyle,
                    padding: "20px",
                    textAlign: "center",
                    background: "#f8fafc",
                    border: "1px solid #e1eaf2",
                    borderRadius: "8px",
                  }}
                >
                  {searchSuperAdmins
                    ? "Nenhuma conta encontrada para essa pesquisa."
                    : "Nenhuma conta de SuperADM cadastrada."}
                </p>
              ) : (
                filteredSuperAdmins.map((admin) => (
                  <div
                    key={admin.id}
                    style={{
                      padding: "15px",
                      background: "#fff",
                      border: "1px solid #e1eaf2",
                      borderRadius: "8px",
                      marginTop: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                      <strong style={{ color: "#10243e" }}>
                        {admin.name}
                      </strong>

                      <span
                        style={{
                          padding: "4px 9px",
                          borderRadius: "12px",
                          fontSize: "12px",
                          fontWeight: "600",
                          background: admin.is_active ? "#e5f6eb" : "#fdeaea",
                          color: admin.is_active ? "#217a42" : "#b42318",
                        }}
                      >
                        {admin.is_active ? "Ativo" : "Desativado"}
                      </span>
                    </div>

                    <p style={{ ...mutedTextStyle, marginTop: "5px" }}>
                      E-mail: {admin.email}
                    </p>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginTop: "12px" }}>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {!admin.is_current_user && (
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => confirmarAlteracaoStatusSuperAdmin(admin)}
                          >
                            {admin.is_active ? "Desabilitar" : "Reativar"}
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        className="secondary"
                        onClick={() => iniciarEdicaoSuperAdmin(admin)}
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal de edição de SuperADM */}
            {showEditSuperAdmin && (
              <div className="modal-backdrop superadmin-edit-backdrop">
                <div className="superadmin-edit-modal">
                  <div className="superadmin-edit-header">
                    <div>
                      <h2>Editar SuperADM</h2>
                      <p>Gerencie as informações desta conta.</p>
                    </div>

                    <button
                      type="button"
                      className="superadmin-edit-close"
                      onClick={() => {
                        setShowEditSuperAdmin(false);
                        setEditingSuperAdmin(null);
                        setEditSuperAdminError("");
                        setShowDeleteSuperAdminConfirm(false);
                        setDeleteSuperAdminConfirmation("");
                      }}
                      aria-label="Fechar"
                    >
                      ×
                    </button>
                  </div>

                  <form onSubmit={salvarEdicaoSuperAdmin}>
                    <div className="superadmin-edit-section">
                      <h3>Dados pessoais</h3>
                      <p>Informações de identificação e acesso.</p>

                      <div className="superadmin-edit-fields">
                        <label>
                          Nome completo
                          <input
                            type="text"
                            value={editSuperAdminForm.name}
                            onChange={(event) =>
                              setEditSuperAdminForm((previous) => ({
                                ...previous,
                                name: event.target.value,
                              }))
                            }
                            placeholder="Nome do administrador"
                            required
                          />
                        </label>

                        <label>
                          E-mail de acesso
                          <input
                            type="email"
                            value={editSuperAdminForm.email}
                            onChange={(event) =>
                              setEditSuperAdminForm((previous) => ({
                                ...previous,
                                email: event.target.value,
                              }))
                            }
                            placeholder="email@exemplo.com"
                            required
                          />
                        </label>
                      </div>
                    </div>

                    <div className="superadmin-edit-section superadmin-password-section">
                      <h3>Alteração de senha</h3>
                      <p>
                        Preencha somente se desejar definir uma nova senha.
                      </p>

                      <div className="superadmin-edit-fields">
                        <label>
                          Nova senha
                          <input
                            type="password"
                            value={editSuperAdminForm.password}
                            onChange={(event) =>
                              setEditSuperAdminForm((previous) => ({
                                ...previous,
                                password: event.target.value,
                              }))
                            }
                            placeholder="Digite a nova senha"
                          />
                        </label>

                        <label>
                          Confirmar nova senha
                          <input
                            type="password"
                            value={editSuperAdminForm.confirmPassword}
                            onChange={(event) =>
                              setEditSuperAdminForm((previous) => ({
                                ...previous,
                                confirmPassword: event.target.value,
                              }))
                            }
                            placeholder="Repita a nova senha"
                          />
                        </label>
                      </div>
                    </div>

                    {editSuperAdminError && (
                      <p className="login-error">
                        {editSuperAdminError}
                      </p>
                    )}

                    {showDeleteSuperAdminConfirm && (
                      <div
                        style={{
                          marginTop: "18px",
                          padding: "16px",
                          border: "1px solid #dc2626",
                          borderRadius: "8px",
                        }}
                      >
                        <h3>Confirmar exclusão</h3>

                        <p>
                          Esta ação é permanente. A conta de {editingSuperAdmin?.name} e
                          suas publicações e comentários serão excluídos.
                        </p>

                        <p>
                          Para continuar, digite exatamente o nome da conta:
                          <strong> {editingSuperAdmin?.name}</strong>
                        </p>

                        <input
                          type="text"
                          value={deleteSuperAdminConfirmation}
                          onChange={(event) =>
                            setDeleteSuperAdminConfirmation(event.target.value)
                          }
                          placeholder="Digite o nome para confirmar"
                          autoComplete="off"
                        />

                        <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => {
                              setShowDeleteSuperAdminConfirm(false);
                              setDeleteSuperAdminConfirmation("");
                              setEditSuperAdminError("");
                            }}
                            disabled={deletingSuperAdmin}
                          >
                            Voltar
                          </button>

                          <button
                            type="button"
                            className="primary"
                            onClick={excluirSuperAdmin}
                            disabled={
                              deletingSuperAdmin ||
                              deleteSuperAdminConfirmation !== editingSuperAdmin?.name
                            }
                          >
                            {deletingSuperAdmin ? "Excluindo..." : "Confirmar exclusão"}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="superadmin-edit-footer">
                      {!editingSuperAdmin?.is_current_user && (
                        <button
                          type="button"
                          className="secondary"
                          style={{
                            marginRight: "auto",
                            color: "#dc2626",
                            borderColor: "#dc2626",
                          }}
                          onClick={() => {
                            setShowDeleteSuperAdminConfirm(true);
                            setDeleteSuperAdminConfirmation("");
                            setEditSuperAdminError("");
                          }}
                          disabled={deletingSuperAdmin}
                        >
                          Excluir conta
                        </button>
                      )}

                      <button
                        type="button"
                        className="secondary"
                        onClick={() => {
                          setShowEditSuperAdmin(false);
                          setEditingSuperAdmin(null);
                          setEditSuperAdminError("");
                          setShowDeleteSuperAdminConfirm(false);
                          setDeleteSuperAdminConfirmation("");
                        }}
                      >
                        Cancelar
                      </button>

                      <button
                        type="submit"
                        className="primary"
                        disabled={savingEditSuperAdmin}
                      >
                        {savingEditSuperAdmin
                          ? "Salvando..."
                          : "Salvar alterações"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )
            }

            {/* Modal de confirmação de alteração de status */}
            {
              adminStatusTarget && (
                <div className="modal-backdrop">
                  <div className="modal">
                    <div className="modal-head">
                      <h2>
                        {adminStatusTarget.is_active
                          ? "Desabilitar SuperADM"
                          : "Reativar SuperADM"}
                      </h2>

                      <button
                        type="button"
                        className="secondary"
                        onClick={() => setAdminStatusTarget(null)}
                        disabled={changingAdminStatus}
                      >
                        Fechar
                      </button>
                    </div>

                    <p style={{ marginTop: "15px" }}>
                      {adminStatusTarget.is_active
                        ? `Tem certeza de que deseja desabilitar a conta de ${adminStatusTarget.name}? Ela não poderá mais acessar o sistema.`
                        : `Deseja reativar a conta de ${adminStatusTarget.name}? Ela poderá voltar a acessar o sistema.`}
                    </p>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        gap: "10px",
                        marginTop: "20px",
                      }}
                    >
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => setAdminStatusTarget(null)}
                        disabled={changingAdminStatus}
                      >
                        Cancelar
                      </button>

                      <button
                        type="button"
                        className="primary"
                        onClick={alternarStatusSuperAdmin}
                        disabled={changingAdminStatus}
                      >
                        {changingAdminStatus
                          ? "Aguarde..."
                          : adminStatusTarget.is_active
                            ? "Desabilitar conta"
                            : "Reativar conta"}
                      </button>
                    </div>
                  </div>
                </div>
              )
            }

            {/* Modal de resultado da operação */}
            {
              showSuperAdminActionMessage && (
                <div className="modal-backdrop">
                  <div className="modal">
                    <div className="modal-head">
                      <h2>Resultado da operação</h2>
                    </div>

                    <p style={{ marginTop: "15px" }}>
                      {superAdminActionMessage}
                    </p>

                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "20px" }}>
                      <button
                        type="button"
                        className="primary"
                        onClick={() => setShowSuperAdminActionMessage(false)}
                      >
                        Entendi
                      </button>
                    </div>
                  </div>
                </div>
              )
            }
          </section >
        )}
      </main >
    </div >
  );
}



function App() {
  const [screen, setScreen] = useState("loading");
  const [role, setRole] = useState("member");
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [selected, setSelected] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [adminChurch, setAdminChurch] = useState(null);
  const [memberData, setMemberData] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);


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

        if (!response.ok || !["admin", "member", "superadmin"].includes(data.role)) {
          throw new Error("Sessão inválida.");
        }

        const nextScreen =
          data.role === "superadmin"
            ? "superadmin"
            : data.role === "admin"
              ? "church"
              : "home";

        setRole(data.role === "admin" ? "church" : "member");
        setIsSuperAdmin(data.role === "superadmin");
        setMemberData(data.member || null);
        setCurrentUserId(data.user_id || null);
        setScreen(nextScreen);
        setSelected(null);
        setAdminChurch(data.admin || null);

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
      setAdminChurch(previousState?.adminChurch ?? null);

      if (previousState?.screen) {
        setScreen(previousState.screen);
        setSelected(previousState.selected ?? null);
        setAdminChurch(previousState?.adminChurch ?? null);
      } else {
        setScreen("login");
        setSelected(null);
        setAdminChurch(null);
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);



  // Troca de tela e registra a navegação no histórico.
  const go = (next, nextSelected = selected, nextAdminChurch = adminChurch) => {
    window.history.pushState(
      { screen: next, selected: nextSelected, adminChurch: nextAdminChurch },
      "",
      window.location.href
    );

    setScreen(next);
    setSelected(nextSelected);
    setAdminChurch(nextAdminChurch);
  };

  const handleOpenChurch = (church) => {
    go("church", null, church);
  };

  const handleRegister = async ({ full_name, email, phone, password, tlc_id }) => {
    const response = await fetch("http://127.0.0.1:8000/api/cadastro/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name, email, phone, password, tlc_id }),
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
    console.log("Resposta do login:", data);

    if (!response.ok) {
      throw new Error(data.error || "Não foi possível realizar o login.");
    }

    if (!["admin", "member", "superadmin"].includes(data.role)) {
      throw new Error("Não foi possível identificar o tipo da conta.");
    }

    if (data.token) {
      localStorage.setItem("tlc_token", data.token);
    }

    setMemberData(data.member || null);
    setCurrentUserId(data.user_id || null);
    setRole(data.role === "admin" ? "church" : "member");
    setAdminChurch(data.role === "admin" ? data.admin : null);
    setIsSuperAdmin(data.role === "superadmin");

    const nextScreen =
      data.role === "superadmin"
        ? "superadmin"
        : data.role === "admin"
          ? "church"
          : "home";

    go(nextScreen, null, data.role === "admin" ? data.admin : null);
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

      setCurrentUserId(null);
      setMemberData(null);
      setRole("member");
      setIsSuperAdmin(false);
      setSelected(null);
      setAdminChurch(null);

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

  if (screen === "credits") {
    return <CreditsPage onBack={() => go("login")} />;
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


  if (screen === "superadmin") {
    return (
      <SuperAdminDashboard
        onLogout={handleLogout}
        onOpenChurch={handleOpenChurch}
      />
    );
  }


  if (screen === "church") {
    return (
      <ChurchDashboard
        onLogout={handleLogout}
        onOpenCourse={(course) => go("content", course)}
        onOpenMembers={() => go("home", null, adminChurch)}
        churchContext={adminChurch}
        isSuperAdmin={isSuperAdmin}
        onBackToSuperAdmin={() => go("superadmin", null, null)}
      />
    );
  }

  return (
    <Shell
      screen={screen}
      go={go}
      onLogout={handleLogout}
      memberData={memberData}
      role={role}
      isSuperAdmin={isSuperAdmin}
      adminChurch={adminChurch}
      onBackToAdmin={() => go("church", null, adminChurch)}
    >
      {screen === "home" && (
        <HomePage go={go} churchContext={adminChurch} />
      )}

      {screen === "courses" && (
        <CoursesPage
          onOpen={(c) => go("content", c)}
          churchContext={adminChurch}
        />
      )}

      {screen === "materials" && (
        <CoursesPage
          onOpen={(c) => go("content", c)}
          materialsOnly
          churchContext={adminChurch}
        />
      )}

      {screen === "content" && selected && (
        <ContentPage
          course={selected}
          go={go}
          churchContext={adminChurch}
          currentUserId={currentUserId}
        />
      )}

      {screen === "forum" && (
        <ForumPage
          churchContext={adminChurch}
          currentUserId={currentUserId}
        />
      )}

      {screen === "profile" && role !== "church" && !isSuperAdmin && (
        <ProfilePage
          memberData={memberData}
          setMemberData={setMemberData}
        />
      )}
    </Shell>
  );
}



function Login({ role, setRole, onLogin, go, successMessage }) {
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);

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
              ? "E-mail institucional"
              : "E-mail"}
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

          <div className="login-extra-actions">
            {role === "member" && (
              <button
                className="link-button"
                type="button"
                onClick={() => setShowForgotPassword(true)}
              >
                Esqueceu sua senha?
              </button>
            )}

            <button
              className="link-button"
              type="button"
              onClick={() => go("credits")}
            >
              Créditos
            </button>
          </div>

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
          {showForgotPassword && (
            <div className="modal-backdrop">
              <div className="modal">
                <div className="modal-head">
                  <h2>Esqueceu sua senha?</h2>

                  <button
                    className="secondary"
                    type="button"
                    onClick={() => setShowForgotPassword(false)}
                  >
                    Fechar
                  </button>
                </div>

                <p>
                  Não se preocupe! Para recuperar seu acesso, entre em
                  contato com o administrador da sua Igreja.
                </p>

                <p>
                  O responsável poderá definir uma nova senha para sua
                  conta pela área de participantes da plataforma.
                </p>

                <div className="modal-actions">
                  <button
                    className="primary"
                    type="button"
                    onClick={() => setShowForgotPassword(false)}
                  >
                    Entendi
                  </button>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

function CreditsPage({ onBack }) {
  return (
    <div className="credits-page">
      <div className="credits-card">
        <button
          className="credits-back"
          type="button"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          Voltar ao login
        </button>

        <div className="credits-header">

          <h1>Movimento do TLC</h1>
          <h2>Treinamento de Liderança Cristã</h2>
        </div>

        <div className="credits-section credits-group">
          <h3>Desenvolvimento</h3>
          <ul>
            <li>Giovanni Gabriel Angelico</li>
            <li>Giovanna Takamori</li>
            <li>João Fernando de Oliveira Cunha Ceschim</li>
          </ul>
        </div>

        <div className="credits-section">
          <h3>Professor</h3>
          <ul>
            <li>Prof . Dr. Elvio Gilberto da Silva</li>
          </ul>
        </div>

        <div className="credits-section credits-group">
          <h3>Orientadores</h3>
          <ul>
            <li>Profa. Camila Pellizon Floret</li>
            <li>Luiz Guilherme Tiritan Martins</li>
            <li>Prof. Luis Filipe Grael Tinós</li>
            <li>Pedro Guermandi Bressan</li>
            <li>Yago da Silva Leme</li>
          </ul>
        </div>
        <div className="credits-footer">
          <img
            src={simboloTlc}
            alt="Símbolo do Movimento TLC"
            className="credits-logo"
          />
        </div>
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
  const [igrejas, setIgrejas] = useState([]);
  const [igrejaSearch, setIgrejaSearch] = useState("");
  const [selectedTlcId, setSelectedTlcId] = useState("");
  const [loadingIgrejas, setLoadingIgrejas] = useState(true);
  const [igrejasError, setIgrejasError] = useState("");

  useEffect(() => {
    const carregarIgrejas = async () => {
      try {
        const response = await fetch(
          "http://127.0.0.1:8000/api/igrejas/disponiveis/"
        );

        if (!response.ok) {
          throw new Error("Não foi possível carregar as Igrejas.");
        }

        const data = await response.json();
        setIgrejas(data);
      } catch (err) {
        setIgrejasError(err.message);
      } finally {
        setLoadingIgrejas(false);
      }
    };

    carregarIgrejas();
  }, []);

  const igrejasFiltradas = igrejas.filter((igreja) => {
    const pesquisa = igrejaSearch.toLowerCase();

    return (
      igreja.name.toLowerCase().includes(pesquisa) ||
      igreja.diocese.toLowerCase().includes(pesquisa)
    );
  });

  const [submitting, setSubmitting] = useState(false);


  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!fullName.trim()) {
      setError("Digite seu nome completo.");
      return;
    }

    if (!selectedTlcId) {
      setError("Selecione uma Igreja / TLC da lista.");
      return;
    }

    if (password.length < 8) {
      setError("A senha deve ter pelo menos 8 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setSubmitting(true);

    try {
      await onRegister({
        full_name: fullName.trim(),
        email: email.trim(),
        phone,
        password,
        tlc_id: Number(selectedTlcId),
      });
    } catch (err) {
      setError(err.message || "Não foi possível criar a conta.");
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

          <input
            id="register-phone"
            type="tel"
            value={phone}
            onChange={e => {
              let value = e.target.value.replace(/\D/g, "").slice(0, 11);

              if (value.length > 7) {
                value = value.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3");
              } else if (value.length > 2) {
                value = value.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
              } else if (value.length > 0) {
                value = `(${value}`;
              }

              setPhone(value);
            }}
            placeholder="(00) 00000-0000"
            autoComplete="tel"
            inputMode="numeric"
            required
          />

          <label htmlFor="register-igreja">Sua Igreja / TLC</label>

          <input
            id="register-igreja"
            type="text"
            value={igrejaSearch}
            onChange={(e) => {
              setIgrejaSearch(e.target.value);
              setSelectedTlcId("");
            }}
            placeholder="Pesquise pelo nome da Igreja ou Diocese"
            autoComplete="off"
            required
          />

          {loadingIgrejas && <p>Carregando Igrejas...</p>}

          {igrejasError && (
            <p className="register-error">{igrejasError}</p>
          )}

          {!loadingIgrejas && !igrejasError && (
            <div className="register-church-list">
              {igrejasFiltradas.map((igreja) => (
                <button
                  key={igreja.id}
                  type="button"
                  className={`register-church-option ${selectedTlcId === String(igreja.id) ? "selected" : ""
                    }`}
                  onClick={() => {
                    setSelectedTlcId(String(igreja.id));
                    setIgrejaSearch(igreja.name);
                  }}
                >
                  <strong>{igreja.name}</strong>
                  <span>{igreja.diocese}</span>
                </button>
              ))}

              {igrejasFiltradas.length === 0 && (
                <p>Nenhuma Igreja encontrada.</p>
              )}
            </div>
          )}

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

function Shell({ screen, go, onLogout, memberData, role, isSuperAdmin, adminChurch, onBackToAdmin, children }) {
  return (
    <div className="app">
      <header className="topbar">
        <button className="mobile-menu">
          <Menu size={20} />
        </button>

        <button className="logo-button" onClick={() => go("home")}>
          <span className="logo-plus">✚</span> TLC
        </button>

        <nav>
          <button className={screen === "home" ? "active" : ""} onClick={() => go("home")}>Início</button>
          <button className={screen === "courses" ? "active" : ""} onClick={() => go("courses")}>Cursos</button>
          <button className={screen === "materials" ? "active" : ""} onClick={() => go("materials")}>Materiais</button>
          <button className={screen === "forum" ? "active" : ""} onClick={() => go("forum")}>Fórum</button>

          {screen !== "church" && adminChurch && (
            <button onClick={onBackToAdmin}>Voltar à Área do ADM</button>
          )}
        </nav>

        <div className="top-actions">
          {role !== "church" && !isSuperAdmin && (
            <button className="avatar" onClick={() => go("profile")}>
              {memberData?.profile_image ? (
                <img
                  src={memberData.profile_image}
                  alt="Foto de perfil"
                />
              ) : (
                getInitials(memberData?.full_name)
              )}
            </button>
          )}

          <button className="logout-mini" onClick={onLogout}>
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main>{children}</main>
    </div>
  );
}



function HomePage({ go, churchContext }) {
  const [allMaterials, setAllMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadMaterials = async () => {
      try {
        setLoading(true);
        setError("");

        const churchQuery = churchContext?.id
          ? `?tlc_id=${churchContext.id}`
          : "";

        const data = await apiRequest(
          `/materiais/membro/${churchQuery}`
        );

        setAllMaterials(data.map(mapMaterial));
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    loadMaterials();
  }, [churchContext?.id]);

  const recentMaterials = [...allMaterials]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
    )
    .slice(0, 5);

  const mostViewedMaterials = [...allMaterials].sort(
    (a, b) =>
      b.views - a.views ||
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime()
  );

  const mostLikedMaterials = [...allMaterials].sort(
    (a, b) =>
      b.likes_count - a.likes_count ||
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime()
  );

  const renderMaterials = (materials, { showViews = false, showLikes = false } = {}) => (
    materials.length === 0 ? (
      <div className="empty-state">
        <BookOpen size={28} />
        <b>Nenhum conteúdo publicado ainda</b>
        <span>
          Quando sua Igreja publicar novos materiais ou cursos,
          eles aparecerão aqui.
        </span>
      </div>
    ) : (
      <div className="course-list" style={{ marginTop: 14 }}>
        {materials.map(material => (
          <CourseRow
            key={material.id}
            course={material}
            onOpen={() => go("content", material)}
            showViews={showViews}
            showLikes={showLikes}
          />
        ))}
      </div>
    )
  );

  return (
    <div className="container">
      <section className="hero">
        <div>
          <h1>Formação que<br /><strong>fortalece a missão.</strong></h1>
          <p>
            Acesse cursos e materiais oficiais do Movimento TLC
            <br />
            e caminhe com a gente nessa jornada.
          </p>
          <button
            className="white-button"
            onClick={() => go("courses")}
          >
            Explorar conteúdos <ArrowRight size={16} />
          </button>
        </div>
        <div className="hero-art">✦</div>
      </section>

      {loading ? (
        <p style={{ marginTop: 28 }}>Carregando conteúdos...</p>
      ) : error ? (
        <p className="login-error" style={{ marginTop: 28 }}>
          {error}
        </p>
      ) : (
        <>
          <section style={{ marginTop: 28 }}>
            <div className="section-title">
              <h2>Conteúdos recentes</h2>
              <button onClick={() => go("courses")}>
                Ver todos <ChevronRight size={15} />
              </button>
            </div>

            {renderMaterials(recentMaterials)}
          </section>

          <section style={{ marginTop: 32 }}>
            <div className="section-title">
              <h2>Mais visualizados</h2>
            </div>

            <div className="home-ranked-panel">
              <div className="home-ranked-list">
                {renderMaterials(mostViewedMaterials, { showViews: true })}
              </div>
            </div>
          </section>

          <section style={{ marginTop: 32 }}>
            <div className="section-title">
              <h2>Mais curtidos</h2>
            </div>

            <div className="home-ranked-list">
              {renderMaterials(mostLikedMaterials, { showLikes: true })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}



function SearchBox({ placeholder }) {
  return <div className="search-box"><Search size={18} /><input placeholder={placeholder} /></div>;
}

function FeatureCard({ course, onClick }) {
  return (
    <button className={`feature-card ${course.color || "blue"}`} onClick={onClick}>
      <BookOpen size={30} /><strong>{course.title}</strong><span>Acessar <ArrowRight size={14} /></span>
    </button>
  );
}


function CoursesPage({ onOpen, materialsOnly = false, churchContext }) {
  const [category, setCategory] = useState("Todos");
  const [categories, setCategories] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadContent = async () => {
      try {
        setLoading(true);
        setError("");
        setCategory("Todos");

        const kind = materialsOnly ? "material" : "curso";

        const churchQuery = churchContext?.id
          ? `&tlc_id=${churchContext.id}`
          : "";

        const [categoriesData, materialsData] = await Promise.all([
          apiRequest(`/categorias/membro/?kind=${kind}${churchQuery}`),
          apiRequest(`/materiais/membro/?kind=${kind}${churchQuery}`),
        ]);

        setCategories(categoriesData);
        setMaterials(materialsData.map(mapMaterial));
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, [materialsOnly, churchContext?.id]);

  const filtered = useMemo(() => {
    if (category === "Todos") {
      return materials;
    }

    return materials.filter(
      material => material.categoryId === category
    );
  }, [materials, category]);

  return (
    <div className="container page-layout">
      <aside className="sidebar">
        <h4>{materialsOnly ? "Materiais" : "Cursos"}</h4>

        <button
          className={category === "Todos" ? "active" : ""}
          onClick={() => setCategory("Todos")}
        >
          Todos
        </button>

        {categories.map(item => (
          <button
            key={item.id}
            className={category === item.id ? "active" : ""}
            onClick={() => setCategory(item.id)}
          >
            {item.name}
          </button>
        ))}
      </aside>

      <section className="content-area">
        <div className="page-heading">
          <div>
            <h1>{materialsOnly ? "Materiais" : "Cursos"}</h1>
            <p>
              Explore os conteúdos disponíveis e escolha o que mais
              faz sentido para você.
            </p>
          </div>
        </div>

        {loading ? (
          <p>Carregando conteúdos...</p>
        ) : error ? (
          <p className="login-error">{error}</p>
        ) : filtered.length === 0 ? (
          <p>
            {category === "Todos"
              ? "Nenhum conteúdo disponível nesta seção."
              : "Nenhum conteúdo encontrado nesta categoria."}
          </p>
        ) : (
          <div className="course-list">
            {filtered.map(material => (
              <CourseRow
                key={material.id}
                course={material}
                onOpen={() => onOpen(material)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}


function CourseRow({ course, onOpen, showViews = false, showLikes = false }) {
  const typeIcon =
    course.type === "PDF" ? (
      <FileText size={14} />
    ) : course.type === "Vídeo" ? (
      <Video size={14} />
    ) : (
      <Image size={14} />
    );

  return (
    <button className="course-row" onClick={onOpen}>
      <img src={course.image} alt="" />

      <div className="course-info">
        <h3>{course.title}</h3>

        <p>{course.desc}</p>

        <div className="meta">
          <span>
            {typeIcon} {course.type}
          </span>

          <span>{course.meta}</span>

          {showViews && (
            <span className="course-interaction-count">
              <Eye size={14} />
              {course.views || 0}
            </span>
          )}

          {showLikes && (
            <span className="course-interaction-count">
              <Heart size={14} />
              {course.likes_count || 0}
            </span>
          )}
        </div>
      </div>

      <ArrowRight size={18} />
    </button>
  );
}




function ContentPage({ course, go, churchContext, currentUserId }) {
  const [videoUrl, setVideoUrl] = useState("");
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [videoError, setVideoError] = useState("");

  const [showCommentModal, setShowCommentModal] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [editingComment, setEditingComment] = useState(null);
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [editDraft, setEditDraft] = useState("");
  const [savingCommentEdit, setSavingCommentEdit] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState({});

  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [newComment, setNewComment] = useState("");
  const [replyTexts, setReplyTexts] = useState({});
  const [sendingComment, setSendingComment] = useState(false);
  const [sendingReply, setSendingReply] = useState(null);

  const [materialLiked, setMaterialLiked] = useState(
    course.liked_by_user || false
  );
  const [materialLikes, setMaterialLikes] = useState(
    course.likes_count || 0
  );
  const [likingMaterial, setLikingMaterial] = useState(false);
  const [likeError, setLikeError] = useState("");

  const viewedCourseId = useRef(null);

  const churchQuery = churchContext?.id
    ? `?tlc_id=${churchContext.id}`
    : "";

  useEffect(() => {
    if (viewedCourseId.current === course.id) {
      return;
    }

    viewedCourseId.current = course.id;

    apiRequest(`/materiais/${course.id}/visualizar/${churchQuery}`, {
      method: "POST",
    }).catch((error) => {
      console.error("Erro ao registrar visualização:", error);
    });
  }, [course.id, churchQuery]);

  useEffect(() => {
    setMaterialLiked(course.liked_by_user || false);
    setMaterialLikes(course.likes_count || 0);
  }, [course.id, course.liked_by_user, course.likes_count]);

  useEffect(() => {
    let active = true;

    const loadComments = async () => {
      try {
        setLoadingComments(true);
        setCommentError("");

        const data = await apiRequest(
          `/materiais/${course.id}/comentarios/${churchQuery}`
        );

        if (active) {
          setComments(data);
        }
      } catch (error) {
        if (active) {
          setCommentError(error.message);
        }
      } finally {
        if (active) {
          setLoadingComments(false);
        }
      }
    };

    setComments([]);
    loadComments();

    return () => {
      active = false;
    };
  }, [course.id, churchQuery]);

  useEffect(() => {
    if (course.type !== "Vídeo") {
      setVideoUrl("");
      setVideoError("");
      return;
    }

    let active = true;

    const authorizeVideo = async () => {
      try {
        setLoadingVideo(true);
        setVideoError("");
        setVideoUrl("");

        const data = await apiRequest(
          `/materiais/${course.id}/video/autorizar/`
        );

        if (active) {
          const url = `${course.fileUrl}?token=${encodeURIComponent(data.video_token)}`;
          setVideoUrl(url);
        }
      } catch (error) {
        if (active) {
          setVideoError(error.message);
        }
      } finally {
        if (active) {
          setLoadingVideo(false);
        }
      }
    };

    authorizeVideo();

    return () => {
      active = false;
    };
  }, [course.id, course.type, course.fileUrl]);

  const handleToggleMaterialLike = async () => {
    if (likingMaterial) return;

    try {
      setLikingMaterial(true);
      setLikeError("");

      const result = await apiRequest(
        `/materiais/${course.id}/curtir/${churchQuery}`,
        { method: "POST" }
      );

      setMaterialLiked(result.liked);
      setMaterialLikes(result.likes_count);
    } catch (error) {
      setLikeError(error.message);
    } finally {
      setLikingMaterial(false);
    }
  };


  const handleSendComment = async () => {
    if (!newComment.trim() || sendingComment) return;

    try {
      setSendingComment(true);
      setCommentError("");

      const comment = await apiRequest(
        `/materiais/${course.id}/comentarios/${churchQuery}`,
        {
          method: "POST",
          body: JSON.stringify({
            content: newComment,
          }),
        }
      );

      setComments((current) => [...current, comment]);
      setNewComment("");
      setShowCommentModal(false);
    } catch (error) {
      setCommentError(error.message);
    } finally {
      setSendingComment(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyDraft.trim() || !replyingTo || sendingReply !== null) return;

    const parentId = replyingTo.id;

    try {
      setSendingReply(parentId);
      setCommentError("");

      const reply = await apiRequest(
        `/materiais/${course.id}/comentarios/${churchQuery}`,
        {
          method: "POST",
          body: JSON.stringify({
            content: replyDraft,
            parent_id: parentId,
          }),
        }
      );

      const addReply = (items) =>
        items.map((comment) => {
          if (comment.id === parentId) {
            return {
              ...comment,
              replies: [...(comment.replies || []), reply],
            };
          }

          return {
            ...comment,
            replies: addReply(comment.replies || []),
          };
        });

      setComments((current) => addReply(current));

      setExpandedReplies((current) => ({
        ...current,
        [parentId]: true,
      }));

      setReplyDraft("");
      setReplyingTo(null);
    } catch (error) {
      setCommentError(error.message);
    } finally {
      setSendingReply(null);
    }
  };

  const handleToggleCommentLike = async (commentId) => {
    try {
      const result = await apiRequest(
        `/materiais/comentarios/${commentId}/curtir/${churchQuery}`,
        { method: "POST" }
      );

      const updateLike = (items) =>
        items.map((comment) => {
          if (comment.id === commentId) {
            return {
              ...comment,
              liked_by_user: result.liked,
              likes_count: result.likes_count,
            };
          }

          return {
            ...comment,
            replies: updateLike(comment.replies || []),
          };
        });

      setComments((current) => updateLike(current));
    } catch (error) {
      setCommentError(error.message);
    }
  };

  const handleSaveCommentEdit = async () => {
    if (!editingComment || !editDraft.trim()) {
      setCommentError("O comentário não pode ficar vazio.");
      return;
    }

    setSavingCommentEdit(true);

    try {
      const result = await apiRequest(
        `/materiais/comentarios/${editingComment.id}/${churchQuery}`,
        {
          method: "PATCH",
          body: JSON.stringify({ content: editDraft.trim() }),
        }
      );

      const updateComment = (items) =>
        items.map((comment) => {
          if (comment.id === editingComment.id) {
            return {
              ...comment,
              content: result.content,
            };
          }

          return {
            ...comment,
            replies: updateComment(comment.replies || []),
          };
        });

      setComments((current) => updateComment(current));
      setEditingComment(null);
      setEditDraft("");
      setCommentError("");
    } catch (error) {
      setCommentError(error.message);
    } finally {
      setSavingCommentEdit(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await apiRequest(
        `/materiais/comentarios/${commentId}/${churchQuery}`,
        { method: "DELETE" }
      );

      const updateComment = (items) =>
        items.map((comment) => {
          if (comment.id === commentId) {
            return {
              ...comment,
              content: "Comentário excluído",
              is_deleted: true,
              likes_count: 0,
              liked_by_user: false,
            };
          }

          return {
            ...comment,
            replies: updateComment(comment.replies || []),
          };
        });

      setComments((current) => updateComment(current));
    } catch (error) {
      setCommentError(error.message);
    }
  };

  const renderComment = (comment) => {
    const replies = comment.replies || [];
    const hasReplies = replies.length > 0;
    const isExpanded = expandedReplies[comment.id] || false;
    const isOwnComment = Number(comment.author.id) === Number(currentUserId);
    const isEditing = editingComment?.id === comment.id;

    return (
      <div className="forum-comment" key={comment.id}>
        <div className="forum-detail-author">
          <span className="topic-avatar">
            {comment.author.profile_image ? (
              <img
                src={comment.author.profile_image}
                alt={`Foto de ${comment.author.name}`}
              />
            ) : (
              getInitials(comment.author.name)
            )}
          </span>

          <div>
            <b>{comment.author.name}</b>
            <small>
              {new Date(comment.created_at).toLocaleDateString("pt-BR")}
            </small>
          </div>
        </div>

        {isEditing ? (
          <div className="material-comment-edit">
            <textarea
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              rows={3}
              maxLength={2000}
            />

            <div className="material-comment-edit-actions">
              <button
                type="button"
                onClick={handleSaveCommentEdit}
                disabled={savingCommentEdit || !editDraft.trim()}
              >
                {savingCommentEdit ? "Salvando..." : "Salvar"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingComment(null);
                  setEditDraft("");
                }}
                disabled={savingCommentEdit}
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <p>{comment.content}</p>
        )}

        {!comment.is_deleted && !isEditing && (
          <div className="forum-post-actions material-comment-actions">
            <button
              type="button"
              className={`forum-action-button ${comment.liked_by_user ? "liked" : ""}`}
              onClick={() => handleToggleCommentLike(comment.id)}
              title={comment.liked_by_user ? "Descurtir" : "Curtir"}
            >
              <Heart
                size={17}
                fill={comment.liked_by_user ? "currentColor" : "none"}
              />
              <span>{comment.likes_count || 0}</span>
            </button>

            <button
              type="button"
              className="forum-action-button"
              onClick={() => {
                setReplyingTo(comment);
                setReplyDraft("");
              }}
              title="Responder comentário"
            >
              <MessageCircle size={17} />
              <span>Responder</span>
            </button>

            {isOwnComment && (
              <>
                <button
                  type="button"
                  className="forum-action-button"
                  onClick={() => {
                    setEditingComment(comment);
                    setEditDraft(comment.content);
                  }}
                >
                  Editar
                </button>

                <button
                  type="button"
                  className="forum-action-button"
                  onClick={() => setCommentToDelete(comment.id)}
                >
                  Excluir
                </button>
              </>
            )}
          </div>
        )}

        {hasReplies && (
          <button
            type="button"
            className="material-replies-toggle"
            onClick={() =>
              setExpandedReplies((current) => ({
                ...current,
                [comment.id]: !current[comment.id],
              }))
            }
          >
            {isExpanded
              ? "Ocultar respostas"
              : `Ver respostas (${replies.length})`}
          </button>
        )}

        {hasReplies && isExpanded && (
          <div className="forum-comment-list material-replies">
            {replies.map((reply) => renderComment(reply))}
          </div>
        )}
      </div>
    );
  };


  const countComments = (items) =>
    items.reduce(
      (total, comment) =>
        total + 1 + countComments(comment.replies || []),
      0
    );

  return (
    <div className="container content-page">
      <button
        className="back-button"
        onClick={() => go("courses")}
      >
        <ArrowLeft size={16} /> Voltar
      </button>

      <section className="content-card">
        <h1 className="content-page-title">
          {course.title}
        </h1>

        {(course.desc || course.meta) && (
          <div className="content-additional-info">
            {course.desc && (
              <div className="content-info-section">
                <h3>Descrição</h3>
                <p>{course.desc}</p>
              </div>
            )}

            {course.meta && (
              <div className="content-info-section">
                <h3>Informações adicionais</h3>
                <p>{course.meta}</p>
              </div>
            )}
          </div>
        )}

        <div className="content-viewer">
          {course.type === "PDF" && (
            <iframe
              className="content-pdf"
              src={course.fileUrl}
              title={course.title}
            />
          )}

          {course.type === "Vídeo" && (
            <>
              {loadingVideo && <p>Preparando vídeo...</p>}

              {videoError && (
                <p className="login-error">{videoError}</p>
              )}

              {videoUrl && (
                <video
                  className="content-video"
                  src={videoUrl}
                  controls
                  preload="metadata"
                >
                  Seu navegador não suporta a reprodução de vídeos.
                </video>
              )}
            </>
          )}

          {course.type === "Imagem" && (
            <img
              className="content-image"
              src={course.fileUrl}
              alt={course.title}
            />
          )}
        </div>
      </section>


      <section className="forum-detail-card forum-comments">
        <div className="forum-post-actions material-comment-actions">
          <button
            type="button"
            className={`forum-action-button ${materialLiked ? "liked" : ""}`}
            onClick={handleToggleMaterialLike}
            disabled={likingMaterial}
            title={materialLiked ? "Descurtir material" : "Curtir material"}
          >
            <Heart
              size={21}
              fill={materialLiked ? "currentColor" : "none"}
            />
            <span>{materialLikes}</span>
          </button>

          <button
            type="button"
            className="forum-action-button"
            onClick={() => setShowCommentModal(true)}
            title="Comentar material"
          >
            <MessageCircle size={21} />
            <span>{countComments(comments)}</span>
          </button>
        </div>

        {likeError && (
          <p className="login-error">{likeError}</p>
        )}

        <h3>Comentários ({countComments(comments)})</h3>

        {commentError && (
          <p className="login-error">{commentError}</p>
        )}

        {loadingComments ? (
          <p>Carregando comentários...</p>
        ) : comments.length === 0 ? (
          <p className="forum-empty-comments">
            Ainda não há comentários. Seja o primeiro a participar!
          </p>
        ) : (
          <div className="forum-comment-list">
            {comments.map((comment) => renderComment(comment))}
          </div>
        )}

        {showCommentModal && (
          <div
            className="modal-backdrop"
            onClick={() => setShowCommentModal(false)}
          >
            <div
              className="modal forum-comment-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="modal-head">
                <h2>Comentar material</h2>

                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setShowCommentModal(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <textarea
                className="plain-input"
                placeholder="Escreva seu comentário..."
                rows="4"
                value={newComment}
                onChange={(event) => setNewComment(event.target.value)}
              />

              <div className="forum-comment-form-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setShowCommentModal(false)}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="primary"
                  onClick={handleSendComment}
                  disabled={sendingComment || !newComment.trim()}
                >
                  {sendingComment ? "Enviando..." : "Comentar"}
                </button>
              </div>
            </div>
          </div>
        )}
        {commentToDelete !== null && (
          <div
            className="modal-backdrop"
            onClick={() => setCommentToDelete(null)}
          >
            <div
              className="modal forum-comment-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="modal-head">
                <h2>Excluir comentário</h2>

                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setCommentToDelete(null)}
                >
                  <X size={20} />
                </button>
              </div>

              <p>
                Tem certeza de que deseja excluir este comentário?
                Essa ação não poderá ser desfeita.
              </p>

              <div className="forum-comment-form-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setCommentToDelete(null)}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="primary"
                  onClick={async () => {
                    const commentId = commentToDelete;
                    setCommentToDelete(null);
                    await handleDeleteComment(commentId);
                  }}
                >
                  Excluir
                </button>
              </div>
            </div>
          </div>
        )}

        {replyingTo && (
          <div
            className="modal-backdrop"
            onClick={() => setReplyingTo(null)}
          >
            <div
              className="modal forum-comment-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="modal-head">
                <h2>Responder comentário</h2>

                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setReplyingTo(null)}
                >
                  <X size={20} />
                </button>
              </div>

              <p>
                Respondendo a <strong>{replyingTo.author.name}</strong>
              </p>

              <textarea
                className="plain-input"
                placeholder="Escreva sua resposta..."
                rows="4"
                value={replyDraft}
                onChange={(event) => setReplyDraft(event.target.value)}
              />

              <div className="forum-comment-form-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setReplyingTo(null)}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="primary"
                  onClick={handleSendReply}
                  disabled={sendingReply !== null || !replyDraft.trim()}
                >
                  {sendingReply !== null ? "Enviando..." : "Responder"}
                </button>
              </div>
            </div>
          </div>

        )}
      </section>

    </div>
  );
}



function ForumPage({ churchContext, currentUserId }) {
  const [showNew, setShowNew] = useState(false);
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [newComment, setNewComment] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState("duvidas");
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [likingPost, setLikingPost] = useState(false);
  const [likeError, setLikeError] = useState("");
  const [activeCategory, setActiveCategory] = useState("todos");

  const [editingPost, setEditingPost] = useState(false);
  const [editPostTitle, setEditPostTitle] = useState("");
  const [editPostContent, setEditPostContent] = useState("");
  const [editPostCategory, setEditPostCategory] = useState("duvidas");
  const [savingPostEdit, setSavingPostEdit] = useState(false);
  const [postEditError, setPostEditError] = useState("");
  const [deletingPost, setDeletingPost] = useState(false);
  const [postDeleteError, setPostDeleteError] = useState("");
  const [showDeletePostConfirm, setShowDeletePostConfirm] = useState(false);

  const [replyingTo, setReplyingTo] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const [expandedReplies, setExpandedReplies] = useState({});

  const [likingComment, setLikingComment] = useState(null);
  const [commentLikeError, setCommentLikeError] = useState("");

  const [editingComment, setEditingComment] = useState(null);
  const [editCommentContent, setEditCommentContent] = useState("");
  const [savingCommentEdit, setSavingCommentEdit] = useState(false);
  const [commentEditError, setCommentEditError] = useState("");

  const [deletingComment, setDeletingComment] = useState(null);
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [commentDeleteError, setCommentDeleteError] = useState("");

  const filteredPosts = activeCategory === "todos"
    ? posts
    : posts.filter((post) => post.category === activeCategory);

  useEffect(() => {
    let active = true;

    const loadPosts = async () => {
      try {
        setLoading(true);
        setError("");

        const endpoint = churchContext?.id
          ? `/forum/publicacoes/?tlc_id=${churchContext.id}`
          : "/forum/publicacoes/";

        const data = await apiRequest(endpoint);

        if (active) {
          setPosts(data);
        }
      } catch (error) {
        if (active) {
          setError(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadPosts();

    return () => {
      active = false;
    };
  }, [churchContext?.id]);

  useEffect(() => {
    if (!selectedPost) {
      setComments([]);
      return;
    }

    let active = true;

    const loadComments = async () => {
      try {
        setLoadingComments(true);
        setCommentError("");

        const endpoint = churchContext?.id
          ? `/forum/publicacoes/${selectedPost.id}/comentarios/?tlc_id=${churchContext.id}`
          : `/forum/publicacoes/${selectedPost.id}/comentarios/`;

        const data = await apiRequest(endpoint);

        if (active) {
          setComments(data);
        }
      } catch (error) {
        if (active) {
          setCommentError(error.message);
        }
      } finally {
        if (active) {
          setLoadingComments(false);
        }
      }
    };

    loadComments();

    return () => {
      active = false;
    };
  }, [selectedPost?.id, churchContext?.id]);


  const handlePublish = async () => {
    if (!newTitle.trim() || !newContent.trim()) {
      setPublishError("Preencha o título e o conteúdo da publicação.");
      return;
    }

    try {
      setPublishing(true);
      setPublishError("");

      const endpoint = churchContext?.id
        ? `/forum/publicacoes/?tlc_id=${churchContext.id}`
        : "/forum/publicacoes/";

      const newPost = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify({
          title: newTitle,
          content: newContent,
          category: newCategory,
        }),
      });

      setPosts((currentPosts) => [newPost, ...currentPosts]);

      setNewTitle("");
      setNewContent("");
      setNewCategory("duvidas");
      setShowNew(false);
    } catch (error) {
      setPublishError(error.message);
    } finally {
      setPublishing(false);
    }
  };

  const handleSendComment = async () => {
    if (!newComment.trim()) {
      return;
    }

    try {
      setSendingComment(true);
      setCommentError("");

      const endpoint = churchContext?.id
        ? `/forum/publicacoes/${selectedPost.id}/comentarios/?tlc_id=${churchContext.id}`
        : `/forum/publicacoes/${selectedPost.id}/comentarios/`;

      const comment = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify({
          content: newComment,
        }),
      });

      setComments((currentComments) => [...currentComments, comment]);
      setNewComment("");
      setShowCommentForm(false);

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post.id === selectedPost.id
            ? {
              ...post,
              comments_count: post.comments_count + 1,
            }
            : post
        )
      );

      setSelectedPost((currentPost) => ({
        ...currentPost,
        comments_count: (currentPost.comments_count || 0) + 1,
      }));
    } catch (error) {
      setCommentError(error.message);
    } finally {
      setSendingComment(false);
    }
  };


  const handleSendReply = async () => {
    if (!replyContent.trim() || !replyingTo || sendingReply) return;

    const parentId = replyingTo.id;

    try {
      setSendingReply(true);
      setCommentError("");

      const endpoint = churchContext?.id
        ? `/forum/publicacoes/${selectedPost.id}/comentarios/?tlc_id=${churchContext.id}`
        : `/forum/publicacoes/${selectedPost.id}/comentarios/`;

      const reply = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify({
          content: replyContent.trim(),
          parent_id: parentId,
        }),
      });

      const addReply = (items) =>
        items.map((comment) => {
          if (comment.id === parentId) {
            return {
              ...comment,
              replies: [...(comment.replies || []), reply],
            };
          }

          return {
            ...comment,
            replies: addReply(comment.replies || []),
          };
        });

      setComments((current) => addReply(current));

      setExpandedReplies((current) => ({
        ...current,
        [parentId]: true,
      }));

      setReplyContent("");
      setReplyingTo(null);
    } catch (error) {
      setCommentError(error.message);
    } finally {
      setSendingReply(false);
    }
  };

  const handleToggleCommentLike = async (commentId) => {
    if (likingComment !== null) return;

    try {
      setLikingComment(commentId);
      setCommentLikeError("");

      const endpoint = churchContext?.id
        ? `/forum/comentarios/${commentId}/curtir/?tlc_id=${churchContext.id}`
        : `/forum/comentarios/${commentId}/curtir/`;

      const result = await apiRequest(endpoint, {
        method: "POST",
      });

      const updateLike = (items) =>
        items.map((comment) => {
          if (comment.id === commentId) {
            return {
              ...comment,
              liked_by_user: result.liked,
              likes_count: result.likes_count,
            };
          }

          return {
            ...comment,
            replies: updateLike(comment.replies || []),
          };
        });

      setComments((current) => updateLike(current));
    } catch (error) {
      setCommentLikeError(error.message);
    } finally {
      setLikingComment(null);
    }
  };

  const handleSaveCommentEdit = async () => {
    if (!editingComment || !editCommentContent.trim()) {
      setCommentEditError("O comentário não pode ficar vazio.");
      return;
    }

    try {
      setSavingCommentEdit(true);
      setCommentEditError("");

      const endpoint = churchContext?.id
        ? `/forum/comentarios/${editingComment.id}/?tlc_id=${churchContext.id}`
        : `/forum/comentarios/${editingComment.id}/`;

      const result = await apiRequest(endpoint, {
        method: "PATCH",
        body: JSON.stringify({
          content: editCommentContent.trim(),
        }),
      });

      const updateComment = (items) =>
        items.map((comment) => {
          if (comment.id === editingComment.id) {
            return {
              ...comment,
              content: result.content,
              updated_at: result.updated_at || comment.updated_at,
            };
          }

          return {
            ...comment,
            replies: updateComment(comment.replies || []),
          };
        });

      setComments((current) => updateComment(current));
      setEditingComment(null);
      setEditCommentContent("");
      setCommentEditError("");
    } catch (error) {
      setCommentEditError(error.message);
    } finally {
      setSavingCommentEdit(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      setDeletingComment(commentId);
      setCommentDeleteError("");

      const endpoint = churchContext?.id
        ? `/forum/comentarios/${commentId}/?tlc_id=${churchContext.id}`
        : `/forum/comentarios/${commentId}/`;

      await apiRequest(endpoint, {
        method: "DELETE",
      });

      const updateComment = (items) =>
        items.map((comment) => {
          if (comment.id === commentId) {
            return {
              ...comment,
              content: "Comentário excluído",
              is_deleted: true,
              likes_count: 0,
              liked_by_user: false,
            };
          }

          return {
            ...comment,
            replies: updateComment(comment.replies || []),
          };
        });

      setComments((current) => updateComment(current));
      setCommentToDelete(null);
    } catch (error) {
      setCommentDeleteError(error.message);
    } finally {
      setDeletingComment(null);
    }
  };


  const renderComment = (comment) => {
    const replies = comment.replies || [];
    const hasReplies = replies.length > 0;
    const isExpanded = expandedReplies[comment.id] || false;
    const isOwnComment =
      Number(comment.author.id) === Number(currentUserId);
    const isEditing = editingComment?.id === comment.id;

    return (
      <div className="forum-comment" key={comment.id}>
        <div className="forum-detail-author">
          <span className="topic-avatar">
            {comment.author.profile_image ? (
              <img
                src={comment.author.profile_image}
                alt={`Foto de ${comment.author.name}`}
              />
            ) : (
              getInitials(comment.author.name)
            )}
          </span>

          <div>
            <b>{comment.author.name}</b>
            <small>
              {new Date(comment.created_at).toLocaleDateString("pt-BR")}
            </small>
          </div>
        </div>

        {isEditing ? (
          <div className="material-comment-edit">
            <textarea
              value={editCommentContent}
              onChange={(e) => setEditCommentContent(e.target.value)}
              rows={3}
              maxLength={2000}
            />

            {commentEditError && (
              <p className="login-error">{commentEditError}</p>
            )}

            <div className="material-comment-edit-actions">
              <button
                type="button"
                onClick={handleSaveCommentEdit}
                disabled={savingCommentEdit || !editCommentContent.trim()}
              >
                {savingCommentEdit ? "Salvando..." : "Salvar"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingComment(null);
                  setEditCommentContent("");
                  setCommentEditError("");
                }}
                disabled={savingCommentEdit}
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <p>{comment.content}</p>
        )}

        {!comment.is_deleted && !isEditing && (
          <div className="forum-post-actions material-comment-actions">
            <button
              type="button"
              className={`forum-action-button ${comment.liked_by_user ? "liked" : ""}`}
              onClick={() => handleToggleCommentLike(comment.id)}
              disabled={likingComment !== null}
              title={comment.liked_by_user ? "Descurtir" : "Curtir"}
            >
              <Heart
                size={17}
                fill={comment.liked_by_user ? "currentColor" : "none"}
              />
              <span>{comment.likes_count || 0}</span>
            </button>

            <button
              type="button"
              className="forum-action-button"
              onClick={() => {
                setReplyingTo(comment);
                setReplyContent("");
                setCommentError("");
              }}
              title="Responder comentário"
            >
              <MessageCircle size={17} />
              <span>Responder</span>
            </button>

            {isOwnComment && (
              <>
                <button
                  type="button"
                  className="forum-action-button"
                  onClick={() => {
                    setEditingComment(comment);
                    setEditCommentContent(comment.content);
                    setCommentEditError("");
                  }}
                >
                  Editar
                </button>

                <button
                  type="button"
                  className="forum-action-button"
                  onClick={() => {
                    setCommentToDelete(comment.id);
                    setCommentDeleteError("");
                  }}
                >
                  Excluir
                </button>
              </>
            )}
          </div>
        )}

        {commentLikeError && (
          <p className="login-error">{commentLikeError}</p>
        )}

        {replyingTo?.id === comment.id && (
          <div className="material-comment-edit">
            <textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder={`Respondendo a ${comment.author.name}...`}
            />

            {commentError && (
              <p className="login-error">{commentError}</p>
            )}

            <div className="material-comment-edit-actions">
              <button
                type="button"
                onClick={handleSendReply}
                disabled={sendingReply || !replyContent.trim()}
              >
                {sendingReply ? "Enviando..." : "Responder"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setReplyingTo(null);
                  setReplyContent("");
                  setCommentError("");
                }}
                disabled={sendingReply}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {hasReplies && (
          <button
            type="button"
            className="material-replies-toggle"
            onClick={() =>
              setExpandedReplies((current) => ({
                ...current,
                [comment.id]: !current[comment.id],
              }))
            }
          >
            {isExpanded
              ? "Ocultar respostas"
              : `Ver respostas (${replies.length})`}
          </button>
        )}

        {hasReplies && isExpanded && (
          <div className="forum-comment-list material-replies">
            {replies.map((reply) => renderComment(reply))}
          </div>
        )}
      </div>
    );
  };


  const handleTogglePostLike = async () => {
    if (!selectedPost || likingPost) return;

    try {
      setLikingPost(true);
      setLikeError("");

      const endpoint = churchContext?.id
        ? `/forum/publicacoes/${selectedPost.id}/curtir/?tlc_id=${churchContext.id}`
        : `/forum/publicacoes/${selectedPost.id}/curtir/`;

      const result = await apiRequest(endpoint, {
        method: "POST",
      });

      setSelectedPost((currentPost) => ({
        ...currentPost,
        liked_by_user: result.liked,
        likes_count: result.likes_count,
      }));

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post.id === selectedPost.id
            ? {
              ...post,
              liked_by_user: result.liked,
              likes_count: result.likes_count,
            }
            : post
        )
      );

    } catch (error) {
      setLikeError(error.message);
    } finally {
      setLikingPost(false);
    }
  };


  const handleStartPostEdit = () => {
    if (!selectedPost || Number(selectedPost.author.id) !== Number(currentUserId)) {
      return;
    }

    setEditPostTitle(selectedPost.title);
    setEditPostContent(selectedPost.content);
    setEditPostCategory(selectedPost.category);
    setPostEditError("");
    setEditingPost(true);
  };

  const handleSavePostEdit = async () => {
    if (!editPostTitle.trim() || !editPostContent.trim()) {
      setPostEditError("Preencha o título e o conteúdo.");
      return;
    }

    try {
      setSavingPostEdit(true);
      setPostEditError("");

      const endpoint = churchContext?.id
        ? `/forum/publicacoes/${selectedPost.id}/?tlc_id=${churchContext.id}`
        : `/forum/publicacoes/${selectedPost.id}/`;

      const result = await apiRequest(endpoint, {
        method: "PATCH",
        body: JSON.stringify({
          title: editPostTitle,
          content: editPostContent,
          category: editPostCategory,
        }),
      });

      const updatedPost = result.post;

      setSelectedPost(updatedPost);
      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post.id === updatedPost.id ? updatedPost : post
        )
      );

      setEditingPost(false);
    } catch (error) {
      setPostEditError(error.message);
    } finally {
      setSavingPostEdit(false);
    }
  };

  const handleDeletePost = async () => {
    if (!selectedPost || Number(selectedPost.author.id) !== Number(currentUserId)) {
      return;
    }

    try {
      setDeletingPost(true);
      setPostDeleteError("");

      const endpoint = churchContext?.id
        ? `/forum/publicacoes/${selectedPost.id}/?tlc_id=${churchContext.id}`
        : `/forum/publicacoes/${selectedPost.id}/`;

      await apiRequest(endpoint, {
        method: "DELETE",
      });

      setPosts((currentPosts) =>
        currentPosts.filter((post) => post.id !== selectedPost.id)
      );

      setSelectedPost(null);
      setComments([]);
      setShowDeletePostConfirm(false);
    } catch (error) {
      setPostDeleteError(error.message);
    } finally {
      setDeletingPost(false);
    }
  };


  return (
    <div className="container">
      {selectedPost && (
        <div className="forum-detail">
          <button
            type="button"
            className="secondary"
            onClick={() => setSelectedPost(null)}
          >
            ← Voltar ao fórum
          </button>



          <div className="forum-detail-card">
            <div className="forum-detail-header">
              <div className="forum-detail-author">
                <span className="topic-avatar">
                  {selectedPost.author.profile_image ? (
                    <img
                      src={selectedPost.author.profile_image}
                      alt={`Foto de ${selectedPost.author.name}`}
                    />
                  ) : (
                    getInitials(selectedPost.author.name)
                  )}
                </span>

                <div>
                  <b>{selectedPost.author.name}</b>
                  <small>
                    {new Date(selectedPost.created_at).toLocaleDateString("pt-BR")}
                  </small>
                </div>
              </div>

              {Number(selectedPost.author.id) === Number(currentUserId) && (
                <div className="forum-owner-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={handleStartPostEdit}
                  >
                    <Pencil size={16} /> Editar
                  </button>

                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setPostDeleteError("");
                      setShowDeletePostConfirm(true);
                    }}
                  >
                    <Trash2 size={16} /> Excluir
                  </button>
                </div>
              )}
            </div>

            {editingPost ? (
              <div className="forum-edit-form">
                <label>
                  Título
                  <input
                    className="plain-input"
                    value={editPostTitle}
                    onChange={(e) => setEditPostTitle(e.target.value)}
                    maxLength={200}
                  />
                </label>

                <label>
                  Conteúdo
                  <textarea
                    className="plain-input"
                    rows="5"
                    value={editPostContent}
                    onChange={(e) => setEditPostContent(e.target.value)}
                  />
                </label>

                <label>
                  Categoria
                  <select
                    className="plain-input"
                    value={editPostCategory}
                    onChange={(e) => setEditPostCategory(e.target.value)}
                  >
                    <option value="duvidas">Dúvidas</option>
                    <option value="compartilhamentos">Compartilhamentos</option>
                    <option value="discussoes">Discussões</option>
                  </select>
                </label>

                {postEditError && (
                  <p className="login-error">{postEditError}</p>
                )}

                <div className="forum-comment-form-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setEditingPost(false);
                      setPostEditError("");
                    }}
                  >
                    Cancelar
                  </button>

                  <button
                    type="button"
                    className="primary"
                    onClick={handleSavePostEdit}
                    disabled={savingPostEdit}
                  >
                    {savingPostEdit ? "Salvando..." : "Salvar alterações"}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2>{selectedPost.title}</h2>
                <p>{selectedPost.content}</p>
              </>
            )}

            <div className="forum-post-actions">
              <button
                type="button"
                className={`forum-action-button ${selectedPost.liked_by_user ? "liked" : ""}`}
                aria-label={selectedPost.liked_by_user ? "Descurtir publicação" : "Curtir publicação"}
                title={selectedPost.liked_by_user ? "Descurtir" : "Curtir"}
                onClick={handleTogglePostLike}
                disabled={likingPost}
              >
                <Heart
                  size={21}
                  fill={selectedPost.liked_by_user ? "currentColor" : "none"}
                />
                <span>{selectedPost.likes_count || 0}</span>
              </button>

              <button
                type="button"
                className="forum-action-button"
                aria-label="Comentar na publicação"
                title="Comentar"
                onClick={() => {
                  setShowCommentForm(!showCommentForm);
                  setCommentError("");
                }}
              >
                <MessageCircle size={21} />
                <span>{selectedPost.comments_count || 0}</span>
              </button>
            </div>

            {likeError && (
              <p className="login-error">{likeError}</p>
            )}
          </div>


          {showDeletePostConfirm && (
            <div className="modal-backdrop">
              <div className="modal">
                <div className="modal-head">
                  <h2>Excluir publicação?</h2>

                  <button
                    type="button"
                    onClick={() => setShowDeletePostConfirm(false)}
                    disabled={deletingPost}
                  >
                    <X />
                  </button>
                </div>

                <p>
                  Tem certeza de que deseja excluir esta publicação?
                  Todos os comentários, respostas e curtidas associados
                  também serão excluídos permanentemente.
                </p>

                {postDeleteError && (
                  <p className="login-error">{postDeleteError}</p>
                )}

                <div className="forum-comment-form-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setShowDeletePostConfirm(false)}
                    disabled={deletingPost}
                  >
                    Cancelar
                  </button>

                  <button
                    type="button"
                    className="primary"
                    onClick={handleDeletePost}
                    disabled={deletingPost}
                  >
                    {deletingPost ? "Excluindo..." : "Excluir publicação"}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="forum-detail-card forum-comments">
            <h3>Comentários ({comments.length})</h3>

            {loadingComments ? (
              <p>Carregando comentários...</p>
            ) : commentError ? (
              <p className="login-error">{commentError}</p>
            ) : comments.length === 0 ? (
              <p className="forum-empty-comments">
                Ainda não há comentários. Seja o(a) primeiro(a) a participar!
              </p>
            ) : (
              <div className="forum-comment-list">
                {comments.map((comment) => renderComment(comment))}
              </div>
            )}

            {showCommentForm && (
              <div className="modal-backdrop">
                <div className="modal forum-comment-modal">
                  <div className="modal-head">
                    <h2>Novo comentário</h2>

                    <button
                      type="button"
                      onClick={() => {
                        setShowCommentForm(false);
                        setNewComment("");
                        setCommentError("");
                      }}
                    >
                      <X />
                    </button>
                  </div>

                  <textarea
                    className="plain-input"
                    placeholder="Escreva seu comentário..."
                    rows="5"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />

                  {commentError && (
                    <p className="login-error">{commentError}</p>
                  )}

                  <div className="forum-comment-form-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        setShowCommentForm(false);
                        setNewComment("");
                        setCommentError("");
                      }}
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      className="primary"
                      onClick={handleSendComment}
                      disabled={sendingComment || !newComment.trim()}
                    >
                      {sendingComment ? "Enviando..." : "Comentar"}
                    </button>
                  </div>
                </div>
              </div>
            )}
            {commentToDelete !== null && (
              <div className="modal-backdrop">
                <div className="modal forum-comment-modal">
                  <div className="modal-head">
                    <h2>Excluir comentário?</h2>

                    <button
                      type="button"
                      onClick={() => {
                        setCommentToDelete(null);
                        setCommentDeleteError("");
                      }}
                      disabled={deletingComment !== null}
                    >
                      <X />
                    </button>
                  </div>

                  <p>
                    Tem certeza de que deseja excluir este comentário?
                    As respostas vinculadas a ele serão mantidas.
                  </p>

                  {commentDeleteError && (
                    <p className="login-error">{commentDeleteError}</p>
                  )}

                  <div className="forum-comment-form-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        setCommentToDelete(null);
                        setCommentDeleteError("");
                      }}
                      disabled={deletingComment !== null}
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      className="primary"
                      onClick={() => handleDeleteComment(commentToDelete)}
                      disabled={deletingComment !== null}
                    >
                      {deletingComment !== null
                        ? "Excluindo..."
                        : "Excluir comentário"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )
      }

      {
        !selectedPost && (
          <>
            <div className="forum-head">
              <div>
                <h1>Fórum</h1>
                <p>
                  Troque ideias, tire dúvidas e compartilhe experiências com outros participantes.
                </p>
              </div>

              <button className="primary" onClick={() => setShowNew(true)}>
                <Plus size={17} /> Novo tópico
              </button>
            </div>

            <div className="tabs">
              <button
                className={activeCategory === "todos" ? "active" : ""}
                onClick={() => setActiveCategory("todos")}
              >
                Todos
              </button>

              <button
                className={activeCategory === "duvidas" ? "active" : ""}
                onClick={() => setActiveCategory("duvidas")}
              >
                Dúvidas
              </button>

              <button
                className={activeCategory === "compartilhamentos" ? "active" : ""}
                onClick={() => setActiveCategory("compartilhamentos")}
              >
                Compartilhamentos
              </button>

              <button
                className={activeCategory === "discussoes" ? "active" : ""}
                onClick={() => setActiveCategory("discussoes")}
              >
                Discussões
              </button>
            </div>

            {loading ? (
              <p>Carregando publicações...</p>
            ) : error ? (
              <p className="login-error">{error}</p>
            ) : filteredPosts.length === 0 ? (
              <div className="empty-state">
                <b>Nenhuma publicação ainda</b>
                <span>
                  Seja o primeiro(a) a iniciar uma conversa nesta Igreja!
                </span>
              </div>
            ) : (
              <div className="topic-list">
                {filteredPosts.map((post) => (
                  <button
                    className="topic"
                    key={post.id}
                    type="button"
                    onClick={() => setSelectedPost(post)}
                  >
                    <span className="topic-avatar">
                      {post.author.profile_image ? (
                        <img
                          src={post.author.profile_image}
                          alt={`Foto de ${post.author.name}`}
                        />
                      ) : (
                        getInitials(post.author.name)
                      )}
                    </span>

                    <span>
                      <b>{post.title}</b>
                      <small>
                        {post.author.name} · {new Date(post.created_at).toLocaleDateString("pt-BR")} · {post.comments_count} respostas
                      </small>
                    </span>

                    <ArrowRight size={17} />
                  </button>
                ))}
              </div>

            )}


            {showNew && (
              <div className="modal-backdrop">
                <div className="modal church-content-modal">
                  <div className="modal-head">
                    <h2>Novo tópico</h2>

                    <button
                      type="button"
                      onClick={() => setShowNew(false)}
                    >
                      <X />
                    </button>
                  </div>

                  <div className="form-grid">
                    <label>
                      Título
                      <input
                        className="plain-input"
                        placeholder="Título do tópico"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        maxLength={200}
                      />
                    </label>

                    <label>
                      Conteúdo
                      <textarea
                        className="plain-input"
                        placeholder="Escreva sua mensagem..."
                        rows="5"
                        value={newContent}
                        onChange={(e) => setNewContent(e.target.value)}
                      />
                    </label>

                    <label>
                      Categoria
                      <select
                        className="plain-input"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                      >
                        <option value="duvidas">Dúvidas</option>
                        <option value="compartilhamentos">Compartilhamentos</option>
                        <option value="discussoes">Discussões</option>
                      </select>
                    </label>
                  </div>

                  {publishError && (
                    <p className="login-error">{publishError}</p>
                  )}

                  <button
                    className="primary full"
                    type="button"
                    onClick={handlePublish}
                    disabled={publishing}
                  >
                    {publishing ? "Publicando..." : "Publicar tópico"}
                  </button>
                </div>
              </div>
            )}
          </>
        )
      }
    </div >
  );
}

function ProfilePage({ memberData, setMemberData }) {
  const initials = getInitials(memberData?.full_name);
  const formatPhone = (value) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);

    if (digits.length > 7) {
      return digits.replace(
        /^(\d{2})(\d{5})(\d{0,4}).*/,
        "($1) $2-$3"
      );
    }

    if (digits.length > 2) {
      return digits.replace(
        /^(\d{2})(\d{0,5})/,
        "($1) $2"
      );
    }

    if (digits.length > 0) {
      return `(${digits}`;
    }

    return "";
  };

  const [fullName, setFullName] = useState(memberData?.full_name || "");
  const [email, setEmail] = useState(memberData?.email || "");
  const [phone, setPhone] = useState(formatPhone(memberData?.phone || ""));

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handlePhotoChange = async (event) => {
    const file = event.target.files[0];

    if (!file) return;

    const formData = new FormData();
    formData.append("profile_image", file);

    try {
      const data = await apiRequest("/perfil/", {
        method: "PATCH",
        body: formData,
      });

      setMemberData((current) => ({
        ...current,
        ...data,
      }));
    } catch (error) {
      alert(error.message);
    }

    event.target.value = "";
  };

  const handleRemovePhoto = async () => {
    try {
      await apiRequest("/perfil/", {
        method: "DELETE",
      });

      setMemberData((current) => ({
        ...current,
        profile_image: null,
      }));
    } catch (error) {
      alert(error.message);
    }
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();

    try {
      const data = await apiRequest("/perfil/", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: fullName,
          email: email,
          phone: phone,
        }),
      });

      setMemberData((current) => ({
        ...current,
        ...data,
      }));

      alert("Dados atualizados com sucesso!");
    } catch (error) {
      alert(error.message);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();

    if (newPassword !== confirmPassword) {
      alert("A confirmação da nova senha não corresponde.");
      return;
    }

    try {
      await apiRequest("/alterar-senha/", {
        method: "POST",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      alert("Senha alterada com sucesso!");
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <div className="container narrow">
      <div className="profile-card">
        <div className="profile-avatar">
          {memberData?.profile_image ? (
            <img
              src={memberData.profile_image}
              alt="Foto de perfil"
            />
          ) : (
            initials
          )}
        </div>

        <label className="profile-photo-button">
          {memberData?.profile_image ? "Trocar foto" : "Adicionar foto"}

          <input
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            hidden
          />
        </label>

        {memberData?.profile_image && (
          <button
            className="profile-remove-photo"
            onClick={handleRemovePhoto}
            type="button"
          >
            Remover foto
          </button>
        )}

        <h1>{memberData?.full_name || "Membro"}</h1>

        <p>Participante · Movimento TLC</p>

        <form onSubmit={handleSaveProfile} className="profile-form">
          <h2>Dados da conta</h2>

          <label>Nome completo</label>
          <input
            type="text"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            required
          />

          <label>E-mail</label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label>Celular</label>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={15}
            value={phone}
            onChange={(event) => setPhone(formatPhone(event.target.value))}
          />

          <button type="submit">
            Salvar alterações
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="profile-form">
          <h2>Alterar senha</h2>

          <label>Senha atual</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />

          <label>Nova senha</label>
          <input
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            minLength={8}
            required
          />

          <label>Confirmar nova senha</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            minLength={8}
            required
          />

          <button type="submit">
            Alterar senha
          </button>
        </form>
      </div>
    </div>
  );
}


function getInitials(fullName = "") {
  const ignoredWords = ["de", "da", "do", "das", "dos", "e"];

  const names = fullName
    .trim()
    .split(/\s+/)
    .filter((name) => !ignoredWords.includes(name.toLowerCase()));

  if (names.length === 0) return "?";

  const firstInitial = names[0][0];
  const lastInitial = names.length > 1 ? names[names.length - 1][0] : "";

  return `${firstInitial}${lastInitial}`.toUpperCase();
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




function Members({ churchContext }) {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [membersError, setMembersError] = useState("");
  const [selectedMember, setSelectedMember] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [membersMessage, setMembersMessage] = useState("");

  useEffect(() => {
    const loadMembers = async () => {
      try {
        setMembersError("");

        const endpoint = churchContext?.id
          ? `/membros/igreja/?tlc_id=${churchContext.id}`
          : "/membros/igreja/";

        const data = await apiRequest(endpoint);
        setMembers(data);
      } catch (error) {
        setMembersError(error.message);
      } finally {
        setLoadingMembers(false);
      }
    };

    loadMembers();
  }, [churchContext?.id]);

  const filteredMembers = members.filter(member =>
    member.full_name.toLowerCase().includes(search.toLowerCase())
  );

  const openPasswordModal = (member) => {
    setSelectedMember(member);
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
    setMembersMessage("");
  };

  const closePasswordModal = () => {
    if (passwordSaving) return;

    setSelectedMember(null);
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError("");

    if (!newPassword || !confirmPassword) {
      setPasswordError("Preencha os dois campos de senha.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("As senhas não coincidem.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("A senha deve ter pelo menos 8 caracteres.");
      return;
    }

    try {
      setPasswordSaving(true);

      await apiRequest(
        `/membros/${selectedMember.id}/alterar-senha/`,
        {
          method: "POST",
          body: JSON.stringify({
            new_password: newPassword,
            confirm_password: confirmPassword,
          }),
        }
      );

      setMembersMessage(
        `Senha de ${selectedMember.full_name} alterada com sucesso.`
      );

      setSelectedMember(null);
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="panel">
      <div className="panel-title">
        <div>
          <h2>Participantes</h2>
          <p>
            Membros vinculados à igreja · {members.length} participantes
          </p>
        </div>
      </div>

      {membersMessage && (
        <p className="success-message">{membersMessage}</p>
      )}

      <div className="search-box member-search">
        <Search size={17} />
        <input
          type="text"
          placeholder="Pesquisar participante pelo nome..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {loadingMembers ? (
        <p>Carregando participantes...</p>
      ) : membersError ? (
        <p className="login-error">{membersError}</p>
      ) : filteredMembers.length === 0 ? (
        <div className="empty-state">
          <Users size={28} />
          <b>
            {members.length === 0
              ? "Nenhum participante cadastrado"
              : "Nenhum participante encontrado"}
          </b>
          <span>
            {members.length === 0
              ? "Os membros que se cadastrarem nesta Igreja aparecerão aqui."
              : "Tente pesquisar usando outro nome."}
          </span>
        </div>
      ) : (
        <div className="members">
          {filteredMembers.map(member => {
            const initials = member.full_name
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map(name => name[0])
              .join("")
              .toUpperCase();

            return (
              <div className="member" key={member.id}>
                <span className="topic-avatar">
                  {member.profile_image ? (
                    <img
                      src={member.profile_image}
                      alt={`Foto de ${member.full_name}`}
                    />
                  ) : (
                    initials
                  )}
                </span>

                <div className="member-info">
                  <b>{member.full_name}</b>
                  <small>{member.email}</small>
                  <small>{member.phone || "Telefone não informado"}</small>
                </div>

                <button
                  className="secondary"
                  type="button"
                  onClick={() => openPasswordModal(member)}
                >
                  Alterar senha
                </button>
              </div>
            );
          })}
        </div>
      )}

      {selectedMember && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div>
                <h2>Alterar senha</h2>
                <p>{selectedMember.full_name}</p>
              </div>

              <button
                className="secondary"
                type="button"
                onClick={closePasswordModal}
                disabled={passwordSaving}
              >
                Fechar
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit}>
              <label>
                Nova senha
                <input
                  className="plain-input"
                  type="text"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  autoComplete="off"
                  disabled={passwordSaving}
                />
              </label>

              <label>
                Confirmar nova senha
                <input
                  className="plain-input"
                  type="text"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  autoComplete="off"
                  disabled={passwordSaving}
                />
              </label>

              {passwordError && (
                <p className="login-error">{passwordError}</p>
              )}

              <div className="modal-actions">
                <button
                  className="secondary"
                  type="button"
                  onClick={closePasswordModal}
                  disabled={passwordSaving}
                >
                  Cancelar
                </button>

                <button
                  className="primary"
                  type="submit"
                  disabled={passwordSaving}
                >
                  {passwordSaving ? "Salvando..." : "Salvar nova senha"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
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



function ChurchDashboard({ onLogout, onOpenCourse, onOpenMembers, churchContext, isSuperAdmin, onBackToSuperAdmin, }) {
  const [tab, setTab] = useState("overview");
  const [contents, setContents] = useState([]);
  const [membersCount, setMembersCount] = useState(null);
  const [previewing, setPreviewing] = useState(null);
  const [courseCategories, setCourseCategories] = useState([]);
  const [materialCategories, setMaterialCategories] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [showCategoryPermissionModal, setShowCategoryPermissionModal] = useState(false);
  const [loadingContents, setLoadingContents] = useState(true);
  const [editing, setEditing] = useState(null);
  const [contentFeedback, setContentFeedback] = useState({ show: false, message: "" });
  const [deleteContentModal, setDeleteContentModal] = useState({ show: false, contentId: null });
  const churchQuery = churchContext?.id
    ? `?tlc_id=${churchContext.id}`
    : "";
  const siteStorageKey = churchContext?.id
    ? `tlc_church_site_${churchContext.id}`
    : "tlc_church_site";


  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoadError("");

        const [materialsData, courseCategoriesData, materialCategoriesData] =
          await Promise.all([
            apiRequest(`/materiais/${churchQuery}`),
            apiRequest(
              `/categorias/${churchQuery}${churchQuery ? "&" : "?"}kind=curso`
            ),
            apiRequest(
              `/categorias/${churchQuery}${churchQuery ? "&" : "?"}kind=material`
            ),
          ]);

        const membersData = await apiRequest(`/membros/igreja/${churchQuery}`);
        setMembersCount(membersData.length);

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
        setCourseCategories(courseCategoriesData);
        setMaterialCategories(materialCategoriesData);
      } catch (error) {
        setLoadError(error.message);
      } finally {
        setLoadingContents(false);
      }
    };

    loadDashboardData();
  }, [churchQuery]);

  const [siteInfo, setSiteInfo] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(siteStorageKey) || "null") || {
        name: "Paróquia São José",
        description: "Conteúdos oficiais e formações.",
        image: ""
      };
    } catch {
      return {
        name: "Paróquia São José",
        description: "Conteúdos oficiais e formações.",
        image: ""
      };
    }
  });

  const churchName = churchContext?.name || churchContext?.tlc_name || siteInfo.name;

  const saveSite = (newInfo) => {
    setSiteInfo(newInfo);
    localStorage.setItem(siteStorageKey, JSON.stringify(newInfo));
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

      const savedMaterial = await apiRequest(`/materiais/${churchQuery}`, {
        method: "POST",
        body: formData,
      });

      setContents(prev => [mapMaterial(savedMaterial), ...prev]);
      setEditing(null);
      setLoadError("");

      setContentFeedback({
        show: true,
        message: "Conteúdo cadastrado com sucesso!",
      });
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

      setContentFeedback({
        show: true,
        message: "Conteúdo atualizado com sucesso!",
      });
    } catch (error) {
      setLoadError(error.message);
    }
  };

  const removeContent = (id) => {
    setDeleteContentModal({
      show: true,
      contentId: id,
    });
  };

  const confirmRemoveContent = async () => {
    const id = deleteContentModal.contentId;

    if (!id) return;

    try {
      await apiRequest(`/materiais/${id}/`, {
        method: "DELETE",
      });

      setContents(prev => prev.filter(c => c.id !== id));
      setLoadError("");

      setDeleteContentModal({
        show: false,
        contentId: null,
      });
    } catch (error) {
      setLoadError(error.message);

      setDeleteContentModal({
        show: false,
        contentId: null,
      });
    }
  };


  // Criar categoria
  const createCategory = async (name, kind) => {
    try {
      const newCategory = await apiRequest("/categorias/", {
        method: "POST",
        body: JSON.stringify({ name, kind }),
      });

      const setCategoryList =
        kind === "curso" ? setCourseCategories : setMaterialCategories;

      setCategoryList(prev =>
        [...prev, newCategory].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );

      return newCategory;
    } catch (error) {
      if (error.message.includes("Informe o ID da Igreja")) {
        setShowCategoryPermissionModal(true);
      }

      throw error;
    }
  };

  // Editar categoria
  const updateCategory = async (id, name, kind) => {
    try {
      const updatedCategory = await apiRequest("/categorias/", {
        method: "PATCH",
        body: JSON.stringify({ id, name }),
      });

      const setCategoryList =
        kind === "curso" ? setCourseCategories : setMaterialCategories;

      setCategoryList(prev =>
        prev
          .map(c => c.id === id ? updatedCategory : c)
          .sort((a, b) => a.name.localeCompare(b.name))
      );

      setLoadError("");
    } catch (error) {
      if (error.message.includes("Informe o ID da Igreja")) {
        setShowCategoryPermissionModal(true);
        setLoadError("");
      } else {
        setLoadError(error.message);
      }

      throw error;
    }
  };

  // Excluir categoria
  const removeCategory = async (id, targetCategoryId = null, kind) => {
    try {
      await apiRequest("/categorias/", {
        method: "DELETE",
        body: JSON.stringify({
          id,
          target_category_id: targetCategoryId,
        }),
      });

      const setCategoryList =
        kind === "curso" ? setCourseCategories : setMaterialCategories;

      setCategoryList(prev => prev.filter(c => c.id !== id));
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
        <div className="topbar-brand">
          <button className="logo-button">
            <span className="logo-plus">✚</span> TLC <small>· IGREJA</small>
          </button>

          {isSuperAdmin && churchContext && (
            <button
              className="back-superadmin"
              onClick={onBackToSuperAdmin}
            >
              ← Voltar ao SuperADM
            </button>
          )}
        </div>

        <nav>
          <button className={tab === "overview" ? "active" : ""} onClick={() => setTab("overview")}>Dashboard</button>
          <button className={tab === "members" ? "active" : ""} onClick={() => setTab("members")}>Membros</button>
          <button className={tab === "courses" ? "active" : ""} onClick={() => setTab("courses")}>Conteúdos</button>
          <button onClick={onOpenMembers}>Área dos membros</button>
        </nav>

        <div className="top-actions">
          <button className="avatar">IG</button>
          <button className="logout-mini" onClick={onLogout}>
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main>
        <div className="container">
          <div className="church-welcome">
            <div className="church-title-wrap">
              <div>
                <span className="eyebrow">PAINEL DA IGREJA</span>
                <h1>{churchName}</h1>
                <p>{siteInfo.description}</p>
              </div>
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
                <Stat icon={<Users />} label="Participantes" value={membersCount ?? "Carregando..."} />
                <Stat icon={<BookOpen />} label="Conteúdos publicados" value={totalPublished} />
                <Stat icon={<FileText />} label="Materiais" value={contents.filter(c => c.kind !== "curso").length} />
                <Stat icon={<Video />} label="Cursos" value={contents.filter(c => c.kind === "curso" || c.type === "Vídeo").length} />
              </div>

              <div className="two-cols">
                <div className="panel">
                  <h2>Conteúdos recentes</h2>

                  {contents.length === 0 ? (
                    <div className="empty-state">
                      <BookOpen size={28} />
                      <b>Nenhum conteúdo cadastrado ainda</b>
                      <span>Adicione cursos, vídeos, PDFs ou imagens para disponibilizá-los aos usuários.</span>
                      <button className="primary" onClick={() => setTab("courses")}>
                        <Plus size={16} /> Adicionar conteúdo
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
                            <Settings size={15} />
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
                    <Plus /> Adicionar conteúdo <ArrowRight />
                  </button>
                  <button className="quick" onClick={() => setTab("members")}>
                    <Users /> Ver participantes <ArrowRight />
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === "members" && (
            <Members
              churchContext={churchContext}
            />
          )}

          {tab === "courses" && (
            previewing ? (
              <ChurchContentPreview
                content={previewing}
                onBack={() => setPreviewing(null)}
              />
            ) : (
              <ChurchContentManager
                contents={contents}
                courseCategories={courseCategories}
                materialCategories={materialCategories}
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
        </div>
      </main>

      {editing !== null && (
        <ChurchContentForm
          initial={editing}
          defaultImage={churchImage}
          courseCategories={courseCategories}
          materialCategories={materialCategories}
          onCreateCategory={createCategory}
          onClose={() => setEditing(null)}
          onSave={editing.id ? updateContent : addContent}
        />
      )}

      {showCategoryPermissionModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>Permissão necessária</h2>
            </div>

            <p>
              Somente o ADM responsável pela igreja pode criar, editar ou
              excluir as categorias dessa igreja.
            </p>

            <div className="modal-actions">
              <button
                className="primary"
                onClick={() => setShowCategoryPermissionModal(false)}
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
      {contentFeedback.show && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>Sucesso!</h2>
            </div>

            <p>{contentFeedback.message}</p>

            <div className="modal-actions">
              <button
                className="primary"
                onClick={() =>
                  setContentFeedback({
                    show: false,
                    message: "",
                  })
                }
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
      {deleteContentModal.show && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>Confirmar exclusão</h2>
            </div>

            <p>
              Deseja realmente excluir este conteúdo? Essa ação não poderá ser desfeita.
            </p>

            <div className="modal-actions">
              <button
                className="secondary"
                onClick={() =>
                  setDeleteContentModal({
                    show: false,
                    contentId: null,
                  })
                }
              >
                Cancelar
              </button>

              <button
                className="primary"
                onClick={confirmRemoveContent}
              >
                Excluir conteúdo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


function ChurchContentPreview({ content, onBack }) {
  const [videoUrl, setVideoUrl] = useState("");
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [videoError, setVideoError] = useState("");

  useEffect(() => {
    let active = true;

    const authorizeVideo = async () => {
      try {
        setLoadingVideo(true);
        setVideoError("");
        setVideoUrl("");

        const data = await apiRequest(
          `/materiais/${content.id}/video/autorizar/`
        );

        if (active) {
          const url = `${content.fileUrl}?token=${encodeURIComponent(data.video_token)}`;
          setVideoUrl(url);
        }
      } catch (error) {
        if (active) {
          setVideoError(error.message);
        }
      } finally {
        if (active) {
          setLoadingVideo(false);
        }
      }
    };

    if (content.type === "Vídeo" && content.fileUrl) {
      authorizeVideo();
    }

    return () => {
      active = false;
    };
  }, [content.id, content.type, content.fileUrl]);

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
        <>
          {loadingVideo && <p>Preparando vídeo...</p>}

          {videoError && (
            <p className="login-error">{videoError}</p>
          )}

          {videoUrl && (
            <video
              src={videoUrl}
              controls
              preload="metadata"
              style={{
                width: "100%",
                maxHeight: "75vh",
                borderRadius: 8,
                background: "#000",
              }}
            >
              Seu navegador não consegue reproduzir este vídeo.
            </video>
          )}
        </>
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
  courseCategories,
  materialCategories,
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
  const [categoryKind, setCategoryKind] = useState("curso");
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [showCreateCategoryModal, setShowCreateCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryDeleteModal, setCategoryDeleteModal] = useState({
    show: false,
    category: null,
    linkedCount: 0,
  });

  const [deleteTargetId, setDeleteTargetId] = useState("");

  const [categoryDeleteFeedback, setCategoryDeleteFeedback] = useState({
    show: false,
    message: "",
    type: "error",
  });
  const [categoryFeedback, setCategoryFeedback] = useState({
    show: false,
    type: "success",
    message: "",
  });

  const categories =
    categoryKind === "curso"
      ? courseCategories
      : materialCategories;

  const allCategories = [
    ...courseCategories,
    ...materialCategories,
  ];

  const categoryNames = [
    "Todos",
    ...allCategories.map(c => c.name),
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
    const name = newCategoryName.trim();

    if (!name) {
      setCategoryFeedback({
        show: true,
        type: "error",
        message: "Digite um nome para a categoria.",
      });
      return;
    }

    try {
      await onCreateCategory(name, categoryKind);

      setShowCreateCategoryModal(false);
      setNewCategoryName("");

      setCategoryFeedback({
        show: true,
        type: "success",
        message: "Categoria criada com sucesso!",
      });
    } catch (error) {
      setCategoryFeedback({
        show: true,
        type: "error",
        message: error.message,
      });
    }
  };

  const saveCategory = async (id) => {
    const name = editingCategoryName.trim();

    if (!name) {
      setCategoryFeedback({
        show: true,
        type: "error",
        message: "Digite um nome para a categoria.",
      });
      return;
    }

    try {
      await onUpdateCategory(id, name, categoryKind);

      setEditingCategoryId(null);
      setEditingCategoryName("");
      setCategory("Todos");

      setCategoryFeedback({
        show: true,
        type: "success",
        message: "Categoria atualizada com sucesso!",
      });
    } catch (error) {
      setCategoryFeedback({
        show: true,
        type: "error",
        message: error.message,
      });
    }
  };

  const startDeletingCategory = (cat) => {
    const linkedCount = contents.filter(
      c => c.categoryId === cat.id
    ).length;

    setCategoryDeleteModal({
      show: true,
      category: cat,
      linkedCount,
    });

    setDeleteTargetId("");
  };

  const confirmDeleteCategory = async () => {
    const cat = categoryDeleteModal.category;

    if (!cat) return;

    if (categoryDeleteModal.linkedCount > 0 && !deleteTargetId) {
      setCategoryDeleteFeedback({
        show: true,
        type: "error",
        message: "Escolha uma categoria para receber os conteúdos.",
      });
      return;
    }

    try {
      await onRemoveCategory(
        cat.id,
        deleteTargetId ? Number(deleteTargetId) : null,
        categoryKind
      );

      setCategoryDeleteModal({
        show: false,
        category: null,
        linkedCount: 0,
      });

      setDeleteTargetId("");
      setCategory("Todos");

      setCategoryDeleteFeedback({
        show: true,
        type: "success",
        message: "Categoria excluída com sucesso!",
      });
    } catch (error) {
      setCategoryDeleteModal({
        show: false,
        category: null,
        linkedCount: 0,
      });

      setDeleteTargetId("");

      setCategoryDeleteFeedback({
        show: true,
        type: "error",
        message: error.message,
      });
    }
  };

  return (
    <div>
      <div className="church-section-head">
        <div>
          <h2>Gerenciar conteúdos</h2>
          <p>Cadastre e administre os conteúdos da igreja.</p>
        </div>

        <button className="primary" onClick={onAdd}>
          <Plus size={17} /> Novo conteúdo
        </button>
      </div>

      <div className="panel" style={{ marginBottom: 24 }}>
        <div className="panel-title">
          <div>
            <h2>Categorias cadastradas</h2>
            <p>Cadastre e edite as categorias existentes.</p>
          </div>

          <button
            className="secondary"
            onClick={() => {
              setNewCategoryName("");
              setShowCreateCategoryModal(true);
            }}
          >
            <Plus size={17} /> Nova categoria
          </button>
        </div>

        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 16,
          }}
        >
          <button
            className={categoryKind === "curso" ? "primary" : "secondary"}
            onClick={() => {
              setCategoryKind("curso");
              setCategory("Todos");
              setEditingCategoryId(null);
            }}
          >
            Cursos
          </button>

          <button
            className={categoryKind === "material" ? "primary" : "secondary"}
            onClick={() => {
              setCategoryKind("material");
              setCategory("Todos");
              setEditingCategoryId(null);
            }}
          >
            Materiais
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
                        <CheckCircle2 size={16} /> Salvar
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
                          <Settings size={17} />
                        </button>

                        <button
                          className="danger-button"
                          onClick={() => startDeletingCategory(cat)}
                          title="Excluir categoria"
                        >
                          <X size={17} />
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
          <Search size={17} />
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
                <Settings size={17} />
              </button>

              <button
                className="danger-button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(c.id);
                }}
                title="Excluir"
              >
                <X size={17} />
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="empty-state">
            <Search size={28} />
            <b>Nenhum conteúdo encontrado</b>
            <span>Tente outra busca ou cadastre um novo conteúdo.</span>
          </div>
        )}
      </div>

      {/* MODAL DE CRIAÇÃO DE CATEGORIA */}
      {showCreateCategoryModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>Nova categoria</h2>
            </div>

            <p>
              Digite o nome da categoria de{" "}
              {categoryKind === "curso" ? "curso" : "material"}:
            </p>

            <input
              className="plain-input"
              value={newCategoryName}
              onChange={e => setNewCategoryName(e.target.value)}
              placeholder="Nome da categoria"
              autoFocus
              onKeyDown={e => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleCreateCategory();
                }
              }}
            />

            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setShowCreateCategoryModal(false)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="primary"
                onClick={handleCreateCategory}
              >
                Criar categoria
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO OU ERRO */}
      {categoryFeedback.show && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>
                {categoryFeedback.type === "success"
                  ? "Sucesso!"
                  : "Atenção"}
              </h2>
            </div>

            <p>{categoryFeedback.message}</p>

            <div className="modal-actions">
              <button
                className="primary"
                onClick={() =>
                  setCategoryFeedback(prev => ({
                    ...prev,
                    show: false,
                  }))
                }
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO */}
      {categoryDeleteModal.show && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>Excluir categoria</h2>
            </div>

            <p>
              Deseja realmente excluir a categoria{" "}
              <strong>{categoryDeleteModal.category?.name}</strong>?
            </p>

            {categoryDeleteModal.linkedCount > 0 && (
              <>
                <p>
                  Esta categoria possui{" "}
                  {categoryDeleteModal.linkedCount} conteúdo(s).
                  Escolha outra categoria para transferi-los antes da exclusão:
                </p>

                <select
                  className="plain-input"
                  value={deleteTargetId}
                  onChange={e => setDeleteTargetId(e.target.value)}
                >
                  <option value="">Selecione uma categoria</option>

                  {categories
                    .filter(
                      cat => cat.id !== categoryDeleteModal.category?.id
                    )
                    .map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                </select>
              </>
            )}

            <div className="modal-actions">
              <button
                className="secondary"
                onClick={() => {
                  setCategoryDeleteModal({
                    show: false,
                    category: null,
                    linkedCount: 0,
                  });
                  setDeleteTargetId("");
                }}
              >
                Cancelar
              </button>

              <button
                className="danger-button"
                onClick={confirmDeleteCategory}
              >
                {categoryDeleteModal.linkedCount > 0
                  ? "Transferir e excluir"
                  : "Excluir categoria"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE RETORNO DA EXCLUSÃO */}
      {categoryDeleteFeedback.show && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>
                {categoryDeleteFeedback.type === "success"
                  ? "Sucesso!"
                  : "Atenção"}
              </h2>
            </div>

            <p>{categoryDeleteFeedback.message}</p>

            <div className="modal-actions">
              <button
                className="primary"
                onClick={() =>
                  setCategoryDeleteFeedback(prev => ({
                    ...prev,
                    show: false,
                  }))
                }
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


function ChurchContentForm({
  initial,
  defaultImage,
  courseCategories,
  materialCategories,
  onCreateCategory,
  onClose,
  onSave
}) {
  const initialKind = initial.kind || "material";
  const [invalidFields, setInvalidFields] = useState({
    title: false,
    category: false,
    file: false,
  });

  const initialCategories =
    initialKind === "curso"
      ? courseCategories
      : materialCategories;

  const [form, setForm] = useState({
    title: initial.title || "",
    category: String(initial.categoryId || initialCategories[0]?.id || ""),
    type: initial.type || "PDF",
    kind: initialKind,
    desc: initial.desc || "",
    meta: initial.meta || "",
    image: initial.image || defaultImage,
    fileName: initial.fileName || "",
    file: null,
    coverFile: null,
    published: initial.published !== false
  });

  const [showCreateCategoryModal, setShowCreateCategoryModal] =
    useState(false);

  const [newCategoryName, setNewCategoryName] = useState("");

  const [formFeedback, setFormFeedback] = useState({
    show: false,
    type: "error",
    message: "",
  });

  const categories =
    form.kind === "curso"
      ? courseCategories
      : materialCategories;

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
    const name = newCategoryName.trim();

    if (!name) {
      setFormFeedback({
        show: true,
        type: "error",
        message: "Digite um nome para a categoria.",
      });
      return;
    }

    try {
      const newCategory = await onCreateCategory(name, form.kind);

      update("category", String(newCategory.id));

      setShowCreateCategoryModal(false);
      setNewCategoryName("");

      setFormFeedback({
        show: true,
        type: "success",
        message: "Categoria criada com sucesso!",
      });
    } catch (error) {
      setFormFeedback({
        show: true,
        type: "error",
        message: error.message,
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const invalid = {
      title: !form.title.trim(),
      category: !form.category,
      file:
        (initial.id && form.type !== initial.type && !form.file) ||
        (!initial.id && !form.file),
    };

    setInvalidFields(invalid);

    if (invalid.title || invalid.category || invalid.file) {
      let message = "Verifique os campos obrigatórios.";

      if (invalid.title) {
        message = "Preencha o título do conteúdo.";
      } else if (invalid.category) {
        message = "Selecione uma categoria.";
      } else if (invalid.file) {
        message = initial.id
          ? "Selecione um novo arquivo para alterar o tipo do conteúdo."
          : "Selecione um arquivo para cadastrar o conteúdo.";
      }

      setFormFeedback({
        show: true,
        type: "error",
        message,
      });

      return;
    }

    onSave({
      ...form,
      id: initial.id,
      title: form.title.trim(),
      desc: form.desc.trim(),
    });
  };

  return (
    <div className="modal-backdrop">
      <form className="modal church-content-modal" onSubmit={handleSubmit}>
        <div className="modal-head">
          <h2>{initial.id ? "Editar conteúdo" : "Adicionar conteúdo"}</h2>
          <button type="button" onClick={onClose}>
            <X />
          </button>
        </div>

        <div className="form-grid">
          <label>
            Título <span style={{ color: "#e53935" }}>*</span>

            <input
              className="plain-input"
              style={{
                borderColor: invalidFields.title ? "#e53935" : undefined,
              }}
              value={form.title}
              onChange={e => {
                update("title", e.target.value);
                setInvalidFields(prev => ({ ...prev, title: false }));
              }}
            />
          </label>

          <label>
            Categoria <span style={{ color: "#e53935" }}>*</span>

            <div style={{ display: "flex", gap: "8px" }}>
              <select
                className="plain-input"
                style={{
                  flex: 1,
                  minWidth: 0,
                  borderColor: invalidFields.category ? "#e53935" : undefined,
                }}
                value={form.category}
                onChange={e => {
                  update("category", e.target.value);
                  setInvalidFields(prev => ({ ...prev, category: false }));
                }}
              >
                <option value="">Selecione uma categoria</option>
                {categories.map(c => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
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
              onChange={e => {
                const newKind = e.target.value;

                const newCategories =
                  newKind === "curso"
                    ? courseCategories
                    : materialCategories;

                update("kind", newKind);
                update("category", String(newCategories[0]?.id || ""));
              }}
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
            Arquivo {!initial.id && (<span style={{ color: "#e53935" }}>*</span>)}
            {initial.id && "(opcional para edição)"}

            <input
              className="plain-input"
              type="file"
              style={{
                borderColor: invalidFields.file ? "#e53935" : undefined,
              }}
              accept={
                form.type === "PDF"
                  ? ".pdf,application/pdf"
                  : form.type === "Vídeo"
                    ? "video/*"
                    : "image/*"
              }
              onChange={e => {
                const file = e.target.files?.[0] || null;
                update("file", file);
                update("fileName", file?.name || "");
                setInvalidFields(prev => ({ ...prev, file: false }));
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
            <CheckCircle2 size={16} />
            Salvar conteúdo
          </button>
        </div>
      </form>

      {/* MODAL DE CRIAÇÃO DE CATEGORIA */}
      {showCreateCategoryModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>Nova categoria</h2>
            </div>

            <p>
              Digite o nome da categoria de{" "}
              {form.kind === "curso" ? "curso" : "material"}:
            </p>

            <input
              className="plain-input"
              value={newCategoryName}
              onChange={e => setNewCategoryName(e.target.value)}
              placeholder="Nome da categoria"
              autoFocus
              onKeyDown={e => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleCreateCategory();
                }
              }}
            />

            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setShowCreateCategoryModal(false)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="primary"
                onClick={handleCreateCategory}
              >
                Criar categoria
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE FEEDBACK */}
      {formFeedback.show && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h2>
                {formFeedback.type === "success"
                  ? "Sucesso!"
                  : "Atenção"}
              </h2>
            </div>

            <p>{formFeedback.message}</p>

            <div className="modal-actions">
              <button
                type="button"
                className="primary"
                onClick={() =>
                  setFormFeedback(prev => ({
                    ...prev,
                    show: false,
                  }))
                }
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <App />
);
