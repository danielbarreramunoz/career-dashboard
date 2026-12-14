import { Card } from "../../shared/components/Card";
import { DEFAULT_OBJECTIVES } from "../../lib/objectives";

export function ObjectivesPage() {
  return (
    <Card title="Objetivos y prioridades" description="El orden define el enfoque semanal.">
      <ul className="divide-y divide-slate-200">
        {DEFAULT_OBJECTIVES.map((o, i) => (
          <li key={o.id} className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium text-slate-900">
                {i + 1}. {o.title}
              </p>
              <p className="text-xs text-slate-500">Clave: {o.key}</p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              Activo
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
