async function verify() {
  const response = await fetch("https://store.naniaccounting.com/api/buy", {
    redirect: "manual", signal: AbortSignal.timeout(40000)
  });
  if (response.status !== 303) throw Error("Unexpected store status " + response.status);
  const dest = new URL(response.headers.get("location"));
  if (dest.origin !== "https://checkout.stripe.com" || dest.username || dest.password)
    throw Error("Unexpected destination");
  // Never log a checkout URL, session ID, fragment, or provider response.
  const parts = dest.pathname.split("/").filter(Boolean);
  console.log("Stripe path pattern", parts.map(p => /^[a-z]{1,8}$/.test(p) ? p : "[redacted]").join("/"));
  if (!parts.some(p => /^cs_live_[a-zA-Z0-9]+$/.test(p))) throw Error("Missing live session identifier");
  const checkout = await fetch(dest, {redirect: "manual", signal: AbortSignal.timeout(30000)});
  if (checkout.status !== 200 || !checkout.headers.get("content-type")?.includes("text/html"))
    throw Error("Checkout HTML unavailable, HTTP " + checkout.status);
  console.log("Store returned a live Stripe Checkout session and the checkout page responded.");
}
verify().catch(error => {
  console.error(/^(Unexpected|Missing|Checkout HTML)/.test(error.message) ? error.message : "Checkout verification failed");
  process.exitCode = 1;
});
