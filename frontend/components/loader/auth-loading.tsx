import { Spinner } from "@/components/ui/spinner";

type AuthLoadingProps = {
    message?: string;
    submessage?: string;
};

/**
 * The screen shown while the auth layer decides where the user belongs.
 *
 * A redirect that happens behind a blank page reads as a bug; naming what is happening makes
 * the short wait feel intentional.
 */
export function AuthLoading({ message, submessage }: AuthLoadingProps) {
    return (
        <div className="animate-in fade-in flex flex-1 flex-col items-center justify-center gap-3 p-8 duration-300">
            <Spinner className="size-6" />
            {message && <p className="text-sm font-medium">{message}</p>}
            {submessage && (
                <p className="text-muted-foreground max-w-xs text-center text-xs">{submessage}</p>
            )}
        </div>
    );
}
