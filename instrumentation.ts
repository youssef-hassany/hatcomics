const DAY = 24 * 60 * 60 * 1000;

/** Next.js calls this once when the server starts (never during the build). */
export async function register() {
  // Production only, so a dev server never deletes from the database it uses.
  if (process.env.NODE_ENV !== "production") return;

  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { notificationService } = await import(
      "@/services/notification.service"
    );

    const deleteOld = () =>
      notificationService
        .deleteOldNotifications()
        .then((count) => {
          if (count) console.log(`Deleted ${count} old notifications`);
        })
        .catch((error) =>
          console.error("Deleting old notifications failed:", error),
        );

    // Not awaited: the server starts without waiting for it.
    deleteOld();
    setInterval(deleteOld, DAY).unref();
  }
}
