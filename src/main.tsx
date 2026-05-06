/**
 * SPA bootstrap: Mantine theme, React Query, notifications, and root `App` mount.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  MantineProvider,
  localStorageColorSchemeManager,
  createTheme
} from "@mantine/core";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/charts/styles.css";
import "@mantine/dates/styles.css";
import "@fontsource/inter/index.css";
import "mantine-react-table-open/styles.css";
import App from "./App";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Notifications } from "@mantine/notifications";


const colorSchemeManager = localStorageColorSchemeManager({
  key: "pft-color-scheme"
});

const theme = createTheme({
  fontFamily: "Inter Variable, Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
  headings: {
    fontFamily: "Inter Variable, Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
    fontWeight: "600"
  },
  primaryColor: "brand",
  primaryShade: { light: 6, dark: 7 },
  colors: {
    brand: [
      "#eff4ff",
      "#dce5fd",
      "#bccdfa",
      "#9ab4f8",
      "#7f9ff6",
      "#6f91f5",
      "#6287f5",
      "#5374db",
      "#4667c5",
      "#3858ae"
    ],
    dark: [
      "#d5d8e0",
      "#b1b6c3",
      "#8d94a7",
      "#6a728d",
      "#505874",
      "#414963",
      "#363d56",
      "#2b3045",
      "#1e2233",
      "#151926"
    ]
  },
  defaultRadius: "md",
  components: {
    Card: {
      defaultProps: {
        shadow: "sm"
      }
    },
    Paper: {
      defaultProps: {
        shadow: "sm"
      }
    },
    TextInput: {
      defaultProps: { variant: "filled" }
    },
    PasswordInput: {
      defaultProps: { variant: "filled" }
    },
    NumberInput: {
      defaultProps: { variant: "filled" }
    },
    Select: {
      defaultProps: { variant: "filled" }
    },
    Autocomplete: {
      defaultProps: { variant: "filled" }
    },
    DatePickerInput: {
      defaultProps: { variant: "filled" }
    },
    DateTimePicker: {
      defaultProps: { variant: "filled" }
    }
  }
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MantineProvider
      defaultColorScheme="auto"
      colorSchemeManager={colorSchemeManager}
      theme={theme}
    >
      <QueryClientProvider client={queryClient}>
        <Notifications position="bottom-right" />
        <App />
      </QueryClientProvider>
    </MantineProvider>
  </StrictMode>
);