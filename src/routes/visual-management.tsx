import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useState, useRef } from "react";
import {
  Target, AlertTriangle, ListChecks, BarChart3, Star, Workflow,
  Plus, Trash2, Info, ArrowRight, Save, LayoutGrid, Brain,
  HelpCircle, MoreHorizontal, MousePointer2, Square, Diamond,
  Circle, Database, MoveRight, Type, Download, Share2, Sparkles, Loader2,
  CalendarRange, Users, FolderKanban, Minus, FolderOpen
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { askGroq, askGemini } from "@/lib/ai";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useProject } from "@/contexts/ProjectContext";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useEffect } from "react";
import { RichColorPicker } from "@/components/ui/color-picker";
import { MindMapTool, INITIAL_MINDMAP, type MindMapData } from "@/components/visual-management/MindMapTool";

export const Route = createFileRoute("/visual-management")({
  component: () => <AppShell><VisualManagementPage /></AppShell>,
});

// --- SWOT Matrix Component ---
function SwotMatrix({ data, setData }: { data: any, setData: any }) {
  const addItem = (category: string) => {
    const item = prompt(`Adicionar em ${category}:`);
    if (item) setData({ ...data, [category]: [...data[category], item] });
  };

  const removeItem = (category: string, index: number) => {
    const newData = { ...data };
    newData[category].splice(index, 1);
    setData(newData);
  };

  const categories = [
    { key: "strengths", label: "Forças (Strengths)", color: "text-green-500", bg: "bg-green-500/5", border: "border-green-500/20" },
    { key: "weaknesses", label: "Fraquezas (Weaknesses)", color: "text-red-500", bg: "bg-red-500/5", border: "border-red-500/20" },
    { key: "opportunities", label: "Oportunidades (Opportunities)", color: "text-blue-500", bg: "bg-blue-500/5", border: "border-blue-500/20" },
    { key: "threats", label: "Ameaças (Threats)", color: "text-orange-500", bg: "bg-orange-500/5", border: "border-orange-500/20" }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {categories.map((cat) => (
        <Card key={cat.key} className={cn("p-6 flex flex-col h-full shadow-card border-2", cat.bg, cat.border)}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={cn("font-bold text-lg", cat.color)}>{cat.label}</h3>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => addItem(cat.key)}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-2 flex-1">
            {data[cat.key].map((item: string, i: number) => (
              <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-background/50 border border-border group">
                <span className="text-sm flex-1">{item}</span>
                <button onClick={() => removeItem(cat.key, i)} className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

// --- Eisenhower Matrix Component ---
function EisenhowerMatrix({ tasks, setTasks }: { tasks: any[], setTasks: any }) {
  const quadrants = [
    { key: "do", label: "Fazer Agora (Urgente & Importante)", color: "border-destructive", icon: AlertTriangle },
    { key: "schedule", label: "Agendar (Importante, não Urgente)", color: "border-primary", icon: CalendarRange },
    { key: "delegate", label: "Delegar (Urgente, não Importante)", color: "border-secondary", icon: Users },
    { key: "delete", label: "Eliminar (Não Urgente nem Importante)", color: "border-muted-foreground/30", icon: Trash2 },
  ];

  const addTask = (q: string) => {
    const text = prompt("Tarefa:");
    if (text) setTasks([...tasks, { id: Date.now().toString(), text, quadrant: q, priority: "medium" }]);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      {quadrants.map((q) => (
        <Card key={q.key} className={cn("p-6 flex flex-col border-t-4 shadow-card", q.color)}>
          <div className="flex items-center gap-3 mb-4">
            <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center">
              <q.icon className="h-4 w-4 text-accent" />
            </div>
            <h3 className="font-bold text-sm uppercase tracking-tight">{q.label}</h3>
          </div>
          <div className="space-y-2 flex-1">
            {tasks.filter(t => t.quadrant === q.key).map(task => (
              <div key={task.id} className="p-3 rounded-xl bg-muted/30 border border-border flex items-center justify-between group">
                <span className="text-sm font-medium">{task.text}</span>
                <button onClick={() => setTasks(tasks.filter(t => t.id !== task.id))} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            <Button onClick={() => addTask(q.key)} variant="ghost" className="w-full justify-start text-xs text-muted-foreground hover:text-accent gap-2 h-8 border-dashed border">
              <Plus className="h-3 w-3" /> Adicionar tarefa
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

// --- 5W2H Component ---
function FiveWTwoH({ rows, setRows }: { rows: any[], setRows: any }) {
  const updateRow = (index: number, field: string, val: string) => {
    const newRows = [...rows];
    newRows[index] = { ...newRows[index], [field]: val };
    setRows(newRows);
  };

  const addRow = () => {
    setRows([...rows, { what: "", why: "", where: "", when: "", who: "", how: "", howMuch: "" }]);
  };

  return (
    <div className="overflow-x-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-muted/50 border-b">
            {["O Que?", "Por Que?", "Onde?", "Quando?", "Quem?", "Como?", "Quanto?"].map(h => (
              <th key={h} className="text-left p-4 text-xs font-bold uppercase tracking-widest text-muted-foreground whitespace-nowrap">{h}</th>
            ))}
            <th className="w-10"></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-muted/10 transition-colors">
              {Object.keys(row).map((field) => (
                <td key={field} className="p-4">
                  <Input
                    value={row[field]}
                    onChange={e => updateRow(i, field, e.target.value)}
                    className="h-9 border-transparent hover:border-border focus:border-accent bg-transparent"
                  />
                </td>
              ))}
              <td className="p-2">
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setRows(rows.filter((_, idx) => idx !== i))}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="p-4 border-t border-dashed">
        <Button variant="outline" size="sm" className="gap-2" onClick={addRow}>
          <Plus className="h-4 w-4" /> Adicionar Linha de Planejamento
        </Button>
      </div>
    </div>
  );
}

// --- Pareto Diagram Component ---
function ParetoDiagram({ data, setData }: { data: any[], setData: any }) {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-xl">Análise de Pareto (80/20)</h3>
          <p className="text-sm text-muted-foreground">Identifique as causas que geram 80% dos problemas.</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2">
          <Plus className="h-4 w-4" /> Adicionar Causa
        </Button>
      </div>

      <div className="grid gap-4">
        {data.map((item, i) => (
          <div key={i} className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{item.cause}</span>
              <span className="text-muted-foreground">{item.occurrences} ocorrências ({item.percentage}%)</span>
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden flex">
              <div
                className={cn("h-full transition-all duration-1000", i === 0 ? "bg-accent" : i < 3 ? "bg-primary" : "bg-muted-foreground/30")}
                style={{ width: `${item.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- SMART Matrix Component ---
function SmartMatrix({ goal, setGoal }: { goal: any, setGoal: any }) {
  const criteria = [
    { key: "specific", label: "Específica (Specific)", desc: "O que exatamente você quer alcançar?" },
    { key: "measurable", label: "Mensurável (Measurable)", desc: "Como você medirá o progresso?" },
    { key: "achievable", label: "Atingível (Achievable)", desc: "É realista com seus recursos atuais?" },
    { key: "relevant", label: "Relevante (Relevant)", desc: "Por que isso é importante agora?" },
    { key: "timeBound", label: "Temporal (Time-bound)", desc: "Qual o prazo final?" }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {criteria.map((c) => (
        <Card key={c.key} className="p-5 shadow-card hover:border-accent/30 transition-all border-2">
          <h4 className="font-bold text-accent mb-1">{c.label}</h4>
          <p className="text-xs text-muted-foreground mb-3">{c.desc}</p>
          <Textarea
            value={goal[c.key]}
            onChange={(e) => setGoal({ ...goal, [c.key]: e.target.value })}
            className="text-sm min-h-[100px] bg-muted/20 border-transparent focus:border-accent"
          />
        </Card>
      ))}
    </div>
  );
}

// --- GUT Matrix Component ---
function GutMatrix({ issues, setIssues }: { issues: any[], setIssues: any }) {
  const updateVal = (id: string, field: string, val: number) => {
    setIssues(issues.map(i => i.id === id ? { ...i, [field]: val } : i));
  };

  const calculateGut = (issue: any) => issue.gravity * issue.urgency * issue.tendency;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-xl">Matriz GUT</h3>
        <Button size="sm" className="bg-accent text-accent-foreground" onClick={() => {
          const issue = prompt("Nome do problema:");
          if (issue) setIssues([...issues, { id: Date.now().toString(), issue, gravity: 3, urgency: 3, tendency: 3 }]);
        }}><Plus className="h-4 w-4 mr-2" /> Novo Problema</Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-muted/50 border-b">
              <th className="text-left p-4 text-xs font-bold uppercase text-muted-foreground">Problema</th>
              <th className="text-center p-4 text-xs font-bold uppercase text-muted-foreground">G</th>
              <th className="text-center p-4 text-xs font-bold uppercase text-muted-foreground">U</th>
              <th className="text-center p-4 text-xs font-bold uppercase text-muted-foreground">T</th>
              <th className="text-center p-4 text-xs font-bold uppercase text-muted-foreground">Score</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {issues.sort((a, b) => calculateGut(b) - calculateGut(a)).map((item) => (
              <tr key={item.id} className="hover:bg-muted/10 transition-colors">
                <td className="p-4 font-medium">{item.issue}</td>
                {["gravity", "urgency", "tendency"].map(field => (
                  <td key={field} className="p-4 text-center">
                    <select
                      value={item[field]}
                      onChange={(e) => updateVal(item.id, field, parseInt(e.target.value))}
                      className="h-8 w-12 rounded border bg-background text-xs text-center"
                    >
                      {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </td>
                ))}
                <td className="p-4 text-center font-bold text-accent">{calculateGut(item)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- RACI Matrix Component ---
export type RaciRoleType = "R" | "A" | "C" | "I" | "";

export interface RaciColumn {
  id: string;
  name: string;
}

export interface RaciRow {
  id: string;
  task: string;
  assignments: Record<string, RaciRoleType>;
}

export interface RaciData {
  roles: RaciColumn[];
  tasks: RaciRow[];
}

export const INITIAL_RACI: RaciData = {
  roles: [
    { id: "r1", name: "Gerente do Projeto" },
    { id: "r2", name: "Líder Técnico" },
    { id: "r3", name: "Desenvolvedor" },
    { id: "r4", name: "Designer / UX" },
    { id: "r5", name: "Cliente / Sponsor" },
  ],
  tasks: [
    {
      id: "t1",
      task: "Definição do Escopo e Requisitos",
      assignments: { r1: "A", r2: "C", r3: "I", r4: "C", r5: "R" },
    },
    {
      id: "t2",
      task: "Design de Telas e Protótipo",
      assignments: { r1: "C", r2: "C", r3: "I", r4: "R", r5: "A" },
    },
    {
      id: "t3",
      task: "Desenvolvimento Frontend e Backend",
      assignments: { r1: "I", r2: "A", r3: "R", r4: "C", r5: "I" },
    },
    {
      id: "t4",
      task: "Homologação e Testes Finais",
      assignments: { r1: "R", r2: "C", r3: "C", r4: "I", r5: "A" },
    },
  ],
};

function RaciMatrix({ data, setData }: { data: RaciData; setData: (d: RaciData) => void }) {
  const roles = data?.roles || [];
  const tasks = data?.tasks || [];

  const roleCycle: RaciRoleType[] = ["", "R", "A", "C", "I"];

  const handleCellClick = (taskId: string, roleId: string) => {
    const current = tasks.find((t) => t.id === taskId)?.assignments?.[roleId] || "";
    const currentIndex = roleCycle.indexOf(current);
    const nextVal = roleCycle[(currentIndex + 1) % roleCycle.length];

    const newTasks = tasks.map((t) => {
      if (t.id !== taskId) return t;
      return {
        ...t,
        assignments: {
          ...t.assignments,
          [roleId]: nextVal,
        },
      };
    });

    setData({ ...data, tasks: newTasks });
  };

  const handleTaskNameChange = (taskId: string, name: string) => {
    const newTasks = tasks.map((t) => (t.id === taskId ? { ...t, task: name } : t));
    setData({ ...data, tasks: newTasks });
  };

  const handleRoleNameChange = (roleId: string, name: string) => {
    const newRoles = roles.map((r) => (r.id === roleId ? { ...r, name } : r));
    setData({ ...data, roles: newRoles });
  };

  const handleAddRole = () => {
    const roleName = prompt("Nome do novo papel / membro:");
    if (!roleName?.trim()) return;
    const newRoleId = "role_" + Date.now();
    const newRoles = [...roles, { id: newRoleId, name: roleName.trim() }];
    setData({ ...data, roles: newRoles });
  };

  const handleRemoveRole = (roleId: string) => {
    if (roles.length <= 1) {
      toast.error("A matriz deve conter ao menos um papel.");
      return;
    }
    const role = roles.find((r) => r.id === roleId);
    if (!confirm(`Remover o papel "${role?.name}"?`)) return;

    const newRoles = roles.filter((r) => r.id !== roleId);
    const newTasks = tasks.map((t) => {
      const rest = { ...t.assignments };
      delete rest[roleId];
      return { ...t, assignments: rest };
    });
    setData({ roles: newRoles, tasks: newTasks });
  };

  const handleAddTask = () => {
    const taskName = prompt("Nome da nova atividade / tarefa:");
    if (!taskName?.trim()) return;
    const newTaskId = "task_" + Date.now();
    const newTasks = [...tasks, { id: newTaskId, task: taskName.trim(), assignments: {} }];
    setData({ ...data, tasks: newTasks });
  };

  const handleRemoveTask = (taskId: string) => {
    const newTasks = tasks.filter((t) => t.id !== taskId);
    setData({ ...data, tasks: newTasks });
  };

  const handleResetToEmpty = () => {
    if (!confirm("Deseja criar a Matriz RACI do zero?")) return;
    setData({
      roles: [
        { id: "r1", name: "Papel 1" },
        { id: "r2", name: "Papel 2" },
      ],
      tasks: [
        { id: "t1", task: "Atividade 1", assignments: {} },
      ],
    });
  };

  const handleLoadDefaultTemplate = () => {
    setData(INITIAL_RACI);
  };

  const getBadgeForType = (type: RaciRoleType) => {
    switch (type) {
      case "R":
        return (
          <span className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/40 font-bold flex items-center justify-center text-xs shadow-xs transition transform group-hover:scale-105">
            R
          </span>
        );
      case "A":
        return (
          <span className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 font-bold flex items-center justify-center text-xs shadow-xs ring-1 ring-emerald-500/30 transition transform group-hover:scale-105">
            A
          </span>
        );
      case "C":
        return (
          <span className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/40 font-bold flex items-center justify-center text-xs shadow-xs transition transform group-hover:scale-105">
            C
          </span>
        );
      case "I":
        return (
          <span className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/40 font-bold flex items-center justify-center text-xs shadow-xs transition transform group-hover:scale-105">
            I
          </span>
        );
      default:
        return (
          <span className="w-8 h-8 rounded-lg border border-dashed border-border/60 text-muted-foreground/30 flex items-center justify-center text-xs hover:border-accent hover:text-accent transition">
            -
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 flex-1 flex flex-col">
      {/* Header com Descrição e Ações */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/60">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-500" />
            <h3 className="font-bold text-lg lg:text-xl text-foreground">
              Matriz RACI (Responsabilidades do Projeto)
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Defina com clareza quem é o Responsável (R), Aprovador (A), Consultado (C) e Informado (I) em cada entrega.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleAddRole} className="h-8 text-xs gap-1.5">
            <Plus className="h-3.5 w-3.5 text-accent" /> Adicionar Papel
          </Button>
          <Button variant="outline" size="sm" onClick={handleAddTask} className="h-8 text-xs gap-1.5">
            <Plus className="h-3.5 w-3.5 text-accent" /> Adicionar Tarefa
          </Button>
          <Button variant="ghost" size="sm" onClick={handleResetToEmpty} className="h-8 text-xs text-muted-foreground hover:text-destructive">
            Criar do Zero
          </Button>
          <Button variant="ghost" size="sm" onClick={handleLoadDefaultTemplate} className="h-8 text-xs text-muted-foreground hover:text-accent">
            Restaurar Modelo
          </Button>
        </div>
      </div>

      {/* Legenda RACI */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-card/60 border border-border/60 shadow-xs">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-md bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/40 font-bold flex items-center justify-center text-xs">
            R
          </span>
          <div className="text-[11px] leading-tight">
            <strong className="text-foreground block">Responsável</strong>
            <span className="text-muted-foreground">Quem executa a tarefa</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 font-bold flex items-center justify-center text-xs ring-1 ring-emerald-500/30">
            A
          </span>
          <div className="text-[11px] leading-tight">
            <strong className="text-foreground block">Aprovador</strong>
            <span className="text-muted-foreground">1 autoridade final</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/40 font-bold flex items-center justify-center text-xs">
            C
          </span>
          <div className="text-[11px] leading-tight">
            <strong className="text-foreground block">Consultado</strong>
            <span className="text-muted-foreground">Apoia com informações</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-md bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/40 font-bold flex items-center justify-center text-xs">
            I
          </span>
          <div className="text-[11px] leading-tight">
            <strong className="text-foreground block">Informado</strong>
            <span className="text-muted-foreground">Recebe atualizações</span>
          </div>
        </div>
      </div>

      {/* Tabela Interativa */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card/40 flex-1">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-muted/50 border-b">
              <th className="text-left p-3.5 font-bold uppercase tracking-wider text-muted-foreground min-w-[240px]">
                Atividade / Tarefa
              </th>
              {roles.map((r) => (
                <th key={r.id} className="p-3.5 text-center min-w-[130px] border-l border-border/40">
                  <div className="flex items-center justify-between gap-1 group">
                    <Input
                      value={r.name}
                      onChange={(e) => handleRoleNameChange(r.id, e.target.value)}
                      className="h-7 text-xs font-semibold text-center border-transparent hover:border-border focus:border-accent bg-transparent px-1 truncate"
                      title="Clique para editar o nome do papel"
                    />
                    <button
                      onClick={() => handleRemoveRole(r.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive rounded transition shrink-0"
                      title={`Remover papel "${r.name}"`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </th>
              ))}
              <th className="p-3.5 text-center w-28 border-l border-border/40 text-muted-foreground font-semibold uppercase tracking-wider">
                Regra (A)
              </th>
              <th className="p-3.5 w-10 border-l border-border/40"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {tasks.map((t) => {
              // Conta a quantidade de 'A' nesta linha
              const countA = roles.filter((r) => t.assignments?.[r.id] === "A").length;

              return (
                <tr key={t.id} className="hover:bg-muted/15 transition-colors">
                  {/* Nome da Tarefa */}
                  <td className="p-3">
                    <Input
                      value={t.task}
                      onChange={(e) => handleTaskNameChange(t.id, e.target.value)}
                      className="h-8 text-xs font-medium border-transparent hover:border-border focus:border-accent bg-transparent"
                      placeholder="Descreva a tarefa ou atividade..."
                    />
                  </td>

                  {/* Células de Atribuição RACI */}
                  {roles.map((r) => {
                    const currentVal = t.assignments?.[r.id] || "";
                    return (
                      <td
                        key={r.id}
                        className="p-2 text-center border-l border-border/40 cursor-pointer group"
                        onClick={() => handleCellClick(t.id, r.id)}
                        title={`Clique para alternar: ${t.task} -> ${r.name}`}
                      >
                        <div className="flex items-center justify-center">
                          {getBadgeForType(currentVal)}
                        </div>
                      </td>
                    );
                  })}

                  {/* Validação da Regra de Ouro (Exatamente 1 Aprovador) */}
                  <td className="p-3 text-center border-l border-border/40">
                    {countA === 1 ? (
                      <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/30 font-medium">
                        ✓ 1 Aprovador
                      </Badge>
                    ) : countA === 0 ? (
                      <Badge variant="outline" className="text-[10px] bg-rose-500/10 text-rose-600 border-rose-500/30 font-medium" title="Toda tarefa deve ter 1 Aprovador responsável">
                        Sem A
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/30 font-medium" title="Idealmente deve existir apenas 1 Aprovador por tarefa">
                        {countA} As
                      </Badge>
                    )}
                  </td>

                  {/* Opção excluir tarefa */}
                  <td className="p-2 text-center border-l border-border/40">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive rounded-md"
                      onClick={() => handleRemoveTask(t.id)}
                      title="Excluir tarefa"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
        <span>
          Dica: Clique sobre cada célula para alternar rapidamente entre <strong>R</strong> (Responsável), <strong>A</strong> (Aprovador), <strong>C</strong> (Consultado), <strong>I</strong> (Informado) e vazio.
        </span>
      </div>
    </div>
  );
}

// --- Flowchart Tool ---
type AnchorHandle = "top" | "right" | "bottom" | "left";

interface NodeDimensions {
  w: number;
  h: number;
  anchors: Record<AnchorHandle, { x: number; y: number }>;
}

function getNodeDimensions(type: string): NodeDimensions {
  switch (type) {
    case "process":
      return {
        w: 140,
        h: 80,
        anchors: {
          top: { x: 70, y: 0 },
          right: { x: 140, y: 40 },
          bottom: { x: 70, y: 80 },
          left: { x: 0, y: 40 },
        },
      };
    case "start":
      return {
        w: 100,
        h: 100,
        anchors: {
          top: { x: 50, y: 0 },
          right: { x: 100, y: 50 },
          bottom: { x: 50, y: 100 },
          left: { x: 0, y: 50 },
        },
      };
    case "decision":
      return {
        w: 120,
        h: 120,
        anchors: {
          top: { x: 60, y: 0 },
          right: { x: 120, y: 60 },
          bottom: { x: 60, y: 120 },
          left: { x: 0, y: 60 },
        },
      };
    case "data":
      return {
        w: 140,
        h: 80,
        anchors: {
          top: { x: 80, y: 0 },
          right: { x: 130, y: 40 },
          bottom: { x: 60, y: 80 },
          left: { x: 10, y: 40 },
        },
      };
    case "text":
    default:
      return {
        w: 120,
        h: 40,
        anchors: {
          top: { x: 60, y: 0 },
          right: { x: 120, y: 20 },
          bottom: { x: 60, y: 40 },
          left: { x: 0, y: 20 },
        },
      };
  }
}

function getAnchorCanvasPos(node: any, handle?: AnchorHandle | string): { x: number; y: number } {
  const dims = getNodeDimensions(node.type);
  const hKey = (handle as AnchorHandle) || "right";
  const rel = dims.anchors[hKey] || { x: dims.w / 2, y: dims.h / 2 };
  return { x: node.x + rel.x, y: node.y + rel.y };
}

function getBestHandles(sourceNode: any, targetNode: any): { sourceHandle: AnchorHandle; targetHandle: AnchorHandle } {
  const handles: AnchorHandle[] = ["top", "right", "bottom", "left"];
  let bestDist = Infinity;
  let bestSource: AnchorHandle = "right";
  let bestTarget: AnchorHandle = "left";

  for (const sH of handles) {
    const sPos = getAnchorCanvasPos(sourceNode, sH);
    for (const tH of handles) {
      const tPos = getAnchorCanvasPos(targetNode, tH);
      const d = Math.hypot(tPos.x - sPos.x, tPos.y - sPos.y);
      if (d < bestDist) {
        bestDist = d;
        bestSource = sH;
        bestTarget = tH;
      }
    }
  }
  return { sourceHandle: bestSource, targetHandle: bestTarget };
}

function getBezierPath(sPos: { x: number; y: number }, tPos: { x: number; y: number }, sH: AnchorHandle, tH: AnchorHandle) {
  const dx = Math.abs(tPos.x - sPos.x);
  const dy = Math.abs(tPos.y - sPos.y);
  const dist = Math.hypot(dx, dy);
  const curvature = Math.max(30, Math.min(dist * 0.45, 140));

  let c1 = { ...sPos };
  let c2 = { ...tPos };

  if (sH === "top") c1.y -= curvature;
  else if (sH === "right") c1.x += curvature;
  else if (sH === "bottom") c1.y += curvature;
  else if (sH === "left") c1.x -= curvature;

  if (tH === "top") c2.y -= curvature;
  else if (tH === "right") c2.x += curvature;
  else if (tH === "bottom") c2.y += curvature;
  else if (tH === "left") c2.x -= curvature;

  return `M ${sPos.x} ${sPos.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${tPos.x} ${tPos.y}`;
}

function FlowchartTool({ nodes, setNodes, edges, setEdges }: { nodes: any[]; setNodes: any; edges: any[]; setEdges: any }) {
  const [draggingNode, setDraggingNode] = useState<string | null>(null);
  const [connectingStart, setConnectingStart] = useState<{ nodeId: string; handle: AnchorHandle } | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [hoveredAnchor, setHoveredAnchor] = useState<{ nodeId: string; handle: AnchorHandle } | null>(null);
  const [mouseCanvasPos, setMouseCanvasPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [viewTransform, setViewTransform] = useState({ x: 0, y: 0, zoom: 1 });
  const [selectedElement, setSelectedElement] = useState<{ type: "node" | "edge"; id: string } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const exportToImage = () => {
    if (!svgRef.current) return;
    const svg = svgRef.current;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    const svgSize = svg.getBoundingClientRect();

    canvas.width = svgSize.width * 2;
    canvas.height = svgSize.height * 2;

    img.onload = () => {
      if (ctx) {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngFile = canvas.toDataURL("image/png");
        const downloadLink = document.createElement("a");
        downloadLink.download = "fluxograma-exacta.png";
        downloadLink.href = pngFile;
        downloadLink.click();
      }
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  const addNode = (type: string) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newNode = {
      id,
      type,
      x: (250 - viewTransform.x) / viewTransform.zoom,
      y: (150 - viewTransform.y) / viewTransform.zoom,
      label: type === "text" ? "Novo Texto" : "Novo " + type,
      color: "#3b82f6",
    };
    setNodes([...nodes, newNode]);
    setSelectedElement({ type: "node", id });
  };

  const handleMouseDownNode = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedElement({ type: "node", id });

    if (e.shiftKey) {
      setConnectingStart({ nodeId: id, handle: "right" });
      return;
    }

    const node = nodes.find((n) => n.id === id);
    if (node) {
      setDraggingNode(id);
      setOffset({ x: e.clientX - node.x * viewTransform.zoom, y: e.clientY - node.y * viewTransform.zoom });
    }
  };

  const handleStartConnection = (nodeId: string, handle: AnchorHandle, e: React.MouseEvent) => {
    e.stopPropagation();
    setConnectingStart({ nodeId, handle });
    setSelectedElement(null);
  };

  const handleTargetNodeClick = (targetNodeId: string, targetHandle?: AnchorHandle) => {
    if (!connectingStart) return;
    if (connectingStart.nodeId === targetNodeId) {
      setConnectingStart(null);
      return;
    }

    const sourceNode = nodes.find((n) => n.id === connectingStart.nodeId);
    const targetNode = nodes.find((n) => n.id === targetNodeId);
    if (!sourceNode || !targetNode) return;

    const chosenHandles = targetHandle
      ? { sourceHandle: connectingStart.handle, targetHandle }
      : { sourceHandle: connectingStart.handle, targetHandle: getBestHandles(sourceNode, targetNode).targetHandle };

    let edgeLabel = "";
    if (sourceNode.type === "decision") {
      const existingEdges = edges.filter((e) => e.source === connectingStart.nodeId);
      edgeLabel = existingEdges.length === 0 ? "Sim" : "Não";
    }

    const newEdge = {
      id: "edge-" + Math.random().toString(36).substr(2, 9),
      source: connectingStart.nodeId,
      target: targetNodeId,
      sourceHandle: chosenHandles.sourceHandle,
      targetHandle: chosenHandles.targetHandle,
      label: edgeLabel,
    };

    setEdges([...edges, newEdge]);
    setConnectingStart(null);
    toast.success("Conexão criada entre bordas!");
  };

  const handleSvgMouseMove = (e: React.MouseEvent) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left - viewTransform.x) / viewTransform.zoom;
    const mouseY = (e.clientY - rect.top - viewTransform.y) / viewTransform.zoom;
    setMouseCanvasPos({ x: mouseX, y: mouseY });

    if (draggingNode) {
      setNodes(
        nodes.map((n) =>
          n.id === draggingNode
            ? { ...n, x: (e.clientX - offset.x) / viewTransform.zoom, y: (e.clientY - offset.y) / viewTransform.zoom }
            : n
        )
      );
    }
  };

  const handleSvgMouseUp = () => {
    setDraggingNode(null);
  };

  const deleteElement = () => {
    if (!selectedElement) return;
    if (selectedElement.type === "node") {
      setNodes(nodes.filter((n) => n.id !== selectedElement.id));
      setEdges(edges.filter((e) => e.source !== selectedElement.id && e.target !== selectedElement.id));
    } else {
      setEdges(edges.filter((e) => e.id !== selectedElement.id));
    }
    setSelectedElement(null);
  };

  const editEdgeLabel = (edgeId: string) => {
    const edge = edges.find((e) => e.id === edgeId);
    if (!edge) return;
    const newLabel = prompt("Rótulo da ligação / caminho:", edge.label || "");
    if (newLabel !== null) {
      setEdges(edges.map((e) => (e.id === edgeId ? { ...e, label: newLabel } : e)));
    }
  };

  const updateSelectedNode = (updates: any) => {
    if (selectedElement?.type === "node") {
      setNodes(nodes.map((n) => (n.id === selectedElement.id ? { ...n, ...updates } : n)));
    }
  };

  const tools = [
    { type: "start", icon: Circle, label: "Início/Fim" },
    { type: "process", icon: Square, label: "Processo" },
    { type: "decision", icon: Diamond, label: "Decisão" },
    { type: "data", icon: Database, label: "Dados" },
    { type: "text", icon: Type, label: "Texto" },
  ];

  const colors = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#6366f1", "#ec4899", "#ffffff"];

  const handlesList: AnchorHandle[] = ["top", "right", "bottom", "left"];

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      setViewTransform((t) => ({
        ...t,
        zoom: Math.min(4, Math.max(0.2, t.zoom * zoomFactor)),
      }));
    };
    el.addEventListener("wheel", onWheelNative, { passive: false });
    return () => el.removeEventListener("wheel", onWheelNative);
  }, []);

  return (
    <div
      ref={containerRef}
      className="flex flex-col h-[calc(100vh-210px)] min-h-[680px] w-full border border-white/10 rounded-2xl overflow-hidden bg-muted/5 relative shadow-card"
      onMouseMove={handleSvgMouseMove}
      onMouseUp={handleSvgMouseUp}
      onKeyDown={(e) => {
        if (e.key === "Escape") setConnectingStart(null);
        if (e.key === "Delete" || e.key === "Backspace") deleteElement();
      }}
      tabIndex={0}
    >
      {/* Toolbar */}
      <div className="absolute left-4 top-4 flex flex-col gap-2 p-2 rounded-2xl border border-white/10 bg-card/90 backdrop-blur-xl shadow-elegant z-20">
        {tools.map((t) => (
          <Button
            key={t.type}
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-xl hover:bg-accent/20 hover:text-accent"
            title={t.label}
            onClick={() => addNode(t.type)}
          >
            <t.icon className="h-5 w-5" />
          </Button>
        ))}
        <div className="h-px bg-white/10 mx-2" />
        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-accent/20 hover:text-accent" title="Exportar PNG" onClick={exportToImage}>
          <Download className="h-5 w-5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-destructive hover:bg-destructive/10" title="Excluir Selecionado" onClick={deleteElement}>
          <Trash2 className="h-5 w-5" />
        </Button>
      </div>

      {/* Viewport controls */}
      <div className="absolute right-4 top-4 flex items-center gap-2 p-1 rounded-xl border border-white/10 bg-card/90 backdrop-blur-xl z-20">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewTransform((t) => ({ ...t, zoom: t.zoom * 1.1 }))}>
          <Plus className="h-4 w-4" />
        </Button>
        <span className="text-[10px] font-bold min-w-[34px] text-center">{Math.round(viewTransform.zoom * 100)}%</span>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewTransform((t) => ({ ...t, zoom: Math.max(0.3, t.zoom / 1.1) }))}>
          <Minus className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" className="h-8 text-[11px] px-2 font-bold" onClick={() => setViewTransform({ x: 0, y: 0, zoom: 1 })}>
          Reset
        </Button>
      </div>

      {/* Connection Mode Indicator Banner */}
      {connectingStart && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground px-4 py-2 rounded-full shadow-lg z-30 flex items-center gap-2 text-xs font-bold animate-pulse">
          <Workflow className="h-4 w-4" />
          <span>Clique no ponto ou forma de destino para conectar (ESC para cancelar)</span>
          <button onClick={() => setConnectingStart(null)} className="ml-2 bg-black/20 rounded-full p-1 hover:bg-black/40">
            &times;
          </button>
        </div>
      )}

      {/* Properties Panel */}
      {selectedElement?.type === "node" && (
        <div className="absolute right-4 bottom-4 w-64 p-4 rounded-2xl border border-white/10 bg-card/90 backdrop-blur-xl shadow-elegant z-20 animate-in slide-in-from-right-4">
          <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">Propriedades da Forma</h4>
          <div className="space-y-4">
            <div>
              <Label className="text-[10px] uppercase font-bold text-muted-foreground/60 mb-1 block">Tipo de Forma</Label>
              <select
                value={nodes.find((n) => n.id === selectedElement.id)?.type || ""}
                onChange={(e) => updateSelectedNode({ type: e.target.value })}
                className="w-full h-8 text-xs bg-muted/20 rounded-md border border-white/10 px-2"
              >
                {tools.map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-[10px] uppercase font-bold text-muted-foreground/60 mb-1 block">Rótulo / Texto</Label>
              <Input
                value={nodes.find((n) => n.id === selectedElement.id)?.label || ""}
                onChange={(e) => updateSelectedNode({ label: e.target.value })}
                className="h-8 text-xs bg-muted/20"
              />
            </div>
            <div>
              <Label className="text-[10px] uppercase font-bold text-muted-foreground/60 mb-1 block">Cor do Destaque</Label>
              <RichColorPicker
                value={nodes.find((n) => n.id === selectedElement.id)?.color || "#3b82f6"}
                onChange={(c) => updateSelectedNode({ color: c })}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {/* SVG Canvas */}
      <svg
        ref={svgRef}
        className="w-full h-full cursor-crosshair outline-none"
        onMouseDown={(e) => {
          if (e.button === 0 && e.target === e.currentTarget) {
            setSelectedElement(null);
            setConnectingStart(null);
          }
        }}
      >
        <defs>
          <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
          </pattern>

          <marker id="arrowhead" markerWidth="12" markerHeight="8" refX="10" refY="4" orient="auto">
            <polygon points="0 0, 12 4, 0 8" fill="#60a5fa" />
          </marker>
          <marker id="arrowhead-selected" markerWidth="12" markerHeight="8" refX="10" refY="4" orient="auto">
            <polygon points="0 0, 12 4, 0 8" fill="#3b82f6" />
          </marker>
        </defs>

        <g transform={`translate(${viewTransform.x}, ${viewTransform.y}) scale(${viewTransform.zoom})`}>
          <rect width="8000" height="8000" x="-4000" y="-4000" fill="url(#grid-pattern)" />

          {/* Existing Edges */}
          {edges.map((edge) => {
            const source = nodes.find((n) => n.id === edge.source);
            const target = nodes.find((n) => n.id === edge.target);
            if (!source || !target) return null;

            const handlePair =
              edge.sourceHandle && edge.targetHandle
                ? { sourceHandle: edge.sourceHandle as AnchorHandle, targetHandle: edge.targetHandle as AnchorHandle }
                : getBestHandles(source, target);

            const sPos = getAnchorCanvasPos(source, handlePair.sourceHandle);
            const tPos = getAnchorCanvasPos(target, handlePair.targetHandle);
            const pathD = getBezierPath(sPos, tPos, handlePair.sourceHandle, handlePair.targetHandle);
            const isSelected = selectedElement?.id === edge.id;

            const midX = (sPos.x + tPos.x) / 2;
            const midY = (sPos.y + tPos.y) / 2;

            return (
              <g key={edge.id} className="cursor-pointer group" onClick={() => setSelectedElement({ type: "edge", id: edge.id })} onDoubleClick={() => editEdgeLabel(edge.id)}>
                <path d={pathD} stroke="transparent" strokeWidth="14" fill="none" />
                <path
                  d={pathD}
                  stroke={isSelected ? "#3b82f6" : "#60a5fa"}
                  strokeWidth={isSelected ? "3" : "2"}
                  fill="none"
                  strokeDasharray={isSelected ? "5 3" : undefined}
                  markerEnd={isSelected ? "url(#arrowhead-selected)" : "url(#arrowhead)"}
                  className="transition-colors group-hover:stroke-accent"
                />

                {edge.label && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect x="-24" y="-12" width="48" height="20" rx="6" fill="#1e293b" stroke="#3b82f6" strokeWidth="1" />
                    <text x="0" y="2" textAnchor="middle" dominantBaseline="middle" className="text-[10px] font-bold fill-white pointer-events-none">
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Active Live Connecting Line Preview */}
          {connectingStart && (() => {
            const startNode = nodes.find((n) => n.id === connectingStart.nodeId);
            if (!startNode) return null;
            const sPos = getAnchorCanvasPos(startNode, connectingStart.handle);
            const activePath = getBezierPath(sPos, mouseCanvasPos, connectingStart.handle, "left");

            return (
              <g className="pointer-events-none">
                <path d={activePath} stroke="#3b82f6" strokeWidth="2.5" strokeDasharray="6 4" fill="none" markerEnd="url(#arrowhead-selected)" />
                <circle cx={mouseCanvasPos.x} cy={mouseCanvasPos.y} r="5" fill="#3b82f6" className="animate-ping" />
              </g>
            );
          })()}

          {/* Render Nodes */}
          {nodes.map((node) => {
            const dims = getNodeDimensions(node.type);
            const isSelected = selectedElement?.id === node.id;
            const isConnectingSource = connectingStart?.nodeId === node.id;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onMouseDown={(e) => handleMouseDownNode(node.id, e)}
                onClick={() => {
                  if (connectingStart && connectingStart.nodeId !== node.id) {
                    handleTargetNodeClick(node.id);
                  }
                }}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
                className={cn("cursor-move group select-none", isSelected && "filter drop-shadow-[0_0_10px_rgba(59,130,246,0.6)]")}
              >
                {/* Shape Geometries */}
                {node.type === "start" && (
                  <rect width={dims.w} height={dims.h} rx={dims.h / 2} fill={node.color} fillOpacity="0.15" stroke={node.color} strokeWidth="2.5" />
                )}
                {node.type === "process" && (
                  <rect width={dims.w} height={dims.h} rx="10" fill={node.color} fillOpacity="0.15" stroke={node.color} strokeWidth="2.5" />
                )}
                {node.type === "decision" && (
                  <polygon
                    points={`${dims.w / 2},0 ${dims.w},${dims.h / 2} ${dims.w / 2},${dims.h} 0,${dims.h / 2}`}
                    fill={node.color}
                    fillOpacity="0.15"
                    stroke={node.color}
                    strokeWidth="2.5"
                  />
                )}
                {node.type === "data" && (
                  <polygon
                    points={`20,0 ${dims.w},0 ${dims.w - 20},${dims.h} 0,${dims.h}`}
                    fill={node.color}
                    fillOpacity="0.15"
                    stroke={node.color}
                    strokeWidth="2.5"
                  />
                )}
                {node.type === "text" && (
                  <rect width={dims.w} height={dims.h} rx="6" fill="transparent" stroke={isSelected ? "#3b82f6" : "transparent"} strokeDasharray="3 3" />
                )}

                {/* Node Label Text */}
                <text
                  x={dims.w / 2}
                  y={dims.h / 2}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="text-xs font-bold uppercase tracking-wide fill-foreground pointer-events-none"
                >
                  {node.label}
                </text>

                {/* Border Connection Handles (Points) */}
                {(isSelected || hoveredNode === node.id || connectingStart) &&
                  handlesList.map((hName) => {
                    const offsetPos = dims.anchors[hName];
                    const isAnchorHovered = hoveredAnchor?.nodeId === node.id && hoveredAnchor?.handle === hName;
                    const isStartHandle = isConnectingSource && connectingStart?.handle === hName;

                    return (
                      <g
                        key={hName}
                        transform={`translate(${offsetPos.x}, ${offsetPos.y})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (connectingStart) {
                            handleTargetNodeClick(node.id, hName);
                          } else {
                            handleStartConnection(node.id, hName, e);
                          }
                        }}
                        onMouseEnter={() => setHoveredAnchor({ nodeId: node.id, handle: hName })}
                        onMouseLeave={() => setHoveredAnchor(null)}
                        className="cursor-pointer group/anchor"
                      >
                        <circle
                          r={isAnchorHovered || isStartHandle ? "9" : "6"}
                          fill="#3b82f6"
                          fillOpacity={isAnchorHovered || isStartHandle ? "0.4" : "0.2"}
                          className="transition-all duration-150"
                        />
                        <circle
                          r={isAnchorHovered || isStartHandle ? "5" : "3.5"}
                          fill={isStartHandle ? "#06b6d4" : isAnchorHovered ? "#60a5fa" : "#ffffff"}
                          stroke="#3b82f6"
                          strokeWidth="1.5"
                          className="transition-all duration-150 shadow-md"
                        />
                      </g>
                    );
                  })}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Help Instructions Overlay */}
      <div className="absolute left-4 bottom-4 p-3.5 rounded-xl border border-white/10 bg-black/40 backdrop-blur-md text-[11px] text-muted-foreground space-y-1 z-20">
        <p className="font-bold text-foreground flex items-center gap-1.5">
          <Workflow className="h-3.5 w-3.5 text-accent" /> Como conectar formas:
        </p>
        <p>1. Passe o mouse sobre qualquer forma para revelar os 4 pontos de conexão nas bordas.</p>
        <p>2. Clique em um ponto da forma de origem e em seguida clique no destino.</p>
        <p>3. Dobre clique em uma linha para adicionar ou alterar o texto do caminho (Sim/Não).</p>
      </div>
    </div>
  );
}

// --- Main Page Component ---
function VisualManagementPage() {
  const { user } = useAuth();
  const [swot, setSwot] = useState({ strengths: ["Equipe qualificada"], weaknesses: ["Baixo orçamento"], opportunities: ["Novos mercados"], threats: ["Concorrência"] });
  const [eisenhower, setEisenhower] = useState([{ id: "1", text: "Finalizar código", quadrant: "do", priority: "high" }]);
  const [fiveW, setFiveW] = useState([{ what: "Projeto X", why: "Expansão", where: "Brasil", when: "Janeiro", who: "Time A", how: "Manual", howMuch: "R$ 0" }]);
  const [pareto, setPareto] = useState([{ cause: "Erros de login", occurrences: 45, percentage: 45 }]);
  const [smart, setSmart] = useState({ specific: "", measurable: "", achievable: "", relevant: "", timeBound: "" });
  const [gut, setGut] = useState([{ id: "1", issue: "Servidor", gravity: 5, urgency: 5, tendency: 5 }]);
  const [raci, setRaci] = useState<RaciData>(INITIAL_RACI);
  const [nodes, setNodes] = useState([{ id: "1", type: "start", x: 400, y: 50, label: "Início" }]);
  const [edges, setEdges] = useState<any[]>([]);
  const [mindMapData, setMindMapData] = useState<MindMapData>(INITIAL_MINDMAP);

  const [activeTab, setActiveTab] = useState("swot");
  const { selectedProjectId, setSelectedProjectId, projects } = useProject();
  const [isCollaborative, setIsCollaborative] = useState(false);
  const [sharedUserIds, setSharedUserIds] = useState<string[]>([]);
  const [currentBoardId, setCurrentBoardId] = useState<string | null>(null);
  const [allUsers, setAllUsers] = useState<{ id: string; full_name: string; job_title?: string | null; department_name?: string | null }[]>([]);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareTargetBoard, setShareTargetBoard] = useState<any | null>(null);
  const [shareSearch, setShareSearch] = useState("");
  const [savingShare, setSavingShare] = useState(false);

  useEffect(() => {
    const loadAllUsers = async () => {
      const [profRes, deptRes] = await Promise.all([
        supabase.from("profiles").select("id, full_name, job_title, department_id").order("full_name"),
        supabase.from("departments").select("id, name"),
      ]);
      const deptMap = Object.fromEntries((deptRes.data || []).map((d: any) => [d.id, d.name]));
      if (profRes.data) {
        setAllUsers(
          profRes.data.map((p: any) => ({
            id: p.id,
            full_name: p.full_name || "Usuário",
            job_title: p.job_title,
            department_name: p.department_id ? deptMap[p.department_id] || null : null,
          }))
        );
      }
    };
    loadAllUsers();
  }, []);

  const printRef = useRef<HTMLDivElement>(null);
  const [exportingPDF, setExportingPDF] = useState(false);

  const handleSaveBoard = async () => {
    if (!user) return;
    const projectIdToSave = selectedProjectId && selectedProjectId !== "all" ? selectedProjectId : null;

    let dataToSave;
    let name = "";
    switch (activeTab) {
      case "swot": dataToSave = swot; name = "Matriz SWOT"; break;
      case "eisenhower": dataToSave = eisenhower; name = "Matriz Eisenhower"; break;
      case "5w2h": dataToSave = fiveW; name = "5W2H"; break;
      case "pareto": dataToSave = pareto; name = "Diagrama de Pareto"; break;
      case "smart": dataToSave = smart; name = "Metas SMART"; break;
      case "gut": dataToSave = gut; name = "Matriz GUT"; break;
      case "raci": dataToSave = raci; name = "Matriz RACI"; break;
      case "flowchart": dataToSave = { nodes, edges }; name = "Fluxograma"; break;
      case "mindmap": dataToSave = mindMapData; name = "Mapa Mental"; break;
    }

    const { data: inserted, error } = await (supabase.from("visual_boards" as any)).insert({
      name,
      tool_type: activeTab,
      project_id: projectIdToSave,
      data: dataToSave,
      user_id: user.id,
      is_collaborative: isCollaborative,
      shared_user_ids: sharedUserIds,
    }).select("id").single();

    if (error) {
      toast.error("Erro ao salvar o painel: " + error.message);
    } else {
      if ((inserted as any)?.id) setCurrentBoardId((inserted as any).id);
      toast.success(
        sharedUserIds.length > 0
          ? `${name} salvo e compartilhado com ${sharedUserIds.length} usuário(s)!`
          : isCollaborative
            ? `${name} salvo como colaborativo para a equipe!`
            : `${name} salvo com sucesso!`
      );
    }
  };

  const handleLoadBoard = async () => {
    const projectIdToLoad = selectedProjectId && selectedProjectId !== "all" ? selectedProjectId : null;
    let query = (supabase.from("visual_boards" as any))
      .select("id, data, is_collaborative, shared_user_ids")
      .eq("tool_type", activeTab)
      .order("created_at", { ascending: false })
      .limit(1);
    if (projectIdToLoad) {
      query = query.eq("project_id", projectIdToLoad);
    }
    const { data, error }: any = await query;

    if (error || !data || data.length === 0) {
      toast.error("Nenhum painel salvo encontrado para este projeto e ferramenta.");
      return;
    }

    setCurrentBoardId(data[0].id);
    setIsCollaborative(Boolean(data[0].is_collaborative));
    setSharedUserIds(Array.isArray(data[0].shared_user_ids) ? data[0].shared_user_ids : []);
    const savedData = data[0].data;
    switch (activeTab) {
      case "swot": setSwot(savedData); break;
      case "eisenhower": setEisenhower(savedData); break;
      case "5w2h": setFiveW(savedData); break;
      case "pareto": setPareto(savedData); break;
      case "smart": setSmart(savedData); break;
      case "gut": setGut(savedData); break;
      case "raci": setRaci(savedData || INITIAL_RACI); break;
      case "flowchart":
        setNodes(savedData.nodes || []);
        setEdges(savedData.edges || []);
        break;
      case "mindmap":
        setMindMapData(savedData || INITIAL_MINDMAP);
        break;
    }
    toast.success("Painel carregado com sucesso!");
  };

  const [aiResult, setAiResult] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [suggestedProject, setSuggestedProject] = useState<any>(null);
  const [suggestedOKR, setSuggestedOKR] = useState<any>(null);

  // Saved boards state
  const [savedBoardsOpen, setSavedBoardsOpen] = useState(false);
  const [savedBoardsList, setSavedBoardsList] = useState<any[]>([]);
  const [loadingSavedBoards, setLoadingSavedBoards] = useState(false);

  const loadSavedBoardsList = async () => {
    setLoadingSavedBoards(true);
    const { data } = await (supabase.from("visual_boards" as any))
      .select("id, name, tool_type, project_id, is_collaborative, shared_user_ids, created_at, projects(name)")
      .order("created_at", { ascending: false });
    if (data) setSavedBoardsList(data);
    setLoadingSavedBoards(false);
  };

  const openShareForCurrent = () => {
    setShareTargetBoard(null);
    setShareSearch("");
    setShareDialogOpen(true);
  };

  const openShareForBoard = (board: any) => {
    setShareTargetBoard(board);
    setSharedUserIds(Array.isArray(board.shared_user_ids) ? board.shared_user_ids : []);
    setShareSearch("");
    setShareDialogOpen(true);
  };

  const toggleShareUser = (uid: string) => {
    setSharedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleConfirmShare = async () => {
    if (!user) return;
    setSavingShare(true);
    try {
      const targetId = shareTargetBoard?.id || currentBoardId;
      const projectIdToSave = shareTargetBoard
        ? shareTargetBoard.project_id || null
        : selectedProjectId && selectedProjectId !== "all"
          ? selectedProjectId
          : null;

      if (targetId) {
        const { error } = await (supabase.from("visual_boards" as any))
          .update({
            shared_user_ids: sharedUserIds,
            is_collaborative: shareTargetBoard ? shareTargetBoard.is_collaborative : isCollaborative,
            project_id: projectIdToSave,
          })
          .eq("id", targetId);
        if (error) throw error;
        toast.success("Compartilhamento atualizado com sucesso!");
        if (savedBoardsOpen) loadSavedBoardsList();
      } else {
        // Save current board first with shared_user_ids
        let dataToSave: any;
        let name = "";
        switch (activeTab) {
          case "swot": dataToSave = swot; name = "Matriz SWOT"; break;
          case "eisenhower": dataToSave = eisenhower; name = "Matriz Eisenhower"; break;
          case "5w2h": dataToSave = fiveW; name = "5W2H"; break;
          case "pareto": dataToSave = pareto; name = "Diagrama de Pareto"; break;
          case "smart": dataToSave = smart; name = "Metas SMART"; break;
          case "gut": dataToSave = gut; name = "Matriz GUT"; break;
          case "raci": dataToSave = raci; name = "Matriz RACI"; break;
          case "flowchart": dataToSave = { nodes, edges }; name = "Fluxograma"; break;
          case "mindmap": dataToSave = mindMapData; name = "Mapa Mental"; break;
        }
        const { data: inserted, error } = await (supabase.from("visual_boards" as any))
          .insert({
            name,
            tool_type: activeTab,
            project_id: projectIdToSave,
            data: dataToSave,
            user_id: user.id,
            is_collaborative: isCollaborative,
            shared_user_ids: sharedUserIds,
          })
          .select("id")
          .single();
        if (error) throw error;
        if ((inserted as any)?.id) setCurrentBoardId((inserted as any).id);
        toast.success(`${name} salvo e compartilhado!`);
      }
      setShareDialogOpen(false);
    } catch (err: any) {
      toast.error("Erro ao compartilhar: " + (err?.message || "tente novamente"));
    } finally {
      setSavingShare(false);
    }
  };

  const handleToggleBoardCollaborative = async (board: any) => {
    const nextVal = !board.is_collaborative;
    const { error } = await (supabase.from("visual_boards" as any))
      .update({ is_collaborative: nextVal })
      .eq("id", board.id);
    if (error) {
      toast.error("Erro ao alterar visibilidade: " + error.message);
    } else {
      toast.success(nextVal ? "Quadro agora é colaborativo com a equipe." : "Quadro agora é restrito ao gestor.");
      loadSavedBoardsList();
    }
  };

  const handleDeleteBoard = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este quadro salvo permanentemente?")) return;
    const { error } = await (supabase.from("visual_boards" as any)).delete().eq("id", id);
    if (error) {
      toast.error("Erro ao excluir quadro: " + error.message);
    } else {
      toast.success("Quadro excluído com sucesso!");
      loadSavedBoardsList();
    }
  };

  const handleLoadBoardById = async (boardItem: any) => {
    const { data, error } = await (supabase.from("visual_boards" as any))
      .select("id, data, tool_type, project_id, is_collaborative, shared_user_ids")
      .eq("id", boardItem.id)
      .single();

    if (error || !data) {
      toast.error("Erro ao carregar o quadro.");
      return;
    }

    const savedData = (data as any).data;
    const toolType = (data as any).tool_type;
    setCurrentBoardId((data as any).id);
    setIsCollaborative(Boolean((data as any).is_collaborative));
    setSharedUserIds(Array.isArray((data as any).shared_user_ids) ? (data as any).shared_user_ids : []);
    if ((data as any).project_id) setSelectedProjectId((data as any).project_id);
    if (toolType) setActiveTab(toolType);

    switch (toolType) {
      case "swot": setSwot(savedData); break;
      case "eisenhower": setEisenhower(savedData); break;
      case "5w2h": setFiveW(savedData); break;
      case "pareto": setPareto(savedData); break;
      case "smart": setSmart(savedData); break;
      case "gut": setGut(savedData); break;
      case "raci": setRaci(savedData || INITIAL_RACI); break;
      case "flowchart":
        setNodes(savedData.nodes || []);
        setEdges(savedData.edges || []);
        break;
      case "mindmap":
        setMindMapData(savedData || INITIAL_MINDMAP);
        break;
    }
    toast.success("Painel carregado com sucesso!");
    setSavedBoardsOpen(false);
  };

  const handleCreateProject = async () => {
    if (!suggestedProject) return;
    const { user } = (await supabase.auth.getUser()).data;
    if (!user) return;

    const { error } = await supabase.from("projects").insert({
      name: suggestedProject.name,
      description: suggestedProject.description,
      status: "ativo",
      owner_id: user.id
    });

    if (error) toast.error("Erro ao criar projeto: " + error.message);
    else toast.success("Projeto sugerido criado com sucesso!");
  };

  const handleExportPDF = async () => {
    if (!printRef.current) return;
    setExportingPDF(true);
    try {
      const canvas = await html2canvas(printRef.current, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? "landscape" : "portrait",
        unit: "px",
        format: [canvas.width, canvas.height]
      });
      pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save("gestao-visual-exacta.pdf");
      toast.success("Projeto exportado em PDF com sucesso!");
    } catch (e) {
      toast.error("Erro ao exportar PDF.");
    } finally {
      setExportingPDF(false);
    }
  };

  const handleCreateOKR = async () => {
    if (!suggestedOKR) return;
    const { user } = (await supabase.auth.getUser()).data;
    if (!user) {
      toast.error("Usuário não autenticado");
      return;
    }

    const table: any = supabase.from("okrs" as any);
    const { error } = await table.insert({
      title: suggestedOKR.title,
      description: suggestedOKR.description || null,
      project_id: selectedProjectId || null,
      owner_id: user.id,
      status: 'em_andamento',
      progress: 0
    });

    if (error) toast.error("Erro ao criar OKR: " + error.message);
    else toast.success("OKR sugerido criado com sucesso!");
  };

  const handleAIAnalysis = async () => {
    setLoadingAI(true);
    const dataToAnalyze = { swot, eisenhower, fiveW, pareto, smart, gut, raci, nodes, edges, mindMap: mindMapData };
    const prompt = `
      Analise os seguintes dados estratégicos, a matriz RACI de responsabilidades, o mapa mental e o fluxo de processo da plataforma EXACTA e forneça insights acionáveis, incluindo otimizações para governança de papéis e entregas.
      
      Dados Estratégicos: ${JSON.stringify({ swot, eisenhower, fiveW, pareto, smart, gut, raci })}
      Mapa Mental: ${JSON.stringify(mindMapData)}
      Fluxograma (Nós e Conexões): ${JSON.stringify({ nodes, edges })}
      
      IMPORTANTE: No final da sua resposta, inclua obrigatoriamente um bloco JSON estruturado como este (não use blocos de código, apenas o JSON bruto após o texto):
      ---JSON_SUGGESTION---
      {
        "project": { "name": "Nome Sugerido", "description": "Descrição detalhada" },
        "okr": { "title": "Título do OKR", "description": "O que deve ser medido" }
      }
      
      Responda em Markdown, com tom profissional e executivo, em português do Brasil.
    `;

    try {
      let result: string | null = null;
      try {
        result = await askGroq(prompt);
      } catch {
        result = await askGemini(prompt);
      }

      if (result) {
        const parts = result.split("---JSON_SUGGESTION---");
        setAiResult(parts[0]);
        if (parts[1]) {
          try {
            const suggestion = JSON.parse(parts[1].trim());
            setSuggestedProject(suggestion.project);
            setSuggestedOKR(suggestion.okr);
          } catch (e) { console.error("JSON parse error", e); }
        }
      }
      setOpenDialog(true);
    } catch (error) {
      toast.error("Erro ao gerar análise de IA.");
    } finally {
      setLoadingAI(false);
    }
  };

  // Definição estruturada das metodologias organizadas por grupos temáticos
  const TOOL_CATEGORIES = [
    {
      name: "Diagnóstico & Análise",
      badge: "Estratégia",
      tools: [
        { id: "swot", label: "Matriz SWOT", desc: "Forças e Fraquezas", icon: LayoutGrid, color: "text-blue-500" },
        { id: "5w2h", label: "Plano 5W2H", desc: "Plano de Ação", icon: ListChecks, color: "text-emerald-500" },
        { id: "pareto", label: "Pareto", desc: "Princípio 80/20", icon: BarChart3, color: "text-amber-500" },
      ]
    },
    {
      name: "Priorização & Decisão",
      badge: "Execução",
      tools: [
        { id: "raci", label: "Matriz RACI", desc: "Responsabilidades", icon: Users, color: "text-indigo-500" },
        { id: "eisenhower", label: "Eisenhower", desc: "Urgência x Impacto", icon: Target, color: "text-red-500" },
        { id: "gut", label: "Matriz GUT", desc: "Gravidade e Urgência", icon: AlertTriangle, color: "text-orange-500" },
        { id: "smart", label: "Metas SMART", desc: "Metas Claras", icon: Star, color: "text-yellow-500" },
      ]
    },
    {
      name: "Visual & Processos",
      badge: "Diagramas",
      tools: [
        { id: "mindmap", label: "Mapa Mental", desc: "Ideias e Nós", icon: Brain, color: "text-purple-500" },
        { id: "flowchart", label: "Fluxograma", desc: "Mapeamento", icon: Workflow, color: "text-cyan-500" },
      ]
    }
  ];

  // Informações da ferramenta ativa para o HUD superior
  const currentToolInfo = TOOL_CATEGORIES.flatMap(c => c.tools).find(t => t.id === activeTab) || {
    id: activeTab,
    label: "Metodologia",
    desc: "Ferramenta de gestão visual",
    icon: LayoutGrid,
    color: "text-accent"
  };

  return (
    <div className="p-4 lg:p-6 w-full max-w-none space-y-5 flex-1 flex flex-col min-h-screen">
      {/* Top Header com Ações Executivas */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-accent font-semibold uppercase tracking-wider bg-accent/10 px-2 py-0.5 rounded-md border border-accent/20">
              Gestão Visual
            </span>
            <span className="text-xs text-muted-foreground">9 Ferramentas Integradas</span>
          </div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold mt-1 tracking-tight">Metodologias & Análise</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Frameworks estratégicos de alta performance para tomada de decisão e planejamento.</p>
        </div>

        {/* Toolbar de Ações de Quadro */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] sm:min-w-[220px]">
            <select
              className="flex h-9 w-full rounded-lg border border-border/60 bg-background/80 px-3 py-1.5 text-xs ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              title="Vincular quadro a um projeto"
            >
              <option value="">Nenhum Projeto (Rascunho)</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <label
            className={cn(
              "flex items-center gap-2 h-9 px-3 rounded-lg border text-xs cursor-pointer select-none transition-colors",
              isCollaborative
                ? "border-accent/60 bg-accent/10 text-accent font-semibold"
                : "border-border/60 bg-background/80 text-muted-foreground hover:text-foreground"
            )}
            title="Quando marcado, toda a equipe do seu setor poderá visualizar e colaborar. Se desmarcado, fica restrito ao gestor."
          >
            <input
              type="checkbox"
              checked={isCollaborative}
              onChange={(e) => setIsCollaborative(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-current cursor-pointer"
            />
            <Users className="h-3.5 w-3.5" />
            <span>Colaborativo</span>
          </label>

          <Button
            onClick={handleLoadBoard}
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 text-xs border-border/60"
            title="Carregar painel salvo deste projeto"
          >
            Carregar
          </Button>

          <Button
            onClick={handleSaveBoard}
            size="sm"
            className="h-9 bg-primary gap-1.5 text-xs text-primary-foreground shadow-xs"
            title="Salvar alterações do quadro atual"
          >
            <Save className="h-3.5 w-3.5" /> Salvar
          </Button>

          <Button
            onClick={openShareForCurrent}
            variant="outline"
            size="sm"
            className={cn(
              "h-9 gap-1.5 text-xs border-border/60",
              sharedUserIds.length > 0 && "border-accent/50 bg-accent/10 text-accent"
            )}
            title="Compartilhar este quadro com usuários de qualquer setor ou vincular a um projeto"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Compartilhar{sharedUserIds.length > 0 ? ` (${sharedUserIds.length})` : ""}</span>
          </Button>

          <Button
            onClick={() => { setSavedBoardsOpen(true); loadSavedBoardsList(); }}
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 text-xs border-border/60"
            title="Gerenciar todos os quadros salvos"
          >
            <FolderOpen className="h-3.5 w-3.5" /> Quadros
          </Button>

          <Button
            onClick={handleAIAnalysis}
            disabled={loadingAI}
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 text-xs border-accent/30 text-accent hover:bg-accent/10 shadow-xs"
            title="Gerar insights automatizados com inteligência artificial"
          >
            {loadingAI ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Brain className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Análise IA</span>
          </Button>

          <Button
            onClick={handleExportPDF}
            disabled={exportingPDF}
            size="sm"
            className="h-9 bg-gradient-primary gap-1.5 text-xs text-primary-foreground shadow-xs"
            title="Exportar ferramenta visual para documento PDF"
          >
            {exportingPDF ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Exportar PDF</span>
          </Button>
        </div>
      </header>

      {/* NOVO HUD MODERNO DE METODOLOGIAS (Categorizado, sem textos embolados) */}
      <div className="bg-card/40 border border-border/50 rounded-2xl p-3 backdrop-blur-md shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {TOOL_CATEGORIES.map((cat) => (
            <div key={cat.name} className="flex flex-col gap-1.5 bg-background/40 border border-border/30 rounded-xl p-2">
              <div className="flex items-center justify-between px-1.5 py-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  {cat.name}
                </span>
                <span className="text-[10px] font-semibold text-accent/80 bg-accent/10 px-1.5 py-0.5 rounded">
                  {cat.badge}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-1">
                {cat.tools.map((tool) => {
                  const Icon = tool.icon;
                  const isActive = activeTab === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setActiveTab(tool.id)}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-all",
                        isActive
                          ? "bg-accent text-accent-foreground font-semibold shadow-xs"
                          : "hover:bg-muted/60 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-accent-foreground" : tool.color)} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold leading-tight truncate">{tool.label}</p>
                        <p className={cn("text-[10px] leading-tight truncate", isActive ? "text-accent-foreground/80" : "text-muted-foreground/60")}>
                          {tool.desc}
                        </p>
                      </div>
                      {isActive && <span className="h-1.5 w-1.5 rounded-full bg-accent-foreground shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col mt-1">
        {/* Card Principal da Ferramenta Visual */}
        <Card ref={printRef} className="p-4 lg:p-6 border-border/40 bg-card/30 backdrop-blur-sm flex-1 min-h-[calc(100vh-320px)] shadow-elegant relative overflow-hidden flex flex-col">
          {/* Header de Contexto da Ferramenta Ativa */}
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-border/30">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-accent/15 flex items-center justify-center text-accent shadow-xs">
                <currentToolInfo.icon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground leading-tight">{currentToolInfo.label}</h2>
                <p className="text-xs text-muted-foreground leading-tight">{currentToolInfo.desc}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[11px] font-medium border-border/50 text-muted-foreground hidden sm:inline-flex">
                Auto-salvamento em rascunho
              </Badge>
            </div>
          </div>

          <TabsContent value="swot" className="mt-0 flex-1"><SwotMatrix data={swot} setData={setSwot} /></TabsContent>
          <TabsContent value="eisenhower" className="mt-0 flex-1"><EisenhowerMatrix tasks={eisenhower} setTasks={setEisenhower} /></TabsContent>
          <TabsContent value="5w2h" className="mt-0 flex-1"><FiveWTwoH rows={fiveW} setRows={setFiveW} /></TabsContent>
          <TabsContent value="pareto" className="mt-0 flex-1"><ParetoDiagram data={pareto} setData={setPareto} /></TabsContent>
          <TabsContent value="smart" className="mt-0 flex-1"><SmartMatrix goal={smart} setGoal={setSmart} /></TabsContent>
          <TabsContent value="gut" className="mt-0 flex-1"><GutMatrix issues={gut} setIssues={setGut} /></TabsContent>
          <TabsContent value="raci" className="mt-0 flex-1 flex flex-col"><RaciMatrix data={raci} setData={setRaci} /></TabsContent>
          <TabsContent value="flowchart" className="mt-0 flex-1 flex flex-col"><FlowchartTool nodes={nodes} setNodes={setNodes} edges={edges} setEdges={setEdges} /></TabsContent>
          <TabsContent value="mindmap" className="mt-0 flex-1 flex flex-col"><MindMapTool data={mindMapData} onChange={setMindMapData} /></TabsContent>
        </Card>
      </Tabs>

      {/* AI Insights Dialog */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-sidebar/95 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-2xl font-display font-bold">
              <div className="h-10 w-10 rounded-xl bg-accent/20 flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-accent" />
              </div>
              Insights Estratégicos (IA)
            </DialogTitle>
          </DialogHeader>

          <div className="mt-4 prose prose-invert prose-accent max-w-none">
            {aiResult && <ReactMarkdown>{aiResult}</ReactMarkdown>}
          </div>

          {(suggestedProject || suggestedOKR) && (
            <div className="mt-8 space-y-4 pt-6 border-t border-white/10">
              <h4 className="text-sm font-bold uppercase tracking-widest text-accent">Ações Recomendadas pela IA</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {suggestedProject && (
                  <Card className="p-4 bg-accent/5 border-accent/20 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-accent">
                      <FolderKanban className="h-4 w-4" />
                      <span className="text-xs font-bold uppercase">Novo Projeto</span>
                    </div>
                    <p className="text-sm font-bold">{suggestedProject.name}</p>
                    <Button size="sm" onClick={handleCreateProject} className="mt-2 bg-accent text-accent-foreground font-bold">Criar Projeto</Button>
                  </Card>
                )}
                {suggestedOKR && (
                  <Card className="p-4 bg-primary/5 border-primary/20 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-primary">
                      <Target className="h-4 w-4" />
                      <span className="text-xs font-bold uppercase">Nova Meta / OKR</span>
                    </div>
                    <p className="text-sm font-bold">{suggestedOKR.title}</p>
                    <Button size="sm" onClick={handleCreateOKR} className="mt-2 bg-primary text-primary-foreground font-bold">Adicionar OKR</Button>
                  </Card>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="mt-8 border-t border-white/10 pt-4">
            <Button onClick={() => setOpenDialog(false)} className="bg-muted hover:bg-muted/80 text-foreground font-bold">Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Saved Boards Dialog */}
      <Dialog open={savedBoardsOpen} onOpenChange={setSavedBoardsOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5 text-accent" />
              Meus Quadros Salvos
            </DialogTitle>
          </DialogHeader>
          <div className="mt-2">
            {loadingSavedBoards ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-accent" />
              </div>
            ) : savedBoardsList.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <FolderOpen className="h-10 w-10 mx-auto mb-3 opacity-40" />
                Nenhum quadro salvo encontrado.
              </div>
            ) : (
              <div className="space-y-2">
                {savedBoardsList.map((board: any) => (
                  <div
                    key={board.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card/60 hover:bg-card/90 transition"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{board.name}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-xs text-muted-foreground uppercase tracking-wide">{board.tool_type}</span>
                        {board.projects?.name && (
                          <span className="text-xs text-accent">{board.projects.name}</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleBoardCollaborative(board)}
                          title="Clique para alternar visibilidade entre equipe e gestor"
                          className={cn(
                            "text-[10px] font-semibold px-2 py-0.5 rounded-full border transition",
                            board.is_collaborative
                              ? "bg-accent/10 text-accent border-accent/30 hover:bg-accent/20"
                              : "bg-muted text-muted-foreground border-border hover:bg-muted/80"
                          )}
                        >
                          {board.is_collaborative ? "Colaborativo (Equipe)" : "Restrito (Gestor)"}
                        </button>
                        <span className="text-xs text-muted-foreground">
                          {new Date(board.created_at).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 ml-2">
                      <button
                        onClick={() => openShareForBoard(board)}
                        title="Compartilhar com usuários de qualquer setor"
                        className={cn(
                          "p-1.5 rounded hover:bg-muted transition",
                          Array.isArray(board.shared_user_ids) && board.shared_user_ids.length > 0
                            ? "text-accent"
                            : "text-muted-foreground hover:text-accent"
                        )}
                      >
                        <Share2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleLoadBoardById(board)}
                        title="Carregar este quadro"
                        className="p-1.5 rounded text-muted-foreground hover:text-accent hover:bg-muted transition"
                      >
                        <FolderOpen className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteBoard(board.id)}
                        title="Excluir este quadro"
                        className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-muted transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setSavedBoardsOpen(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Compartilhar Quadro de Gestão Visual */}
      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Share2 className="h-5 w-5 text-accent" />
              Compartilhar Ferramenta de Gestão Visual
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Compartilhe este quadro com qualquer usuário da organização (independente do setor) ou vincule a um projeto para que todos os membros do projeto tenham acesso.
            </p>

            {!shareTargetBoard && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Projeto Vinculado (acesso automático aos membros do projeto)</Label>
                <select
                  className="flex h-9 w-full rounded-lg border border-border/60 bg-background px-3 py-1.5 text-xs"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                >
                  <option value="">Nenhum Projeto (Acesso por compartilhamento direto)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-xs font-semibold">
                Usuários com Acesso ({sharedUserIds.length} selecionado(s))
              </Label>
              <Input
                placeholder="Buscar usuário por nome ou setor..."
                value={shareSearch}
                onChange={(e) => setShareSearch(e.target.value)}
                className="h-8 text-xs"
              />
              <div className="max-h-56 overflow-y-auto border rounded-lg divide-y">
                {allUsers
                  .filter((u) => u.id !== user?.id)
                  .filter((u) => {
                    if (!shareSearch.trim()) return true;
                    const q = shareSearch.toLowerCase();
                    return (
                      u.full_name.toLowerCase().includes(q) ||
                      (u.department_name || "").toLowerCase().includes(q) ||
                      (u.job_title || "").toLowerCase().includes(q)
                    );
                  })
                  .map((u) => {
                    const checked = sharedUserIds.includes(u.id);
                    return (
                      <label
                        key={u.id}
                        className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-muted/30 transition text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleShareUser(u.id)}
                            className="h-4 w-4 rounded accent-primary cursor-pointer"
                          />
                          <div className="min-w-0">
                            <p className="font-medium truncate">{u.full_name}</p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {u.job_title || "Membro"}
                              {u.department_name ? ` • Setor: ${u.department_name}` : ""}
                            </p>
                          </div>
                        </div>
                        {checked && (
                          <Badge variant="outline" className="text-[10px] border-accent/40 text-accent shrink-0">
                            Compartilhado
                          </Badge>
                        )}
                      </label>
                    );
                  })}
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setShareDialogOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleConfirmShare} disabled={savingShare} className="bg-primary text-primary-foreground gap-1.5">
              {savingShare ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
              Salvar Compartilhamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
