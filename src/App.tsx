/**
 * Root layout: shell header (theme toggle, logout), auth gate, and main dashboard + transactions when signed in.
 */
import {
  AppShell,
  Group,
  ActionIcon,
  Title,
  Container,
  useMantineColorScheme,
  Button,
  Stack,
  Flex
} from "@mantine/core";
import AuthPage from "./features/auth/pages/AuthPage";
import { clearAccessToken, getAccessToken } from "./features/auth/storage/authStorage";
import { useState } from "react";
import DashboardPanel from "./features/dashboard/DashboardPanel";
import TransactionsPanel from "./features/transactions/TransactionsPanel";
import { queryClient } from "./lib/queryClient";

/** Switches between light and dark Mantine color schemes (persisted via provider). */
function ColorSchemeToggle() {
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  return (
    <ActionIcon
      onClick={() => toggleColorScheme()}
      variant="default"
      size="lg"
      aria-label="Toggle color scheme"
    >
      {colorScheme === "dark" ? "☀" : "🌙"}
    </ActionIcon>
  );
}

/** Top-level app: shows `AuthPage` until a token exists, then dashboard and transaction tools. */
export default function App() {
  const [token, setToken] = useState(() => getAccessToken());
  const { colorScheme } = useMantineColorScheme();
  const isDark = colorScheme === "dark";

  const onLogout = () => {
    clearAccessToken();
    queryClient.clear();
    setToken(null);
  };

  return (
    <AppShell
      header={{ height: 60 }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Title order={3}>Personal Finance Tracker</Title>
          </Group>
          <Group>
            <ColorSchemeToggle />
            {token && (
              <Button
                variant={isDark ? "outline" : "light"}
                color="red"
                onClick={onLogout}
                fw={600}
                styles={
                  isDark
                    ? {
                        root: {
                          borderColor: "var(--mantine-color-red-5)",
                          color: "var(--mantine-color-red-2)",
                          background:
                            "linear-gradient(180deg, rgba(250, 82, 82, 0.18) 0%, rgba(250, 82, 82, 0.08) 100%)",
                          boxShadow:
                            "0 1px 2px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.06)"
                        }
                      }
                    : undefined
                }
              >
                Logout
              </Button>
            )}
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        {!token ? (
          <Container size="lg">
            <Flex justify="center" align="center" mih="calc(100vh - 120px)">
              <AuthPage onAuthenticated={setToken} />
            </Flex>
          </Container>
        ) : (
          <Container size="lg">
            <Stack gap="md">
              <DashboardPanel sessionKey={token} />
              <TransactionsPanel sessionKey={token} />
            </Stack>
          </Container>
        )}
      </AppShell.Main>
    </AppShell>
  );
}