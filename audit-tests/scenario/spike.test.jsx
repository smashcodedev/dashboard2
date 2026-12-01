// @vitest-environment jsdom
import { it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { connectFirestoreEmulator } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { addInventory } from "../../src/api/Inventory/addInventory.js";
import Inventory from "../../src/pages/Inventory/Inventory.jsx";
it("renders inventory", async () => {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  await addInventory({ itemName: "Magic Mug", unitsPurchased: 10, unitCost: 100, totalCost: 1000, date: "2025-11-01" });
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<QueryClientProvider client={qc}><MemoryRouter><Inventory /></MemoryRouter></QueryClientProvider>);
  await waitFor(() => expect(container.textContent).toMatch(/Magic Mug/), { timeout: 15000 });
  console.log("TEXT:", container.textContent.slice(0, 800));
});
