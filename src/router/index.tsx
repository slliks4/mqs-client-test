import { createBrowserRouter, Outlet } from "react-router-dom";
import Root from "../Root";
import App from "../App";
import LoginPage from "../pages/LoginPage";
import DiscordCallbackPage from "../pages/DiscordCallbackPage";
import DiscordRegisterPage from "../pages/DiscordRegisterPage";

export const router = createBrowserRouter([
    {
        path: "",
        element: <Root />,
        children: [
            { index: true, element: <App /> },
            {
                path: "auth",
                element: <Outlet />,
                children: [
                    { path: "login", element: <LoginPage /> },
                    { path: "register/:discordTempToken", element: <DiscordRegisterPage /> },
                    {
                        path: "discord-callback",
                        element: <DiscordCallbackPage />
                    },
                ]
            },
        ]
    },
    { path: "*", element: <>Not Found Page </> }
]);
