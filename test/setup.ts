import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
// Adds DOM matchers like toBeInTheDocument() to expect().
import "@testing-library/jest-dom/vitest";

// Unmount rendered components after each test. Testing Library only does
// this automatically when Vitest globals are on, and we keep them off.
afterEach(() => cleanup());
