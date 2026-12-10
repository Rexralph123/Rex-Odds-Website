import { useEffect, useState } from "react";

const HOUR = 60 * 60 * 1000;

export function isNew(createdAt, hours = 4) {
  if (!createdAt) return false;
  const age = Date.now() - new Date(createdAt).getTime();
  return age >= 0 && age < hours * HOUR;
}

export function formatPostedTime(createdAt) {
  if (!createdAt) return "";
  return new Date(createdAt).toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function NewBadge({ createdAt, hours = 4 }) {
  const [show, setShow] = useState(() => isNew(createdAt, hours));

  useEffect(() => {
    setShow(isNew(createdAt, hours));
    const timer = setInterval(() => setShow(isNew(createdAt, hours)), 60 * 1000);
    return () => clearInterval(timer);
  }, [createdAt, hours]);

  if (!show) return null;

  return (
    <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider bg-emerald-500 text-black animate-pulse">
      NEW
    </span>
  );
}