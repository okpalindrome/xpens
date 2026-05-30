"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useMutation } from "@apollo/client";
import { format, subDays } from "date-fns";
import { RefreshCw, LogOut, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { SYNC_EMAILS } from "@/lib/graphql/operations";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function Header() {
  const { data: session } = useSession();
  const [syncing, setSyncing] = useState(false);
  const { toast } = useToast();
  const [syncEmails] = useMutation(SYNC_EMAILS);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const endDate = format(new Date(), "yyyy-MM-dd");
      const startDate = format(subDays(new Date(), 30), "yyyy-MM-dd");
      const { data } = await syncEmails({ variables: { startDate, endDate } });
      const r = data?.syncEmails;
      toast({
        title: "Sync complete",
        description: `${r?.added ?? 0} new transactions added`,
      });
    } catch {
      toast({ title: "Sync failed", variant: "destructive" });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <header className="h-14 border-b flex items-center justify-between px-4 sticky top-0 bg-background z-10">
      <SidebarTrigger />
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={handleSync}
          disabled={syncing}
          className="gap-2"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} />
          <span className="hidden sm:inline">Sync</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Avatar className="h-8 w-8">
                <AvatarImage src={session?.user?.image ?? undefined} />
                <AvatarFallback>
                  {session?.user?.name?.[0]?.toUpperCase() ?? "U"}
                </AvatarFallback>
              </Avatar>
              <span className="hidden sm:block text-sm font-medium leading-none">
                {session?.user?.name}
              </span>
              <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem disabled className="text-xs text-muted-foreground">
              {session?.user?.email}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
