import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Share2, Loader2 } from "lucide-react";

interface MemberOption {
  id: string;
  full_name?: string | null;
  job_title?: string | null;
}

interface ShareUsersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  members: MemberOption[];
  currentUserId?: string;
  initialSharedIds: string[];
  onSave: (sharedIds: string[]) => Promise<void>;
}

export function ShareUsersDialog({
  open,
  onOpenChange,
  title,
  members,
  currentUserId,
  initialSharedIds,
  onSave,
}: ShareUsersDialogProps) {
  const [selected, setSelected] = useState<string[]>(initialSharedIds);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  // Sync when opened with new initialSharedIds
  const handleOpenChange = (next: boolean) => {
    if (next) {
      setSelected(initialSharedIds);
      setSearch("");
    }
    onOpenChange(next);
  };

  const toggle = (uid: string) => {
    setSelected((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onSave(selected);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const filtered = members
    .filter((m) => m.id !== currentUserId)
    .filter((m) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        (m.full_name || "").toLowerCase().includes(q) ||
        (m.job_title || "").toLowerCase().includes(q)
      );
    });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Share2 className="h-4 w-4 text-accent" />
            {title}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder="Buscar usuário por nome ou cargo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 text-xs"
          />
          <div className="max-h-60 overflow-y-auto border rounded-lg divide-y">
            {filtered.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                Nenhum usuário encontrado.
              </p>
            ) : (
              filtered.map((m) => {
                const isChecked = selected.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-muted/30 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggle(m.id)}
                        className="h-4 w-4 rounded accent-primary cursor-pointer"
                      />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{m.full_name || "Sem nome"}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {m.job_title || "Membro"}
                        </p>
                      </div>
                    </div>
                    {isChecked && (
                      <Badge variant="outline" className="text-[10px] border-accent/40 text-accent shrink-0">
                        Compartilhado
                      </Badge>
                    )}
                  </label>
                );
              })
            )}
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            size="sm"
            onClick={handleConfirm}
            disabled={saving}
            className="bg-gradient-primary gap-1.5"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
            Salvar ({selected.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

