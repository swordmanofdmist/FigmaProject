export type Account = {
  id: string;
  email: string;
  username: string;
  role: "startup" | "mentor";
  name?: string;
};

export async function authRequest(path: string, body: object = {}) {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    body: body instanceof FormData ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  }).catch((error: Error) => {
    throw new Error(error.name === "TimeoutError" ? "The request timed out. Please try again." : "Cannot reach the account service. Please try again shortly.");
  });
  if (response.status >= 500) throw new Error("Cannot reach the account service. Please try again shortly.");
  const data = await response.json().catch(() => {
    throw new Error("The account service returned an invalid response. Please try again shortly.");
  });
  if (!response.ok) throw new Error(data.message || "Please try again.");
  return data as { message: string; token?: string; user?: Account };
}
