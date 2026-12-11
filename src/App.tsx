import { FormEvent, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { hasSupabaseConfig, supabase } from "./lib/supabase";
import { uploadSource } from "./lib/storage";
import type { Creation, CreationFormat } from "./lib/types";

const MAX_FILE_SIZE = 500 * 1024 * 1024;

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  useEffect(() => {
    if (!hasSupabaseConfig) {
      setLoadingSession(false);
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setLoadingSession(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoadingSession(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  if (loadingSession) return <div className="page-loader">Preparando tu estudio…</div>;

  return (
    <div className="app-shell">
      <Header user={user} />
      {!hasSupabaseConfig ? <ConfigNotice /> : user ? <Studio user={user} /> : <AuthPanel />}
    </div>
  );
}

function Header({ user }: { user: User | null }) {
  return (
    <header className="topbar">
      <a className="brand" href="/" aria-label="LinkedOn Studio">
        <span className="brand-mark">L</span>
        <span>LinkedOn <em>Studio</em></span>
      </a>
      <div className="topbar-right">
        <span className="status-dot"><i /> Modo desarrollo</span>
        {user && <span className="user-chip">{user.email}</span>}
      </div>
    </header>
  );
}

function ConfigNotice() {
  return (
    <main className="center-stage">
      <section className="notice-card">
        <span className="eyebrow">Primera configuración</span>
        <h1>Conecta tu espacio de trabajo.</h1>
        <p>
          Copia <code>.env.example</code> a <code>.env.local</code>, añade las credenciales publicables
          de Supabase y vuelve a iniciar el servidor de Vite.
        </p>
        <div className="code-note">VITE_SUPABASE_URL · VITE_SUPABASE_PUBLISHABLE_KEY</div>
      </section>
    </main>
  );
}

function AuthPanel() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      const result = mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

      if (result.error) setMessage(result.error.message);
      else if (mode === "signup") setMessage("Revisa tu correo para confirmar la cuenta.");
    } catch {
      setMessage("No pudimos conectar con Supabase. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="hero-copy">
        <span className="eyebrow">Ideas que sí llegan</span>
        <h1>Tu próxima buena publicación empieza aquí.</h1>
        <p>
          LinkedOn convierte tus fotos, videos e ideas en piezas claras y listas para compartir en LinkedIn.
        </p>
        <div className="hero-points">
          <span><b>01</b> Sube tu material</span>
          <span><b>02</b> Explica la intención</span>
          <span><b>03</b> Revisa y descarga</span>
        </div>
      </section>

      <section className="auth-card">
        <div className="auth-tabs">
          <button className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Entrar</button>
          <button className={mode === "signup" ? "active" : ""} onClick={() => setMode("signup")}>Crear cuenta</button>
        </div>
        <span className="eyebrow">Tu estudio creativo</span>
        <h2>{mode === "login" ? "Qué bueno verte." : "Empieza con una idea."}</h2>
        <p className="muted">Guarda tus creaciones y retómalas cuando quieras.</p>
        <form onSubmit={submit} className="stack-form">
          <label>Correo electrónico<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" /></label>
          <label>Contraseña<input type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" /></label>
          {message && <div className="inline-message">{message}</div>}
          <button className="primary-button" disabled={busy}>{busy ? "Conectando…" : mode === "login" ? "Entrar al estudio" : "Crear mi cuenta"}<span>↗</span></button>
        </form>
      </section>
    </main>
  );
}

function Studio({ user }: { user: User }) {
  const [creations, setCreations] = useState<Creation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [brief, setBrief] = useState("");
  const [format, setFormat] = useState<CreationFormat>("visual");
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selected = useMemo(() => creations.find((item) => item.id === selectedId) ?? null, [creations, selectedId]);

  const loadCreations = async () => {
    const { data, error } = await supabase.from("creations").select("*").order("created_at", { ascending: false });
    if (error) setFeedback(error.message);
    else {
      setCreations((data ?? []) as Creation[]);
      if (!selectedId && data?.[0]) setSelectedId(data[0].id);
    }
  };

  useEffect(() => { void loadCreations(); }, []);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!brief.trim()) return setFeedback("Cuéntame qué quieres comunicar.");
    if (file && file.size > MAX_FILE_SIZE) return setFeedback("El archivo supera el límite de 500 MB.");

    setBusy(true);
    setFeedback(null);
    setUploadProgress(0);

    try {
      let sourcePath: string | null = null;
      if (file) sourcePath = await uploadSource(user.id, file, setUploadProgress);

      const { data: creation, error } = await supabase.from("creations").insert({
        user_id: user.id,
        title: brief.trim().slice(0, 56),
        brief: brief.trim(),
        format,
        source_path: sourcePath,
        source_filename: file?.name ?? null,
        source_mime_type: file?.type ?? null,
        status: "uploaded",
      }).select().single();

      if (error) throw error;
      setCreations((current) => [creation as Creation, ...current]);
      setSelectedId(creation.id);
      setBrief("");
      setFile(null);
      setUploadProgress(0);
      await generate(creation.id);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "No se pudo guardar la creación.");
      setBusy(false);
    }
  };

  const generate = async (creationId: string) => {
    setBusy(true);
    setCreations((current) => current.map((item) => item.id === creationId ? { ...item, status: "generating" } : item));
    try {
      const { data } = await supabase.auth.getSession();
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ creationId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "No se pudo generar el contenido.");
      setCreations((current) => current.map((item) => item.id === creationId ? payload.creation as Creation : item));
      setFeedback("Listo para revisar.");
    } catch (error) {
      setCreations((current) => current.map((item) => item.id === creationId ? { ...item, status: "error", error_message: error instanceof Error ? error.message : "No se pudo generar el contenido." } : item));
      setFeedback(error instanceof Error ? error.message : "No se pudo generar el contenido.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => { await supabase.auth.signOut(); };

  return (
    <main className="studio-shell">
      <aside className="sidebar">
        <div className="sidebar-heading"><span>Creaciones</span><span className="count-badge">{creations.length}</span></div>
        <button className="new-creation" onClick={() => setSelectedId(null)}>+ Nueva creación</button>
        <div className="creation-list">
          {creations.length === 0 && <p className="empty-list">Tus primeras ideas aparecerán aquí.</p>}
          {creations.map((creation) => (
            <button key={creation.id} className={`creation-item ${selectedId === creation.id ? "selected" : ""}`} onClick={() => setSelectedId(creation.id)}>
              <span className={`format-icon ${creation.format}`}>{creation.format === "visual" ? "✦" : "▶"}</span>
              <span className="creation-item-copy"><strong>{creation.title}</strong><small>{statusLabel(creation.status)} · {formatDate(creation.created_at)}</small></span>
            </button>
          ))}
        </div>
        <button className="signout" onClick={signOut}>Cerrar sesión <span>↗</span></button>
      </aside>

      <section className="studio-content">
        <div className="studio-intro"><span className="eyebrow">Workspace / {user.email}</span><h1>Hazlo memorable.</h1><p>Construye una pieza con intención, no solo con contenido.</p></div>
        <div className="studio-grid">
          <form className="creation-form" onSubmit={create}>
            <div className="section-header"><span className="number">01</span><div><h2>Cuéntame la idea</h2><p>¿Qué quieres que la gente recuerde?</p></div></div>
            <textarea value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Ej. Quiero compartir cómo nuestro equipo redujo el tiempo de onboarding sin perder el toque humano…" rows={6} />
            <div className="section-header"><span className="number">02</span><div><h2>Añade contexto</h2><p>Una foto o clip ayuda a encontrar el tono.</p></div></div>
            <label className="dropzone"><input type="file" accept="image/*,video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /><span className="upload-symbol">↑</span><strong>{file ? file.name : "Suelta una foto o clip aquí"}</strong><small>{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : "JPG, PNG, MP4 · hasta 500 MB"}</small></label>
            <div className="section-header"><span className="number">03</span><div><h2>Elige el formato</h2><p>La misma idea, dos maneras de contarla.</p></div></div>
            <div className="format-options">
              <button type="button" className={format === "visual" ? "active" : ""} onClick={() => setFormat("visual")}><span className="option-icon">✦</span><span><strong>Publicación visual</strong><small>Una pieza clara y con presencia.</small></span><i>✓</i></button>
              <button type="button" className={format === "video" ? "active" : ""} onClick={() => setFormat("video")}><span className="option-icon">▶</span><span><strong>Video corto</strong><small>Un guion breve que engancha.</small></span><i>✓</i></button>
            </div>
            {uploadProgress > 0 && uploadProgress < 100 && <div className="progress-wrap"><span>Subiendo archivo</span><span>{uploadProgress}%</span><div className="progress-bar"><i style={{ width: `${uploadProgress}%` }} /></div></div>}
            {feedback && <div className="inline-message">{feedback}</div>}
            <button className="primary-button wide" disabled={busy}>{busy ? "Creando tu pieza…" : "Crear propuesta"}<span>↗</span></button>
          </form>

          <ResultPanel creation={selected} onRegenerate={() => selected && generate(selected.id)} busy={busy} />
        </div>
      </section>
    </main>
  );
}

function ResultPanel({ creation, onRegenerate, busy }: { creation: Creation | null; onRegenerate: () => void; busy: boolean }) {
  const download = () => {
    if (!creation?.result_json) return;
    const blob = new Blob([creation.result_json.raw], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${creation.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "linkedon-creacion"}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="result-panel">
      <div className="result-topline"><span className="eyebrow">Vista previa</span>{creation && <span className={`result-status ${creation.status}`}>{statusLabel(creation.status)}</span>}</div>
      {!creation && <div className="result-empty"><div className="orbit">✦</div><h2>Tu idea merece espacio.</h2><p>Cuando crees una propuesta, podrás revisarla aquí antes de descargarla.</p></div>}
      {creation && creation.status === "generating" && <div className="result-empty"><div className="spinner" /><h2>Encontrando el ángulo.</h2><p>Estamos convirtiendo tu contexto en una propuesta que suene a ti.</p></div>}
      {creation && creation.status === "error" && <div className="result-empty"><h2>Algo se cruzó en el camino.</h2><p>{creation.error_message ?? "Inténtalo de nuevo."}</p><button className="secondary-button" onClick={onRegenerate}>Reintentar</button></div>}
      {creation && creation.status === "uploaded" && <div className="result-empty"><div className="orbit">↗</div><h2>Tu contexto está listo.</h2><p>La propuesta aparecerá aquí cuando termine la generación.</p></div>}
      {creation && creation.status === "ready" && creation.result_json && <div className="result-ready"><div className={`result-art ${creation.format}`}><span className="result-art-mark">{creation.format === "visual" ? "✦" : "▶"}</span><span>{creation.format === "visual" ? "PUBLICACIÓN VISUAL" : "VIDEO CORTO"}</span></div><h2>{creation.title}</h2><div className="generated-copy">{creation.result_json.raw}</div><div className="result-actions"><button className="secondary-button" onClick={onRegenerate} disabled={busy}>Regenerar</button><button className="primary-button" onClick={download}>Descargar <span>↓</span></button></div></div>}
    </section>
  );
}

function statusLabel(status: Creation["status"]) {
  return ({ uploaded: "Pendiente", generating: "Creando", ready: "Lista", error: "Error" })[status];
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-SV", { day: "numeric", month: "short" }).format(new Date(value));
}

export default App;
