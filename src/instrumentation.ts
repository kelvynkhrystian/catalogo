export async function register() {
  if (
    process.env.NEXT_RUNTIME !== "nodejs" ||
    process.env.NEXT_PHASE === "phase-production-build"
  )
    return;
  const { runDueBackup } = await import("./autoBackup");
  const scope = globalThis as typeof globalThis & {
    backupTimer?: NodeJS.Timeout;
  };
  if (scope.backupTimer) clearInterval(scope.backupTimer);
  const check = () =>
    void runDueBackup().catch(() =>
      console.error("Falha ao consultar agenda de backup"),
    );
  scope.backupTimer = setInterval(check, 60000);
  scope.backupTimer.unref();
  check();
}
