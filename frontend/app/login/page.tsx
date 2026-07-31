import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";

export const metadata: Metadata = {
    title: "Sign in · Support Chatbot",
};

export default function LoginPage() {
    return <AuthCard />;
}
