"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createClient, SupabaseClient, User } from "@supabase/supabase-js";
import InstallAppButton from "./install-app-button";

type TaskRow = { id: string; title: string; description: string | null; status: "pending" | "in_progress" | "completed" | "cancelled"; priority: "low" | "medium" | "high" | "urgent"; due_at: string | null; starts_at: string | null };
type EventRow = { id: string; title: string; starts_at: string; ends_at: string | null; location: string | null; all_day: boolean };
type ProjectRow = { id:string; name:string; description:string|null; status:string; color:string|null; target_date:string|null };
type HabitRow = { id:string; name:string; description:string|null; frequency:string; target_per_week:number|null; color:string|null; is_active:boolean };
type NoteRow = { id:string; title:string; content:string|null; color:string|null; is_pinned:boolean };
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase: SupabaseClient | null = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const dateLabel = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
const priorityLabel = { urgent: "Urgente", high: "Alta", medium: "Média", low: "Baixa" } as const;

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [projects,setProjects]=useState<ProjectRow[]>([]);
  const [habits,setHabits]=useState<HabitRow[]>([]);
  const [notes,setNotes]=useState<NoteRow[]>([]);
  const [extraSection,setExtraSection]=useState<"menu"|"projects"|"habits"|"notes">("menu");
  const [newProject,setNewProject]=useState("");
  const [newProjectDescription,setNewProjectDescription]=useState("");
  const [newProjectTargetDate,setNewProjectTargetDate]=useState("");
  const [newProjectStatus,setNewProjectStatus]=useState("active");
  const [newHabit,setNewHabit]=useState("");
  const [newNoteTitle,setNewNoteTitle]=useState("");
  const [newNoteContent,setNewNoteContent]=useState("");
  const [editingNoteId,setEditingNoteId]=useState<string|null>(null);
  const [editingNoteTitle,setEditingNoteTitle]=useState("");
  const [editingNoteContent,setEditingNoteContent]=useState("");
  const [savingNote,setSavingNote]=useState(false);
  const [editingTaskId,setEditingTaskId]=useState<string|null>(null);
  const [editingTaskTitle,setEditingTaskTitle]=useState("");
  const [editingTaskDescription,setEditingTaskDescription]=useState("");
  const [editingTaskDue,setEditingTaskDue]=useState("");
  const [savingTask,setSavingTask]=useState(false);
  const [newTask, setNewTask] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventStart, setNewEventStart] = useState("");
  const [newEventLocation, setNewEventLocation] = useState("");
  const [savingEvent, setSavingEvent] = useState(false);
  const [editingEventId,setEditingEventId]=useState<string|null>(null);
  const [editingEventTitle,setEditingEventTitle]=useState("");
  const [editingEventStart,setEditingEventStart]=useState("");
  const [editingEventLocation,setEditingEventLocation]=useState("");
  const [editingProjectId,setEditingProjectId]=useState<string|null>(null);
  const [editingProjectName,setEditingProjectName]=useState("");
  const [editingProjectDescription,setEditingProjectDescription]=useState("");
  const [editingProjectTargetDate,setEditingProjectTargetDate]=useState("");
  const [editingProjectStatus,setEditingProjectStatus]=useState("active");
  const [editingHabitId,setEditingHabitId]=useState<string|null>(null);
  const [editingHabitName,setEditingHabitName]=useState("");
  const [savingInline,setSavingInline]=useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [appError, setAppError] = useState("");
  const [activeTab, setActiveTab] = useState<"agora" | "planejar" | "fazer" | "evoluir" | "mais">("agora");
  const [focusMode, setFocusMode] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [appVersion, setAppVersion] = useState("v0.1.0");
  const [versionUpdated, setVersionUpdated] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarNotice, setAvatarNotice] = useState("");
  const [cropSource, setCropSource] = useState("");
  const [cropZoom, setCropZoom] = useState(1);
  const [cropX, setCropX] = useState(50);
  const [cropY, setCropY] = useState(50);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("meu-dia-theme");
    if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
  }, []);

  useEffect(() => {
    let active = true;
    let lastVersion = "";
    const checkVersion = async () => {
      try {
        const response = await fetch("/api/version", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json() as { version?: string };
        if (!active || !data.version) return;
        if (lastVersion && lastVersion !== data.version) setVersionUpdated(true);
        lastVersion = data.version;
        setAppVersion(data.version);
      } catch {
        // A versão atual permanece visível se a rede estiver indisponível.
      }
    };
    void checkVersion();
    const interval = window.setInterval(checkVersion, 30000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void checkVersion();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("meu-dia-theme", theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#17151f" : "#f7f6fa");
  }, [theme]);

  const loadData = useCallback(async (currentUser: User) => {
    if (!supabase) return;
    setLoadingData(true);
    setAppError("");
    const [taskResult,eventResult,projectResult,habitResult,noteResult]=await Promise.all([
      supabase.from("tasks").select("id,title,description,status,priority,due_at,starts_at").eq("user_id",currentUser.id).neq("status","cancelled").order("created_at",{ascending:false}),
      supabase.from("events").select("id,title,starts_at,ends_at,location,all_day").eq("user_id",currentUser.id).order("starts_at",{ascending:true}).limit(50),
      supabase.from("projects").select("id,name,description,status,color,target_date").eq("user_id",currentUser.id).order("created_at",{ascending:false}),
      supabase.from("habits").select("id,name,description,frequency,target_per_week,color,is_active").eq("user_id",currentUser.id).order("created_at",{ascending:false}),
      supabase.from("notes").select("id,title,content,color,is_pinned").eq("user_id",currentUser.id).order("is_pinned",{ascending:false}).order("updated_at",{ascending:false}),
    ]);
    const failures=[taskResult.error,eventResult.error,projectResult.error,habitResult.error,noteResult.error].filter(Boolean);
    if(failures.length)setAppError(failures.map(error=>error?.message).join(" · "));
    if(!taskResult.error)setTasks(taskResult.data??[]);
    if(!eventResult.error)setEvents(eventResult.data??[]);
    if(!projectResult.error)setProjects(projectResult.data??[]);
    if(!habitResult.error)setHabits(habitResult.data??[]);
    if(!noteResult.error)setNotes(noteResult.data??[]);
    setLoadingData(false);
  }, []);

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    let alive = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!alive) return;
      setUser(data.user);
      setAuthReady(true);
      if (data.user) void loadData(data.user);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
      if (!alive) return;
      setUser(session?.user ?? null);
      if (session?.user) void loadData(session.user);
      else { setTasks([]); setEvents([]); setProjects([]); setHabits([]); setNotes([]); }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [loadData]);

  const avatarPath = typeof user?.user_metadata?.avatar_path === "string" ? user.user_metadata.avatar_path : "";
  const avatarUrl = avatarPath && supabase ? supabase.storage.from("avatars").getPublicUrl(avatarPath).data.publicUrl : "";
  const completed = tasks.filter(task => task.status === "completed").length;
  const remaining = useMemo(() => tasks.filter(task => task.status !== "completed"), [tasks]);
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;

  async function handleAuth(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setAuthMessage("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/` } })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (result.error) setAuthMessage(result.error.message);
    else if (authMode === "signup" && !result.data.session) setAuthMessage("Conta criada. Verifique seu e-mail para confirmar o cadastro e depois entre no aplicativo.");
    else setAuthMessage("Acesso realizado com sucesso.");
    setAuthBusy(false);
  }

  async function resendConfirmation() {
    if (!supabase || !email.trim()) { setAuthMessage("Informe seu e-mail para reenviar a confirmação."); return; }
    setAuthBusy(true); setAuthMessage("");
    const { error } = await supabase.auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: `${window.location.origin}/` } });
    setAuthMessage(error ? error.message : "Se houver um cadastro pendente para este e-mail, enviaremos uma nova confirmação.");
    setAuthBusy(false);
  }

  async function requestPasswordReset() {
    if (!supabase || !email.trim()) { setAuthMessage("Informe seu e-mail para receber o link de recuperação."); return; }
    setAuthBusy(true); setAuthMessage("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/` });
    setAuthMessage(error ? error.message : "Se o e-mail estiver cadastrado, você receberá as instruções para redefinir a senha.");
    setAuthBusy(false);
  }

  async function saveNewPassword(e: FormEvent) {
    e.preventDefault();
    if (!supabase || newPassword.length < 6) { setAuthMessage("A nova senha deve ter pelo menos 6 caracteres."); return; }
    setAuthBusy(true); setAuthMessage("");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) setAuthMessage(error.message);
    else { setRecoveryMode(false); setNewPassword(""); setAuthMessage("Senha alterada com sucesso. Você já pode continuar."); }
    setAuthBusy(false);
  }

  async function addTask(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !newTask.trim()) return;
    const { data, error } = await supabase.from("tasks").insert({ user_id: user.id, title: newTask.trim(), status: "pending", priority: "medium" }).select("id,title,description,status,priority,due_at,starts_at").single();
    if (error) { setAppError(error.message); return; }
    setTasks(current => [data, ...current]); setNewTask(""); setShowForm(false);
  }

  async function addEvent(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !newEventTitle.trim() || !newEventStart) return;
    setSavingEvent(true);
    setAppError("");
    const { data, error } = await supabase.from("events").insert({
      user_id: user.id,
      title: newEventTitle.trim(),
      starts_at: new Date(newEventStart).toISOString(),
      location: newEventLocation.trim() || null,
      all_day: false,
    }).select("id,title,starts_at,ends_at,location,all_day").single();
    if (error) {
      setAppError(error.message);
      setSavingEvent(false);
      return;
    }
    setEvents(current => [...current, data].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()).slice(0, 4));
    setNewEventTitle("");
    setNewEventStart("");
    setNewEventLocation("");
    setShowEventForm(false);
    setSavingEvent(false);
  }

  async function toggleTask(task: TaskRow) {
    if (!supabase) return;
    const nextStatus = task.status === "completed" ? "pending" : "completed";
    const { error } = await supabase.from("tasks").update({ status: nextStatus, completed_at: nextStatus === "completed" ? new Date().toISOString() : null }).eq("id", task.id);
    if (error) { setAppError(error.message); return; }
    setTasks(current => current.map(item => item.id === task.id ? { ...item, status: nextStatus } : item));
  }


  async function createProject(e:FormEvent){e.preventDefault();if(!supabase||!user||!newProject.trim())return;const {data,error}=await supabase.from("projects").insert({user_id:user.id,name:newProject.trim(),description:newProjectDescription.trim()||null,status:newProjectStatus,target_date:newProjectTargetDate||null}).select("id,name,description,status,color,target_date").single();if(error){setAppError(error.message);return;}setProjects(v=>[data,...v]);setNewProject("");setNewProjectDescription("");setNewProjectTargetDate("");setNewProjectStatus("active");}
  async function deleteProject(p:ProjectRow){if(!supabase||!user||!window.confirm("Excluir projeto "+p.name+"?"))return;const {error}=await supabase.from("projects").delete().eq("id",p.id).eq("user_id",user.id);if(error){setAppError(error.message);return;}setProjects(v=>v.filter(x=>x.id!==p.id));}
  async function createHabit(e:FormEvent){e.preventDefault();if(!supabase||!user||!newHabit.trim())return;const {data,error}=await supabase.from("habits").insert({user_id:user.id,name:newHabit.trim(),frequency:"daily",target_per_week:7,is_active:true}).select("id,name,description,frequency,target_per_week,color,is_active").single();if(error){setAppError(error.message);return;}setHabits(v=>[data,...v]);setNewHabit("");}
  async function toggleHabit(h:HabitRow){if(!supabase||!user)return;const {error}=await supabase.from("habits").update({is_active:!h.is_active}).eq("id",h.id).eq("user_id",user.id);if(error){setAppError(error.message);return;}setHabits(v=>v.map(x=>x.id===h.id?{...x,is_active:!h.is_active}:x));}
  async function deleteHabit(h:HabitRow){if(!supabase||!user||!window.confirm("Excluir hábito "+h.name+"?"))return;const {error}=await supabase.from("habits").delete().eq("id",h.id).eq("user_id",user.id);if(error){setAppError(error.message);return;}setHabits(v=>v.filter(x=>x.id!==h.id));}
  async function createNote(e:FormEvent){e.preventDefault();if(!supabase||!user||!newNoteTitle.trim())return;const {data,error}=await supabase.from("notes").insert({user_id:user.id,title:newNoteTitle.trim(),content:newNoteContent.trim(),is_pinned:false}).select("id,title,content,color,is_pinned").single();if(error){setAppError(error.message);return;}setNotes(v=>[data,...v]);setNewNoteTitle("");setNewNoteContent("");}
  async function deleteNote(n:NoteRow){if(!supabase||!user||!window.confirm("Excluir nota "+n.title+"?"))return;const {error}=await supabase.from("notes").delete().eq("id",n.id).eq("user_id",user.id);if(error){setAppError(error.message);return;}setNotes(v=>v.filter(x=>x.id!==n.id));}
  async function deleteTask(t:TaskRow){if(!supabase||!user||!window.confirm("Excluir tarefa "+t.title+"?"))return;const {error}=await supabase.from("tasks").delete().eq("id",t.id).eq("user_id",user.id);if(error){setAppError(error.message);return;}setTasks(v=>v.filter(x=>x.id!==t.id));}
  async function deleteEvent(ev:EventRow){if(!supabase||!user||!window.confirm("Excluir compromisso "+ev.title+"?"))return;const {error}=await supabase.from("events").delete().eq("id",ev.id).eq("user_id",user.id);if(error){setAppError(error.message);return;}setEvents(v=>v.filter(x=>x.id!==ev.id));}


  function editTask(t:TaskRow){setEditingTaskId(t.id);setEditingTaskTitle(t.title);setEditingTaskDescription(t.description??"");setEditingTaskDue(t.due_at?new Date(new Date(t.due_at).getTime()-new Date(t.due_at).getTimezoneOffset()*60000).toISOString().slice(0,16):"");setAppError("");}
  async function saveTaskEdit(t:TaskRow){if(!supabase||!user||!editingTaskTitle.trim())return;setSavingTask(true);setAppError("");const title=editingTaskTitle.trim();const description=editingTaskDescription.trim()||null;const due_at=editingTaskDue?new Date(editingTaskDue).toISOString():null;const {error}=await supabase.from("tasks").update({title,description,due_at}).eq("id",t.id).eq("user_id",user.id);setSavingTask(false);if(error){setAppError(error.message);return;}setTasks(v=>v.map(x=>x.id===t.id?{...x,title,description,due_at}:x));setEditingTaskId(null);setEditingTaskTitle("");setEditingTaskDescription("");setEditingTaskDue("");}
  function editEvent(ev:EventRow){setEditingEventId(ev.id);setEditingEventTitle(ev.title);setEditingEventStart(new Date(new Date(ev.starts_at).getTime()-new Date(ev.starts_at).getTimezoneOffset()*60000).toISOString().slice(0,16));setEditingEventLocation(ev.location??"");setAppError("");}
  async function saveEventEdit(ev:EventRow){if(!supabase||!user||!editingEventTitle.trim()||!editingEventStart)return;setSavingInline(true);const title=editingEventTitle.trim();const starts_at=new Date(editingEventStart).toISOString();const location=editingEventLocation.trim()||null;const {error}=await supabase.from("events").update({title,starts_at,location}).eq("id",ev.id).eq("user_id",user.id);setSavingInline(false);if(error){setAppError(error.message);return;}setEvents(v=>v.map(x=>x.id===ev.id?{...x,title,starts_at,location}:x).sort((a,b)=>new Date(a.starts_at).getTime()-new Date(b.starts_at).getTime()));setEditingEventId(null);}
  async function saveProjectEdit(p:ProjectRow){if(!supabase||!user||!editingProjectName.trim())return;setSavingInline(true);setAppError("");const name=editingProjectName.trim();const description=editingProjectDescription.trim()||null;const target_date=editingProjectTargetDate||null;const status=editingProjectStatus;const {error}=await supabase.from("projects").update({name,description,target_date,status}).eq("id",p.id).eq("user_id",user.id);setSavingInline(false);if(error){setAppError(error.message);return;}setProjects(v=>v.map(x=>x.id===p.id?{...x,name,description,target_date,status}:x));setEditingProjectId(null);}
  async function saveHabitEdit(h:HabitRow){if(!supabase||!user||!editingHabitName.trim())return;setSavingInline(true);const name=editingHabitName.trim();const {error}=await supabase.from("habits").update({name}).eq("id",h.id).eq("user_id",user.id);setSavingInline(false);if(error){setAppError(error.message);return;}setHabits(v=>v.map(x=>x.id===h.id?{...x,name}:x));setEditingHabitId(null);}
  function editNote(n:NoteRow){setEditingNoteId(n.id);setEditingNoteTitle(n.title);setEditingNoteContent(n.content??"");setAppError("");}
  async function saveNoteEdit(n:NoteRow){if(!supabase||!user||!editingNoteTitle.trim())return;setSavingNote(true);setAppError("");const title=editingNoteTitle.trim();const content=editingNoteContent;const {error}=await supabase.from("notes").update({title,content}).eq("id",n.id).eq("user_id",user.id);setSavingNote(false);if(error){setAppError(error.message);return;}setNotes(v=>v.map(x=>x.id===n.id?{...x,title,content}:x));setEditingNoteId(null);setEditingNoteTitle("");setEditingNoteContent("");}

  async function uploadAvatar(file: File | null) {
    if (!supabase || !user || !file) return;
    setAvatarNotice("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setAvatarNotice("Escolha uma imagem JPG, PNG ou WebP."); return; }
    if (file.size > 5 * 1024 * 1024) { setAvatarNotice("A imagem recortada excedeu 5 MB."); return; }
    setUploadingAvatar(true);
    const nextPath = `${user.id}/${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage.from("avatars").upload(nextPath, file, { contentType: "image/jpeg", cacheControl: "3600", upsert: false });
    if (uploadError) { setAvatarNotice(uploadError.message); setUploadingAvatar(false); return; }
    const { data, error: profileError } = await supabase.auth.updateUser({ data: { avatar_path: nextPath } });
    if (profileError || !data.user) { await supabase.storage.from("avatars").remove([nextPath]); setAvatarNotice(profileError?.message ?? "Não foi possível atualizar o perfil."); setUploadingAvatar(false); return; }
    setUser(data.user);
    if (avatarPath) await supabase.storage.from("avatars").remove([avatarPath]);
    setAvatarNotice("Foto de perfil atualizada.");
    setUploadingAvatar(false);
  }

  function openAvatarCrop(file: File | null) {
    if (!file) return;
    setAvatarNotice("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setAvatarNotice("Escolha uma imagem JPG, PNG ou WebP."); return; }
    if (file.size > 15 * 1024 * 1024) { setAvatarNotice("A imagem original deve ter no máximo 15 MB."); return; }
    setCropZoom(1); setCropX(50); setCropY(50);
    setCropSource(URL.createObjectURL(file));
  }

  async function saveAvatarCrop() {
    if (!cropSource) return;
    setUploadingAvatar(true);
    try {
      const image = new Image(); image.src = cropSource; await image.decode();
      const side = Math.min(image.naturalWidth, image.naturalHeight) / cropZoom;
      const sx = (image.naturalWidth - side) * (cropX / 100);
      const sy = (image.naturalHeight - side) * (cropY / 100);
      const canvas = document.createElement("canvas"); canvas.width = 640; canvas.height = 640;
      const context = canvas.getContext("2d"); if (!context) throw new Error("Não foi possível preparar o recorte.");
      context.imageSmoothingEnabled = true; context.imageSmoothingQuality = "high";
      context.drawImage(image, sx, sy, side, side, 0, 0, 640, 640);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Falha ao gerar a imagem.")), "image/jpeg", 0.9));
      const croppedFile = new File([blob], "foto-perfil.jpg", { type: "image/jpeg" });
      await uploadAvatar(croppedFile);
      URL.revokeObjectURL(cropSource); setCropSource("");
    } catch (error) { setAvatarNotice(error instanceof Error ? error.message : "Não foi possível recortar a imagem."); setUploadingAvatar(false); }
  }

  async function signOut() { if (supabase) await supabase.auth.signOut(); }

  if (!authReady) return <main className="auth-screen"><div className="auth-card">Carregando seu espaço...</div></main>;
  if (!supabase) return <main className="auth-screen"><div className="auth-card"><div className="brand auth-brand"><span className="brand-mark">m</span><span>meu dia<span className="brand-dot">.</span></span></div><InstallAppButton /><h1>Configuração pendente</h1><p>As variáveis de conexão do Supabase ainda não estão disponíveis neste ambiente da Vercel.</p></div></main>;
  if (recoveryMode) return <main className="auth-screen"><form className="auth-card" onSubmit={saveNewPassword}><div className="brand auth-brand"><span className="brand-mark">m</span><span>meu dia<span className="brand-dot">.</span></span></div><p className="eyebrow">RECUPERAÇÃO DE ACESSO</p><h1>Crie uma nova senha</h1><p className="auth-subtitle">Escolha uma senha com pelo menos 6 caracteres.</p><label htmlFor="new-password">Nova senha</label><input id="new-password" type="password" autoComplete="new-password" minLength={6} required value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" /><button className="primary-button auth-submit" disabled={authBusy}>{authBusy ? "Salvando..." : "Alterar senha"}</button>{authMessage && <p className="form-message" role="status">{authMessage}</p>}</form></main>;
  if (!user) return <main className="auth-screen"><form className="auth-card" onSubmit={handleAuth}><div className="brand auth-brand"><span className="brand-mark">m</span><span>meu dia<span className="brand-dot">.</span></span></div><p className="eyebrow">SEU ESPAÇO, NO SEU RITMO</p><h1>{authMode === "login" ? "Bem-vinda de volta" : "Crie sua conta"}</h1><p className="auth-subtitle">Organize tarefas, compromissos e projetos em um só lugar.</p><label htmlFor="email">E-mail</label><input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="voce@email.com" /><label htmlFor="password">Senha</label><input id="password" type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" /><button className="primary-button auth-submit" disabled={authBusy}>{authBusy ? "Aguarde..." : authMode === "login" ? "Entrar" : "Criar conta"}</button>{authMessage && <p className="form-message" role="status">{authMessage}</p>}{authMode === "login" && <div className="auth-help"><button type="button" onClick={() => void requestPasswordReset()}>Esqueci minha senha</button><button type="button" onClick={() => void resendConfirmation()}>Reenviar e-mail de confirmação</button></div>}<p className="auth-switch">{authMode === "login" ? "Ainda não tem uma conta?" : "Já possui uma conta?"} <button type="button" onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setAuthMessage(""); }}>{authMode === "login" ? "Criar conta" : "Fazer login"}</button></p></form></main>;

  const greeting = new Date().getHours() < 12 ? "Bom dia" : new Date().getHours() < 18 ? "Boa tarde" : "Boa noite";
  const openTasks = tasks.filter(task => task.status !== "completed");
  const nextTask = openTasks[0];

  return <main className={`app-shell life-shell ${focusMode ? "focus-active" : ""}`} data-theme={theme}>
    <header className="life-header">
      <div className="header-brand-group"><a className="life-brand" href="#" aria-label="Meu Dia início"><span className="life-mark">m</span><span>meu dia<span className="brand-dot">.</span></span></a></div>
      <div className="header-actions"><button type="button" className="theme-toggle" onClick={() => setTheme(current => current === "light" ? "dark" : "light")} aria-label={theme === "light" ? "Ativar tema escuro" : "Ativar tema claro"} title={theme === "light" ? "Ativar tema escuro" : "Ativar tema claro"}>{theme === "light" ? "☾" : "☀"}</button><InstallAppButton /><button className="profile-chip" onClick={() => setActiveTab("mais")} aria-label="Abrir perfil">{avatarUrl ? <img className="avatar-photo avatar-photo-header" src={avatarUrl} alt="Foto do perfil" /> : <span className="avatar">{(user.email?.[0] ?? "U").toUpperCase()}</span>}</button></div>
    </header>

    <div className="life-content">
      {appError && <p className="form-message error-message">{appError}</p>}
      {activeTab === "agora" && <>
        <section className="hero-intro">
          <div className="home-welcome"><div className="home-welcome-avatar">{avatarUrl ? <img className="home-identity-photo" src={avatarUrl} alt="Foto de Jessica Barboza" /> : <span className="home-identity-fallback">J</span>}</div><div className="home-welcome-copy"><p className="eyebrow">{dateLabel}</p><h1>{greeting}, <span>Jessica.</span><br/>vamos com calma.</h1></div><p className="hero-subtitle">Um dia de cada vez. Escolha o que merece sua atenção.</p></div>
          <div className="day-orbit" style={{"--progress":`${progress*3.6}deg`} as React.CSSProperties}><div className="orbit-inner"><strong>{progress}%</strong><small>do dia</small></div></div>
        </section>
        <section className="daily-summary">
          <div><span className="summary-label">SEU RITMO HOJE</span><strong>{completed}<small>/{tasks.length}</small></strong><span className="summary-caption">tarefas concluídas</span></div>
          <div className="summary-divider" />
          <div><span className="summary-label">NA FILA</span><strong>{remaining.length}</strong><span className="summary-caption">para resolver</span></div>
          <div className="summary-divider" />
          <div><span className="summary-label">AGENDA</span><strong>{events.length}</strong><span className="summary-caption">próximos eventos</span></div>
        </section>
        <section className="focus-card">
          <div className="section-kicker"><span>✦</span> SEU FOCO ATUAL</div>
          {nextTask ? <><h2>{nextTask.title}</h2><p>{nextTask.description || "Uma pequena ação já é um avanço."}</p><div className="focus-actions"><button className="button-light" onClick={() => void toggleTask(nextTask)}>Concluir tarefa <span>✓</span></button><button className="quiet-button" onClick={() => setActiveTab("fazer")}>Ver todas</button></div></> : <><h2>Espaço livre para começar.</h2><p>Adicione uma tarefa e transforme sua intenção em ação.</p><button className="button-light" onClick={() => {setActiveTab("fazer");setShowForm(true);}}>＋ Criar primeira tarefa</button></>}
          <div className="focus-glow" />
        </section>
        <div className="section-heading"><div><span className="section-kicker">AO LONGO DO DIA</span><h2>Seu próximo passo</h2></div><button className="quiet-button" onClick={() => setActiveTab("planejar")}>Ver agenda <span>↗</span></button></div>
        <section className="timeline-card">
          {events.length ? events.slice(0,3).map((event,index)=><div className="timeline-row" key={event.id}><div className="timeline-time">{new Intl.DateTimeFormat("pt-BR",{hour:"2-digit",minute:"2-digit"}).format(new Date(event.starts_at))}</div><div className={`timeline-marker ${index===0?"current":""}`} /><div className="timeline-detail"><strong>{event.title}</strong><small>{event.location || "Compromisso agendado"}</small></div><span className="timeline-date">{new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"short"}).format(new Date(event.starts_at))}</span></div>) : <div className="timeline-empty"><span>◷</span><div><strong>Nenhum compromisso próximo</strong><small>Seu tempo está livre. Aproveite para planejar.</small></div><button onClick={() => setActiveTab("planejar")}>Adicionar</button></div>}
        </section>
        <button className="capture-card" onClick={() => {setActiveTab("fazer");setShowForm(true);}}><span className="capture-icon">＋</span><span><strong>Capturar uma tarefa</strong><small>Tire uma ideia da cabeça e coloque no papel.</small></span><span className="capture-arrow">↗</span></button>
      </>}

      {activeTab === "planejar" && <>
        <section className="page-intro"><p className="eyebrow">ORGANIZE COM INTENÇÃO</p><h1>Planejar<span>.</span></h1><p>Visualize seus compromissos e prepare os próximos passos.</p></section>
        <section className="planner-actions"><button className="action-tile" onClick={() => setShowEventForm(v=>!v)}><span>▦</span><strong>Novo compromisso</strong><small>Reserve um horário</small></button><button className="action-tile" onClick={() => {setActiveTab("fazer");setShowForm(true);}}><span>✓</span><strong>Nova tarefa</strong><small>Defina uma entrega</small></button></section>
        {showEventForm && <form className="life-form" onSubmit={addEvent}><h3>Novo compromisso</h3><input required value={newEventTitle} onChange={e=>setNewEventTitle(e.target.value)} placeholder="Nome do compromisso"/><input required type="datetime-local" value={newEventStart} onChange={e=>setNewEventStart(e.target.value)}/><input value={newEventLocation} onChange={e=>setNewEventLocation(e.target.value)} placeholder="Local (opcional)"/><div className="form-actions"><button className="button-primary" disabled={savingEvent}>{savingEvent?"Salvando...":"Salvar compromisso"}</button><button type="button" className="quiet-button" onClick={()=>setShowEventForm(false)}>Cancelar</button></div></form>}
        <section className="content-panel"><div className="section-heading"><div><span className="section-kicker">AGENDA</span><h2>Próximos compromissos</h2></div><span className="count-pill">{events.length}</span></div>{events.length ? events.map(event=><div className="planner-event-wrap" key={event.id}>{editingEventId===event.id?<div className="unified-editor"><div className="editor-heading"><strong>Editar compromisso</strong><span>Atualize os detalhes da agenda</span></div><label>Nome do compromisso</label><input value={editingEventTitle} onChange={e=>setEditingEventTitle(e.target.value)} required/><label>Data e horário</label><input type="datetime-local" value={editingEventStart} onChange={e=>setEditingEventStart(e.target.value)} required/><label>Local</label><input value={editingEventLocation} onChange={e=>setEditingEventLocation(e.target.value)} placeholder="Opcional"/><div className="unified-editor-actions"><button type="button" className="quiet-button" onClick={()=>setEditingEventId(null)}>Cancelar</button><button type="button" className="button-primary" disabled={savingInline||!editingEventTitle.trim()||!editingEventStart} onClick={()=>void saveEventEdit(event)}>{savingInline?"Salvando...":"Salvar alterações"}</button></div></div>:<div className="planner-event"><div className="event-day">{new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"short"}).format(new Date(event.starts_at))}</div><div><strong>{event.title}</strong><small>{new Intl.DateTimeFormat("pt-BR",{hour:"2-digit",minute:"2-digit"}).format(new Date(event.starts_at))}{event.location? " · "+event.location:""}</small></div><button className="quiet-button" onClick={()=>editEvent(event)}>Editar</button><button className="quiet-button" onClick={()=>void deleteEvent(event)}>Excluir</button></div>}</div>) : <div className="empty-copy">Sua agenda está tranquila por enquanto.</div>}</section>
      </>}

      {activeTab === "fazer" && <>
        <section className="page-intro"><p className="eyebrow">MENOS ABAS, MAIS AÇÃO</p><h1>Fazer<span>.</span></h1><p>Concentre-se em uma coisa de cada vez.</p></section>
        <div className="task-toolbar"><div><strong>{remaining.length} tarefas abertas</strong><small>{completed} concluídas até agora</small></div><button className="button-primary" onClick={()=>setShowForm(v=>!v)}>＋ Nova tarefa</button></div>
        {showForm && <form className="life-form inline-form" onSubmit={addTask}><input autoFocus value={newTask} onChange={e=>setNewTask(e.target.value)} placeholder="O que precisa ser feito?"/><div className="form-actions"><button className="button-primary" type="submit">Adicionar tarefa</button><button className="quiet-button" type="button" onClick={()=>setShowForm(false)}>Cancelar</button></div></form>}
        <section className="content-panel task-worklist"><div className="section-heading"><div><span className="section-kicker">LISTA DE EXECUÇÃO</span><h2>Suas tarefas</h2></div><button className={`focus-toggle ${focusMode?"selected":""}`} onClick={()=>setFocusMode(v=>!v)}>{focusMode?"Sair do foco":"Modo foco"} <span>◎</span></button></div>
          {loadingData?<div className="empty-copy">Carregando tarefas...</div>:focusMode && remaining.length===0?<div className="empty-copy">Todas as tarefas foram concluídas. Seu foco está livre por enquanto.</div>:focusMode?<><div className="focus-session-note">MODO FOCO ATIVO · UMA TAREFA POR VEZ</div>{remaining.slice(0,1).map(task=><div className="work-task focus-single-task" key={task.id}><button className="task-check" onClick={()=>void toggleTask(task)} aria-label="Concluir tarefa"> </button><div className="work-task-copy"><strong>{task.title}</strong><small>{task.due_at? "Prazo "+new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(task.due_at)):"Sem prazo definido"}</small></div><span className={`priority-tag ${task.priority}`}>{priorityLabel[task.priority]}</span></div>)}<p className="focus-next-hint">Ao concluir esta tarefa, a próxima aparecerá automaticamente.</p></>:tasks.length?tasks.map(task=><div className={`work-task-wrap ${task.status==="completed"?"done":""}`} key={task.id}>{editingTaskId===task.id?<div className="task-editor"><label>Nome da tarefa</label><input value={editingTaskTitle} onChange={e=>setEditingTaskTitle(e.target.value)} placeholder="O que precisa ser feito?" required/><label>Descrição</label><textarea value={editingTaskDescription} onChange={e=>setEditingTaskDescription(e.target.value)} placeholder="Detalhes, instruções ou observações..." rows={3}/><label>Prazo</label><input type="datetime-local" value={editingTaskDue} onChange={e=>setEditingTaskDue(e.target.value)}/><div className="task-editor-actions"><button type="button" className="quiet-button" onClick={()=>{setEditingTaskId(null);setEditingTaskTitle("");setEditingTaskDescription("");setEditingTaskDue("");}}>Cancelar</button><button type="button" className="button-primary" disabled={savingTask||!editingTaskTitle.trim()} onClick={()=>void saveTaskEdit(task)}>{savingTask?"Salvando...":"Salvar alterações"}</button></div></div>:<div className={`work-task ${task.status==="completed"?"done":""}`}><button className="task-check" onClick={()=>void toggleTask(task)} aria-label={task.status==="completed"?"Reabrir tarefa":"Concluir tarefa"}>{task.status==="completed"?"✓":""}</button><div className="work-task-copy"><strong>{task.title}</strong>{task.description&&<small className="task-description">{task.description}</small>}<small>{task.due_at? "Prazo "+new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(task.due_at)):"Sem prazo definido"}</small></div><span className={`priority-tag ${task.priority}`}>{priorityLabel[task.priority]}</span><button className="quiet-button" onClick={()=>editTask(task)} aria-label="Editar detalhes da tarefa">✎</button><button className="quiet-button" onClick={()=>void deleteTask(task)} aria-label="Excluir tarefa">×</button></div>}</div>):<div className="empty-copy">Você ainda não tem tarefas. Crie uma para começar.</div>}
          
        </section>
      </>}

      {activeTab === "evoluir" && <>
        <section className="page-intro"><p className="eyebrow">CONSISTÊNCIA ANTES DA PRESSA</p><h1>Evoluir<span>.</span></h1><p>Acompanhe o progresso construído com pequenas ações.</p></section>
        <section className="evolution-hero"><span className="section-kicker">SEU PROGRESSO GERAL</span><strong>{progress}<small>%</small></strong><div className="progress-track"><div className="progress-fill" style={{width:`${progress}%`}}/></div><p>{completed} de {tasks.length} tarefas concluídas.</p></section>
        <div className="evolution-grid"><article><span>✓</span><strong>{completed}</strong><small>Conquistas registradas</small></article><article><span>◷</span><strong>{remaining.length}</strong><small>Próximas oportunidades</small></article><article><span>▦</span><strong>{events.length}</strong><small>Compromissos futuros</small></article></div>
        <section className="content-panel"><span className="section-kicker">UMA NOTA PARA HOJE</span><h2>Progresso não precisa ser perfeito.</h2><p className="evolution-note">O importante é manter um ritmo possível. Revise suas prioridades, celebre o que concluiu e ajuste o que ficou para depois.</p></section>
      </>}

      {activeTab === "mais" && extraSection === "projects" && <>
        <section className="page-intro"><p className="eyebrow">ACOMPANHE SUAS ENTREGAS</p><h1>Projetos<span>.</span></h1><p>Organize iniciativas em andamento.</p></section><button className="quiet-button" onClick={()=>setExtraSection("menu")}>← Voltar</button>
        <section className="project-create-card"><div className="project-create-heading"><span className="project-kicker">NOVO ESPAÇO DE TRABALHO</span><h2>Comece um projeto</h2><p>Registre o objetivo e os detalhes para acompanhar sua evolução.</p></div><form className="project-form" onSubmit={createProject}><label>Nome do projeto</label><input value={newProject} onChange={e=>setNewProject(e.target.value)} placeholder="Ex.: Reforma, estudos, viagem..." required/><label>Descrição</label><textarea value={newProjectDescription} onChange={e=>setNewProjectDescription(e.target.value)} placeholder="O que você pretende realizar? Adicione contexto, etapas ou informações importantes." rows={4}/><div className="project-form-grid"><div><label>Data-alvo</label><input type="date" value={newProjectTargetDate} onChange={e=>setNewProjectTargetDate(e.target.value)}/></div><div><label>Situação inicial</label><select value={newProjectStatus} onChange={e=>setNewProjectStatus(e.target.value)}><option value="active">Em andamento</option><option value="paused">Pausado</option><option value="completed">Concluído</option><option value="archived">Arquivado</option></select></div></div><button className="button-primary">＋ Criar projeto</button></form></section>
        <section className="project-list-section"><div className="project-list-heading"><div><span className="project-kicker">SEU PAINEL</span><h2>Seus projetos</h2></div><span>{projects.length} {projects.length===1?"projeto":"projetos"}</span></div>{projects.length?projects.map(p=><article className="project-card" key={p.id}>{editingProjectId===p.id?<div className="unified-editor project-editor"><div className="editor-heading"><strong>Editar projeto</strong><span>Atualize as informações e mantenha seu planejamento em dia.</span></div><label>Nome do projeto</label><input value={editingProjectName} onChange={e=>setEditingProjectName(e.target.value)} required/><label>Descrição completa</label><textarea value={editingProjectDescription} onChange={e=>setEditingProjectDescription(e.target.value)} placeholder="Descreva o objetivo, contexto, etapas ou observações do projeto..." rows={6}/><div className="project-form-grid"><div><label>Data-alvo</label><input type="date" value={editingProjectTargetDate} onChange={e=>setEditingProjectTargetDate(e.target.value)}/></div><div><label>Situação</label><select value={editingProjectStatus} onChange={e=>setEditingProjectStatus(e.target.value)}><option value="active">Em andamento</option><option value="paused">Pausado</option><option value="completed">Concluído</option><option value="archived">Arquivado</option></select></div></div><div className="unified-editor-actions"><button type="button" className="quiet-button" onClick={()=>setEditingProjectId(null)}>Cancelar</button><button type="button" className="button-primary" disabled={savingInline||!editingProjectName.trim()} onClick={()=>void saveProjectEdit(p)}>{savingInline?"Salvando...":"Salvar projeto"}</button></div></div>:<><div className="project-card-top"><span className="project-symbol">◆</span><span className={`project-status status-${p.status}`}>{p.status==="active"?"Em andamento":p.status==="paused"?"Pausado":p.status==="completed"?"Concluído":"Arquivado"}</span></div><h3>{p.name}</h3><p className="project-description">{p.description||"Adicione uma descrição para registrar o objetivo deste projeto."}</p><div className="project-card-meta">{p.target_date?<span>◷ Data-alvo: {new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"short",year:"numeric"}).format(new Date(p.target_date+"T12:00:00"))}</span>:<span>Sem data-alvo</span>}</div><div className="project-card-actions"><button type="button" className="quiet-button" onClick={()=>{setEditingProjectId(p.id);setEditingProjectName(p.name);setEditingProjectDescription(p.description??"");setEditingProjectTargetDate(p.target_date??"");setEditingProjectStatus(p.status);setAppError("");}}>Editar projeto</button><button type="button" className="quiet-button" onClick={()=>void deleteProject(p)}>Excluir</button></div></>}</article>):<div className="empty-copy project-empty">Nenhum projeto cadastrado. Crie o primeiro acima.</div>}</section>
      </>}
      {activeTab === "mais" && extraSection === "habits" && <>
        <section className="page-intro"><p className="eyebrow">PEQUENAS AÇÕES, GRANDES MUDANÇAS</p><h1>Hábitos<span>.</span></h1><p>Gerencie hábitos que deseja cultivar.</p></section><button className="quiet-button" onClick={()=>setExtraSection("menu")}>← Voltar</button>
        <form className="life-form" onSubmit={createHabit}><h3>Novo hábito diário</h3><input value={newHabit} onChange={e=>setNewHabit(e.target.value)} placeholder="Ex.: Ler por 15 minutos" required/><button className="button-primary">Criar hábito</button></form>
        <section className="content-panel">{habits.length?habits.map(h=><div className="planner-event-wrap" key={h.id}>{editingHabitId===h.id?<div className="unified-editor"><div className="editor-heading"><strong>Editar hábito</strong><span>Deixe sua rotina fácil de reconhecer.</span></div><label>Nome do hábito</label><input value={editingHabitName} onChange={e=>setEditingHabitName(e.target.value)} required/><div className="unified-editor-actions"><button type="button" className="quiet-button" onClick={()=>setEditingHabitId(null)}>Cancelar</button><button type="button" className="button-primary" disabled={savingInline||!editingHabitName.trim()} onClick={()=>void saveHabitEdit(h)}>{savingInline?"Salvando...":"Salvar alterações"}</button></div></div>:<div className="planner-event"><div className="event-day">↻</div><div><strong>{h.name}</strong><small>{h.is_active?"Ativo · Diário":"Pausado"}</small></div><button className="quiet-button" onClick={()=>{setEditingHabitId(h.id);setEditingHabitName(h.name);}}>Editar</button><button className="quiet-button" onClick={()=>void toggleHabit(h)}>{h.is_active?"Pausar":"Ativar"}</button><button className="quiet-button" onClick={()=>void deleteHabit(h)}>Excluir</button></div>}</div>):<div className="empty-copy">Nenhum hábito cadastrado.</div>}</section>
      </>}
      {activeTab === "mais" && extraSection === "notes" && <>
        <section className="page-intro"><p className="eyebrow">IDEIAS QUE MERECEM SER GUARDADAS</p><h1>Notas<span>.</span></h1><p>Registre lembretes e pensamentos.</p></section><button className="quiet-button" onClick={()=>setExtraSection("menu")}>← Voltar</button>
        <form className="life-form" onSubmit={createNote}><h3>Nova nota</h3><input value={newNoteTitle} onChange={e=>setNewNoteTitle(e.target.value)} placeholder="Título da nota" required/><textarea value={newNoteContent} onChange={e=>setNewNoteContent(e.target.value)} placeholder="Escreva sua nota..." rows={4}/><button className="button-primary">Salvar nota</button></form>
        <section className="content-panel">{notes.length?notes.map(n=><article className="note-item" key={n.id}>{editingNoteId===n.id?<div className="note-editor"><label>Título</label><input value={editingNoteTitle} onChange={e=>setEditingNoteTitle(e.target.value)} placeholder="Título da nota" required/><label>Texto da nota</label><textarea value={editingNoteContent} onChange={e=>setEditingNoteContent(e.target.value)} placeholder="Escreva o conteúdo completo da sua nota..." rows={7}/><div className="note-editor-actions"><button type="button" className="quiet-button" onClick={()=>{setEditingNoteId(null);setEditingNoteTitle("");setEditingNoteContent("");}}>Cancelar</button><button type="button" className="button-primary" disabled={savingNote||!editingNoteTitle.trim()} onClick={()=>void saveNoteEdit(n)}>{savingNote?"Salvando...":"Salvar alterações"}</button></div></div>:<><div className="note-item-copy"><strong>{n.title}</strong><p>{n.content}</p></div><button type="button" className="quiet-button" onClick={()=>editNote(n)}>Editar</button><button type="button" className="quiet-button" onClick={()=>void deleteNote(n)}>Excluir</button></>}</article>):<div className="empty-copy">Nenhuma nota salva.</div>}</section>
      </>}
      {activeTab === "mais" && extraSection === "menu" && <>
        <section className="page-intro more-intro"><p className="eyebrow">MEU ESPAÇO</p><h1>Mais<span>.</span></h1><p>Suas ferramentas e configurações.</p></section>

        <section className="more-section">
          <div className="more-section-title"><h2>Organização</h2><span>SEU DIA, DO SEU JEITO</span></div>
          <div className="more-list">
            <button className="more-row" onClick={()=>setExtraSection("projects")}><span className="more-row-icon more-projects">▧</span><span className="more-row-text"><strong>Projetos</strong><small>Suas iniciativas e entregas</small></span><span className="more-row-count">{projects.length}</span><span className="more-row-arrow">›</span></button>
            <button className="more-row" onClick={()=>setExtraSection("habits")}><span className="more-row-icon more-habits">↻</span><span className="more-row-text"><strong>Hábitos</strong><small>Rotinas que deseja cultivar</small></span><span className="more-row-count">{habits.length}</span><span className="more-row-arrow">›</span></button>
            <button className="more-row" onClick={()=>setExtraSection("notes")}><span className="more-row-icon more-notes">▤</span><span className="more-row-text"><strong>Notas</strong><small>Ideias e lembretes salvos</small></span><span className="more-row-count">{notes.length}</span><span className="more-row-arrow">›</span></button>
          </div>
        </section>

        <section className="more-section">
          <div className="more-section-title"><h2>Aplicativo</h2><span>PERSONALIZE SUA EXPERIÊNCIA</span></div>
          <div className="more-list">
            <div className="more-row more-static"><span className="more-row-icon more-appearance">◐</span><span className="more-row-text"><strong>Aparência</strong><small>{theme === "dark" ? "Modo escuro ativado" : "Modo claro ativado"}</small></span><button type="button" className="more-row-action" onClick={() => setTheme(current => current === "light" ? "dark" : "light")}>{theme === "light" ? "Escuro" : "Claro"}</button></div>
            <div className="more-row more-static"><span className="more-row-icon more-install">↓</span><span className="more-row-text"><strong>Instalar aplicativo</strong><small>Adicione à tela inicial</small></span><InstallAppButton/></div>
            <div className="more-row more-static"><span className="more-row-icon more-privacy">◇</span><span className="more-row-text"><strong>Privacidade</strong><small>Seus dados ficam protegidos</small></span><span className="more-row-status">Protegido</span></div>
          </div>
        </section>

        <section className="more-profile">
          <div className="more-profile-avatar">{avatarUrl ? <img className="avatar-photo" src={avatarUrl} alt="Foto do perfil" /> : (user.email?.[0]??"U").toUpperCase()}</div>
          <div className="more-profile-text"><span>SESSÃO ATIVA</span><strong>{user.email}</strong><button className="more-profile-change" type="button" onClick={() => document.getElementById("profile-photo-input")?.click()} disabled={uploadingAvatar}>{uploadingAvatar ? "Enviando foto…" : avatarUrl ? "Alterar foto" : "Adicionar foto"}</button></div>
          <button className="more-profile-exit" onClick={signOut}>Sair ↗</button>
          <input id="profile-photo-input" className="profile-photo-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { openAvatarCrop(event.currentTarget.files?.[0] ?? null); event.currentTarget.value = ""; }} />
        </section>
        {avatarNotice && <p className="profile-photo-notice" role="status">{avatarNotice}</p>}
        <div className="more-footer-brand"><p className="more-footer-note">MEU DIA <span>·</span> UM DIA DE CADA VEZ</p><span className="more-footer-version" title="Versão atual do aplicativo">Versão {appVersion}</span></div>
      </>}    </div>

    {cropSource && <div className="avatar-crop-backdrop" role="dialog" aria-modal="true" aria-labelledby="avatar-crop-title">
      <section className="avatar-crop-dialog">
        <div className="avatar-crop-heading"><div><span className="eyebrow">PERSONALIZAR PERFIL</span><h2 id="avatar-crop-title">Ajustar foto</h2></div><button type="button" className="avatar-crop-close" onClick={() => { URL.revokeObjectURL(cropSource); setCropSource(""); }} aria-label="Fechar">×</button></div>
        <p className="avatar-crop-help">Ajuste o enquadramento da imagem antes de salvar.</p>
        <div className="avatar-crop-preview"><img src={cropSource} alt="Prévia do recorte" style={{objectPosition: `${cropX}% ${cropY}%`, transform: `scale(${cropZoom})`}} /></div>
        <label className="avatar-crop-control">Zoom <span>{cropZoom.toFixed(1)}×</span><input type="range" min="1" max="3" step="0.05" value={cropZoom} onChange={event => setCropZoom(Number(event.target.value))} /></label>
        <label className="avatar-crop-control">Horizontal <span>{cropX}%</span><input type="range" min="0" max="100" value={cropX} onChange={event => setCropX(Number(event.target.value))} /></label>
        <label className="avatar-crop-control">Vertical <span>{cropY}%</span><input type="range" min="0" max="100" value={cropY} onChange={event => setCropY(Number(event.target.value))} /></label>
        <div className="avatar-crop-actions"><button type="button" className="avatar-crop-cancel" onClick={() => { URL.revokeObjectURL(cropSource); setCropSource(""); }}>Cancelar</button><button type="button" className="avatar-crop-save" onClick={() => void saveAvatarCrop()} disabled={uploadingAvatar}>{uploadingAvatar ? "Salvando…" : "Salvar foto"}</button></div>
      </section>
    </div>}
    <nav className="bottom-nav" aria-label="Navegação principal">
      <button className={activeTab==="agora"?"active":""} onClick={()=>{setActiveTab("agora");setFocusMode(false);}}><span>◷</span><small>Agora</small></button>
      <button className={activeTab==="planejar"?"active":""} onClick={()=>{setActiveTab("planejar");setFocusMode(false);}}><span>▦</span><small>Planejar</small></button>
      <button className={activeTab==="fazer"?"active":""} onClick={()=>{setActiveTab("fazer");setFocusMode(false);}}><span className="nav-main-icon">✓</span><small>Fazer</small></button>
      <button className={activeTab==="evoluir"?"active":""} onClick={()=>{setActiveTab("evoluir");setFocusMode(false);}}><span>✧</span><small>Evoluir</small></button>
      <button className={activeTab==="mais"?"active":""} onClick={()=>{setActiveTab("mais");setFocusMode(false);}}><span>•••</span><small>Mais</small></button>
    </nav>
  </main>;
}
