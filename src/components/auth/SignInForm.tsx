import { t } from "../../i18n";
import React, { useState } from "react";
import { FormInput, PasswordInput, GoogleButton, OrDivider, SubmitButton } from "./RegisterForm";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { authService } from "../../api/authService";
import { ApiError } from "../../lib/api-errors";
import { LiveRegion } from "../common/LiveRegion";
import { clearUnauthenticatedSession } from "../../lib/session";
import { logger } from "../../lib/logger";
import { CURRENT_USER_STORAGE_KEY } from "../../hooks/useCurrentUser";
import { AUTH_TOKEN_KEY, establishSession } from "../../features/auth/session";

interface SignInFormData {
    email: string;
    password: string;
}

interface SignInFormErrors {
    email?: string;
    password?: string;
    submit?: string;
}

/** Read the returnTo target from the query-string, then sessionStorage fallback. */
function getReturnTo(searchParams: URLSearchParams): string {
    const redirect = searchParams.get("redirect") ?? searchParams.get("returnTo");
    if (redirect && redirect.startsWith("/") && !redirect.startsWith("//")) {
        return redirect;
    }
    return sessionStorage.getItem("petad_return_to") ?? "/home";
}

export function SignInForm() {
    const [formData, setFormData] = useState<SignInFormData>({
        email: "",
        password: "",
    });
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [errors, setErrors] = useState<SignInFormErrors>({});
    const [isLoading, setIsLoading] = useState(false);

    // Show a hint if the user was interrupted mid-action
    const pendingActionHint = sessionStorage.getItem("petad_pending_action_hint");

    const validate = (): boolean => {
        const newErrors: SignInFormErrors = {};

        if (!formData.email.trim()) {
            newErrors.email = "Email address is required";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "Please enter a valid email address";
        }

        if (!formData.password) {
            newErrors.password = "Password is required";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (field: keyof SignInFormData, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        if (errors[field as keyof SignInFormErrors]) {
            setErrors((prev) => ({ ...prev, [field]: undefined }));
        }
        if (errors.submit) {
            setErrors((prev) => ({ ...prev, submit: undefined }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) {
            requestAnimationFrame(() => {
                document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
            });
            return;
        }
        setIsLoading(true);

        try {
            const response = await authService.login({
                email: formData.email.trim(),
                password: formData.password,
            });
            clearUnauthenticatedSession();
            // Persist the profile so forms (e.g. the adoption applicant step)
            // can prefill the signed-in user's details.
            localStorage.setItem(
                CURRENT_USER_STORAGE_KEY,
                JSON.stringify(response.user),
            );
            establishSession(response.user.role.toLowerCase());
            localStorage.setItem(AUTH_TOKEN_KEY, response.token);

            const returnTo = getReturnTo(searchParams);
            sessionStorage.removeItem("petad_return_to");
            sessionStorage.removeItem("petad_pending_action_hint");

            navigate(returnTo, { replace: true });
        } catch (err: unknown) {
            const message =
                err instanceof ApiError && err.status === 401
                    ? "Invalid email or password"
                    : err instanceof Error
                    ? err.message
                    : "Failed to sign in. Please try again.";
            setErrors((prev) => ({ ...prev, submit: message }));
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleSignIn = () => {
        logger.debug("Google sign in");
    };

    return (
        <div className="w-full">
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-6">
                {t("signIn", "welcome")}
            </h2>

            {/* Pending-action hint banner */}
            {pendingActionHint && (
                <div
                    role="status"
                    className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-xl text-sm text-orange-700 text-center"
                >
                    {t("signIn", "continue")} <strong>{pendingActionHint}</strong>
                </div>
            )}

            <div className="flex flex-col gap-5">
                <LiveRegion assertive>
                    {errors.submit ??
                        (Object.keys(errors).some((key) => key !== "submit")
                            ? t("signIn", "fieldErrors")
                            : "")}
                </LiveRegion>
                <GoogleButton
                    label={t("signIn", "google")}
                    onClick={handleGoogleSignIn}
                />

                <OrDivider />

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="flex flex-col gap-5"
                >
                    {errors.submit && (
                        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
                            {errors.submit}
                        </div>
                    )}

                    <FormInput
                        id="email"
                        label={t("signIn", "email")}
                        type="email"
                        placeholder={t("signIn", "emailPlaceholder")}
                        autoComplete="email"
                        value={formData.email}
                        onChange={(e) => handleChange("email", e.target.value)}
                        error={errors.email}
                    />

                    <div className="flex flex-col gap-1">
                        <PasswordInput
                            id="password"
                            label={t("signIn", "password")}
                            placeholder={t("signIn", "passwordPlaceholder")}
                            value={formData.password}
                            onChange={(value) => handleChange("password", value)}
                            error={errors.password}
                        />
                        <div className="flex justify-end mt-1">
                            <Link
                                to="/forgot-password"
                                className="text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors"
                            >
                                {t("signIn", "forgot")}
                            </Link>
                        </div>
                    </div>

                    <SubmitButton label={t("signIn", "submit")} isLoading={isLoading} />
                </form>

                <p className="text-center text-sm text-gray-600 mt-2">
                    {t("signIn", "noAccount")}{" "}
                    <Link
                        to="/register"
                        className="font-semibold text-[#E84D2A] hover:underline"
                    >
                        {t("signIn", "register")}
                    </Link>
                </p>
            </div>
        </div>
    );
}
