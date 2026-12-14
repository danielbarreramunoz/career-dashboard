export type ActiveObjective = {
  id: string;
  key: string;
  title: string;
};

export const DEFAULT_OBJECTIVES: ActiveObjective[] = [
  { id: "empleo", key: "empleo", title: "Empleo" },
  { id: "ingles", key: "ingles", title: "Inglés" },
  { id: "entrevistas", key: "entrevistas", title: "Entrevistas" },
  { id: "marketplace", key: "marketplace", title: "Marketplace" },
  { id: "rutina", key: "rutina", title: "Rutina" },
];
