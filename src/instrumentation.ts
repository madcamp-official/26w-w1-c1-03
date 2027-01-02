export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startSeparatedServices } = await import("./lib/auto-services");
    await startSeparatedServices();
  }
}
