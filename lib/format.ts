const long = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

export const formatDate = (value: string | Date) => long.format(new Date(value));

const time = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
/** Day and time in India, wherever the server is. */
export const formatTime = (d: Date) => time.format(d);
