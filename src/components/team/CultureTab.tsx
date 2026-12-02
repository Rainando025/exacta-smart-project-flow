import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useRole } from "@/hooks/useRole";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Compass, Eye, HeartHandshake, Pencil, Plus, Save, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "sonner";

interface ValueItem {
  title: string;
  description: string;
}

export function CultureTab() {
  const { user } = useAuth();
  const { isAdmin } = useRole();

  const [cultureId, setCultureId] = useState<string | null>(null);
  const [mission, setMission] = useState("");
  const [vision, setVision] = useState("");
  const [valuesList, setValuesList] = useState<ValueItem[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit buffers
  const [editMission, setEditMission] = useState("");
  const [editVision, setEditVision] = useState("");
  const [editValues, setEditValues] = useState<ValueItem[]>([]);

  const loadCulture = async () => {
    const { data, error } = await (supabase.from("org_culture" as any))
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Erro ao carregar cultura organizacional:", error);
      return;
    }

    if (data) {
      const row = data as any;
      setCultureId(row.id);
      setMission(row.mission || "");
      setVision(row.vision || "");
      setValuesList(Array.isArray(row.values_list) ? row.values_list : []);
    }
  };

  useEffect(() => {
    loadCulture();
  }, []);

  const startEdit = () => {
    setEditMission(mission);
    setEditVision(vision);
    setEditValues(
      valuesList.length > 0
        ? [...valuesList]
        : [{ title: "", description: "" }]
    );
    setEditing(true);
  };

  const handleSave = async () => {
    if (!isAdmin) return;
    setSaving(true);
    try {
      const cleanedValues = editValues.filter((v) => v.title.trim() || v.description.trim());
      const payload = {
        mission: editMission.trim(),
        vision: editVision.trim(),
        values_list: cleanedValues,
        updated_by: user?.id || null,
        updated_at: new Date().toISOString(),
      };

      if (cultureId) {
        const { error } = await (supabase.from("org_culture" as any))
          .update(payload)
          .eq("id", cultureId);
        if (error) throw error;
      } else {
        const { data, error } = await (supabase.from("org_culture" as any))
          .insert(payload)
          .select("id")
          .single();
        if (error) throw error;
        if ((data as any)?.id) setCultureId((data as any).id);
      }

      toast.success("Missão, Visão e Valores atualizados!");
      setEditing(false);
      await loadCulture();
    } catch (err: any) {
      toast.error("Erro ao salvar: " + (err?.message || "tente novamente"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />
            Cultura Organizacional — Missão, Visão & Valores
          </h2>
          <p className="text-sm text-muted-foreground">
            Pilares estratégicos que guiam nossa organização e decisões diárias.
          </p>
        </div>

        {isAdmin && !editing && (
          <Button onClick={startEdit} variant="outline" className="gap-2 h-9">
            <Pencil className="h-4 w-4" /> Definir / Editar
          </Button>
        )}
      </div>

      {editing ? (
        <Card className="p-6 space-y-6 border-2 border-accent/30 shadow-elegant">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-blue-500 flex items-center gap-1.5">
                <Compass className="h-4 w-4" /> Missão
              </Label>
              <Textarea
                rows={4}
                value={editMission}
                onChange={(e) => setEditMission(e.target.value)}
                placeholder="Qual é o propósito fundamental da organização?"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-purple-500 flex items-center gap-1.5">
                <Eye className="h-4 w-4" /> Visão
              </Label>
              <Textarea
                rows={4}
                value={editVision}
                onChange={(e) => setEditVision(e.target.value)}
                placeholder="Onde a organização deseja chegar nos próximos anos?"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
                <HeartHandshake className="h-4 w-4" /> Valores
              </Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setEditValues((prev) => [...prev, { title: "", description: "" }])}
                className="h-8 text-xs gap-1"
              >
                <Plus className="h-3.5 w-3.5" /> Adicionar Valor
              </Button>
            </div>

            <div className="space-y-3">
              {editValues.map((val, idx) => (
                <div key={idx} className="grid sm:grid-cols-12 gap-2 items-start p-3 rounded-xl border bg-muted/20">
                  <div className="sm:col-span-4">
                    <Input
                      placeholder="Título do valor (ex: Precisão)"
                      value={val.title}
                      onChange={(e) =>
                        setEditValues((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                        )
                      }
                      className="h-9 text-xs font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-7">
                    <Input
                      placeholder="Descrição breve de como esse valor é praticado..."
                      value={val.description}
                      onChange={(e) =>
                        setEditValues((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, description: e.target.value } : item))
                        )
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => setEditValues((prev) => prev.filter((_, i) => i !== idx))}
                      className="h-9 w-9 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={() => setEditing(false)} className="gap-1.5">
              <X className="h-4 w-4" /> Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-gradient-primary gap-1.5">
              <Save className="h-4 w-4" /> {saving ? "Salvando..." : "Salvar Cultura"}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Hero Missão & Visão */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="relative overflow-hidden p-8 border-2 border-blue-500/20 bg-gradient-to-br from-blue-500/10 via-card to-card shadow-elegant">
              <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-blue-500/10 blur-2xl pointer-events-none" />
              <div className="flex items-center gap-3 mb-4">
                <div className="h-11 w-11 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-500">
                  <Compass className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-blue-500">
                    Propósito
                  </span>
                  <h3 className="font-display text-2xl font-bold">Nossa Missão</h3>
                </div>
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-foreground/90 whitespace-pre-wrap">
                {mission || "Missão ainda não definida pelo administrador da organização."}
              </p>
            </Card>

            <Card className="relative overflow-hidden p-8 border-2 border-purple-500/20 bg-gradient-to-br from-purple-500/10 via-card to-card shadow-elegant">
              <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-purple-500/10 blur-2xl pointer-events-none" />
              <div className="flex items-center gap-3 mb-4">
                <div className="h-11 w-11 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-500">
                  <Eye className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-purple-500">
                    Horizonte
                  </span>
                  <h3 className="font-display text-2xl font-bold">Nossa Visão</h3>
                </div>
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-foreground/90 whitespace-pre-wrap">
                {vision || "Visão ainda não definida pelo administrador da organização."}
              </p>
            </Card>
          </div>

          {/* Valores */}
          <Card className="p-8 border-2 border-emerald-500/20 bg-gradient-to-b from-emerald-500/5 to-card shadow-card">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
                <HeartHandshake className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-500">
                  Princípios
                </span>
                <h3 className="font-display text-2xl font-bold">Nossos Valores</h3>
              </div>
            </div>

            {valuesList.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">
                Os valores organizacionais ainda não foram cadastrados pelo administrador.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {valuesList.map((val, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl border border-emerald-500/20 bg-background/60 hover:border-emerald-500/40 transition-all shadow-xs space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-6 w-6 rounded-full bg-emerald-500/15 text-emerald-500 text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <h4 className="font-display font-bold text-base">{val.title}</h4>
                    </div>
                    {val.description && (
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {val.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

