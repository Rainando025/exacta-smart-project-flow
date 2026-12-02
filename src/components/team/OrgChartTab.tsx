import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useRole } from "@/hooks/useRole";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ShareUsersDialog } from "@/components/team/ShareUsersDialog";
import { Globe, Lock, Network, Pencil, Plus, Save, Share2, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface OrgNode {
  id: string;
  name: string;
  role: string;
  department: string;
  parentId: string | null;
  color: string;
}

const NODE_COLORS = [
  { label: "Azul", value: "border-blue-500/50 bg-blue-500/10 text-blue-600 dark:text-blue-300" },
  { label: "Roxo", value: "border-purple-500/50 bg-purple-500/10 text-purple-600 dark:text-purple-300" },
  { label: "Esmeralda", value: "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" },
  { label: "Âmbar", value: "border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-300" },
  { label: "Rosa", value: "border-rose-500/50 bg-rose-500/10 text-rose-600 dark:text-rose-300" },
];

export function OrgChartTab({ members }: { members: any[] }) {
  const { user } = useAuth();
  const { isGestor } = useRole();

  const [charts, setCharts] = useState<any[]>([]);
  const [activeChartId, setActiveChartId] = useState<string | null>(null);
  const [chartName, setChartName] = useState("Organograma Geral");
  const [isPublic, setIsPublic] = useState(true);
  const [sharedUserIds, setSharedUserIds] = useState<string[]>([]);
  const [nodes, setNodes] = useState<OrgNode[]>([
    {
      id: "root-1",
      name: "Diretoria Executiva",
      role: "CEO / Diretor Geral",
      department: "Diretoria",
      parentId: null,
      color: NODE_COLORS[0].value,
    },
  ]);
  const [saving, setSaving] = useState(false);

  // Add/Edit node modal
  const [nodeDialog, setNodeDialog] = useState(false);
  const [editingNode, setEditingNode] = useState<OrgNode | null>(null);
  const [nodeForm, setNodeForm] = useState<Omit<OrgNode, "id">>({
    name: "",
    role: "",
    department: "",
    parentId: null,
    color: NODE_COLORS[0].value,
  });

  // Share dialog
  const [shareOpen, setShareOpen] = useState(false);

  const loadCharts = async () => {
    const { data, error } = await (supabase.from("org_charts" as any))
      .select("*")
      .order("updated_at", { ascending: false });
    if (!error && data) {
      const list = data as any[];
      setCharts(list);
      if (list.length > 0 && !activeChartId) {
        selectChart(list[0]);
      }
    }
  };

  useEffect(() => {
    loadCharts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectChart = (chart: any) => {
    setActiveChartId(chart.id);
    setChartName(chart.name || "Organograma");
    setIsPublic(Boolean(chart.is_public));
    setSharedUserIds(Array.isArray(chart.shared_user_ids) ? chart.shared_user_ids : []);
    setNodes(Array.isArray(chart.nodes) && chart.nodes.length > 0 ? chart.nodes : []);
  };

  const handleNewChart = () => {
    setActiveChartId(null);
    setChartName("Novo Organograma");
    setIsPublic(false);
    setSharedUserIds([]);
    setNodes([
      {
        id: "node-" + Date.now(),
        name: "Liderança",
        role: "Diretor / Gestor",
        department: "Geral",
        parentId: null,
        color: NODE_COLORS[0].value,
      },
    ]);
  };

  const handleSaveChart = async () => {
    if (!user) return;
    if (!chartName.trim()) return toast.error("Informe um nome para o organograma.");
    setSaving(true);
    try {
      const payload = {
        name: chartName.trim(),
        nodes,
        is_public: isPublic,
        shared_user_ids: sharedUserIds,
        updated_at: new Date().toISOString(),
      };

      if (activeChartId) {
        const { error } = await (supabase.from("org_charts" as any))
          .update(payload)
          .eq("id", activeChartId);
        if (error) throw error;
        toast.success("Organograma atualizado!");
      } else {
        const { data, error } = await (supabase.from("org_charts" as any))
          .insert({ ...payload, created_by: user.id })
          .select("*")
          .single();
        if (error) throw error;
        if (data) setActiveChartId((data as any).id);
        toast.success("Organograma criado!");
      }
      await loadCharts();
    } catch (err: any) {
      toast.error("Erro ao salvar organograma: " + (err?.message || ""));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteChart = async () => {
    if (!activeChartId) return;
    if (!confirm(`Excluir o organograma "${chartName}"?`)) return;
    const { error } = await (supabase.from("org_charts" as any)).delete().eq("id", activeChartId);
    if (error) return toast.error(error.message);
    toast.success("Organograma excluído.");
    setActiveChartId(null);
    handleNewChart();
    loadCharts();
  };

  const openAddNode = (parentId: string | null = null) => {
    setEditingNode(null);
    setNodeForm({
      name: "",
      role: "",
      department: "",
      parentId,
      color: NODE_COLORS[parentId ? 1 : 0].value,
    });
    setNodeDialog(true);
  };

  const openEditNode = (node: OrgNode) => {
    setEditingNode(node);
    setNodeForm({
      name: node.name,
      role: node.role,
      department: node.department,
      parentId: node.parentId,
      color: node.color || NODE_COLORS[0].value,
    });
    setNodeDialog(true);
  };

  const saveNode = () => {
    if (!nodeForm.name.trim() || !nodeForm.role.trim()) {
      return toast.error("Nome e cargo são obrigatórios.");
    }
    if (editingNode) {
      setNodes((prev) =>
        prev.map((n) => (n.id === editingNode.id ? { ...editingNode, ...nodeForm } : n))
      );
    } else {
      setNodes((prev) => [
        ...prev,
        { id: "node-" + Date.now(), ...nodeForm },
      ]);
    }
    setNodeDialog(false);
  };

  const removeNode = (id: string) => {
    if (!confirm("Remover este cargo e seus subordinados diretos?")) return;
    const toRemove = new Set<string>([id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const n of nodes) {
        if (n.parentId && toRemove.has(n.parentId) && !toRemove.has(n.id)) {
          toRemove.add(n.id);
          changed = true;
        }
      }
    }
    setNodes((prev) => prev.filter((n) => !toRemove.has(n.id)));
  };

  const handleSaveShare = async (newSharedIds: string[]) => {
    setSharedUserIds(newSharedIds);
    if (activeChartId) {
      const { error } = await (supabase.from("org_charts" as any))
        .update({ shared_user_ids: newSharedIds })
        .eq("id", activeChartId);
      if (error) {
        toast.error("Erro ao compartilhar: " + error.message);
        return;
      }
      toast.success("Organograma compartilhado com sucesso!");
      loadCharts();
    } else {
      toast.info("Usuários selecionados! Clique em 'Salvar' para gravar o organograma.");
    }
  };

  const activeChart = charts.find((c) => c.id === activeChartId);
  const canEdit = !activeChart || isGestor || activeChart.created_by === user?.id;

  const renderTree = (parentId: string | null): React.ReactNode => {
    const children = nodes.filter((n) => n.parentId === parentId);
    if (children.length === 0) return null;

    return (
      <div className="flex flex-wrap justify-center gap-6 pt-6 relative">
        {children.map((node) => {
          const subChildren = nodes.filter((n) => n.parentId === node.id);
          return (
            <div key={node.id} className="flex flex-col items-center">
              <div className={cn("relative rounded-2xl border-2 p-4 min-w-[200px] max-w-[240px] shadow-card transition-all bg-card", node.color)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-foreground truncate">{node.name}</p>
                    <p className="text-xs font-semibold opacity-90 truncate">{node.role}</p>
                    {node.department && (
                      <Badge variant="outline" className="mt-1.5 text-[10px]">
                        {node.department}
                      </Badge>
                    )}
                  </div>
                </div>

                {canEdit && (
                  <div className="flex items-center justify-end gap-1 mt-3 pt-2 border-t border-border/40">
                    <button
                      type="button"
                      onClick={() => openAddNode(node.id)}
                      title="Adicionar subordinado"
                      className="p-1 rounded hover:bg-background/60 text-xs flex items-center gap-1 text-foreground/80 hover:text-accent"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditNode(node)}
                      title="Editar"
                      className="p-1 rounded hover:bg-background/60 text-foreground/80 hover:text-accent"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeNode(node.id)}
                      title="Remover"
                      className="p-1 rounded hover:bg-background/60 text-foreground/80 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {subChildren.length > 0 && (
                <>
                  <div className="w-px h-6 bg-border" />
                  <div className="border-t border-border w-full flex justify-center">
                    {renderTree(node.id)}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Network className="h-5 w-5 text-accent" />
            Organograma Corporativo
          </h2>
          <p className="text-sm text-muted-foreground">
            Estruture hierarquias, setores e compartilhe com sua equipe.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {charts.length > 0 && (
            <Select
              value={activeChartId || ""}
              onValueChange={(id) => {
                const found = charts.find((c) => c.id === id);
                if (found) selectChart(found);
              }}
            >
              <SelectTrigger className="w-[200px] h-9 text-xs">
                <SelectValue placeholder="Selecionar organograma" />
              </SelectTrigger>
              <SelectContent>
                {charts.map((c) => (
                  <SelectItem key={c.id} value={c.id} className="text-xs">
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {isGestor && (
            <Button variant="outline" size="sm" onClick={handleNewChart} className="h-9 gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> Novo
            </Button>
          )}

          {canEdit && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShareOpen(true)}
                className={cn(
                  "h-9 gap-1.5 text-xs",
                  sharedUserIds.length > 0 && "border-accent/50 bg-accent/10 text-accent"
                )}
              >
                <Share2 className="h-3.5 w-3.5" /> Compartilhar{sharedUserIds.length > 0 ? ` (${sharedUserIds.length})` : ""}
              </Button>
              <Button size="sm" onClick={handleSaveChart} disabled={saving} className="bg-gradient-primary h-9 gap-1.5 text-xs">
                <Save className="h-3.5 w-3.5" /> {saving ? "Salvando..." : "Salvar"}
              </Button>
              {activeChartId && (
                <Button variant="ghost" size="icon" onClick={handleDeleteChart} className="h-9 w-9 text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Chart header settings */}
      {canEdit && (
        <Card className="p-4 flex flex-wrap items-center gap-4 bg-muted/20">
          <div className="flex-1 min-w-[220px]">
            <Label className="text-[11px] text-muted-foreground">Nome do Organograma</Label>
            <Input
              value={chartName}
              onChange={(e) => setChartName(e.target.value)}
              className="h-8 text-xs mt-1"
            />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer mt-4">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 rounded accent-primary"
            />
            {isPublic ? <Globe className="h-3.5 w-3.5 text-emerald-500" /> : <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
            <span>Visível para toda a organização</span>
          </label>
          <Button size="sm" variant="outline" onClick={() => openAddNode(null)} className="h-8 text-xs gap-1.5 mt-4">
            <Plus className="h-3.5 w-3.5" /> Adicionar Cargo Raiz
          </Button>
        </Card>
      )}

      {/* Visual Tree */}
      <Card className="p-6 overflow-x-auto min-h-[360px] bg-card/50 border shadow-card">
        {nodes.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">
            Nenhum cargo adicionado. Clique em "Adicionar Cargo Raiz" para começar.
          </div>
        ) : (
          <div className="min-w-max flex flex-col items-center pb-6">
            {renderTree(null)}
          </div>
        )}
      </Card>

      {/* Add/Edit Node Dialog */}
      <Dialog open={nodeDialog} onOpenChange={setNodeDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              {editingNode ? "Editar Posição" : "Adicionar Posição no Organograma"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs">Preencher com membro (opcional)</Label>
              <Select
                onValueChange={(uid) => {
                  const m = members.find((x) => x.id === uid);
                  if (m) {
                    setNodeForm((f) => ({
                      ...f,
                      name: m.full_name || f.name,
                      role: m.job_title || f.role,
                    }));
                  }
                }}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Selecionar membro da equipe..." />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id} className="text-xs">
                      {m.full_name} {m.job_title ? `(${m.job_title})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Nome / Titular *</Label>
              <Input
                value={nodeForm.name}
                onChange={(e) => setNodeForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ex: Maria Silva"
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Cargo / Função *</Label>
              <Input
                value={nodeForm.role}
                onChange={(e) => setNodeForm((f) => ({ ...f, role: e.target.value }))}
                placeholder="Ex: Gerente de Projetos"
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Setor / Departamento</Label>
              <Input
                value={nodeForm.department}
                onChange={(e) => setNodeForm((f) => ({ ...f, department: e.target.value }))}
                placeholder="Ex: Operações"
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Cor do Card</Label>
              <Select
                value={nodeForm.color}
                onValueChange={(v) => setNodeForm((f) => ({ ...f, color: v }))}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NODE_COLORS.map((c) => (
                    <SelectItem key={c.label} value={c.value} className="text-xs">
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setNodeDialog(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={saveNode} className="bg-gradient-primary">
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share Org Chart Dialog */}
      <ShareUsersDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        title={`Compartilhar Organograma — ${chartName}`}
        members={members}
        currentUserId={user?.id}
        initialSharedIds={sharedUserIds}
        onSave={handleSaveShare}
      />
    </div>
  );
}

