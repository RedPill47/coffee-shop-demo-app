import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, X } from "lucide-react";
import { toast } from "sonner";

interface ItemSchedule {
  availability_start: string | null;
  availability_end: string | null;
  available_days: string[];
}

interface ItemSchedulingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: {
    id: string;
    name: string;
    availability_start?: string | null;
    availability_end?: string | null;
    available_days?: string[] | null;
  };
  onSave: (schedule: ItemSchedule) => Promise<void>;
}

const DAYS_OF_WEEK = [
  { value: 'monday', label: 'Mon' },
  { value: 'tuesday', label: 'Tue' },
  { value: 'wednesday', label: 'Wed' },
  { value: 'thursday', label: 'Thu' },
  { value: 'friday', label: 'Fri' },
  { value: 'saturday', label: 'Sat' },
  { value: 'sunday', label: 'Sun' },
];

export function ItemSchedulingDialog({ open, onOpenChange, item, onSave }: ItemSchedulingDialogProps) {
  const [startTime, setStartTime] = useState<string>(item.availability_start || '');
  const [endTime, setEndTime] = useState<string>(item.availability_end || '');
  const [selectedDays, setSelectedDays] = useState<string[]>(
    item.available_days || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  );
  const [saving, setSaving] = useState(false);

  const toggleDay = (day: string) => {
    setSelectedDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const handleSave = async () => {
    if (startTime && endTime && selectedDays.length === 0) {
      toast.error('Select at least one day of the week');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        availability_start: startTime || null,
        availability_end: endTime || null,
        available_days: selectedDays,
      });
      toast.success('Schedule updated');
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update schedule');
    } finally {
      setSaving(false);
    }
  };

  const handleClear = () => {
    setStartTime('');
    setEndTime('');
    setSelectedDays(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);
  };

  const hasSchedule = startTime && endTime;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Schedule Availability: {item.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Time Range */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-medium text-sm">Time Window</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="start-time" className="text-xs">Start Time</Label>
                <Input
                  id="start-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="end-time" className="text-xs">End Time</Label>
                <Input
                  id="end-time"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            {hasSchedule && (
              <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
                Available from <strong>{startTime}</strong> to <strong>{endTime}</strong>
                {endTime < startTime && <span className="text-orange-600"> (crosses midnight)</span>}
              </div>
            )}
          </div>

          {/* Days of Week */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-medium text-sm">Available Days</h3>
            </div>

            <div className="flex flex-wrap gap-2">
              {DAYS_OF_WEEK.map(day => (
                <Badge
                  key={day.value}
                  variant={selectedDays.includes(day.value) ? "default" : "outline"}
                  className="cursor-pointer px-3 py-1"
                  onClick={() => toggleDay(day.value)}
                >
                  {day.label}
                </Badge>
              ))}
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedDays(['monday', 'tuesday', 'wednesday', 'thursday', 'friday'])}
              >
                Weekdays
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedDays(['saturday', 'sunday'])}
              >
                Weekends
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedDays(DAYS_OF_WEEK.map(d => d.value))}
              >
                All Days
              </Button>
            </div>
          </div>

          {/* Examples */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs">
            <p className="font-medium text-blue-900 mb-2">💡 Examples:</p>
            <ul className="space-y-1 text-blue-800">
              <li>• Breakfast: 07:00 - 11:00 (all days)</li>
              <li>• Lunch: 11:00 - 15:00 (weekdays only)</li>
              <li>• Happy Hour: 17:00 - 19:00 (Friday-Saturday)</li>
              <li>• Late Night: 22:00 - 02:00 (crosses midnight)</li>
            </ul>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          {hasSchedule && (
            <Button variant="ghost" onClick={handleClear} className="gap-2">
              <X className="h-4 w-4" />
              Clear Schedule
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Schedule'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

