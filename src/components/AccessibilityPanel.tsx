import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { useAccessibility } from "@/hooks/useAccessibility";
import { useI18n } from "@/hooks/useI18n";
import { Accessibility, Type, Contrast, Zap } from "lucide-react";

export function AccessibilityPanel() {
  const { t } = useI18n();
  const {
    fontSize,
    contrastMode,
    reducedMotion,
    setFontSize,
    setContrastMode,
    setReducedMotion,
    resetSettings,
  } = useAccessibility();

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50 border-2"
          aria-label="Accessibility Settings"
        >
          <Accessibility className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[400px] sm:w-[540px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Accessibility className="h-5 w-5" />
            {t.accessibility.title}
          </SheetTitle>
          <SheetDescription>
            Customize your viewing experience for better readability and comfort
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Font Size */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Type className="h-5 w-5" />
                {t.accessibility.textSize}
              </CardTitle>
              <CardDescription>
                Adjust the size of text across the entire site
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={fontSize} onValueChange={(value: any) => setFontSize(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="small">{t.accessibility.small} (14px)</SelectItem>
                  <SelectItem value="normal">{t.accessibility.normal} (16px)</SelectItem>
                  <SelectItem value="large">{t.accessibility.large} (18px)</SelectItem>
                </SelectContent>
              </Select>
              <div className="mt-4 p-3 bg-muted rounded-md">
                <p className="text-sm">
                  Preview: This is how the text will look at the selected size.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Contrast Mode */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Contrast className="h-5 w-5" />
                {t.accessibility.contrastMode}
              </CardTitle>
              <CardDescription>
                Increase contrast for better visibility
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={contrastMode} onValueChange={(value: any) => setContrastMode(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">{t.accessibility.normalContrast}</SelectItem>
                  <SelectItem value="high">{t.accessibility.highContrast}</SelectItem>
                </SelectContent>
              </Select>
              <div className="mt-4 p-3 bg-muted rounded-md border-2">
                <p className="text-sm font-medium">
                  High contrast mode uses stronger colors and thicker borders for improved readability.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Reduced Motion */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Zap className="h-5 w-5" />
                Motion & Animations
              </CardTitle>
              <CardDescription>
                Control animations and transitions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="reduced-motion" className="text-base">
                    {t.accessibility.reduceMotion}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Minimize animations for a calmer experience
                  </p>
                </div>
                <Switch
                  id="reduced-motion"
                  checked={reducedMotion}
                  onCheckedChange={setReducedMotion}
                />
              </div>
            </CardContent>
          </Card>

          <Separator />

          {/* Reset Button */}
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              Reset all accessibility settings to default
            </p>
            <Button variant="outline" onClick={resetSettings}>
              {t.accessibility.resetSettings}
            </Button>
          </div>

          {/* Info */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <p className="text-sm text-blue-900">
                <strong>💡 Tip:</strong> These settings are saved locally and will persist across sessions. 
                You can adjust them anytime using the accessibility button.
              </p>
            </CardContent>
          </Card>
        </div>
      </SheetContent>
    </Sheet>
  );
}

