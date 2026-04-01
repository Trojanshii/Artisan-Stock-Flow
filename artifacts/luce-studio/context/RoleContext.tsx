import React, { createContext, useContext, useState } from "react";

export type Role = "LUCE" | "SHOP" | null;

const LUCE_PASSWORD = "chico.luce@2026";

interface RoleContextType {
  role: Role;
  setRole: (r: Role) => void;
  checkLucePassword: (password: string) => boolean;
  logout: () => void;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>(null);

  function checkLucePassword(password: string): boolean {
    return password === LUCE_PASSWORD;
  }

  function logout() {
    setRole(null);
  }

  return (
    <RoleContext.Provider value={{ role, setRole, checkLucePassword, logout }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used within RoleProvider");
  return ctx;
}
