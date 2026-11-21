import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";
import { speakText, stopSpeaking } from "@/lib/speech";

/** Reads text aloud with a browser voice for the current language; explains when none is available. */
export function ReadAloudButton({
  text,
  label,
  variant = "soft",
  size = "sm",
  className,
}: {
  text: string;
  label?: string;
  variant?: "soft" | "outline" | "ghost";
  size?: "sm" | "default";
  className?: string;
}) {
  const { t, lang } = useApp();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => {
    stopSpeaking();
    setSpeaking(false);
  }, [lang]);

  const onClick = async () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    if (!text.trim()) return;
    const outcome = await speakText(text, lang, () => setSpeaking(false));
    if (outcome === "ok") setSpeaking(true);
    else toast.info(outcome === "unsupported" ? t("tts.unsupported") : t("tts.noVoice"));
  };

  return (
    <Button type="button" variant={variant} size={size} onClick={onClick} className={className} aria-pressed={speaking}>
      {speaking ? <VolumeX /> : <Volume2 />}
      {speaking ? t("voice.stopReading") : (label ?? t("voice.readBack"))}
    </Button>
  );
}
