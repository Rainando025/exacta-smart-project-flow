import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useRole } from "@/hooks/useRole";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ShareUsersDialog } from "@/components/team/ShareUsersDialog";
import { Brain, CheckCircle2, Plus, Share2, Sparkles, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type DiscDimension = "D" | "I" | "S" | "C";

interface DiscQuestion {
  id: number;
  prompt: string;
  options: { label: string; dimension: DiscDimension }[];
}

const DISC_QUESTIONS: DiscQuestion[] = [
  {
    id: 1,
    prompt: "Diante de um novo projeto desafiador, qual é sua primeira reação?",
    options: [
      { label: "Assumo a liderança e defino metas rápidas para agir logo", dimension: "D" },
      { label: "Reúno a equipe, gero entusiasmo e troco ideias", dimension: "I" },
      { label: "Busco entender o ritmo da equipe e garantir um ambiente estável", dimension: "S" },
      { label: "Analiso os dados, riscos e requisitos antes de dar o primeiro passo", dimension: "C" },
    ],
  },
  {
    id: 2,
    prompt: "Como você prefere se comunicar no ambiente de trabalho?",
    options: [
      { label: "Direto ao ponto, focado em resultados e decisões", dimension: "D" },
      { label: "De forma expressiva, amigável e inspiradora", dimension: "I" },
      { label: "Com calma, escuta ativa e empatia", dimension: "S" },
      { label: "Com precisão, fatos documentados e clareza técnica", dimension: "C" },
    ],
  },
  {
    id: 3,
    prompt: "O que mais te motiva no dia a dia profissional?",
    options: [
      { label: "Superar metas difíceis e ter autonomia para decidir", dimension: "D" },
      { label: "Reconhecimento, networking e trabalho colaborativo", dimension: "I" },
      { label: "Segurança, harmonia na equipe e constância nos processos", dimension: "S" },
      { label: "Qualidade impecável, lógica e domínio técnico", dimension: "C" },
    ],
  },
  {
    id: 4,
    prompt: "Quando surge um conflito na equipe, você tende a:",
    options: [
      { label: "Enfrentar o problema de frente e resolver rapidamente", dimension: "D" },
      { label: "Usar humor, diálogo e persuasão para aliviar o clima", dimension: "I" },
      { label: "Mediar com paciência buscando consenso entre todos", dimension: "S" },
      { label: "Avaliar objetivamente quem seguiu os critérios e fatos", dimension: "C" },
    ],
  },
  {
    id: 5,
    prompt: "Como você lida com prazos apertados e pressão?",
    options: [
      { label: "Acelero o ritmo, priorizo o essencial e cobro entregas", dimension: "D" },
      { label: "Mantenho o otimismo e mobilizo as pessoas ao redor", dimension: "I" },
      { label: "Mantenho a calma e sigo passo a passo sem pânico", dimension: "S" },
      { label: "Redobro a atenção aos detalhes para não cometer erros", dimension: "C" },
    ],
  },
  {
    id: 6,
    prompt: "Qual ambiente de trabalho extrai o seu melhor?",
    options: [
      { label: "Competitivo, ágil e com desafios constantes", dimension: "D" },
      { label: "Dinâmico, criativo e com muita interação social", dimension: "I" },
      { label: "Previsível, cooperativo e com relações de confiança", dimension: "S" },
      { label: "Estruturado, organizado e orientado por padrões claros", dimension: "C" },
    ],
  },
  {
    id: 7,
    prompt: "Ao tomar uma decisão importante, você confia mais em:",
    options: [
      { label: "Instinto de resultado e impacto imediato", dimension: "D" },
      { label: "Intuição sobre as pessoas e aprovação do grupo", dimension: "I" },
      { label: "Experiência passada e impacto na estabilidade da equipe", dimension: "S" },
      { label: "Planilhas, métricas e análise minuciosa de prós e contras", dimension: "C" },
    ],
  },
  {
    id: 8,
    prompt: "Qual é o seu maior ponto de atenção sob estresse?",
    options: [
      { label: "Ficar impaciente ou autoritário demais", dimension: "D" },
      { label: "Falar demais ou perder o foco nos detalhes", dimension: "I" },
      { label: "Evitar mudanças necessárias para não gerar atrito", dimension: "S" },
      { label: "Ficar perfeccionista demais e travar na análise", dimension: "C" },
    ],
  },
];

const DISC_INFO: Record<
  DiscDimension,
  {
    name: string;
    subtitle: string;
    color: string;
    bg: string;
    border: string;
    strengths: string[];
    tips: string;
  }
> = {
  D: {
    name: "Dominância (D)",
    subtitle: "Foco em Resultados, Agilidade & Decisão",
    color: "text-rose-500",
    bg: "bg-rose-500/10",
    border: "border-rose-500/30",
    strengths: ["Tomada de decisão rápida", "Orientação a metas", "Coragem para assumir riscos", "Liderança direta"],
    tips: "Comunique-se de forma objetiva, apresente resultados e dê autonomia.",
  },
  I: {
    name: "Influência (I)",
    subtitle: "Foco em Pessoas, Comunicação & Entusiasmo",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    strengths: ["Comunicação persuasiva", "Engajamento de equipe", "Criatividade", "Otimismo contagiante"],
    tips: "Valorize ideias, reconheça conquistas em público e mantenha interações dinâmicas.",
  },
  S: {
    name: "Estabilidade (S)",
    subtitle: "Foco em Harmonia, Constância & Cooperação",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
    strengths: ["Escuta ativa e empatia", "Consistência nas entregas", "Lealdade à equipe", "Calma sob pressão"],
    tips: "Ofereça contexto claro, evite mudanças bruscas sem aviso e reforce a segurança.",
  },
  C: {
    name: "Conformidade (C)",
    subtitle: "Foco em Qualidade, Análise & Precisão",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    strengths: ["Rigor analítico", "Atenção a detalhes", "Planejamento estruturado", "Padrão de excelência"],
    tips: "Apresente dados, processos bem definidos e tempo hábil para análise.",
  },
};

export function DiscAnalysisTab({ members }: { members: any[] }) {
  const { user } = useAuth();
  const { isGestor } = useRole();

  const [assessments, setAssessments] = useState<any[]>([]);
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [targetUserId, setTargetUserId] = useState<string>(user?.id || "");
  const [answers, setAnswers] = useState<Record<number, DiscDimension>>({});
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [shareTarget, setShareTarget] = useState<any | null>(null);

  const loadAssessments = async () => {
    const { data, error } = await (supabase.from("disc_assessments" as any))
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) setAssessments(data as any[]);
  };

  useEffect(() => {
    loadAssessments();
  }, []);

  const memberName = (id: string) =>
    members.find((m) => m.id === id)?.full_name || "Usuário";

  const handleOpenNew = () => {
    setTargetUserId(user?.id || members[0]?.id || "");
    setAnswers({});
    setNotes("");
    setNewDialogOpen(true);
  };

  const handleSaveAssessment = async () => {
    if (!user) return;
    if (!targetUserId) return toast.error("Selecione o colaborador avaliado.");
    if (Object.keys(answers).length < DISC_QUESTIONS.length) {
      return toast.error(`Responda todas as ${DISC_QUESTIONS.length} questões para calcular o perfil DISC.`);
    }

    const counts: Record<DiscDimension, number> = { D: 0, I: 0, S: 0, C: 0 };
    Object.values(answers).forEach((dim) => {
      counts[dim] += 1;
    });

    const total = DISC_QUESTIONS.length;
    const dScore = Math.round((counts.D / total) * 100);
    const iScore = Math.round((counts.I / total) * 100);
    const sScore = Math.round((counts.S / total) * 100);
    const cScore = Math.round((counts.C / total) * 100);

    const sorted = (Object.entries(counts) as [DiscDimension, number][]).sort((a, b) => b[1] - a[1]);
    const primary = sorted[0][0];
    const secondary = sorted[1][1] > 0 ? sorted[1][0] : null;

    setSaving(true);
    try {
      const { error } = await (supabase.from("disc_assessments" as any)).insert({
        target_user_id: targetUserId,
        created_by: user.id,
        d_score: dScore,
        i_score: iScore,
        s_score: sScore,
        c_score: cScore,
        primary_profile: primary,
        secondary_profile: secondary,
        answers: Object.entries(answers).map(([q, dim]) => ({ question: Number(q), dimension: dim })),
        notes: notes.trim() || null,
      });
      if (error) throw error;
      toast.success(`Perfil DISC (${primary}${secondary ? `/${secondary}` : ""}) salvo com sucesso!`);
      setNewDialogOpen(false);
      await loadAssessments();
    } catch (err: any) {
      toast.error("Erro ao salvar análise DISC: " + (err?.message || ""));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir esta avaliação DISC?")) return;
    const { error } = await (supabase.from("disc_assessments" as any)).delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Avaliação removida.");
    loadAssessments();
  };

  const handleSaveShare = async (sharedIds: string[]) => {
    if (!shareTarget) return;
    const { error } = await (supabase.from("disc_assessments" as any))
      .update({ shared_user_ids: sharedIds })
      .eq("id", shareTarget.id);
    if (error) {
      toast.error("Erro ao compartilhar: " + error.message);
      return;
    }
    toast.success("Análise DISC compartilhada!");
    loadAssessments();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Brain className="h-5 w-5 text-accent" />
            Análise de Perfil Comportamental (DISC)
          </h2>
          <p className="text-sm text-muted-foreground">
            Mapeie os perfis Dominância, Influência, Estabilidade e Conformidade da equipe.
          </p>
        </div>
        <Button onClick={handleOpenNew} className="bg-gradient-primary gap-2 h-9">
          <Plus className="h-4 w-4" /> Nova Análise DISC
        </Button>
      </div>

      {/* Reference legend */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(["D", "I", "S", "C"] as DiscDimension[]).map((dim) => {
          const info = DISC_INFO[dim];
          return (
            <Card key={dim} className={cn("p-4 border", info.bg, info.border)}>
              <div className="flex items-center justify-between mb-1">
                <span className={cn("font-display font-bold text-sm", info.color)}>{info.name}</span>
                <Badge variant="outline" className={cn("font-mono text-xs", info.color, info.border)}>
                  {dim}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">{info.subtitle}</p>
            </Card>
          );
        })}
      </div>

      {/* Assessments list */}
      {assessments.length === 0 ? (
        <Card className="p-12 text-center border-dashed text-muted-foreground">
          <Brain className="h-10 w-10 mx-auto mb-3 opacity-25" />
          <p className="font-medium text-foreground">Nenhuma análise DISC registrada ainda.</p>
          <p className="text-xs mt-1 mb-4">Clique em "Nova Análise DISC" para realizar o mapeamento comportamental.</p>
          <Button onClick={handleOpenNew} variant="outline" size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" /> Iniciar Teste DISC
          </Button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {assessments.map((item) => {
            const pDim = (item.primary_profile as DiscDimension) || "D";
            const info = DISC_INFO[pDim] || DISC_INFO.D;
            const canManage = isGestor || item.created_by === user?.id;
            const sharedCount = Array.isArray(item.shared_user_ids) ? item.shared_user_ids.length : 0;

            return (
              <Card key={item.id} className="p-5 shadow-card border space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center font-display font-extrabold text-lg border", info.bg, info.color, info.border)}>
                      {item.primary_profile}
                      {item.secondary_profile ? `/${item.secondary_profile}` : ""}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-bold text-base">
                          {memberName(item.target_user_id)}
                        </h3>
                        {sharedCount > 0 && (
                          <Badge variant="outline" className="text-[10px] border-accent/40 text-accent">
                            Compartilhado ({sharedCount})
                          </Badge>
                        )}
                      </div>
                      <p className={cn("text-xs font-semibold", info.color)}>{info.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        Avaliado em {new Date(item.created_at).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setShareTarget(item)}
                        title="Compartilhar análise DISC com outro usuário"
                        className="h-8 w-8 text-muted-foreground hover:text-accent"
                      >
                        <Share2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(item.id)}
                        title="Excluir análise"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                {/* 4 Bars */}
                <div className="space-y-2">
                  {(
                    [
                      { dim: "D" as DiscDimension, val: item.d_score, bar: "bg-rose-500" },
                      { dim: "I" as DiscDimension, val: item.i_score, bar: "bg-amber-500" },
                      { dim: "S" as DiscDimension, val: item.s_score, bar: "bg-emerald-500" },
                      { dim: "C" as DiscDimension, val: item.c_score, bar: "bg-blue-500" },
                    ]
                  ).map((row) => (
                    <div key={row.dim} className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-medium">{DISC_INFO[row.dim].name}</span>
                        <span className="font-mono font-bold">{row.val}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div className={cn("h-full rounded-full transition-all", row.bar)} style={{ width: `${row.val}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Insights */}
                <div className="p-3 rounded-xl bg-muted/30 border text-xs space-y-1.5">
                  <p className="font-semibold flex items-center gap-1.5 text-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-accent" /> Pontos Fortes & Comunicação
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {info.strengths.map((s) => (
                      <Badge key={s} variant="secondary" className="text-[10px] font-normal">
                        {s}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground pt-1">{info.tips}</p>
                  {item.notes && (
                    <p className="text-[11px] italic text-foreground/80 border-t pt-1.5 mt-1.5">
                      Obs: {item.notes}
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* New DISC Assessment Dialog */}
      <Dialog open={newDialogOpen} onOpenChange={setNewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-accent" /> Questionário de Perfil DISC
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-accent" /> Colaborador Avaliado
              </Label>
              <Select
                value={targetUserId}
                onValueChange={setTargetUserId}
                disabled={!isGestor}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Selecione o colaborador" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id} className="text-xs">
                      {m.full_name || "Sem nome"} {m.job_title ? `— ${m.job_title}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-4">
              {DISC_QUESTIONS.map((q) => (
                <Card key={q.id} className="p-4 space-y-2.5 bg-muted/20">
                  <p className="text-xs font-bold">
                    {q.id}. {q.prompt}
                  </p>
                  <div className="grid gap-2">
                    {q.options.map((opt) => {
                      const selected = answers[q.id] === opt.dimension;
                      return (
                        <button
                          key={opt.dimension}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.dimension }))}
                          className={cn(
                            "text-left text-xs p-2.5 rounded-lg border transition flex items-center gap-2",
                            selected
                              ? "border-accent bg-accent/15 text-foreground font-semibold"
                              : "border-border bg-background hover:bg-muted/40 text-muted-foreground"
                          )}
                        >
                          <CheckCircle2 className={cn("h-3.5 w-3.5 shrink-0", selected ? "text-accent" : "opacity-30")} />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </Card>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Observações Adicionais (opcional)</Label>
              <Textarea
                rows={2}
                placeholder="Notas do gestor ou observações comportamentais..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="text-xs"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setNewDialogOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleSaveAssessment} disabled={saving} className="bg-gradient-primary">
              {saving ? "Calculando..." : "Finalizar & Salvar DISC"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <ShareUsersDialog
        open={!!shareTarget}
        onOpenChange={(o) => !o && setShareTarget(null)}
        title={`Compartilhar Análise DISC — ${shareTarget ? memberName(shareTarget.target_user_id) : ""}`}
        members={members}
        currentUserId={user?.id}
        initialSharedIds={Array.isArray(shareTarget?.shared_user_ids) ? shareTarget.shared_user_ids : []}
        onSave={handleSaveShare}
      />
    </div>
  );
}

