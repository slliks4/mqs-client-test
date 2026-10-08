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


interface DiscordCallbackResponse {
    registration_token: string;
}


interface FastAPIErrorResponse {
    detail?: unknown;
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
 * React StrictMode may run effects twice during development.
 *
 * A Discord authorization code should only be exchanged once,
 * so reuse the same request for the same code.
 */
const callbackRequests = new Map<
    string,
    Promise<DiscordCallbackResponse>
>();


function isDiscordCallbackResponse(
    value: unknown
): value is DiscordCallbackResponse {
    if (
        typeof value !== "object" ||
        value === null
    ) {
        return false;
    }

    return (
        "registration_token" in value &&
        typeof value.registration_token === "string" &&
        value.registration_token.length > 0
    );
}


async function exchangeDiscordCode(
    code: string
): Promise<DiscordCallbackResponse> {
    const existingRequest = callbackRequests.get(code);

    if (existingRequest) {
        return existingRequest;
    }

    const request = (async () => {
        const endpoint =
            `${ENV.BASE_URL}/auth/discord/callback`;

        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                code,
            }),
        });

        if (!response.ok) {
            let message =
                "Discord registration could not be completed.";

            try {
                const errorResponse =
                    (await response.json()) as FastAPIErrorResponse;

                if (
                    typeof errorResponse.detail === "string"
                ) {
                    message = errorResponse.detail;
                }
            } catch {
                // Keep the default error message.
            }

            throw new Error(message);
        }

        const responseJson: unknown =
            await response.json();

        if (!isDiscordCallbackResponse(responseJson)) {
            throw new Error(
                "The server returned an invalid registration token."
            );
        }

        return responseJson;
    })().catch((error: unknown) => {
        /*
         * If the request fails, remove it so another
         * attempt is allowed.
         */
        callbackRequests.delete(code);

        throw error;
    });

    callbackRequests.set(code, request);

    return request;
}


export default function DiscordCallbackPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const discordCode = searchParams.get("code");
    const returnedState = searchParams.get("state");

    /*
     * Discord may return these instead of a code
     * if authorization is denied or fails.
     */
    const discordError = searchParams.get("error");
    const discordErrorDescription =
        searchParams.get("error_description");

    const [callbackState, setCallbackState] =
        useState<DiscordCallbackState>({
            status: "pending",
        });


    useEffect(() => {
        let cancelled = false;

        async function initializeRegistration() {
            /*
             * Discord itself returned an OAuth error.
             */
            if (discordError) {
                setCallbackState({
                    status: "error",
                    message:
                        discordErrorDescription ||
                        "Discord authorization was not completed.",
                });

                return;
            }

            /*
             * A successful OAuth redirect must contain a code.
             */
            if (!discordCode) {
                setCallbackState({
                    status: "error",
                    message:
                        "Discord did not provide an authorization code. Please restart registration.",
                });

                return;
            }

            /*
             * Verify that this callback belongs to the OAuth
             * request we originally created.
             */
            const expectedState = sessionStorage.getItem(
                "discord_register_state"
            );

            if (
                !returnedState ||
                !expectedState ||
                returnedState !== expectedState
            ) {
                sessionStorage.removeItem(
                    "discord_register_state"
                );

                setCallbackState({
                    status: "error",
                    message:
                        "Discord registration could not be verified. Please try again.",
                });

                return;
            }

            setCallbackState({
                status: "pending",
            });

            try {
                const response =
                    await exchangeDiscordCode(discordCode);

                if (cancelled) {
                    return;
                }

                /*
                 * The OAuth flow completed successfully,
                 * so this state value is no longer needed.
                 */
                sessionStorage.removeItem(
                    "discord_register_state"
                );

                navigate(
                     `${PATHS.AUTH}/register/${response.registration_token}`,
                     {
                         replace: true,
                         state: {
                             discordTempToken:
                                 response.registration_token,
                         },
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
    }, [
        discordCode,
        returnedState,
        discordError,
        discordErrorDescription,
        navigate,
    ]);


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
                            We are verifying your Discord
                            membership and preparing your
                            registration.
                        </p>

                        <div
                            className="discord-callback__status"
                            role="status"
                        >
                            <FiLoader
                                className="discord-callback__spinner"
                                aria-hidden="true"
                            />

                            <span>
                                Verifying Discord account
                            </span>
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
