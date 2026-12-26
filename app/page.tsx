"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createClient, SupabaseClient, User } from "@supabase/supabase-js";
import InstallAppButton from "./install-app-button";

type TaskRow = { id: string; title: string; description: string | null; status: "pending" | "in_progress" | "completed" | "cancelled"; priority: "low" | "medium" | "high" | "urgent"; due_at: string | null; starts_at: string | null };
type EventRow = { id: string; title: string; starts_at: string; ends_at: string | null; location: string | null; all_day: boolean };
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
  const [newTask, setNewTask] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventStart, setNewEventStart] = useState("");
  const [newEventLocation, setNewEventLocation] = useState("");
  const [savingEvent, setSavingEvent] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [appError, setAppError] = useState("");

  const loadData = useCallback(async (currentUser: User) => {
    if (!supabase) return;
    setLoadingData(true);
    setAppError("");
    const [taskResult, eventResult] = await Promise.all([
      supabase.from("tasks").select("id,title,description,status,priority,due_at,starts_at").eq("user_id", currentUser.id).neq("status", "cancelled").order("created_at", { ascending: false }),
      supabase.from("events").select("id,title,starts_at,ends_at,location,all_day").eq("user_id", currentUser.id).gte("starts_at", new Date().toISOString()).order("starts_at", { ascending: true }).limit(4),
    ]);
    if (taskResult.error) setAppError(taskResult.error.message);
    else setTasks(taskResult.data ?? []);
    if (eventResult.error) setAppError(eventResult.error.message);
    else setEvents(eventResult.data ?? []);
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
      else { setTasks([]); setEvents([]); }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [loadData]);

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

  async function signOut() { if (supabase) await supabase.auth.signOut(); }

  if (!authReady) return <main className="auth-screen"><div className="auth-card">Carregando seu espaço...</div></main>;
  if (!supabase) return <main className="auth-screen"><div className="auth-card"><div className="brand auth-brand"><span className="brand-mark">m</span><span>meu dia<span className="brand-dot">.</span></span></div><InstallAppButton /><h1>Configuração pendente</h1><p>As variáveis de conexão do Supabase ainda não estão disponíveis neste ambiente da Vercel.</p></div></main>;
  if (recoveryMode) return <main className="auth-screen"><form className="auth-card" onSubmit={saveNewPassword}><div className="brand auth-brand"><span className="brand-mark">m</span><span>meu dia<span className="brand-dot">.</span></span></div><p className="eyebrow">RECUPERAÇÃO DE ACESSO</p><h1>Crie uma nova senha</h1><p className="auth-subtitle">Escolha uma senha com pelo menos 6 caracteres.</p><label htmlFor="new-password">Nova senha</label><input id="new-password" type="password" autoComplete="new-password" minLength={6} required value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" /><button className="primary-button auth-submit" disabled={authBusy}>{authBusy ? "Salvando..." : "Alterar senha"}</button>{authMessage && <p className="form-message" role="status">{authMessage}</p>}</form></main>;
  if (!user) return <main className="auth-screen"><form className="auth-card" onSubmit={handleAuth}><div className="brand auth-brand"><span className="brand-mark">m</span><span>meu dia<span className="brand-dot">.</span></span></div><p className="eyebrow">SEU ESPAÇO, NO SEU RITMO</p><h1>{authMode === "login" ? "Bem-vinda de volta" : "Crie sua conta"}</h1><p className="auth-subtitle">Organize tarefas, compromissos e projetos em um só lugar.</p><label htmlFor="email">E-mail</label><input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="voce@email.com" /><label htmlFor="password">Senha</label><input id="password" type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" /><button className="primary-button auth-submit" disabled={authBusy}>{authBusy ? "Aguarde..." : authMode === "login" ? "Entrar" : "Criar conta"}</button>{authMessage && <p className="form-message" role="status">{authMessage}</p>}{authMode === "login" && <div className="auth-help"><button type="button" onClick={() => void requestPasswordReset()}>Esqueci minha senha</button><button type="button" onClick={() => void resendConfirmation()}>Reenviar e-mail de confirmação</button></div>}<p className="auth-switch">{authMode === "login" ? "Ainda não tem uma conta?" : "Já possui uma conta?"} <button type="button" onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setAuthMessage(""); }}>{authMode === "login" ? "Criar conta" : "Fazer login"}</button></p></form></main>;

  return <main className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">m</span><span>meu dia<span className="brand-dot">.</span></span></div><div className="workspace-label">ESPAÇO PESSOAL</div><nav><a className="nav-item active" href="#"><span>◷</span> Meu dia</a><a className="nav-item" href="#tarefas"><span>✓</span> Tarefas</a><a className="nav-item" href="#agenda"><span>▦</span> Agenda</a><a className="nav-item" href="#projetos"><span>▤</span> Projetos</a><a className="nav-item" href="#habitos"><span>✳</span> Hábitos</a><a className="nav-item" href="#notas"><span>▧</span> Anotações</a></nav><div className="sidebar-bottom"><div className="quote">“Pequenos passos todos os dias constroem grandes mudanças.”</div><div className="profile"><div className="avatar">{(user.email?.[0] ?? "U").toUpperCase()}</div><div><strong>{user.email}</strong><small>Conta pessoal</small></div><button className="more" onClick={signOut} title="Sair">Sair</button></div></div></aside>
    <section className="main-content"><header className="topbar"><div className="breadcrumb">Visão geral <span>/</span> <b>Meu dia</b></div><div className="top-actions"><InstallAppButton /><div className="avatar small">{(user.email?.[0] ?? "U").toUpperCase()}</div></div></header>
    <div className="content-wrap"><div className="welcome-row"><div><p className="eyebrow">{dateLabel}</p><h1>Bom dia! <span>☀</span></h1><p className="subtitle">Um passo de cada vez. Vamos organizar seu dia?</p></div><button className="primary-button" onClick={() => setShowForm(!showForm)}>＋ Nova tarefa</button></div>
    {appError && <p className="form-message error-message">{appError}</p>}
    {showForm && <form className="new-task-form" onSubmit={addTask}><input autoFocus value={newTask} onChange={e => setNewTask(e.target.value)} placeholder="O que você precisa fazer?" /><button className="primary-button" type="submit">Adicionar</button><button type="button" className="cancel-button" onClick={() => setShowForm(false)}>Cancelar</button></form>}
    <div className="stats-grid"><article className="stat-card"><div className="stat-top"><span>Suas tarefas</span><span className="stat-icon lavender">✓</span></div><strong>{tasks.length}</strong><small>tarefas planejadas</small></article><article className="stat-card"><div className="stat-top"><span>Concluídas</span><span className="stat-icon mint">✦</span></div><strong>{completed}</strong><small>você está avançando</small></article><article className="stat-card"><div className="stat-top"><span>Pendentes</span><span className="stat-icon peach">◷</span></div><strong>{remaining.length}</strong><small>no seu radar</small></article><article className="stat-card progress-card"><div className="stat-top"><span>Seu progresso</span><span className="progress-value">{progress}%</span></div><div className="progress-track"><div className="progress-fill" style={{width:`${progress}%`}} /></div><small>Continue assim. Você consegue!</small></article></div>
    <div className="dashboard-grid"><section className="panel tasks-panel" id="tarefas"><div className="panel-heading"><div><h2>Prioridades de hoje</h2><p>O que merece sua atenção?</p></div><button className="text-button" onClick={() => setShowForm(true)}>＋ Adicionar</button></div>{loadingData ? <p className="loading-copy">Carregando tarefas...</p> : <div className="task-list">{tasks.map(task => <div className={`task-row ${task.status === "completed" ? "is-done" : ""}`} key={task.id}><button className={`check ${task.status === "completed" ? "checked" : ""}`} onClick={() => void toggleTask(task)} aria-label={task.status === "completed" ? "Marcar como pendente" : "Concluir tarefa"}>{task.status === "completed" ? "✓" : ""}</button><div className="task-copy"><strong>{task.title}</strong><small>◷ {task.due_at ? new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date(task.due_at)) : "Sem horário"}</small></div><span className={`priority ${task.priority === "urgent" || task.priority === "high" ? "alta" : task.priority === "low" ? "baixa" : "média"}`}>{priorityLabel[task.priority]}</span></div>)}{!loadingData && tasks.length === 0 && <div className="empty-task"><strong>Nenhuma tarefa por enquanto</strong><small>Adicione sua primeira tarefa e comece a organizar o dia.</small></div>}</div>}<div className="panel-footer">{completed} de {tasks.length} tarefas concluídas <span>{progress}%</span></div></section>
    <section className="panel agenda-panel" id="agenda"><div className="panel-heading"><div><h2>Próximos compromissos</h2><p>Tenha seus horários à vista</p></div><button className="text-button" onClick={() => { setShowEventForm(value => !value); setNewEventStart(value => value || new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)); }}>＋ Novo evento</button></div>{showEventForm && <form className="event-form" onSubmit={addEvent}><input required value={newEventTitle} onChange={e => setNewEventTitle(e.target.value)} placeholder="Nome do compromisso" aria-label="Nome do compromisso" /><input required type="datetime-local" value={newEventStart} onChange={e => setNewEventStart(e.target.value)} aria-label="Data e horário" /><input value={newEventLocation} onChange={e => setNewEventLocation(e.target.value)} placeholder="Local (opcional)" aria-label="Local do compromisso" /><div className="event-form-actions"><button className="primary-button" disabled={savingEvent}>{savingEvent ? "Salvando..." : "Salvar evento"}</button><button type="button" className="cancel-button" onClick={() => setShowEventForm(false)}>Cancelar</button></div></form>}{events.length ? <div className="event-list">{events.map(event => <div className="event-row" key={event.id}><div className="event-date">{new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(new Date(event.starts_at))}</div><div><strong>{event.title}</strong><small>{event.all_day ? "Dia inteiro" : new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date(event.starts_at))}{event.location ? ` · ${event.location}` : ""}</small></div></div>)}</div> : <div className="empty-state"><div className="empty-illustration">☼</div><strong>Sua agenda começa aqui</strong><p>Cadastre um compromisso para visualizar seus próximos horários.</p></div>}</section></div>
    <div className="bottom-grid"><section className="mini-panel" id="projetos"><span className="mini-icon lavender">▤</span><div><strong>Projetos</strong><small>Organize objetivos maiores em etapas.</small></div><span className="arrow">→</span></section><section className="mini-panel" id="habitos"><span className="mini-icon mint">✳</span><div><strong>Hábitos</strong><small>Construa constância, um dia por vez.</small></div><span className="arrow">→</span></section><section className="mini-panel" id="notas"><span className="mini-icon peach">▧</span><div><strong>Anotações</strong><small>Guarde ideias e pensamentos.</small></div><span className="arrow">→</span></section></div>
    <footer>Feito para deixar seus dias mais leves. <span>meu dia<span className="brand-dot">.</span></span></footer></div></section></main>;
}
