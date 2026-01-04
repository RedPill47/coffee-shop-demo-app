import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import NoAccess from "../admin/NoAccess";
import { MessageSquare, AlertCircle, CheckCircle, Plus, Calendar } from "lucide-react";

interface ShiftNote {
  id: string;
  shift_date: string;
  shift_type: string;
  created_by: string;
  category: string;
  priority: string;
  title: string;
  note: string;
  resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

interface Profile {
  id: string;
  full_name: string;
  email: string;
}

export default function ShiftNotes() {
  const { user } = useAuth();
  const { isAdmin, isManager, isStaff, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [notes, setNotes] = useState<ShiftNote[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [loading, setLoading] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newNote, setNewNote] = useState({
    shift_type: getCurrentShift(),
    category: 'general',
    priority: 'normal',
    title: '',
    note: '',
  });

  useEffect(() => {
    if (isStaff || isAdminOrManager) {
      loadShiftNotes();
    }
  }, [isStaff, isAdminOrManager]);

  const loadShiftNotes = async () => {
    setLoading(true);
    try {
      // Load notes from last 7 days
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data: notesData, error: notesError } = await supabase
        .from('shift_notes' as any)
        .select('*')
        .gte('shift_date', sevenDaysAgo.toISOString().split('T')[0])
        .order('created_at', { ascending: false });

      if (notesError) throw notesError;
      setNotes((notesData as any) || []);

      // Load profiles for note creators
      const userIds = [...new Set(((notesData as any) || []).map((n: any) => n.created_by))];
      if (userIds.length > 0) {
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', userIds);

        if (profilesError) throw profilesError;

        const profilesMap: Record<string, Profile> = {};
        (profilesData || []).forEach(p => {
          profilesMap[p.id] = p;
        });
        setProfiles(profilesMap);
      }
    } catch (error: any) {
      toast.error(error?.message || "Failed to load shift notes");
    } finally {
      setLoading(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.title.trim() || !newNote.note.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      const { error } = await supabase
        .from('shift_notes' as any)
        .insert({
          shift_type: newNote.shift_type,
          category: newNote.category,
          priority: newNote.priority,
          title: newNote.title.trim(),
          note: newNote.note.trim(),
          created_by: user?.id,
        });

      if (error) throw error;

      toast.success("Shift note added");
      setShowAddDialog(false);
      setNewNote({
        shift_type: getCurrentShift(),
        category: 'general',
        priority: 'normal',
        title: '',
        note: '',
      });
      await loadShiftNotes();
    } catch (error: any) {
      toast.error(error?.message || "Failed to add note");
    }
  };

  const handleResolveNote = async (noteId: string, resolved: boolean) => {
    try {
      const { error } = await supabase
        .from('shift_notes' as any)
        .update({
          resolved,
          resolved_by: resolved ? user?.id : null,
          resolved_at: resolved ? new Date().toISOString() : null,
        })
        .eq('id', noteId);

      if (error) throw error;

      toast.success(resolved ? "Note marked as resolved" : "Note marked as unresolved");
      await loadShiftNotes();
    } catch (error: any) {
      toast.error(error?.message || "Failed to update note");
    }
  };

  if (rolesLoading) {
    return <Card className="p-4"><p>Loading...</p></Card>;
  }

  if (!isStaff && !isAdminOrManager) {
    return <NoAccess />;
  }

  const unresolvedNotes = notes.filter(n => !n.resolved);
  const todayNotes = notes.filter(n => n.shift_date === new Date().toISOString().split('T')[0]);
  const urgentNotes = unresolvedNotes.filter(n => n.priority === 'urgent' || n.priority === 'high');

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <MessageSquare className="h-6 w-6" />
            Shift Handover Notes
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Current Shift: <Badge variant="secondary">{getCurrentShift()}</Badge>
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadShiftNotes} disabled={loading} variant="outline">
            {loading ? "Loading..." : "Refresh"}
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Add Note
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add Shift Note</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Shift</Label>
                    <Select value={newNote.shift_type} onValueChange={(v) => setNewNote({...newNote, shift_type: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="morning">Morning (6am-12pm)</SelectItem>
                        <SelectItem value="afternoon">Afternoon (12pm-6pm)</SelectItem>
                        <SelectItem value="evening">Evening (6pm-12am)</SelectItem>
                        <SelectItem value="night">Night (12am-6am)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Category</Label>
                    <Select value={newNote.category} onValueChange={(v) => setNewNote({...newNote, category: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="prep_status">Prep Status</SelectItem>
                        <SelectItem value="inventory">Inventory</SelectItem>
                        <SelectItem value="equipment">Equipment</SelectItem>
                        <SelectItem value="customers">Customers</SelectItem>
                        <SelectItem value="general">General</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Priority</Label>
                    <Select value={newNote.priority} onValueChange={(v) => setNewNote({...newNote, priority: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Title</Label>
                  <Input
                    value={newNote.title}
                    onChange={(e) => setNewNote({...newNote, title: e.target.value})}
                    placeholder="Brief summary of the note"
                  />
                </div>
                <div>
                  <Label>Note</Label>
                  <Textarea
                    value={newNote.note}
                    onChange={(e) => setNewNote({...newNote, note: e.target.value})}
                    placeholder="Detailed information for the next shift..."
                    rows={5}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                <Button onClick={handleAddNote}>Add Note</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Urgent Notes Alert */}
      {urgentNotes.length > 0 && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Urgent Items Requiring Attention</AlertTitle>
          <AlertDescription>
            {urgentNotes.length} unresolved urgent/high priority note(s)
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="unresolved" className="space-y-4">
        <TabsList>
          <TabsTrigger value="unresolved" className="gap-2">
            Unresolved
            {unresolvedNotes.length > 0 && (
              <Badge variant="secondary">{unresolvedNotes.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="today">Today</TabsTrigger>
          <TabsTrigger value="all">All (7 days)</TabsTrigger>
        </TabsList>

        <TabsContent value="unresolved" className="space-y-4">
          {unresolvedNotes.length === 0 ? (
            <Alert>
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription>All notes have been resolved!</AlertDescription>
            </Alert>
          ) : (
            unresolvedNotes.map(note => (
              <NoteCard
                key={note.id}
                note={note}
                profile={profiles[note.created_by]}
                onResolve={handleResolveNote}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="today" className="space-y-4">
          {todayNotes.length === 0 ? (
            <Alert>
              <AlertDescription>No notes for today yet</AlertDescription>
            </Alert>
          ) : (
            todayNotes.map(note => (
              <NoteCard
                key={note.id}
                note={note}
                profile={profiles[note.created_by]}
                onResolve={handleResolveNote}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="all" className="space-y-4">
          {notes.map(note => (
            <NoteCard
              key={note.id}
              note={note}
              profile={profiles[note.created_by]}
              onResolve={handleResolveNote}
            />
          ))}
        </TabsContent>
      </Tabs>
    </Card>
  );
}

function NoteCard({ note, profile, onResolve }: { note: ShiftNote; profile?: Profile; onResolve: (id: string, resolved: boolean) => void }) {
  const priorityColors: Record<string, string> = {
    low: 'bg-gray-500',
    normal: 'bg-blue-500',
    high: 'bg-orange-500',
    urgent: 'bg-red-500',
  };

  const categoryIcons: Record<string, string> = {
    prep_status: '🍳',
    inventory: '📦',
    equipment: '🔧',
    customers: '👥',
    general: '📝',
    urgent: '🚨',
  };

  return (
    <Card className={`p-4 ${note.resolved ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">{categoryIcons[note.category]}</span>
            <Badge className={priorityColors[note.priority]}>{note.priority}</Badge>
            <Badge variant="outline">{note.shift_type}</Badge>
            <Badge variant="outline" className="gap-1">
              <Calendar className="h-3 w-3" />
              {new Date(note.shift_date).toLocaleDateString()}
            </Badge>
            {note.resolved && <Badge className="bg-green-500">Resolved</Badge>}
          </div>
          <h3 className="font-semibold text-lg">{note.title}</h3>
        </div>
        <Button
          size="sm"
          variant={note.resolved ? "outline" : "default"}
          onClick={() => onResolve(note.id, !note.resolved)}
        >
          {note.resolved ? 'Unresolve' : 'Mark Resolved'}
        </Button>
      </div>
      <p className="text-sm whitespace-pre-wrap mb-3">{note.note}</p>
      <div className="text-xs text-muted-foreground flex items-center justify-between">
        <span>
          By: {profile?.full_name || profile?.email || 'Unknown'} • {new Date(note.created_at).toLocaleString()}
        </span>
        {note.resolved && (
          <span>Resolved: {new Date(note.resolved_at!).toLocaleString()}</span>
        )}
      </div>
    </Card>
  );
}

function getCurrentShift(): string {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 24) return 'evening';
  return 'night';
}

