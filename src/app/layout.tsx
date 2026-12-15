import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import { DEFAULT_OBJECTIVES } from "../lib/objectives";
import { Select } from "../shared/components/Select";
import { useAuth } from "../lib/authContext.tsx";

const NAV = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/tareas", label: "Tareas" },
  { to: "/postulaciones", label: "Postulaciones" },
  { to: "/ingles", label: "Inglés" },
  { to: "/entrevistas", label: "Entrevistas" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/objetivos", label: "Objetivos" },
];

const TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/tareas": "Tareas",
  "/postulaciones": "Postulaciones",
  "/ingles": "Inglés",
  "/entrevistas": "Entrevistas",
  "/marketplace": "Marketplace",
  "/objetivos": "Objetivos",
  "/login": "Iniciar sesión",
  "/forgot-password": "Recuperar contraseña",
  "/reset-password": "Nueva contraseña",
};

function linkClass(isActive: boolean) {
  return `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
  }`;
}

export function AppLayout() {
  const location = useLocation();
  const basePath = `/${location.pathname.split("/")[1] ?? ""}`;
  const title = TITLES[basePath] ?? TITLES[location.pathname] ?? "Career Dashboard";
  const [objective, setObjective] = useState(DEFAULT_OBJECTIVES[0].id);
  const { status, session, signOut } = useAuth();

  return (
    <div className="min-h-full lg:flex">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Saltar al contenido principal
      </a>
      {/* Sidebar desktop */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="px-5 pb-4 pt-6">
          <p className="text-base font-bold tracking-tight text-slate-900">Career Dashboard</p>
          <p className="mt-1 text-xs text-slate-500">Enfoque diario y búsqueda laboral</p>
        </div>
        <nav className="flex flex-col gap-1 px-3" aria-label="Principal">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => linkClass(isActive)}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1 pb-20 lg:pb-0">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
            <div className="flex items-center gap-3">
              {status === "authenticated" && session ? (
                <>
                  <span className="hidden max-w-40 truncate text-xs text-slate-500 sm:block">
                    {session.email ?? "Sesión iniciada"}
                  </span>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="shrink-0 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Salir
                  </button>
                </>
              ) : null}
              <div className="w-32 sm:w-44">
                <Select
                  aria-label="Objetivo activo"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                >
                  {DEFAULT_OBJECTIVES.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>
        </header>

        <main id="contenido-principal" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>

      {/* Navegación inferior móvil */}
      <nav
        className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white lg:hidden"
        aria-label="Principal móvil"
      >
        <div className="flex gap-1 overflow-x-auto px-2 py-2">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600"}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
