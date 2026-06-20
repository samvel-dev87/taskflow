import { useEffect } from "react";
import { useAuth } from "@hooks/useAuth";
import { connectSocket, disconnectSocket } from "@/lib/socket-client";

export function useSocket(): void {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      disconnectSocket();
      return;
    }

    connectSocket();

    return () => {
      // Keep the shared socket alive while authenticated; logout disconnects explicitly.
    };
  }, [isAuthenticated]);
}
