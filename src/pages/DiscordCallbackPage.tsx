import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FaDiscord } from "react-icons/fa";
import {
    FiAlertCircle,
    FiArrowLeft,
    FiLoader,
} from "react-icons/fi";

import { PATHS } from "../router/paths";
import { ENV } from "../config/env";

import "./DiscordCallbackPage.css";

interface ApiResponse<T> {
    success: boolean;
    data: T | null;
    message?: string;
}

interface DiscordRegisterSession {
    registration_code: string;
    expires_at?: string;
}

type DiscordCallbackState =
    | {
        status: "pending";
    }
    | {
        status: "error";
        message: string;
    };

/**
 * React Strict Mode can run effects twice during development.
 *
 * Because a Discord authorization code should only be exchanged once,
 * this cache prevents two requests from being created for the same code.
 */
const registerSessionRequests = new Map<
    string,
    Promise<DiscordRegisterSession>
>();

function isDiscordRegisterSession(
    value: unknown
): value is DiscordRegisterSession {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    return (
        "registration_code" in value &&
        typeof value.registration_code === "string" &&
        value.registration_code.length > 0
    );
}

async function exchangeDiscordCode(
    code: string
): Promise<DiscordRegisterSession> {
    const existingRequest = registerSessionRequests.get(code);

    if (existingRequest) {
        return existingRequest;
    }

    const request = (async () => {
        const endpoint = `${ENV.BASE_URL}/auth/discord/register/`;

        /*
         * Discord expects the exact absolute redirect URI that was used
         * when authorization started.
         */
        const redirectUri = new URL(
            PATHS.DISCORD_CALLBACK,
            window.location.origin
        ).toString();

        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                code,
                redirect_uri: redirectUri,
            }),
        });

        const responseJson =
            (await response.json()) as ApiResponse<unknown>;

        if (!response.ok || !responseJson.success) {
            throw new Error(
                responseJson.message ||
                "Discord registration could not be completed."
            );
        }

        // if (!isDiscordRegisterSession(responseJson.data)) {
        //     throw new Error(
        //         "The server returned an invalid registration session."
        //     );
        // }
        //

        return responseJson.data;
    })().catch((error: unknown) => {
        /*
         * Remove failed requests so the retry button can create
         * another request.
         */
        registerSessionRequests.delete(code);
        throw error;
    });

    // registerSessionRequests.set(code, request);
    //
    // return request;
}

export default function DiscordCallbackPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const discordCode = searchParams.get("code");

    const [callbackState, setCallbackState] =
        useState<DiscordCallbackState>({
            status: "pending",
        });

    useEffect(() => {
        let cancelled = false;

        async function initializeRegistration() {
            if (!discordCode) {
                setCallbackState({
                    status: "error",
                    message:
                        "Discord did not provide an authorization code. Please restart registration.",
                });
                return;
            }

            setCallbackState({
                status: "pending",
            });

            try {
                const registrationSession =
                    await exchangeDiscordCode(discordCode);

                if (cancelled) {
                    return;
                }

                // const params = new URLSearchParams({
                //     session:
                //         registrationSession.registration_code,
                // });
                //
                console.log(registrationSession);

                navigate(
                    `${PATHS.AUTH}/register`,
                    {
                        replace: true,
                    }
                );
            } catch (error: unknown) {
                if (cancelled) {
                    return;
                }

                if (ENV.DEBUG) {
                    console.error(
                        "Discord registration callback failed:",
                        error
                    );
                }

                setCallbackState({
                    status: "error",
                    message:
                        error instanceof Error
                            ? error.message
                            : "We could not continue your Discord registration.",
                });
            }
        }

        void initializeRegistration();

        return () => {
            cancelled = true;
        };
    }, [discordCode, navigate]);

    return (
        <main className="discord-callback">
            <section
                className="discord-callback__card"
                aria-live="polite"
            >
                <div className="discord-callback__discord-icon">
                    <FaDiscord aria-hidden="true" />
                </div>

                {callbackState.status === "pending" ? (
                    <>
                        <h1 className="discord-callback__title">
                            Connecting your Discord
                        </h1>

                        <p className="discord-callback__description">
                            We are preparing your registration
                            details. This should only take a moment.
                        </p>

                        <div
                            className="discord-callback__status"
                            role="status"
                        >
                            <FiLoader
                                className="discord-callback__spinner"
                                aria-hidden="true"
                            />

                            <span>Creating registration session</span>
                        </div>
                    </>
                ) : (
                    <>
                        <div
                            className="discord-callback__error-icon"
                            aria-hidden="true"
                        >
                            <FiAlertCircle />
                        </div>

                        <h1 className="discord-callback__title">
                            Registration could not continue
                        </h1>

                        <p
                            className="discord-callback__description"
                            role="alert"
                        >
                            {callbackState.message}
                        </p>

                        <div className="discord-callback__actions">
                            <Link
                                to={`${PATHS.AUTH}/login`}
                                replace
                                className="discord-callback__button discord-callback__button--secondary"
                            >
                                <FiArrowLeft aria-hidden="true" />
                                Back to login
                            </Link>
                        </div>
                    </>
                )}
            </section>
        </main>
    );
}
