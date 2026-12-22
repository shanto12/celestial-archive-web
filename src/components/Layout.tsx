import React from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { SourceDrawer } from "./SourceDrawer";
import { EntityDrawer } from "./EntityDrawer";
import { CommandSearch } from "./CommandSearch";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <SourceDrawer />
      <EntityDrawer />
      <CommandSearch />
    </div>
  );
}
