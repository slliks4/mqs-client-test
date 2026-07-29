import {
    type FormEvent,
    useEffect,
    useState,
} from "react";
import {
    NavLink,
    useNavigate,
    useSearchParams,
} from "react-router-dom";
import { FaDiscord } from "react-icons/fa";
import {
    FiAlertCircle,
    FiArrowLeft,
    FiCheckCircle,
    FiLoader,
    FiLock,
    FiUser,
} from "react-icons/fi";

import { ENV } from "../config/env";
import { PATHS } from "../router/paths";

import "./DiscordRegisterPage.css";

interface ApiResponse<T> {
    success: boolean;
    data: T | null;
    message?: string;
}

interface DiscordRegistrationData {
    username: string;
    display_name?: string | null;
    avatar_url?: string | null;
}

type PageState =
    | {
        status: "loading";
    }
    | {
        status: "error";
        message: string;
    }
    | {
        status: "ready";
        data?: DiscordRegistrationData;
    };

type SubmitState =
    | {
        status: "idle";
    }
    | {
        status: "submitting";
    }
    | {
        status: "error";
        message: string;
    };

function isDiscordRegistrationData(
    value: unknown
): value is DiscordRegistrationData {
    return (
        typeof value === "object" &&
        value !== null &&
        "username" in value &&
        typeof value.username === "string"
    );
}

