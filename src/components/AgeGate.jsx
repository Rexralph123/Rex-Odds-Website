import { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";

const KEY = "rexodds_age_confirmed";

export default function AgeGate() {
  const [open, setOpen] = useState(false);
  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  // Stop the page behind from scrolling while the gate is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const confirm = () => {
    try {
      localStorage.setItem(KEY, new Date().toISOString());
    } catch {
      /* storage blocked — gate will show again next visit */
    }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-sm px-5">
      <div className="w-full max-w-md border border-[#1B211C] rounded-sm bg-[#0D120F] p-7 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#173B2A] border border-[#2A6B49]">
          <ShieldAlert size={22} className="text-[#3FE08C]" />
        </div>

        {!declined ? (
          <>
            <p className="font-display text-2xl text-white tracking-wide mb-2">
              ARE YOU 18 OR OLDER?
            </p>
            <p className="text-sm text-[#93A69B] mb-6">
              Rex Odds shares football predictions and betting codes. You must be
              18 or older to use this site.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={confirm}
                className="flex-1 bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-sm tracking-wide px-5 py-3 rounded-sm hover:bg-[#3FE68B] transition-colors"
              >
                Yes, I'm 18+
              </button>
              <button
                onClick={() => setDeclined(true)}
                className="flex-1 text-[#93A69B] uppercase text-sm tracking-wide px-5 py-3 rounded-sm border border-[#1B211C] hover:text-white hover:border-[#2A6B49] transition-colors"
              >
                No
              </button>
            </div>

            <p className="text-[11px] text-[#5C6E65] mt-5">
              Predictions are opinions, not guarantees. Please bet responsibly.
            </p>
          </>
        ) : (
          <>
            <p className="font-display text-2xl text-white tracking-wide mb-2">
              SORRY, YOU CAN'T ENTER
            </p>
            <p className="text-sm text-[#93A69B]">
              Rex Odds is only for people aged 18 and over. Please come back when
              you're old enough.
            </p>
          </>
        )}
      </div>
    </div>
  );
}