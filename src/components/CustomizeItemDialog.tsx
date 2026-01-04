import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatMoney } from "@/lib/utils/format";
import type { CartModifier } from "@/hooks/useCart";
import type { CustomizationOption } from "@/lib/customizations";

type Promotion = {
  id: string;
  discount_type: 'percent'|'amount';
  value_cents: number;
  percent: number;
};

interface CustomizeItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemName: string;
  basePriceCents: number;
  options: CustomizationOption[];
  onConfirm: (result: { modifiers: CartModifier[]; totalPrice: number }) => void;
  initialModifiers?: CartModifier[];
  promotions?: Promotion[];
}

type SelectionState = Record<string, string | string[]>;

export const CustomizeItemDialog = ({
  open,
  onOpenChange,
  itemName,
  basePriceCents,
  options,
  onConfirm,
  initialModifiers,
  promotions,
}: CustomizeItemDialogProps) => {
  const [selections, setSelections] = useState<SelectionState>({});

  useEffect(() => {
    if (!open) {
      setSelections({});
      return;
    }

    const initialSelections: SelectionState = {};
    options.forEach((option) => {
      if (option.type === "single") {
        const defaultValue =
          typeof option.defaultValue === "string"
            ? option.defaultValue
            : option.options[0]?.id;
        if (defaultValue) {
          initialSelections[option.id] = defaultValue;
        }
      } else {
        initialSelections[option.id] = Array.isArray(option.defaultValue)
          ? [...option.defaultValue]
          : [];
      }
    });

    // If initial modifiers provided (for editing), map them back onto selections by name
    if (initialModifiers && initialModifiers.length > 0) {
      for (const mod of initialModifiers) {
        const opt = options.find((o) => o.name === mod.name);
        if (!opt) continue;
        const choice = opt.options.find((c) => c.name === mod.value);
        if (!choice) continue;
        if (opt.type === "single") {
          initialSelections[opt.id] = choice.id;
        } else {
          const arr = Array.isArray(initialSelections[opt.id]) ? (initialSelections[opt.id] as string[]) : [];
          if (!arr.includes(choice.id)) arr.push(choice.id);
          initialSelections[opt.id] = arr;
        }
      }
    }
    setSelections(initialSelections);
  }, [open, options, initialModifiers]);

  const toggleMultiSelection = (optionId: string, value: string, maxSelections?: number) => {
    setSelections((prev) => {
      const current = Array.isArray(prev[optionId]) ? [...prev[optionId]] : [];
      const valueIndex = current.indexOf(value);

      if (valueIndex > -1) {
        current.splice(valueIndex, 1);
        return { ...prev, [optionId]: current };
      }

      if (maxSelections && current.length >= maxSelections) {
        return prev;
      }

      return { ...prev, [optionId]: [...current, value] };
    });
  };

  const { modifiers, modifiersPriceCents } = useMemo(() => {
    const calculatedModifiers: CartModifier[] = [];
    let totalModifierCents = 0;

    options.forEach((option) => {
      const selection = selections[option.id];

      if (option.type === "single" && typeof selection === "string") {
        const choice = option.options.find((opt) => opt.id === selection);
        if (choice) {
          calculatedModifiers.push({
            name: option.name,
            value: choice.name,
            price: choice.price,
          });
          totalModifierCents += Math.round(choice.price * 100);
        }
      }

      if (option.type === "multiple" && Array.isArray(selection)) {
        selection.forEach((value) => {
          const choice = option.options.find((opt) => opt.id === value);
          if (choice) {
            calculatedModifiers.push({
              name: option.name,
              value: choice.name,
              price: choice.price,
            });
            totalModifierCents += Math.round(choice.price * 100);
          }
        });
      }
    });

    return { modifiers: calculatedModifiers, modifiersPriceCents: totalModifierCents };
  }, [options, selections]);

  const hasMissingRequired = useMemo(() => {
    return options.some((option) => {
      if (!option.required) return false;
      const selection = selections[option.id];
      if (option.type === "single") {
        return typeof selection !== "string" || selection.length === 0;
      }
      return !Array.isArray(selection) || selection.length === 0;
    });
  }, [options, selections]);

  const finalPriceCents = basePriceCents + modifiersPriceCents;

  const { discountedCents, breakdown } = useMemo(() => {
    const promos = promotions || [];
    if (!promos || promos.length === 0) return { discountedCents: finalPriceCents, breakdown: [] as { label: string; amountCents: number }[] };
    let current = finalPriceCents;
    const lines: { label: string; amountCents: number }[] = [];
    promos.filter(p => p.discount_type === 'percent' && (p.percent || 0) > 0).forEach(p => {
      const before = current;
      const pct = Math.max(0, p.percent || 0) / 100;
      const after = Math.max(0, Math.round(current * (1 - pct)));
      lines.push({ label: `${(p.percent || 0).toFixed(0)}% off`, amountCents: before - after });
      current = after;
    });
    promos.filter(p => p.discount_type === 'amount' && (p.value_cents || 0) > 0).forEach(p => {
      const before = current;
      const after = Math.max(0, before - Math.max(0, p.value_cents || 0));
      lines.push({ label: `-${formatMoney(Math.max(0, p.value_cents || 0))}`, amountCents: before - after });
      current = after;
    });
    return { discountedCents: current, breakdown: lines };
  }, [finalPriceCents, promotions]);

  const handleConfirm = () => {
    if (hasMissingRequired) return;
    const totalPrice = discountedCents / 100;
    onConfirm({ modifiers, totalPrice });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Customize {itemName}</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-6 py-2">
            {options.map((option) => (
              <div key={option.id} className="space-y-3">
                <div>
                  <p className="font-medium">{option.name}</p>
                  {option.description && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {option.description}
                    </p>
                  )}
                  {option.required && (
                    <p className="text-xs text-primary mt-1">Required</p>
                  )}
                  {option.maxSelections && (
                    <p className="text-xs text-muted-foreground">
                      Up to {option.maxSelections} selections
                    </p>
                  )}
                </div>

                {option.type === "single" ? (
                  <RadioGroup
                    value={typeof selections[option.id] === "string" ? (selections[option.id] as string) : undefined}
                    onValueChange={(value) =>
                      setSelections((prev) => ({ ...prev, [option.id]: value }))
                    }
                    className="space-y-2"
                  >
                    {option.options.map((choice) => (
                      <Label
                        key={choice.id}
                        htmlFor={`${option.id}-${choice.id}`}
                        className="flex items-center justify-between rounded-lg border p-3 cursor-pointer hover:bg-muted"
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem
                            value={choice.id}
                            id={`${option.id}-${choice.id}`}
                          />
                          <div>
                            <p className="font-medium leading-none">{choice.name}</p>
                            {choice.description && (
                              <p className="text-sm text-muted-foreground">
                                {choice.description}
                              </p>
                            )}
                          </div>
                        </div>
                        {choice.price > 0 && (
                          <span className="text-sm font-medium text-muted-foreground">
                            +{formatMoney(Math.round(choice.price * 100))}
                          </span>
                        )}
                      </Label>
                    ))}
                  </RadioGroup>
                ) : (
                  <div className="space-y-2">
                    {option.options.map((choice) => {
                      const checked = Array.isArray(selections[option.id])
                        ? (selections[option.id] as string[]).includes(choice.id)
                        : false;
                      const disableOption =
                        !checked &&
                        option.maxSelections !== undefined &&
                        Array.isArray(selections[option.id]) &&
                        (selections[option.id] as string[]).length >= option.maxSelections;

                      return (
                        <Label
                          key={choice.id}
                          htmlFor={`${option.id}-${choice.id}`}
                          className={`flex items-center justify-between rounded-lg border p-3 cursor-pointer transition-colors ${
                            disableOption ? "opacity-60 cursor-not-allowed" : "hover:bg-muted"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Checkbox
                              id={`${option.id}-${choice.id}`}
                              checked={checked}
                              disabled={disableOption && !checked}
                              onCheckedChange={() =>
                                toggleMultiSelection(option.id, choice.id, option.maxSelections)
                              }
                            />
                            <div>
                              <p className="font-medium leading-none">{choice.name}</p>
                              {choice.description && (
                                <p className="text-sm text-muted-foreground">
                                  {choice.description}
                                </p>
                              )}
                            </div>
                          </div>
                          {choice.price > 0 && (
                            <span className="text-sm font-medium text-muted-foreground">
                              +{formatMoney(Math.round(choice.price * 100))}
                            </span>
                          )}
                        </Label>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <div className="w-full flex items-center justify-between text-sm text-muted-foreground">
            <span>Base price</span>
            <span>{formatMoney(basePriceCents)}</span>
          </div>
          <div className="w-full flex items-center justify-between text-sm text-muted-foreground">
            <span>Customizations</span>
            <span>{formatMoney(modifiersPriceCents)}</span>
          </div>
          {breakdown.length > 0 && (
            <div className="w-full space-y-1">
              {breakdown.map((b, idx) => (
                <div key={idx} className="w-full flex items-center justify-between text-sm text-green-600">
                  <span>Discount: {b.label}</span>
                  <span>-{formatMoney(b.amountCents)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="w-full flex items-center justify-between text-lg font-semibold">
            <span>Total</span>
            <span>{formatMoney(discountedCents)}</span>
          </div>
          <Button className="w-full" onClick={handleConfirm} disabled={hasMissingRequired}>
            Add to Cart
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CustomizeItemDialog;
