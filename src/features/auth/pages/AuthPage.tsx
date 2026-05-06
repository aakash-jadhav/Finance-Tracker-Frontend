/**
 * Login and registration UI: validates inputs client-side, calls auth API, persists token, notifies user.
 */
import { type FormEvent, useState } from "react";
import {
    Alert,
    Anchor,
    Box,
    Button,
    Container,
    Divider,
    Paper,
    PasswordInput,
    Stack,
    Text,
    TextInput,
    Title,
    useMantineColorScheme
} from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import { login, register } from "../authApi";
import { setAccessToken } from "../storage/authStorage";

type Mode = "login" | "register";

type AuthPageProps = { onAuthenticated?: (token: string) => void };

/** Renders login/register form with Mantine, React Query mutations, and toast feedback. */
export default function AuthPage({ onAuthenticated }: AuthPageProps) {
    const { colorScheme } = useMantineColorScheme();
    const [mode, setMode] = useState<Mode>("login");
    const [formMessage, setFormMessage] = useState<string | null>(null);

    // Login fields
    const [loginEmail, setLoginEmail] = useState("");
    const [loginPassword, setLoginPassword] = useState("");

    // Register fields
    const [name, setName] = useState("");
    const [registerEmail, setRegisterEmail] = useState("");
    const [registerPassword, setRegisterPassword] = useState("");

    const registerMutation = useMutation({
        mutationFn: register,
        onMutate: () => {
            const notificationId = "auth-register";
            notifications.show({
                id: notificationId,
                loading: true,
                title: "Creating account",
                message: "Setting up your account...",
                autoClose: false,
                withCloseButton: false
            });
            return { notificationId };
        },
        onSuccess: (res) => {
            setAccessToken(res.accessToken);
            onAuthenticated?.(res.accessToken);
            setFormMessage(`Welcome, ${res.user.name}!`);
            notifications.update({
                id: "auth-register",
                loading: false,
                color: "green",
                title: "Account created",
                message: `Welcome, ${res.user.name}!`,
                autoClose: 2500,
                withCloseButton: true
            });
        },
        onError: (e) => {
            setFormMessage(e instanceof Error ? e.message : "Authentication failed.");
            notifications.update({
                id: "auth-register",
                loading: false,
                color: "red",
                title: "Registration failed",
                message: e instanceof Error ? e.message : "Authentication failed.",
                autoClose: 4000,
                withCloseButton: true
            });
        }
    });

    const loginMutation = useMutation({
        mutationFn: login,
        onMutate: () => {
            const notificationId = "auth-login";
            notifications.show({
                id: notificationId,
                loading: true,
                title: "Signing in",
                message: "Verifying your credentials...",
                autoClose: false,
                withCloseButton: false
            });
            return { notificationId };
        },
        onSuccess: (res) => {
            setAccessToken(res.accessToken);
            onAuthenticated?.(res.accessToken);
            setFormMessage(`Welcome back, ${res.user.name}!`);
            notifications.update({
                id: "auth-login",
                loading: false,
                color: "green",
                title: "Signed in",
                message: `Welcome back, ${res.user.name}!`,
                autoClose: 2500,
                withCloseButton: true
            });
        },
        onError: (e) => {
            setFormMessage(e instanceof Error ? e.message : "Authentication failed.");
            notifications.update({
                id: "auth-login",
                loading: false,
                color: "red",
                title: "Sign in failed",
                message: e instanceof Error ? e.message : "Authentication failed.",
                autoClose: 4000,
                withCloseButton: true
            });
        }
    });

    const isSubmitting = registerMutation.isPending || loginMutation.isPending;

    const validateEmail = (email: string) => /^\S+@\S+\.\S+$/.test(email);
    const validatePassword = (pw: string) => pw.length >= 8;

    /** Validates fields for the active mode, then runs the matching mutation. */
    async function onSubmit(event?: FormEvent<HTMLFormElement>) {
        event?.preventDefault();
        setFormMessage(null);

        if (mode === "register") {
            if (name.trim().length < 2) return setFormMessage("Name must be at least 2 characters.");
            if (!validateEmail(registerEmail)) return setFormMessage("Invalid email format.");
            if (!validatePassword(registerPassword)) return setFormMessage("Password must be at least 8 characters.");

            await registerMutation.mutateAsync({
                name: name.trim(),
                email: registerEmail.trim(),
                password: registerPassword
            });
            return;
        }

        if (!validateEmail(loginEmail)) return setFormMessage("Invalid email format.");
        if (!validatePassword(loginPassword)) return setFormMessage("Password must be at least 8 characters.");

        await loginMutation.mutateAsync({
            email: loginEmail.trim(),
            password: loginPassword
        });
    }

    const isError =
        registerMutation.isError ||
        loginMutation.isError ||
        (!!formMessage && formMessage.toLowerCase().includes("invalid"));

    return (
        <Box py={{ base: "md", sm: "xl" }} px={{ base: "xs", sm: 0 }}>
            <Container size={440} px={0}>
                <Paper
                    withBorder
                    radius="sm"
                    shadow={colorScheme === "dark" ? "sm" : "md"}
                    p={{ base: "lg", sm: "xl" }}
                    bg="light-dark(var(--mantine-color-white), var(--mantine-color-dark-6))"
                >
                    <Stack gap="lg">
                        <Stack gap={4}>
                            <Title order={2} fw={700}>
                                {mode === "login" ? "Welcome back" : "Create your account"}
                            </Title>
                            <Text size="sm" c="dimmed">
                                {mode === "login"
                                    ? "Sign in to continue managing your finances."
                                    : "Set up your account to get started."}
                            </Text>
                        </Stack>

                        {formMessage && <Alert color={isError ? "red" : "green"}>{formMessage}</Alert>}

                        <Box component="form" onSubmit={onSubmit}>
                            <Stack gap="md">
                                {mode === "register" && (
                                    <TextInput
                                        label="Name"
                                        aria-label="Name"
                                        value={name}
                                        onChange={(e) => setName(e.currentTarget.value)}
                                        placeholder="Your name"
                                        autoComplete="name"
                                        size="md"
                                        radius="sm"
                                    />
                                )}

                                <TextInput
                                    label="Email"
                                    aria-label="Email"
                                    value={mode === "register" ? registerEmail : loginEmail}
                                    onChange={(e) =>
                                        mode === "register"
                                            ? setRegisterEmail(e.currentTarget.value)
                                            : setLoginEmail(e.currentTarget.value)
                                    }
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    size="md"
                                    radius="sm"
                                />

                                <Stack gap={4}>
                                    <PasswordInput
                                        label="Password"
                                        aria-label="Password"
                                        value={mode === "register" ? registerPassword : loginPassword}
                                        onChange={(e) =>
                                            mode === "register"
                                                ? setRegisterPassword(e.currentTarget.value)
                                                : setLoginPassword(e.currentTarget.value)
                                        }
                                        placeholder="Your password"
                                        autoComplete={mode === "register" ? "new-password" : "current-password"}
                                        size="md"
                                        radius="sm"
                                    />
                                    {mode === "register" && (
                                        <Text size="xs" c="dimmed">
                                            Use at least 8 characters.
                                        </Text>
                                    )}
                                </Stack>

                                <Button type="submit" fullWidth loading={isSubmitting} size="md" radius="sm">
                                    {mode === "login" ? "Login" : "Create account"}
                                </Button>
                            </Stack>
                        </Box>

                        <Divider labelPosition="center" />

                        <Text ta="center" size="sm" c="dimmed">
                            {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
                            <Anchor
                                component="button"
                                type="button"
                                fw={600}
                                onClick={() => setMode(mode === "login" ? "register" : "login")}
                            >
                                {mode === "login" ? "Register" : "Login"}
                            </Anchor>
                        </Text>
                    </Stack>
                </Paper>
            </Container>
        </Box>
    );
}