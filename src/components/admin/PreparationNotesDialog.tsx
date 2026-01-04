import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChefHat, Plus, X } from "lucide-react";
import { toast } from "sonner";

interface BrewingStep {
  step: number;
  instruction: string;
  duration_seconds?: number;
}

interface PreparationNotesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: {
    id: string;
    name: string;
    preparation_notes?: string | null;
    brewing_instructions?: any;
    quality_standards?: string | null;
    preparation_time_minutes?: number;
  };
  onSave: (data: {
    preparation_notes: string | null;
    brewing_instructions: BrewingStep[] | null;
    quality_standards: string | null;
    preparation_time_minutes: number;
  }) => Promise<void>;
}

export function PreparationNotesDialog({ open, onOpenChange, item, onSave }: PreparationNotesDialogProps) {
  const [preparationNotes, setPreparationNotes] = useState(item.preparation_notes || '');
  const [qualityStandards, setQualityStandards] = useState(item.quality_standards || '');
  const [preparationTime, setPreparationTime] = useState(item.preparation_time_minutes || 5);
  const [brewingSteps, setBrewingSteps] = useState<BrewingStep[]>(
    Array.isArray(item.brewing_instructions) && item.brewing_instructions.length > 0
      ? item.brewing_instructions
      : [{ step: 1, instruction: '', duration_seconds: undefined }]
  );
  const [saving, setSaving] = useState(false);

  const addStep = () => {
    setBrewingSteps([...brewingSteps, { step: brewingSteps.length + 1, instruction: '', duration_seconds: undefined }]);
  };

  const removeStep = (index: number) => {
    const newSteps = brewingSteps.filter((_, i) => i !== index);
    // Renumber steps
    newSteps.forEach((step, idx) => {
      step.step = idx + 1;
    });
    setBrewingSteps(newSteps);
  };

  const updateStep = (index: number, field: keyof BrewingStep, value: any) => {
    const newSteps = [...brewingSteps];
    (newSteps[index] as any)[field] = value;
    setBrewingSteps(newSteps);
  };

  const handleSave = async () => {
    // Filter out empty steps
    const validSteps = brewingSteps.filter(step => step.instruction.trim());
    
    setSaving(true);
    try {
      await onSave({
        preparation_notes: preparationNotes.trim() || null,
        brewing_instructions: validSteps.length > 0 ? validSteps : null,
        quality_standards: qualityStandards.trim() || null,
        preparation_time_minutes: preparationTime,
      });
      
      toast.success("Preparation notes updated");
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error?.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ChefHat className="h-5 w-5" />
            Preparation Instructions: {item.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Preparation Time */}
          <div>
            <Label htmlFor="prep-time">Estimated Preparation Time (minutes)</Label>
            <Input
              id="prep-time"
              type="number"
              min="1"
              max="60"
              value={preparationTime}
              onChange={(e) => setPreparationTime(parseInt(e.target.value) || 5)}
              className="mt-1"
            />
          </div>

          {/* General Notes */}
          <div>
            <Label htmlFor="prep-notes">General Preparation Notes</Label>
            <Textarea
              id="prep-notes"
              value={preparationNotes}
              onChange={(e) => setPreparationNotes(e.target.value)}
              placeholder="General tips, techniques, or important information for staff..."
              rows={4}
              className="mt-1"
            />
          </div>

          {/* Step-by-Step Instructions */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <Label>Step-by-Step Brewing Instructions</Label>
              <Button onClick={addStep} size="sm" variant="outline" className="gap-2">
                <Plus className="h-4 w-4" />
                Add Step
              </Button>
            </div>
            
            <div className="space-y-3">
              {brewingSteps.map((step, index) => (
                <Card key={index} className="p-4">
                  <div className="flex items-start gap-4">
                    <Badge className="text-lg px-3 py-1 flex-shrink-0">
                      Step {step.step}
                    </Badge>
                    <div className="flex-1 space-y-3">
                      <Input
                        placeholder="e.g., Grind 18g of beans"
                        value={step.instruction}
                        onChange={(e) => updateStep(index, 'instruction', e.target.value)}
                      />
                      <div className="flex items-center gap-2">
                        <Label className="text-sm">Duration (seconds):</Label>
                        <Input
                          type="number"
                          placeholder="Optional"
                          value={step.duration_seconds || ''}
                          onChange={(e) => updateStep(index, 'duration_seconds', e.target.value ? parseInt(e.target.value) : undefined)}
                          className="w-32"
                        />
                      </div>
                    </div>
                    {brewingSteps.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeStep(index)}
                        className="text-red-600 flex-shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Quality Standards */}
          <div>
            <Label htmlFor="quality-standards">Quality Standards & Checks</Label>
            <Textarea
              id="quality-standards"
              value={qualityStandards}
              onChange={(e) => setQualityStandards(e.target.value)}
              placeholder="What to look for, quality checks, common issues to avoid..."
              rows={4}
              className="mt-1"
            />
          </div>

          {/* Example */}
          <Card className="bg-blue-50 border-blue-200 p-4">
            <p className="text-sm font-semibold text-blue-900 mb-2">💡 Example:</p>
            <div className="text-xs text-blue-800 space-y-1">
              <p><strong>Prep Time:</strong> 3 minutes</p>
              <p><strong>Notes:</strong> Use fresh beans ground to espresso fineness</p>
              <p><strong>Steps:</strong> 1) Grind beans (10s) → 2) Tamp (5s) → 3) Extract (25-30s)</p>
              <p><strong>Quality:</strong> Check crema is golden-brown, temperature 90-96°C</p>
            </div>
          </Card>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Instructions"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

