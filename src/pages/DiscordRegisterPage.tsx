import { type FormEvent, useState } from "react";
import {
    Link,
    useNavigate,
    useParams,
} from "react-router-dom";
import {
    FiAlertCircle,
    FiArrowLeft,
    FiLoader,
    FiLock,
    FiMail,
} from "react-icons/fi";

import { ENV } from "../config/env";
import { PATHS } from "../router/paths";

import "./DiscordRegisterPage.css";


interface RegisterResponse {
    access: string;
    refresh: string;
}


interface FastAPIErrorResponse {
    detail?: unknown;
}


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


export default function DiscordRegisterPage() {
    const navigate = useNavigate();

    const { discordTempToken } = useParams<{
        discordTempToken: string;
    }>();

    const [submitState, setSubmitState] =
        useState<SubmitState>({
            status: "idle",
        });


    async function handleRegister(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!discordTempToken) {
            setSubmitState({
                status: "error",
                message:
                    "Discord registration token is missing. Please restart registration.",
            });

            return;
        }

        const formData = new FormData(
            event.currentTarget
        );

        const email = String(
            formData.get("email") ?? ""
        ).trim();

        const password = String(
            formData.get("password") ?? ""
        );

        if (!email || !password) {
            setSubmitState({
                status: "error",
                message:
                    "Email and password are required.",
            });

            return;
        }

        setSubmitState({
            status: "submitting",
        });

        try {
            const endpoint =
                `${ENV.BASE_URL}/auth/discord/register`;

            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    discord_temp_token:
                        discordTempToken,
                    email,
                    password,

                    /*
                     * Backend currently expects
                     * confirm_password.
                     *
                     * For this simple test frontend,
                     * just send the same password.
                     */
                    confirm_password: password,
                }),
            });

            if (!response.ok) {
                let message =
                    "Your account could not be created.";

                try {
                    const errorResponse =
                        (await response.json()) as FastAPIErrorResponse;

                    if (
                        typeof errorResponse.detail ===
                        "string"
                    ) {
                        message =
                            errorResponse.detail;
                    }
                } catch {
                    // Keep default message.
                }

                throw new Error(message);
            }

            const responseJson =
                (await response.json()) as RegisterResponse;

            console.log(
                "Registration successful:",
                responseJson
            );

            /*
             * For testing:
             *
             * responseJson.access
             * responseJson.refresh
             *
             * Later you can hook this into your
             * normal authentication/session logic.
             */

            navigate(
                `${PATHS.AUTH}/login`,
                {
                    replace: true,
                }
            );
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


    return (
        <main className="discord-register-page">
            <section className="discord-register-card">
                <Link
                    to={`${PATHS.AUTH}/login`}
                    className="discord-register-card__home-link"
                >
                    <FiArrowLeft aria-hidden="true" />
                    Back to login
                </Link>

                <header className="discord-register-card__header">
                    <h1>Create your account</h1>

                    <p>
                        Enter your email and password to
                        finish registration.
                    </p>
                </header>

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
                            <span>Email</span>

                            <div className="discord-register-field__input">
                                <FiMail aria-hidden="true" />

                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Enter your email"
                                    autoComplete="email"
                                    required
                                />
                            </div>
                        </label>

                        <label className="discord-register-field">
                            <span>Password</span>

                            <div className="discord-register-field__input">
                                <FiLock aria-hidden="true" />

                                <input
                                    type="password"
                                    name="password"
                                    placeholder="Create a password"
                                    autoComplete="new-password"
                                    required
                                />
                            </div>
                        </label>

                        {submitState.status ===
                            "error" && (
                            <div
                                className="discord-register-form__error"
                                role="alert"
                            >
                                <FiAlertCircle
                                    aria-hidden="true"
                                />

                                <span>
                                    {
                                        submitState.message
                                    }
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
                                "Create account"
                            )}
                        </button>
                    </fieldset>
                </form>
            </section>
        </main>
    );
}
