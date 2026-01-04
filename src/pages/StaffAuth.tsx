import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function StaffAuth() {
  const { signUp, signIn, user } = useAuth();
  const { isAdmin, isStaff, isManager, loading: rolesLoading } = useRoles(user?.id);
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const hasNavigatedRef = useRef(false);
  const previousUserIdRef = useRef<string | null>(null);

  // Track when user changes (sign-in happens)
  useEffect(() => {
    if (user?.id !== previousUserIdRef.current) {
      previousUserIdRef.current = user?.id || null;
      hasNavigatedRef.current = false;
    }
  }, [user?.id]);

  // Navigate after successful sign-in when roles are loaded
  // This is the ONLY place that handles navigation for staff/auth sign-in
  useEffect(() => {
    // Wait for both user and roles to be fully loaded before making navigation decisions
    if (!user || rolesLoading) {
      return;
    }
    
    // Only navigate if we haven't already navigated
    if (hasNavigatedRef.current) {
      return;
    }
    
    // Debug: Log role information
    if (isLoading) {
      console.log("StaffAuth: User signed in, checking roles...", {
        userId: user.id,
        isAdmin,
        isManager,
        isStaff,
        rolesLoading,
      });
    }
    
    // Navigate based on role
    if (isAdmin || isManager) {
      hasNavigatedRef.current = true;
      setIsLoading(false);
      console.log("StaffAuth: Navigating to /admin");
      navigate("/admin", { replace: true });
      return;
    }
    
    if (isStaff) {
      hasNavigatedRef.current = true;
      setIsLoading(false);
      console.log("StaffAuth: Navigating to /admin/orders");
      navigate("/admin/orders", { replace: true });
      return;
    }
    
    // If user is signed in but not staff/admin/manager, reset loading
    // (They might be a customer who ended up here - let them stay or redirect)
    if (isLoading) {
      console.warn("StaffAuth: User signed in but has no staff/admin/manager role. User ID:", user.id);
      setIsLoading(false);
    }
  }, [user, isAdmin, isStaff, isManager, rolesLoading, navigate, isLoading]);

  const validateInviteCode = async (code: string): Promise<{ valid: boolean; error?: string }> => {
    try {
      const { data, error } = await supabase.rpc("validate_invite_code", {
        code_input: code,
      });

      if (error) {
        return { valid: false, error: error.message };
      }

      if (!data) {
        return { valid: false, error: "Invalid, expired, or already used invite code" };
      }

      return { valid: true };
    } catch (err: any) {
      return { valid: false, error: err.message || "Failed to validate invite code" };
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (mode === "signup") {
        if (!inviteCode) {
          toast.error("Invite code is required for staff signup");
          setIsLoading(false);
          return;
        }

        // Validate invite code before attempting signup
        const validation = await validateInviteCode(inviteCode);
        if (!validation.valid) {
          toast.error(validation.error || "Invalid invite code");
          setIsLoading(false);
          return;
        }

        const { error } = await signUp(
          email,
          password,
          fullName || email.split("@")[0],
          { inviteCode }
        );
        if (error) {
          // Check if error is about invite code
          if (error.message?.includes("invite code") || error.message?.includes("Invalid or expired")) {
            toast.error("Invalid, expired, or already used invite code. Please contact an administrator.");
          } else {
          toast.error(error.message);
          }
          setIsLoading(false);
        } else {
          toast.success("Check your email (or log in if confirmations are disabled)");
          setIsLoading(false);
        }
      } else {
        const { error } = await signIn(email, password);
        if (error) {
          toast.error(error.message);
          setIsLoading(false);
        } else {
          // Navigation will be handled by useEffect when user/roles are loaded
          // Set a timeout fallback to ensure loading resets (max 2 seconds)
          setTimeout(() => {
            if (!hasNavigatedRef.current) {
              setIsLoading(false);
              console.warn("Navigation did not occur after sign-in");
            }
          }, 2000);
        }
      }
    } catch (err) {
      toast.error("An unexpected error occurred");
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto max-w-md px-4 py-10">
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Team Access</h2>
          <div className="space-x-2 text-sm">
            <Button variant={mode === "signin" ? "default" : "outline"} size="sm" onClick={() => setMode("signin")}>Sign in</Button>
            <Button variant={mode === "signup" ? "default" : "outline"} size="sm" onClick={() => setMode("signup")}>Sign up</Button>
          </div>
        </div>
        <Separator className="mb-4" />
        <form className="space-y-4" onSubmit={onSubmit}>
          {mode === "signup" && (
              <Input placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          )}
          <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {mode === "signup" && (
            <Input 
              placeholder="Invite code" 
              value={inviteCode} 
              onChange={(e) => setInviteCode(e.target.value)} 
              required 
            />
          )}
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Loading..." : (mode === "signup" ? "Create account" : "Sign in")}
          </Button>
        </form>
        <Separator className="my-4" />
        <div className="text-center text-sm text-muted-foreground">
          <p>Customer account?</p>
          <Link to="/auth" className="text-primary hover:underline font-medium">
            Sign in as customer →
          </Link>
        </div>
      </Card>
    </div>
  );
}
