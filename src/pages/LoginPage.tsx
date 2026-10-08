import {useState} from "react";
import { NavLink } from "react-router-dom";
import { FaDiscord } from "react-icons/fa";
import { FiLock, FiLogIn, FiMail, FiArrowLeft } from "react-icons/fi";

import { ENV } from "../config/env";
import { PATHS } from "../router/paths";

import "./LoginPage.css";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
}

interface LoginErrorResponse {
  detail?: string;
  message?: string;
}

export async function apiLogin(
  credentials: LoginCredentials,
): Promise<LoginResponse> {
  const url = `${ENV.BASE_URL}/auth/login/`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(credentials),
  });

  let data: unknown;

  try {
    data = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error('Unable to sign in. Please try again.');
    }

    throw new Error('The server returned an invalid response.');
  }

  if (!response.ok) {
    const error = data as LoginErrorResponse;

    throw new Error(
      error.detail ??
        error.message ??
        'Unable to sign in. Please check your email and password.',
    );
  }

  return data as LoginResponse;
}

export default function LoginPage() {
    const [errorMsg, setErrorMsg] = useState('');
    const [isLoading, setIsLoading] = useState(false);

      async function handleLogin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (isLoading) {
          return;
        }

        setErrorMsg('');

        const formData = new FormData(event.currentTarget);

        const email = String(formData.get('email') ?? '').trim();
        const password = String(formData.get('password') ?? '');

        if (!email || !password) {
          setErrorMsg('Please enter your email and password.');
          return;
        }

        try {
          setIsLoading(true);

          const response = await apiLogin({
            email,
            password,
          });

          console.log(response);
        } catch (error) {
          if (error instanceof Error) {
            setErrorMsg(error.message);
          } else {
            setErrorMsg('Unable to sign in. Please try again.');
          }
        } finally {
          setIsLoading(false);
        }
      }

    function registerWithDiscord() {
        const state = crypto.randomUUID();

        sessionStorage.setItem(
            "discord_register_state",
            state
        );

        const redirectUri = new URL(
            PATHS.DISCORD_CALLBACK,
            window.location.origin
        ).toString();

        const searchParams = new URLSearchParams({
            response_type: "code",
            client_id: ENV.DISCORD_CLIENT_ID,
            scope: "identify guilds.members.read",
            state,
            redirect_uri: redirectUri,
            prompt: "consent",
        });

        const authorizationUrl =
            `https://discord.com/oauth2/authorize?${searchParams.toString()}`;

        window.location.assign(authorizationUrl);
    }

    return (
        <main className="login-page">
            <section className="login-card">
                <NavLink
                    to="/"
                    className="login-card__home-link"
                >
                    <FiArrowLeft aria-hidden="true" />
                    Back home
                </NavLink>

                <header className="login-card__header">
                    <h1>Welcome back</h1>

                    <p>Enter your details to sign in to your account.</p>
                </header>

                <form
                    className="login-form"
                    onSubmit={handleLogin}
                >
                    <label className="login-field">
                        <span>Email address</span>

                        <div className="login-field__input">
                            <FiMail aria-hidden="true" />

                            <input
                                type="email"
                                name="email"
                                placeholder="you@example.com"
                                autoComplete="email"
                                required
                            />
                        </div>
                    </label>

                    <label className="login-field">
                        <span>Password</span>

                        <div className="login-field__input">
                            <FiLock aria-hidden="true" />

                            <input
                                type="password"
                                name="password"
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                required
                            />
                        </div>
                    </label>

                    <button
                        type="submit"
                        className="login-button login-button--primary"
                    >
                        <FiLogIn aria-hidden="true" />
                        Sign in
                    </button>
                </form>

                <div className="login-divider">
                    <span>New here?</span>
                </div>

                <div className="login-register">
                    <p>Don&apos;t have an account?</p>

                    <button
                        type="button"
                        className="login-button login-button--discord"
                        onClick={registerWithDiscord}
                    >
                        <FaDiscord aria-hidden="true" />
                        Register with Discord
                    </button>
                </div>
            </section>
        </main>
    );
}
