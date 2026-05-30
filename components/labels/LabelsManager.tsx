"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@apollo/client";
import { Pencil, Trash2, Plus, Smile } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { GET_LABELS, CREATE_LABEL, RENAME_LABEL, DELETE_LABEL } from "@/lib/graphql/operations";

const EMOJIS = [
  "🍔","🍕","☕","🍺","🍜","🛒","🚗","✈️","🚌","🏠",
  "💡","💊","👗","💅","🎬","🎮","🎓","📚","🏋️","⚽",
  "🎁","💰","🔧","📱","💻","🏥","🐶","🌿","🎵","🏖️",
];

function EmojiPicker({ onPick }: { onPick: (e: string) => void }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="shrink-0" type="button">
          <Smile className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-2" align="start">
        <div className="grid grid-cols-6 gap-0.5">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="text-xl leading-none rounded p-1.5 hover:bg-muted transition-colors"
              onClick={() => onPick(emoji)}
            >
              {emoji}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function LabelsManager() {
  const [newLabel, setNewLabel] = useState("");
  const [renameTarget, setRenameTarget] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data, loading, refetch } = useQuery(GET_LABELS);
  const [createLabel, { loading: creating }] = useMutation(CREATE_LABEL);
  const [renameLabel, { loading: renaming }] = useMutation(RENAME_LABEL);
  const [deleteLabel, { loading: deleting }] = useMutation(DELETE_LABEL);

  const labels: string[] = data?.labels ?? [];

  const handleCreate = async () => {
    if (!newLabel.trim()) return;
    await createLabel({ variables: { name: newLabel.trim() } });
    setNewLabel("");
    refetch();
  };

  const handleRename = async () => {
    if (!renameTarget || !renameValue.trim()) return;
    await renameLabel({ variables: { oldName: renameTarget, newName: renameValue.trim() } });
    setRenameTarget(null);
    refetch();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteLabel({ variables: { name: deleteTarget } });
    setDeleteTarget(null);
    refetch();
  };

  const insertEmoji = (setter: (v: string) => void, current: string, emoji: string) => {
    setter(emoji + " " + current.trimStart());
  };

  return (
    <div className="space-y-4 max-w-md">
      <div className="flex gap-2">
        <EmojiPicker onPick={(e) => insertEmoji(setNewLabel, newLabel, e)} />
        <Input
          placeholder="New label name"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          className="flex-1"
        />
        <Button onClick={handleCreate} disabled={creating || !newLabel.trim()}>
          <Plus className="h-4 w-4 mr-1" />
          Add
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : labels.length === 0 ? (
        <p className="text-sm text-muted-foreground">No labels yet. Create one above.</p>
      ) : (
        <div className="rounded-md border divide-y">
          {labels.map((label) => (
            <div key={label} className="flex items-center justify-between px-4 py-2.5">
              <span className="text-sm font-medium">{label}</span>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => {
                    setRenameTarget(label);
                    setRenameValue(label);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setDeleteTarget(label)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!renameTarget} onOpenChange={() => setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename label</DialogTitle>
          </DialogHeader>
          <div className="flex gap-2">
            <EmojiPicker onPick={(e) => insertEmoji(setRenameValue, renameValue, e)} />
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleRename()}
              autoFocus
              className="flex-1"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button onClick={handleRename} disabled={renaming || !renameValue.trim()}>
              Rename
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete &quot;{deleteTarget}&quot;?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will remove the label from all transactions.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
