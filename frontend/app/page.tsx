import { ChatView } from "@/components/chat/chat-view";

// Pages are composition only: the logic lives in `features/`, the markup in `components/`,
// and the sign-in requirement is enforced by `AuthContext`, not here.
export default function ChatPage() {
    return <ChatView />;
}