export default function DiscordRegisterPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const registrationCode = searchParams.get("session");

    const [pageState, setPageState] =
        useState<PageState>({
            status: "ready",
        });

    const [submitState, setSubmitState] =
        useState<SubmitState>({
            status: "idle",
        });

    // useEffect(() => {
    //     const abortController = new AbortController();
    //
    //     async function loadRegistrationSession() {
    //         if (!registrationCode) {
    //             setPageState({
    //                 status: "error",
    //                 message:
    //                     "Your registration session is missing. Please register with Discord again.",
    //             });
    //             return;
    //         }
    //
    //         try {
    //             const search = new URLSearchParams({
    //                 code: registrationCode,
    //             });
    //
    //             const endpoint =
    //                 `${ENV.BASE_URL}/auth/discord/register/session/` +
    //                 `?${search.toString()}`;
    //
    //             const response = await fetch(endpoint, {
    //                 signal: abortController.signal,
    //                 headers: {
    //                     Accept: "application/json",
    //                 },
    //             });
    //
    //             const responseJson =
    //                 (await response.json()) as ApiResponse<unknown>;
    //
    //             if (!response.ok || !responseJson.success) {
    //                 throw new Error(
    //                     responseJson.message ||
    //                     "Your registration session could not be loaded."
    //                 );
    //             }
    //
    //             if (
    //                 !isDiscordRegistrationData(
    //                     responseJson.data
    //                 )
    //             ) {
    //                 throw new Error(
    //                     "The server returned invalid Discord registration data."
    //                 );
    //             }
    //
    //             setPageState({
    //                 status: "ready",
    //                 data: responseJson.data,
    //             });
    //         } catch (error: unknown) {
    //             if (
    //                 error instanceof DOMException &&
    //                 error.name === "AbortError"
    //             ) {
    //                 return;
    //             }
    //
    //             if (ENV.DEBUG) {
    //                 console.error(
    //                     "Failed to load registration session:",
    //                     error
    //                 );
    //             }
    //
    //             setPageState({
    //                 status: "error",
    //                 message:
    //                     error instanceof Error
    //                         ? error.message
    //                         : "Something went wrong while loading your registration.",
    //             });
    //         }
    //     }
    //
    //     void loadRegistrationSession();
    //
    //     return () => {
    //         abortController.abort();
    //     };
    // }, [registrationCode]);

    async function handleRegister(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!registrationCode) {
            return;
        }

        const form = event.currentTarget;
        const formData = new FormData(form);

        const fullName = String(
            formData.get("full_name") ?? ""
        ).trim();

        const password = String(
            formData.get("password") ?? ""
        );

        const confirmPassword = String(
            formData.get("confirm_password") ?? ""
        );

        if (!fullName) {
            setSubmitState({
                status: "error",
                message: "Please enter your full name.",
            });
            return;
        }

        if (password.length < 8) {
            setSubmitState({
                status: "error",
                message:
                    "Your password must contain at least 8 characters.",
            });
            return;
        }

        if (password !== confirmPassword) {
            setSubmitState({
                status: "error",
                message: "The passwords do not match.",
            });
            return;
        }

        setSubmitState({
            status: "submitting",
        });

        try {
            const endpoint =
                `${ENV.BASE_URL}/auth/discord/register/complete/`;

            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    registration_code: registrationCode,
                    full_name: fullName,
                    password,
                }),
            });

            const responseJson =
                (await response.json()) as ApiResponse<unknown>;

            if (!response.ok || !responseJson.success) {
                throw new Error(
                    responseJson.message ||
                    "Your account could not be created."
                );
            }

            navigate(`${PATHS.AUTH}/login`, {
                replace: true,
                state: {
                    message:
                        "Your account was created successfully. You can now sign in.",
                },
            });
        } catch (error: unknown) {
            if (ENV.DEBUG) {
                console.error(
                    "Discord registration failed:",
                    error
                );
            }

            setSubmitState({
                status: "error",
                message:
                    error instanceof Error
                        ? error.message
                        : "Something went wrong while creating your account.",
            });
        }
    }

    if (pageState.status === "loading") {
        return (
            <main className="discord-register-page">
                <section
                    className="discord-register-card discord-register-card--status"
                    aria-live="polite"
                >
                    <div className="discord-register-card__discord-icon">
                        <FaDiscord aria-hidden="true" />
                    </div>

                    <h1>Loading your registration</h1>

                    <p>
                        We are retrieving your Discord account
                        information.
                    </p>

                    <div
                        className="discord-register-card__loading"
                        role="status"
                    >
                        <FiLoader aria-hidden="true" />
                        Preparing your account
                    </div>
                </section>
            </main>
        );
    }

    if (pageState.status === "error") {
        return (
            <main className="discord-register-page">
                <section
                    className="discord-register-card discord-register-card--status"
                    aria-live="polite"
                >
                    <div className="discord-register-card__error-icon">
                        <FiAlertCircle aria-hidden="true" />
                    </div>

                    <h1>Registration unavailable</h1>

                    <p role="alert">{pageState.message}</p>

                    <NavLink
                        to={`${PATHS.AUTH}/login`}
                        replace
                        className="discord-register-button discord-register-button--primary"
                    >
                        Return to sign in
                    </NavLink>
                </section>
            </main>
        );
    }

    const discordUser = pageState.data;

    return (
        <main className="discord-register-page">
            <section className="discord-register-card">
                <NavLink
                    to="/"
                    className="discord-register-card__home-link"
                >
                    <FiArrowLeft aria-hidden="true" />
                    Back home
                </NavLink>

                <header className="discord-register-card__header">
                    <div className="discord-register-card__discord-icon">
                        <FaDiscord aria-hidden="true" />
                    </div>

                    <h1>Join the community</h1>

                    <p>
                        Complete your details to create your
                        community account.
                    </p>
                </header>

                <div className="discord-register-profile">
                    {discordUser?.avatar_url ? (
                        <img
                            src={discordUser.avatar_url}
                            alt=""
                            className="discord-register-profile__avatar"
                        />
                    ) : (
                        <div className="discord-register-profile__avatar discord-register-profile__avatar--placeholder">
                            <FaDiscord aria-hidden="true" />
                        </div>
                    )}

                    <div className="discord-register-profile__details">
                        <span>Connected with Discord</span>

                        <strong>
                            Skills Nwokolo Anthony
                        </strong>

                        <small>
                            @skills
                        </small>
                    </div>

                    <FiCheckCircle
                        className="discord-register-profile__check"
                        aria-label="Discord account connected"
                    />
                </div>

                <form
                    className="discord-register-form"
                    onSubmit={handleRegister}
                >
                    <fieldset
                        disabled={
                            submitState.status ===
                            "submitting"
                        }
                    >
                        <label className="discord-register-field">
                            <span>Full name</span>

                            <div className="discord-register-field__input">
                                <FiUser aria-hidden="true" />

                                <input
                                    type="text"
                                    name="full_name"
                                    defaultValue={
                                        discordUser?.display_name ??
                                        ""
                                    }
                                    placeholder="Enter your full name"
                                    autoComplete="name"
                                    required
                                />
                            </div>
                        </label>

                        <label className="discord-register-field">
                            <span>Create password</span>

                            <div className="discord-register-field__input">
                                <FiLock aria-hidden="true" />

                                <input
                                    type="password"
                                    name="password"
                                    placeholder="Create a password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                />
                            </div>

                            <small>
                                Use at least 8 characters.
                            </small>
                        </label>

                        <label className="discord-register-field">
                            <span>Confirm password</span>

                            <div className="discord-register-field__input">
                                <FiLock aria-hidden="true" />

                                <input
                                    type="password"
                                    name="confirm_password"
                                    placeholder="Enter your password again"
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                />
                            </div>
                        </label>

                        {submitState.status === "error" && (
                            <div
                                className="discord-register-form__error"
                                role="alert"
                            >
                                <FiAlertCircle aria-hidden="true" />
                                <span>
                                    {submitState.message}
                                </span>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="discord-register-button discord-register-button--primary"
                        >
                            {submitState.status ===
                                "submitting" ? (
                                <>
                                    <FiLoader
                                        className="discord-register-button__spinner"
                                        aria-hidden="true"
                                    />
                                    Creating account
                                </>
                            ) : (
                                <>
                                    <FaDiscord aria-hidden="true" />
                                    Create account
                                </>
                            )}
                        </button>
                    </fieldset>
                </form>

                <footer className="discord-register-card__footer">
                    Already have an account?{" "}
                    <NavLink
                        to={`${PATHS.AUTH}/login`}
                    >
                        Sign in
                    </NavLink>
                </footer>
            </section>
        </main>
    );
}
